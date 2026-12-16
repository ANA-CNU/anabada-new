import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { BackendHttpError, fetchBackend } from './backend';
import { db } from './db';

const profileImageCacheDays = 5;
const browserImageCacheSeconds = 24 * 60 * 60;
const missingImageCacheSeconds = 300;
const profileImageMapTtlMs = 30_000;
const maxProfileImageUrlLength = 512;
const profileImageResponse = z.object({ url: z.string().nullable() });

interface Member extends RowDataPacket {
  readonly id: number;
  readonly handle: string;
  readonly solvedHandle: string;
  readonly profileImageUrl: string | null;
  readonly freshFor: number | string;
}

interface FreshProfileRow extends RowDataPacket {
  readonly handle: string;
  readonly profileImageUrl: string | null;
}

export type ProfileImage = {
  readonly originalUrl: string | null;
  readonly maxAge: number;
};

export type ProfileImageMap = Readonly<Record<string, string | null>>;

const pending = new Map<number, Promise<ProfileImage>>();
let refreshTail = Promise.resolve();
let mapCache: ProfileImageMap | null = null;
let mapCacheExpiresAt = 0;

export function invalidateProfileImageMapCache(): void {
  mapCache = null;
  mapCacheExpiresAt = 0;
}

function trustedImageUrl(source: string): string {
  if (source.length > maxProfileImageUrlLength) {
    throw new Error('Oversized profile image URL');
  }
  const url = new URL(source);
  if (url.origin !== 'https://static.solved.ac' || url.username || url.password || !url.pathname.startsWith('/uploads/profile/')) {
    throw new Error('Unexpected profile image origin');
  }
  return url.href;
}

function trustedOrNull(source: string | null): string | null {
  if (!source) return null;
  try {
    return trustedImageUrl(source);
  } catch {
    return null;
  }
}

export async function loadFreshProfileImageMap(): Promise<ProfileImageMap> {
  const now = Date.now();
  if (mapCache && now < mapCacheExpiresAt) return mapCache;
  try {
    const [rows] = await db.execute<FreshProfileRow[]>(`
      SELECT handle, profile_image_url AS profileImageUrl
      FROM user
      WHERE ignored = 0
        AND profile_image_updated_at IS NOT NULL
        AND profile_image_updated_at + INTERVAL ${profileImageCacheDays} DAY > UTC_TIMESTAMP(3)
    `);
    const next: Record<string, string | null> = {};
    for (const row of rows) {
      next[row.handle] = trustedOrNull(row.profileImageUrl);
    }
    mapCache = next;
    mapCacheExpiresAt = now + profileImageMapTtlMs;
    return next;
  } catch {
    return mapCache ?? {};
  }
}

async function refreshImage(member: Member, signal: AbortSignal): Promise<ProfileImage> {
  signal.throwIfAborted();
  const query = new URLSearchParams({ solvedHandle: member.solvedHandle });
  const path = `/internal/profile-image/${encodeURIComponent(member.handle)}?${query}`;
  const response = await fetchBackend(path, { signal });
  if (!response.ok) throw new BackendHttpError(response.status);
  const { url } = profileImageResponse.parse(await response.json());
  const source = url === null ? null : trustedImageUrl(url);
  await db.execute(
    'UPDATE user SET profile_image_url = ?, profile_image_updated_at = UTC_TIMESTAMP(3) WHERE id = ? AND handle = ? AND ignored = 0',
    [source, member.id, member.handle],
  );
  invalidateProfileImageMapCache();
  return {
    originalUrl: source,
    maxAge: source ? browserImageCacheSeconds : missingImageCacheSeconds,
  };
}

export async function loadProfileImage(handle: string): Promise<ProfileImage> {
  const [rows] = await db.execute<Member[]>(`
    SELECT u.id, u.handle,
      COALESCE(a.solved_ac_handle, u.solved_ac_handle, u.handle) AS solvedHandle,
      u.profile_image_url AS profileImageUrl,
      COALESCE(TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(3), u.profile_image_updated_at + INTERVAL ${profileImageCacheDays} DAY), 0) AS freshFor
    FROM user u LEFT JOIN solved_ac_accounts a ON a.user_id = u.id
    WHERE u.handle = ? AND u.ignored = 0 LIMIT 1
  `, [handle]);
  const [member] = rows;
  if (!member) return { originalUrl: null, maxAge: missingImageCacheSeconds };

  const staleUrl = trustedOrNull(member.profileImageUrl);
  const freshFor = Number(member.freshFor);
  if (freshFor > 0) {
    const cap = staleUrl ? browserImageCacheSeconds : missingImageCacheSeconds;
    return { originalUrl: staleUrl, maxAge: Math.min(freshFor, cap) };
  }

  const existing = pending.get(member.id);
  if (existing) return existing;
  if (pending.size >= 12) return { originalUrl: staleUrl, maxAge: 30 };

  const signal = AbortSignal.timeout(30_000);
  const refresh = refreshTail.then(() => refreshImage(member, signal));
  refreshTail = refresh.then(() => undefined, () => undefined);
  const result = refresh.catch((error: unknown) => {
    if (!(error instanceof BackendHttpError && error.status === 503) && !signal.aborted) {
      console.warn('Profile image refresh failed', { userId: member.id, kind: error instanceof Error ? error.name : 'unknown' });
    }
    return { originalUrl: staleUrl, maxAge: 60 };
  }).finally(() => pending.delete(member.id));
  pending.set(member.id, result);
  return result;
}
