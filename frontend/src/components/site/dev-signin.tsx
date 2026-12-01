import Link from "next/link";
import { devLoginOrigin } from "@/server/auth/dev-login";

export function DevSignIn({ requested, className }: {
  readonly requested: boolean;
  readonly className?: string;
}) {
  if (!devLoginOrigin()) return null;

  if (!requested) return <Link className={className} href="/login?dev=1">개발 계정으로 로그인</Link>;

  return (
    <form action="/auth/dev-login" method="post" aria-label="로컬 개발 로그인">
      <button className={className} name="role" value="member">데모 회원으로 로그인</button>{" "}
      <button className={className} name="role" value="admin">데모 관리자로 로그인</button>
    </form>
  );
}
