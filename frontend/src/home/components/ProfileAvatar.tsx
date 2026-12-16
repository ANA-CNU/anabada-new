'use client';

import Image from 'next/image';
import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export type ProfileImageMap = Readonly<Record<string, string | null>>;

const defaultAvatarDataUri =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#272932"/><g fill="none" stroke="#a6a6ad" stroke-width="1.6" stroke-linecap="round"><circle cx="20" cy="16" r="4"/><path d="M12.5 28c0-4 3.4-6 7.5-6s7.5 2 7.5 6"/></g></svg>',
  );

const ProfileImageContext = createContext<ProfileImageMap>({});

export function ProfileImageProvider({
  urls,
  children,
}: {
  readonly urls: ProfileImageMap;
  readonly children: ReactNode;
}) {
  return <ProfileImageContext.Provider value={urls}>{children}</ProfileImageContext.Provider>;
}

export function ProfileAvatar({ handle, size }: { readonly handle: string; readonly size: number }) {
  const urls = useContext(ProfileImageContext);
  const [failedSrc, setFailedSrc] = useState<string>();
  const hasCachedEntry = Object.prototype.hasOwnProperty.call(urls, handle);
  const cachedUrl = hasCachedEntry ? urls[handle] : undefined;

  let src: string;
  if (cachedUrl === null) {
    src = defaultAvatarDataUri;
  } else if (typeof cachedUrl === 'string') {
    src = failedSrc === cachedUrl ? defaultAvatarDataUri : cachedUrl;
  } else {
    const refreshPath = `/profile-image/${encodeURIComponent(handle)}`;
    src = failedSrc === refreshPath ? defaultAvatarDataUri : refreshPath;
  }

  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      className="aspect-square shrink-0 rounded-full bg-white/5 object-cover"
      referrerPolicy="no-referrer"
      unoptimized
      onError={() => {
        if (src !== defaultAvatarDataUri) setFailedSrc(src);
      }}
    />
  );
}
