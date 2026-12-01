import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { DevSignIn } from "@/components/site/dev-signin";
import { loginErrorMessage } from "@/components/site/login-messages";
import { PublicShell } from "@/components/site/public-shell";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: { readonly searchParams: Promise<{ error?: string; dev?: string }> }) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const message = loginErrorMessage(params.error);
  return (
    <PublicShell>
      <main className="site-frame site-signin">
        <section className="site-signin-copy">
          <h1>로그인</h1>
          {message && <p role="alert" className="site-notice">{message}</p>}
          {session ? (
            <>
              <p><strong>{session.displayName}</strong> 님으로 로그인되어 있어요.</p>
              <div className="site-actions">
                <Link className="site-button site-button-primary" href="/board">게시판으로 이동 <ArrowRight aria-hidden="true" size={18} /></Link>
                {session.isAdmin && <Link className="site-text-link" href="/admin">관리자 화면 <ArrowUpRight aria-hidden="true" size={17} /></Link>}
              </div>
            </>
          ) : (
            <>
              <p>백준 ANA 그룹에 가입한 계정이 필요해요.<br />solved.ac에서 인증된 백준 계정으로 로그인하세요.</p>
              <a href="/auth/solved-ac" className="site-button site-button-solved">
                <span>solved.ac로 로그인</span>
                <ArrowRight aria-hidden="true" size={18} />
              </a>
              <DevSignIn requested={params.dev === "1"} className="site-text-link" />
            </>
          )}
          <div className="site-signin-help">
            <Link className="site-text-link" href="/enter">
              <span>처음 방문하셨나요?</span>
              <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
