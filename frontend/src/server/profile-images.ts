import 'server-only';
import { buffer } from 'node:stream/consumers';
import ky from 'ky';
import { S3Error } from 'minio';
import type { RowDataPacket } from 'mysql2/promise';
import sharp from 'sharp';
import { z } from 'zod';
import { BackendHttpError, fetchBackend } from './backend';
import { db } from './db';
import { readObject, removeObject, writeObject } from './object-storage';

const profileImageCacheDays = 10;
const browserImageCacheSeconds = 24 * 60 * 60;
const missingImageCacheSeconds = 300;
const maxProfileImageBytes = 5 * 1024 * 1024;
const profileImageResponse = z.object({ url: z.string().nullable() });

interface Member extends RowDataPacket {
  readonly id: number;
  readonly handle: string;
  readonly solvedHandle: string;
  readonly freshFor: number | string;
}

type ProfileImage = {
  readonly bytes: Buffer | null;
  readonly originalUrl?: string;
  readonly maxAge: number;
};

const pending = new Map<number, Promise<ProfileImage>>();
let refreshTail = Promise.resolve();

function missingObject(error: unknown): boolean {
  return error instanceof S3Error && (error.code === 'NoSuchKey' || error.code === 'NoSuchBucket');
}

async function readCachedImage(key: string): Promise<Buffer | null> {
  try {
    return await buffer(await readObject(key));
  } catch (error) {
    if (missingObject(error)) return null;
    throw error;
  }
}

class ProfileImageDownloadError extends Error {
  readonly name = 'ProfileImageDownloadError';
}

function trustedImageUrl(source: string): URL {
  const url = new URL(source);
  if (url.origin !== 'https://static.solved.ac' || url.username || url.password || !url.pathname.startsWith('/uploads/profile/'))
    throw new ProfileImageDownloadError('Unexpected profile image origin');
  return url;
}

async function downloadAvatar(url: URL, signal: AbortSignal): Promise<Buffer> {
  const response = await ky.get(url, {
    redirect: 'error', retry: 0, cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  });
  if (!response.body || Number(response.headers.get('content-length')) > maxProfileImageBytes) {
    await response.body?.cancel();
    throw new ProfileImageDownloadError('Missing or oversized profile image');
  }

  const chunks: Buffer[] = [];
  const reader = response.body.getReader();
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxProfileImageBytes) {
        await reader.cancel();
        throw new ProfileImageDownloadError('Oversized profile image');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  const image = sharp(Buffer.concat(chunks, size), { limitInputPixels: 16_000_000 });
  const { format } = await image.metadata();
  if (format !== 'jpeg' && format !== 'png' && format !== 'webp' && format !== 'gif')
    throw new ProfileImageDownloadError('Unsupported profile image format');
  return image.autoOrient().resize(128, 128).webp({ quality: 82 }).toBuffer();
}

async function deleteCachedObject(key: string): Promise<void> {
  try {
    await removeObject(key);
  } catch (error) {
    if (!missingObject(error)) throw error;
  }
}

async function readOriginalUrl(key: string): Promise<URL | null> {
  const source = await readCachedImage(`${key}.url`);
  return source ? trustedImageUrl(source.toString('utf8')) : null;
}

async function cachedImage(key: string, original: boolean, maxAge: number): Promise<ProfileImage> {
  const source = original ? await readOriginalUrl(key) : null;
  if (source) return { bytes: null, originalUrl: source.href, maxAge };
  const bytes = await readCachedImage(key);
  return { bytes, maxAge: bytes ? maxAge : Math.min(maxAge, missingImageCacheSeconds) };
}

async function cacheThumbnail(key: string, source: URL, maxAge: number, signal: AbortSignal): Promise<ProfileImage> {
  const bytes = await downloadAvatar(source, signal);
  await writeObject(key, bytes, 'image/webp');
  return { bytes, maxAge };
}

async function touchProfileImageTimestamp(member: Member): Promise<void> {
  await db.execute(
    'UPDATE user SET profile_image_updated_at = UTC_TIMESTAMP(3) WHERE id = ? AND handle = ? AND ignored = 0',
    [member.id, member.handle],
  );
}

async function refreshImage(member: Member, key: string, original: boolean, signal: AbortSignal): Promise<ProfileImage> {
  signal.throwIfAborted();
  const query = new URLSearchParams({ solvedHandle: member.solvedHandle });
  const path = `/internal/profile-image/${encodeURIComponent(member.handle)}?${query}`;
  const response = await fetchBackend(path, { signal });
  if (!response.ok) throw new BackendHttpError(response.status);
  const { url } = profileImageResponse.parse(await response.json());
  const sourceKey = `${key}.url`;
  const source = url === null ? null : trustedImageUrl(url);
  if (source && !original) {
    const thumbnail = await cacheThumbnail(key, source, browserImageCacheSeconds, signal);
    await writeObject(sourceKey, Buffer.from(source.href), 'text/plain; charset=utf-8');
    await touchProfileImageTimestamp(member);
    return thumbnail;
  }
  if (source) {
    const previousSource = await readOriginalUrl(key);
    if (previousSource?.href !== source.href) await deleteCachedObject(key);
    await writeObject(sourceKey, Buffer.from(source.href), 'text/plain; charset=utf-8');
    await touchProfileImageTimestamp(member);
    return { bytes: null, originalUrl: source.href, maxAge: browserImageCacheSeconds };
  }
  await deleteCachedObject(key);
  await deleteCachedObject(sourceKey);
  await touchProfileImageTimestamp(member);
  return { bytes: null, maxAge: missingImageCacheSeconds };
}

export async function loadProfileImage(handle: string, original = false): Promise<ProfileImage> {
  const [rows] = await db.execute<Member[]>(`
    SELECT u.id, u.handle, COALESCE(a.solved_ac_handle, u.solved_ac_handle, u.handle) AS solvedHandle,
      COALESCE(TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(3), u.profile_image_updated_at + INTERVAL ${profileImageCacheDays} DAY), 0) AS freshFor
    FROM user u LEFT JOIN solved_ac_accounts a ON a.user_id = u.id
    WHERE u.handle = ? AND u.ignored = 0 LIMIT 1
  `, [handle]);
  const [member] = rows;
  if (!member) return { bytes: null, maxAge: missingImageCacheSeconds };

  const key = `avatars/${member.id}.webp`;
  const freshFor = Number(member.freshFor);
  const maxAge = Math.min(freshFor, browserImageCacheSeconds);
  let storedSource: URL | null = null;
  if (freshFor > 0) {
    const cached = await cachedImage(key, original, maxAge);
    if (original || cached.bytes) return cached;
    storedSource = await readOriginalUrl(key);
    if (!storedSource) return cached;
  }

  const existing = pending.get(member.id);
  if (existing) {
    await existing;
    return cachedImage(key, original, 60);
  }
  if (pending.size >= 12) return cachedImage(key, original, 30);

  const signal = AbortSignal.timeout(30_000);
  const refresh = refreshTail.then(() => storedSource
    ? cacheThumbnail(key, storedSource, maxAge, signal)
    : refreshImage(member, key, original, signal));
  refreshTail = refresh.then(() => undefined, () => undefined);
  const result = refresh.catch(async (error: unknown) => {
    if (!(error instanceof BackendHttpError && error.status === 503) && !signal.aborted)
      console.warn('Profile image refresh failed', { userId: member.id, kind: error instanceof Error ? error.name : 'unknown' });
    return cachedImage(key, original, 60);
  }).finally(() => pending.delete(member.id));
  pending.set(member.id, result);
  return result;
}
