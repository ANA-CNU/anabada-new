import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/app/settings/ProfileForm";
import formStyles from "@/app/settings/settings.module.css";
import { SquircleSurface } from "@/components/ui/squircle";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import styles from "@/mobile/account.module.css";
import mobile from "@/mobile/mobile.module.css";
import { getProfile } from "@/server/auth/profile";
import { requireSession } from "@/server/auth/session";

export const metadata = { title: "설정" };

export default async function MobileSettingsPage() {
  const session = await requireSession();
  const profile = await getProfile(session.userId);
  if (!profile) redirect("/login");

  return <div className={styles.page}>
    <header className={mobile.pageHeading}><h1>내 계정</h1></header>
    <SquircleSurface className={styles.identityCard} radius="surface">
      <div className={styles.identity}>
        <ProfileAvatar handle={session.handle} size={48} />
        <div><h2>{session.displayName}</h2><p>@{session.handle}</p></div>
      </div>
      <nav aria-label="내 계정 메뉴" className={styles.accountLinks}>
        <Link href={`/user/${session.userId}`} className={styles.shortcut}><span>내 공개 프로필</span><ChevronRight size={17} aria-hidden="true" /></Link>
        <Link href="/board/mine" className={styles.shortcut}><span>내 글</span><ChevronRight size={17} aria-hidden="true" /></Link>
      </nav>
    </SquircleSurface>
    <section className={styles.section} aria-labelledby="mobile-profile-settings">
      <header className={styles.sectionHeading}>
        <h2 id="mobile-profile-settings">프로필 편집</h2>
        <p>이름과 다른 저지의 핸들을 관리해요.</p>
      </header>
      <div className={formStyles.mobileSettings}><ProfileForm profile={profile} /></div>
    </section>
    <form method="post" action="/auth/logout" className={styles.logoutForm}>
      <SquircleSurface asChild radius="compact">
        <button type="submit" className={styles.logoutButton}><LogOut size={16} aria-hidden="true" /> 로그아웃</button>
      </SquircleSurface>
    </form>
  </div>;
}
