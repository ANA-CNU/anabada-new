import { beforeEach, expect, mock, test } from 'bun:test';
import { Readable } from 'node:stream';
import { S3Error } from 'minio';
import sharp from 'sharp';

const objects = new Map<string, Buffer>();
const sqlQueries: string[] = [];
let dbMember: { id: number; handle: string; solvedHandle: string; freshFor: number } | null = null;
let updateCount = 0;
let backendCalls = 0;
let backendUrl: string | null = 'https://static.solved.ac/uploads/profile/sample.png';
let externalDownloads = 0;
let externalShouldFail = false;

const samplePng = await sharp({
  create: { width: 32, height: 32, channels: 4, background: { r: 80, g: 140, b: 255, alpha: 1 } },
}).png().toBuffer();

function noSuchKey(): S3Error {
  const error = Object.create(S3Error.prototype) as S3Error;
  error.name = 'S3Error';
  error.message = 'NoSuchKey';
  error.code = 'NoSuchKey';
  return error;
}

mock.module('server-only', () => ({}));
mock.module('ky', () => ({
  default: {
    get: async () => {
      externalDownloads += 1;
      if (externalShouldFail) throw new Error('network error');
      return new Response(new Uint8Array(samplePng), {
        status: 200,
        headers: { 'content-length': String(samplePng.length) },
      });
    },
  },
}));
mock.module('../src/server/db', () => ({
  db: {
    execute: async (sql: string) => {
      sqlQueries.push(sql);
      if (sql.includes('UPDATE user SET profile_image_updated_at')) {
        updateCount += 1;
        return [{ affectedRows: 1 }];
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
    return Response.json({ url: backendUrl });
  },
}));
mock.module('../src/server/object-storage', () => ({
  readObject: async (key: string) => {
    const value = objects.get(key);
    if (!value) throw noSuchKey();
    return Readable.from([value]);
  },
  writeObject: async (key: string, bytes: Buffer) => {
    objects.set(key, Buffer.from(bytes));
  },
  removeObject: async (key: string) => {
    objects.delete(key);
  },
}));

const { loadProfileImage } = await import('../src/server/profile-images');

beforeEach(() => {
  objects.clear();
  sqlQueries.length = 0;
  dbMember = null;
  updateCount = 0;
  backendCalls = 0;
  backendUrl = 'https://static.solved.ac/uploads/profile/sample.png';
  externalDownloads = 0;
  externalShouldFail = false;
});

test('serves cached MinIO WebP without hitting backend or external origin within 10-day TTL', async () => {
  const cachedWebp = Buffer.from('cached-webp-bytes');
  objects.set('avatars/7.webp', cachedWebp);
  dbMember = { id: 7, handle: 'alice', solvedHandle: 'alice', freshFor: 8 * 24 * 60 * 60 };

  const result = await loadProfileImage('alice');

  expect(result.bytes?.equals(cachedWebp)).toBe(true);
  expect(result.originalUrl).toBeUndefined();
  expect(sqlQueries[0]).toContain('INTERVAL 10 DAY');
  expect(backendCalls).toBe(0);
  expect(externalDownloads).toBe(0);
  expect(updateCount).toBe(0);
});

test('re-downloads, caches WebP thumbnail, and updates DB timestamp once 10-day TTL expires', async () => {
  dbMember = { id: 8, handle: 'bob', solvedHandle: 'bob', freshFor: 0 };

  const result = await loadProfileImage('bob');

  expect(result.bytes).not.toBeNull();
  const meta = await sharp(result.bytes!).metadata();
  expect(meta.format).toBe('webp');
  expect(meta.width).toBe(128);
  expect(meta.height).toBe(128);
  expect(objects.has('avatars/8.webp')).toBe(true);
  expect(objects.get('avatars/8.webp.url')?.toString('utf8')).toBe('https://static.solved.ac/uploads/profile/sample.png');
  expect(backendCalls).toBe(1);
  expect(externalDownloads).toBe(1);
  expect(updateCount).toBe(1);
});

test('does not update DB freshness timestamp when external avatar download fails', async () => {
  dbMember = { id: 9, handle: 'charlie', solvedHandle: 'charlie', freshFor: 0 };
  externalShouldFail = true;

  const result = await loadProfileImage('charlie');

  expect(result.bytes).toBeNull();
  expect(backendCalls).toBe(1);
  expect(externalDownloads).toBe(1);
  expect(updateCount).toBe(0);
  expect(objects.has('avatars/9.webp')).toBe(false);
});
