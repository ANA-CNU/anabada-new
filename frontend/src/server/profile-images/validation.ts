export const profileImageCacheDays = 5;
export const maxProfileImageUrlLength = 512;

export function trustedProfileImageUrl(source: string): string {
  if (source.length > maxProfileImageUrlLength) {
    throw new Error('Oversized profile image URL');
  }
  const url = new URL(source);
  if (
    url.origin !== 'https://static.solved.ac'
    || url.username
    || url.password
    || !url.pathname.startsWith('/uploads/profile/')
  ) {
    throw new Error('Unexpected profile image origin');
  }
  return url.href;
}

export function trustedProfileImageUrlOrNull(source: string | null): string | null {
  if (!source) return null;
  try {
    return trustedProfileImageUrl(source);
  } catch {
    return null;
  }
}
