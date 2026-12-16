import Image from 'next/image';

export function ProfileAvatar({ handle, size }: { readonly handle: string; readonly size: number }) {
  const path = `/profile-image/${encodeURIComponent(handle)}`;
  return (
    <Image
      src={path}
      alt=""
      width={size}
      height={size}
      className="aspect-square shrink-0 rounded-full bg-white/5 object-cover"
      unoptimized
    />
  );
}
