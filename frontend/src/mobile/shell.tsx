import { UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { ProfileImageProvider } from "@/home/components/ProfileAvatar";
import { getSession } from "@/server/auth/session";
import { loadFreshProfileImageMap } from "@/server/profile-images";
import { MobileFooter } from "./footer";
import styles from "./mobile.module.css";
import { MobileTabBar } from "./tab-bar";
import { MobileTouchSurface } from "./touch-surface";

async function MobileAccountLink() {
  const session = await getSession();
  return <Link href={session ? "/settings" : "/login"} className={styles.accountAction}>
    <UserRound aria-hidden="true" size={15} />
    <span>{session ? "내 계정" : "로그인"}</span>
  </Link>;
}

export async function MobileShell({ children }: { readonly children: ReactNode }) {
  const profileImages = await loadFreshProfileImageMap();

  return (
    <ProfileImageProvider urls={profileImages}>
      <MobileTouchSurface className={styles.shell}>
      <a className={styles.skip} href="#mobile-content">본문 바로가기</a>
      <header className={styles.topBar}>
        <Link href="/" prefetch={false} className={styles.brand} aria-label="BADA 홈">
          <Image src="/images/bada-logo.webp" width={224} height={61} alt="" unoptimized />
        </Link>
        <Suspense fallback={<span className={styles.accountAction} aria-hidden="true">
          <span className={styles.skeletonMark} />
        </span>}>
          <MobileAccountLink />
        </Suspense>
      </header>
      <main id="mobile-content" className={styles.content} tabIndex={-1}>{children}</main>
      <MobileFooter />
      <MobileTabBar />
      </MobileTouchSurface>
    </ProfileImageProvider>
  );
}
