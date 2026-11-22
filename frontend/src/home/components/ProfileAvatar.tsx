'use client';

import Image from 'next/image';
import { useState } from 'react';

export function ProfileAvatar({ handle, size }: { readonly handle: string; readonly size: number }) {
  const path = `/profile-image/${encodeURIComponent(handle)}`;
  const [failedSource, setFailedSource] = useState<string>();
  return (
    <Image
      src={failedSource === path ? path : `${path}?source=original`}
      alt=""
      width={size}
      height={size}
      className="aspect-square shrink-0 rounded-full bg-white/5 object-cover"
      unoptimized
      onError={() => setFailedSource(path)}
    />
  );
}
