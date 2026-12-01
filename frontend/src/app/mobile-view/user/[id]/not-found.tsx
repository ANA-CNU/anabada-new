import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "@/mobile/account.module.css";
import mobile from "@/mobile/mobile.module.css";

export default function MobileUserNotFound() {
  return <>
    <header className={mobile.pageHeading}><h1>사용자를 찾을 수 없어요.</h1></header>
    <SquircleSurface asChild radius="compact">
      <Link href="/ranking" className={styles.backLink}><ArrowLeft size={16} aria-hidden="true" /> 랭킹으로 돌아가기</Link>
    </SquircleSurface>
  </>;
}
