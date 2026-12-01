import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { DevSignIn } from "@/components/site/dev-signin";
import { loginErrorMessage } from "@/components/site/login-messages";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "@/mobile/account.module.css";
import mobile from "@/mobile/mobile.module.css";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "로그인" };

export default async function MobileLoginPage({ searchParams }: {
  readonly searchParams: Promise<{ readonly error?: string; dev?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const message = loginErrorMessage(params.error);

  return <div className={styles.page}>
    <header className={mobile.pageHeading}>
      <h1>로그인</h1>
      <p>풀이를 나누고, 내 기록을 관리하세요.</p>
    </header>
    {message && <SquircleSurface asChild radius="control">
      <p className={styles.notice} role="alert">{message}</p>
    </SquircleSurface>}
    <SquircleSurface asChild radius="surface">
      <section className={styles.loginCard} aria-label="ANA 계정">
        {session ? <>
          <h2>{session.displayName} 님으로<br />로그인했어요</h2>
          <SquircleSurface asChild radius="control">
            <Link href="/settings" className={styles.accountAction}>
              내 계정으로 이동 <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </SquircleSurface>
        </> : <>
          <h2 className={styles.providerName}>solved.ac</h2>
          <p className={styles.requirement}>백준 ANA 그룹에 가입한 계정이 필요해요.<br />solved.ac에 인증한 백준 계정으로 로그인하세요.</p>
          <SquircleSurface asChild radius="control">
            <a href="/auth/solved-ac" className={styles.solvedAction}>
              <span>solved.ac로 로그인</span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          </SquircleSurface>
          <DevSignIn requested={params.dev === "1"} className={styles.shortcut} />
        </>}
      </section>
    </SquircleSurface>
    <SquircleSurface asChild radius="surface">
      <nav className={styles.helpLinks} aria-label="로그인 도움말">
        <Link href="/enter" className={styles.shortcut}><span>ANA 가입 안내</span><ChevronRight size={17} aria-hidden="true" /></Link>
        <Link href="/board" className={styles.shortcut}><span>블로그 둘러보기</span><ChevronRight size={17} aria-hidden="true" /></Link>
      </nav>
    </SquircleSurface>
  </div>;
}
