import 'server-only';
import { z } from 'zod';
import { BackendHttpError, fetchBackend } from '@/server/backend';
import {
  findMemberProfileImage,
  listFreshProfileImageRows,
  saveMemberProfileImage,
  type MemberProfileImageRecord,
} from './repository';
import { trustedProfileImageUrl, trustedProfileImageUrlOrNull } from './validation';

const browserImageCacheSeconds = 24 * 60 * 60;
const missingImageCacheSeconds = 300;
const profileImageMapTtlMs = 30_000;
const profileImageResponse = z.object({ url: z.string().nullable() });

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

// solved.ac 이미지 CDN은 서버 측 직접 다운로드를 Cloudflare 403 챌린지로 차단하므로,
// 서버는 검증된 URL만 DB에 5일 주기로 캐싱하고 브라우저가 직접 이미지를 로드하도록 전달한다.
export async function loadFreshProfileImageMap(): Promise<ProfileImageMap> {
  const now = Date.now();
  if (mapCache && now < mapCacheExpiresAt) return mapCache;
  try {
    const rows = await listFreshProfileImageRows();
    const next: Record<string, string | null> = {};
    for (const row of rows) {
      next[row.handle] = trustedProfileImageUrlOrNull(row.profileImageUrl);
    }
    mapCache = next;
    mapCacheExpiresAt = now + profileImageMapTtlMs;
    return next;
  } catch {
    return mapCache ?? {};
  }
}

async function refreshImage(member: MemberProfileImageRecord, signal: AbortSignal): Promise<ProfileImage> {
  signal.throwIfAborted();
  const query = new URLSearchParams({ solvedHandle: member.solvedHandle });
  const path = `/internal/profile-image/${encodeURIComponent(member.handle)}?${query}`;
  const response = await fetchBackend(path, { signal });
  if (!response.ok) throw new BackendHttpError(response.status);
  const { url } = profileImageResponse.parse(await response.json());
  const source = url === null ? null : trustedProfileImageUrl(url);
  await saveMemberProfileImage(member.id, member.handle, source);
  invalidateProfileImageMapCache();
  return {
    originalUrl: source,
    maxAge: source ? browserImageCacheSeconds : missingImageCacheSeconds,
  };
}

export async function loadProfileImage(handle: string): Promise<ProfileImage> {
  const member = await findMemberProfileImage(handle);
  if (!member) return { originalUrl: null, maxAge: missingImageCacheSeconds };

  const staleUrl = trustedProfileImageUrlOrNull(member.profileImageUrl);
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
