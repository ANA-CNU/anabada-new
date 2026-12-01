import { UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { getSession } from "@/server/auth/session";
import { MobileFooter } from "./footer";
import styles from "./mobile.module.css";
import { MobileTabBar } from "./tab-bar";

export async function MobileShell({ children }: { readonly children: ReactNode }) {
  const session = await getSession();

  return (
    <div className={styles.shell} data-mobile-experience>
      <a className={styles.skip} href="#mobile-content">본문 바로가기</a>
      <header className={styles.topBar}>
        <Link href="/" prefetch={false} className={styles.brand} aria-label="BADA 홈">
          <Image src="/images/bada-logo.webp" width={224} height={61} alt="" unoptimized />
        </Link>
        <Link href={session ? "/settings" : "/login"} className={styles.accountAction}>
          <UserRound aria-hidden="true" size={15} />
          <span>{session ? "내 계정" : "로그인"}</span>
        </Link>
      </header>
      <main id="mobile-content" className={styles.content} tabIndex={-1}>{children}</main>
      <MobileFooter />
      <MobileTabBar />
    </div>
  );
}
