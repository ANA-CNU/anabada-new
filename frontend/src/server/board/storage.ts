import 'server-only';
import { buffer, text } from 'node:stream/consumers';
import { readObject, writeObject } from '@/server/object-storage';

export { removeObject } from '@/server/object-storage';

export function writeBody(key: string, body: string): Promise<void> {
  return writeObject(key, Buffer.from(body, 'utf8'), 'text/html; charset=utf-8');
}
export function boardImageKey(id: string): string {
  return `images/${id}.webp`;
}
export function writeImage(id: string, bytes: Buffer): Promise<void> {
  return writeObject(boardImageKey(id), bytes, 'image/webp');
}
export async function readImage(id: string): Promise<Buffer> {
  return buffer(await readObject(boardImageKey(id)));
}
export async function readBody(key: string): Promise<string> {
  return text(await readObject(key));
}
