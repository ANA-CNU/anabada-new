import { createHash } from 'node:crypto';
import { loadProfileImage } from '@/server/profile-images';

const defaultAvatar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#272932"/><g fill="none" stroke="#a6a6ad" stroke-width="1.6" stroke-linecap="round"><circle cx="20" cy="16" r="4"/><path d="M12.5 28c0-4 3.4-6 7.5-6s7.5 2 7.5 6"/></g></svg>`;

export async function GET(request: Request, { params }: { readonly params: Promise<{ readonly handle: string }> }) {
  const { handle } = await params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(handle)) return new Response(null, { status: 404 });

  const query = new URL(request.url).searchParams;
  const original = query.get('source') === 'original';
  try {
    const { bytes, originalUrl, maxAge } = query.has('placeholder')
      ? { bytes: null, originalUrl: undefined, maxAge: 300 }
      : await loadProfileImage(handle, original);
    if (original && originalUrl) {
      return new Response(null, {
        status: 302,
        headers: { Location: originalUrl, 'Cache-Control': `public, max-age=${maxAge}` },
      });
    }
    const headers = new Headers({
      'Cache-Control': `public, max-age=${maxAge}`,
      'Content-Type': bytes ? 'image/webp' : 'image/svg+xml',
      'X-Content-Type-Options': 'nosniff',
    });
    if (!bytes) return new Response(defaultAvatar, { headers });

    const etag = `"${createHash('sha256').update(bytes).digest('base64url')}"`;
    headers.set('ETag', etag);
    const matches = request.headers.get('If-None-Match')?.split(',').some((value) => {
      const tag = value.trim();
      return tag === '*' || tag.replace(/^W\//, '') === etag;
    });
    if (matches) return new Response(null, { status: 304, headers });
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    console.warn('Profile image service unavailable', { kind: error instanceof Error ? error.name : 'unknown' });
    return new Response(defaultAvatar, {
      headers: { 'Cache-Control': 'public, max-age=60', 'Content-Type': 'image/svg+xml', 'X-Content-Type-Options': 'nosniff' },
    });
  }
}
