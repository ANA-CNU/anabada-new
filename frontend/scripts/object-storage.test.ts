import { expect, mock, test } from 'bun:test';
import { Readable } from 'node:stream';
import { S3Error } from 'minio';

mock.module('server-only', () => ({}));
const { createObjectStorage } = await import('../src/server/object-storage');

const baseConfig = {
  MINIO_ENDPOINT: 'minio',
  MINIO_PORT: 9000,
  MINIO_USE_SSL: 'false' as const,
  MINIO_ACCESS_KEY: 'key',
  MINIO_SECRET_KEY: 'secret',
  MINIO_BUCKET: 'anabada-board',
};

function makeS3Error(code: string): S3Error {
  const error = Object.create(S3Error.prototype) as S3Error;
  error.name = 'S3Error';
  error.message = code;
  error.code = code;
  return error;
}

test('reuses singleton client and bucket check across operations', async () => {
  let created = 0;
  let bucketChecks = 0;
  let destroyed = 0;

  const storage = createObjectStorage(
    () => baseConfig,
    () => {
      created += 1;
      return {
        agent: { destroy: () => { destroyed += 1; } },
        client: {
          bucketExists: async () => {
            bucketChecks += 1;
            return true;
          },
          makeBucket: async () => {},
          putObject: async () => ({}),
          getObject: async () => Readable.from([Buffer.from('ok')]),
          removeObject: async () => {},
        },
      };
    },
  );

  await storage.writeObject('avatars/1.webp', Buffer.from('a'), 'image/webp');
  await storage.writeObject('avatars/2.webp', Buffer.from('b'), 'image/webp');
  await storage.readObject('avatars/1.webp');
  await storage.removeObject('avatars/2.webp');

  expect(created).toBe(1);
  expect(bucketChecks).toBe(1);
  expect(destroyed).toBe(0);
});

test('keeps healthy singleton on S3Error such as NoSuchKey', async () => {
  let created = 0;
  let destroyed = 0;

  const storage = createObjectStorage(
    () => baseConfig,
    () => {
      created += 1;
      return {
        agent: { destroy: () => { destroyed += 1; } },
        client: {
          bucketExists: async () => true,
          makeBucket: async () => {},
          putObject: async () => ({}),
          getObject: async () => {
            throw makeS3Error('NoSuchKey');
          },
          removeObject: async () => {},
        },
      };
    },
  );

  await expect(storage.readObject('avatars/missing.webp')).rejects.toThrow('NoSuchKey');
  await expect(storage.readObject('avatars/missing.webp')).rejects.toThrow('NoSuchKey');

  expect(created).toBe(1);
  expect(destroyed).toBe(0);
});

test('destroys stale client, recreates singleton, and retries once on transport error', async () => {
  let created = 0;
  let destroyed = 0;

  const storage = createObjectStorage(
    () => baseConfig,
    () => {
      const generation = ++created;
      return {
        agent: { destroy: () => { destroyed += 1; } },
        client: {
          bucketExists: async () => true,
          makeBucket: async () => {},
          putObject: async () => ({}),
          getObject: async () => {
            if (generation === 1) throw new Error('ECONNRESET');
            return Readable.from([Buffer.from('recovered')]);
          },
          removeObject: async () => {},
        },
      };
    },
  );

  const stream = await storage.readObject('avatars/1.webp');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));

  expect(Buffer.concat(chunks).toString('utf8')).toBe('recovered');
  expect(created).toBe(2);
  expect(destroyed).toBe(1);
});

test('resets singleton when an active read stream emits a transport error', async () => {
  let created = 0;
  let destroyed = 0;
  const firstStream = new Readable({ read() {} });

  const storage = createObjectStorage(
    () => baseConfig,
    () => {
      const generation = ++created;
      return {
        agent: { destroy: () => { destroyed += 1; } },
        client: {
          bucketExists: async () => true,
          makeBucket: async () => {},
          putObject: async () => ({}),
          getObject: async () => (generation === 1 ? firstStream : Readable.from([Buffer.from('fresh')])),
          removeObject: async () => {},
        },
      };
    },
  );

  const stream1 = await storage.readObject('avatars/1.webp');
  stream1.on('error', () => {});
  firstStream.emit('error', new Error('socket hang up'));

  const stream2 = await storage.readObject('avatars/1.webp');
  expect(stream2).toBeDefined();
  expect(created).toBe(2);
  expect(destroyed).toBe(1);
});
