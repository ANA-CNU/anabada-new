import 'server-only';
import { Agent as HttpAgent } from 'node:http';
import { Agent as HttpsAgent } from 'node:https';
import type { Readable } from 'node:stream';
import { Client, S3Error } from 'minio';
import { z } from 'zod';

const configSchema = z.object({
  MINIO_ENDPOINT: z.string().min(1),
  MINIO_PORT: z.coerce.number().int().min(1).max(65535).default(9000),
  MINIO_USE_SSL: z.enum(['true', 'false']).default('false'),
  MINIO_ACCESS_KEY: z.string().min(1),
  MINIO_SECRET_KEY: z.string().min(1),
  MINIO_BUCKET: z.string().min(3).default('anabada-board'),
});

type StorageConfig = z.infer<typeof configSchema>;

export interface ObjectStorageClient {
  bucketExists(bucketName: string): Promise<boolean>;
  makeBucket(bucketName: string): Promise<void>;
  putObject(bucketName: string, objectName: string, stream: Buffer, size: number, metaData: Record<string, string>): Promise<unknown>;
  getObject(bucketName: string, objectName: string): Promise<Readable>;
  removeObject(bucketName: string, objectName: string): Promise<void>;
}

interface StorageInstance {
  readonly signature: string;
  readonly client: ObjectStorageClient;
  readonly agent: { destroy(): void };
  readonly bucket: string;
  bucketReady: Promise<void> | null;
}

export function createObjectStorage(
  loadConfig: () => StorageConfig,
  createInstance: (config: StorageConfig) => { client: ObjectStorageClient; agent: { destroy(): void } },
) {
  let current: StorageInstance | null = null;

  function configSignature(config: StorageConfig): string {
    return `${config.MINIO_USE_SSL}://${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}@${config.MINIO_ACCESS_KEY}:${config.MINIO_SECRET_KEY}`;
  }

  function reset(target?: StorageInstance): void {
    if (!current || (target && current !== target)) return;
    const stale = current;
    current = null;
    stale.bucketReady = null;
    stale.agent.destroy();
  }

  function getInstance(): StorageInstance {
    const config = loadConfig();
    const signature = configSignature(config);
    if (current && current.signature === signature) return current;
    if (current) reset(current);
    const { client, agent } = createInstance(config);
    current = { signature, client, agent, bucket: config.MINIO_BUCKET, bucketReady: null };
    return current;
  }

  function isS3Error(error: unknown): error is S3Error {
    return error instanceof S3Error;
  }

  async function ensureBucket(instance: StorageInstance): Promise<void> {
    if (!instance.bucketReady) {
      instance.bucketReady = (async () => {
        if (!(await instance.client.bucketExists(instance.bucket))) {
          try {
            await instance.client.makeBucket(instance.bucket);
          } catch (error) {
            if (!(isS3Error(error) && error.code === 'BucketAlreadyOwnedByYou')) throw error;
          }
        }
      })().catch((error) => {
        instance.bucketReady = null;
        throw error;
      });
    }
    return instance.bucketReady;
  }

  async function withRecovery<T>(operation: (instance: StorageInstance) => Promise<T>): Promise<T> {
    const first = getInstance();
    try {
      return await operation(first);
    } catch (error) {
      if (isS3Error(error)) {
        if (error.code === 'NoSuchBucket') first.bucketReady = null;
        throw error;
      }
      reset(first);
      const retry = getInstance();
      try {
        return await operation(retry);
      } catch (retryError) {
        if (!isS3Error(retryError)) reset(retry);
        throw retryError;
      }
    }
  }

  async function writeObject(key: string, bytes: Buffer, contentType: string): Promise<void> {
    await withRecovery(async (instance) => {
      await ensureBucket(instance);
      await instance.client.putObject(instance.bucket, key, bytes, bytes.length, { 'Content-Type': contentType });
    });
  }

  async function readObject(key: string): Promise<Readable> {
    return withRecovery(async (instance) => {
      const stream = await instance.client.getObject(instance.bucket, key);
      stream.once('error', (error) => {
        if (!isS3Error(error)) reset(instance);
      });
      return stream;
    });
  }

  async function removeObject(key: string): Promise<void> {
    await withRecovery(async (instance) => {
      await instance.client.removeObject(instance.bucket, key);
    });
  }

  return { writeObject, readObject, removeObject, reset };
}

const defaultStorage = createObjectStorage(
  () => configSchema.parse(process.env),
  (config) => {
    const useSSL = config.MINIO_USE_SSL === 'true';
    const agent = useSSL
      ? new HttpsAgent({ keepAlive: true, maxSockets: 32, timeout: 15000 })
      : new HttpAgent({ keepAlive: true, maxSockets: 32, timeout: 15000 });
    const client = new Client({
      endPoint: config.MINIO_ENDPOINT,
      port: config.MINIO_PORT,
      useSSL,
      accessKey: config.MINIO_ACCESS_KEY,
      secretKey: config.MINIO_SECRET_KEY,
      transportAgent: agent,
    });
    return { client, agent };
  },
);

export const { writeObject, readObject, removeObject } = defaultStorage;
