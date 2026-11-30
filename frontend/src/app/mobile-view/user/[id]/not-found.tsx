import Link from "next/link";
import styles from "@/mobile/mobile.module.css";

export default function MobileUserNotFound() {
  return <>
    <header className={styles.pageHeading}><h1>사용자를 찾을 수 없어요.</h1></header>
    <Link href="/ranking" className={styles.textAction}>랭킹으로 돌아가기</Link>
  </>;
}
