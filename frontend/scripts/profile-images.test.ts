import { beforeEach, expect, mock, test } from 'bun:test';

const sqlCalls: Array<{ sql: string; params?: unknown[] }> = [];
let dbMember: {
  id: number;
  handle: string;
  solvedHandle: string;
  profileImageUrl: string | null;
  freshFor: number;
} | null = null;
let freshRows: Array<{ handle: string; profileImageUrl: string | null }> = [];
let updateCalls: Array<{ url: string | null; id: number; handle: string }> = [];
let backendCalls = 0;
let backendStatus = 200;
let backendUrl: string | null = 'https://cdn.solved.ac/profile-image/71821/e10643f0d3a7d794.webp';

mock.module('server-only', () => ({}));
mock.module('../src/server/db', () => ({
  db: {
    execute: async (sql: string, params?: unknown[]) => {
      sqlCalls.push({ sql, params });
      if (sql.includes('UPDATE user SET profile_image_url')) {
        updateCalls.push({
          url: (params?.[0] as string | null) ?? null,
          id: params?.[1] as number,
          handle: params?.[2] as string,
        });
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('profile_image_updated_at IS NOT NULL')) {
        return [freshRows];
      }
      return [dbMember ? [dbMember] : []];
    },
  },
}));
mock.module('../src/server/backend', () => ({
  BackendHttpError: class BackendHttpError extends Error {
    constructor(readonly status: number) {
      super(`Backend ${status}`);
    }
  },
  fetchBackend: async () => {
    backendCalls += 1;
    if (backendStatus !== 200) return new Response(null, { status: backendStatus });
    return Response.json({ url: backendUrl });
  },
}));

const { invalidateProfileImageMapCache, loadFreshProfileImageMap, loadProfileImage } =
  await import('../src/server/profile-images');

beforeEach(() => {
  sqlCalls.length = 0;
  dbMember = null;
  freshRows = [];
  updateCalls = [];
  backendCalls = 0;
  backendStatus = 200;
  backendUrl = 'https://cdn.solved.ac/profile-image/71821/e10643f0d3a7d794.webp';
  invalidateProfileImageMapCache();
});

test('returns DB profile_image_url directly without calling backend within 5-day TTL', async () => {
  dbMember = {
    id: 7,
    handle: 'alice',
    solvedHandle: 'alice',
    profileImageUrl: 'https://cdn.solved.ac/profile-image/7/avatar.webp',
    freshFor: 4 * 24 * 60 * 60,
  };

  const result = await loadProfileImage('alice');

  expect(result.originalUrl).toBe('https://cdn.solved.ac/profile-image/7/avatar.webp');
  expect(result.maxAge).toBe(24 * 60 * 60);
  expect(sqlCalls[0]?.sql).toContain('INTERVAL 5 DAY');
  expect(backendCalls).toBe(0);
  expect(updateCalls).toHaveLength(0);
});

test('refreshes cdn.solved.ac WebP URL from backend and stores it in DB once 5-day TTL expires', async () => {
  dbMember = {
    id: 8,
    handle: 'bob',
    solvedHandle: 'bob',
    profileImageUrl: 'https://static.solved.ac/uploads/profile/bob-old.png',
    freshFor: 0,
  };
  backendUrl = 'https://cdn.solved.ac/profile-image/71821/e10643f0d3a7d794.webp';

  const result = await loadProfileImage('bob');

  expect(result.originalUrl).toBe('https://cdn.solved.ac/profile-image/71821/e10643f0d3a7d794.webp');
  expect(backendCalls).toBe(1);
  expect(updateCalls).toEqual([
    { url: 'https://cdn.solved.ac/profile-image/71821/e10643f0d3a7d794.webp', id: 8, handle: 'bob' },
  ]);
});

test('falls back to stale profile_image_url without updating DB when backend fails', async () => {
  dbMember = {
    id: 9,
    handle: 'charlie',
    solvedHandle: 'charlie',
    profileImageUrl: 'https://static.solved.ac/uploads/profile/charlie-old.png',
    freshFor: 0,
  };
  backendStatus = 503;

  const result = await loadProfileImage('charlie');

  expect(result.originalUrl).toBe('https://static.solved.ac/uploads/profile/charlie-old.png');
  expect(result.maxAge).toBe(60);
  expect(backendCalls).toBe(1);
  expect(updateCalls).toHaveLength(0);
});

test('loads fresh profile image map accepting both cdn.solved.ac and static.solved.ac while filtering untrusted URLs', async () => {
  freshRows = [
    { handle: 'alice', profileImageUrl: 'https://cdn.solved.ac/profile-image/1/a.webp' },
    { handle: 'dave', profileImageUrl: 'https://static.solved.ac/uploads/profile/dave.png' },
    { handle: 'bob', profileImageUrl: null },
    { handle: 'evil', profileImageUrl: 'https://evil.example/a.png' },
  ];

  const first = await loadFreshProfileImageMap();
  const second = await loadFreshProfileImageMap();

  expect(first).toEqual({
    alice: 'https://cdn.solved.ac/profile-image/1/a.webp',
    dave: 'https://static.solved.ac/uploads/profile/dave.png',
    bob: null,
    evil: null,
  });
  expect(second).toBe(first);
  expect(sqlCalls).toHaveLength(1);
  expect(sqlCalls[0]?.sql).toContain('INTERVAL 5 DAY');
});
