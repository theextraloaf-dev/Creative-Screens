/* Uploaded photos, in R2 under random names that are never reused. */
import type { R2Bucket } from '@cloudflare/workers-types';
import { MEDIA_FILE } from '../../content/schema.ts';
import { Refusal } from './env.ts';

export const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' } as const;
type Ext = keyof typeof TYPES;

/** What the file really is, from its first bytes; its name and stated type are not trusted. */
export function imageType(b: Uint8Array): Ext | null {
  const at = (i: number, s: string) => [...s].every((ch, k) => b[i + k] === ch.charCodeAt(0));
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'webp';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && at(1, 'PNG\r\n\x1a\n')) return 'png';
  return null;
}

export async function storePhoto(bucket: R2Bucket, body: ArrayBuffer): Promise<string> {
  if (body.byteLength > MAX_BYTES) throw new Refusal(413, 'This photo is too large. Try one under 5 MB.');
  const ext = imageType(new Uint8Array(body, 0, Math.min(16, body.byteLength)));
  if (!ext) throw new Refusal(415, 'This file is not a photo we can use. Try a JPG or PNG.');
  const file = `${crypto.randomUUID()}.${ext}`;
  await bucket.put(file, body, { httpMetadata: { contentType: TYPES[ext] } });
  return `/media/${file}`;
}

export async function sendPhoto(bucket: R2Bucket, file: string): Promise<Response> {
  if (!MEDIA_FILE.test(file)) throw new Refusal(404, 'Photo not found.');
  const photo = await bucket.get(file);
  if (!photo) throw new Refusal(404, 'Photo not found.');
  return new Response(photo.body as unknown as BodyInit, { headers: {
    'content-type': TYPES[file.split('.')[1] as Ext], 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff',
  } });
}
