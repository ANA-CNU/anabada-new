export const profileImageCacheDays = 5;
export const maxProfileImageUrlLength = 512;

// solved.ac v4 API는 프로필 이미지를 cdn.solved.ac/profile-image/*.webp로 반환한다.
// 기존 static.solved.ac/uploads/profile/ 경로와 함께 두 공식 출처만 허용한다.
function isTrustedSolvedAcProfileUrl(url: URL): boolean {
  if (url.username || url.password) return false;
  if (url.origin === 'https://cdn.solved.ac' && url.pathname.startsWith('/profile-image/')) return true;
  if (url.origin === 'https://static.solved.ac' && url.pathname.startsWith('/uploads/profile/')) return true;
  return false;
}

export function trustedProfileImageUrl(source: string): string {
  if (source.length > maxProfileImageUrlLength) {
    throw new Error('Oversized profile image URL');
  }
  const url = new URL(source);
  if (!isTrustedSolvedAcProfileUrl(url)) {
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
