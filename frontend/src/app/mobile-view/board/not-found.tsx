import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import styles from "@/mobile/mobile.module.css";
import blog from "@/mobile/blog.module.css";

export default function MobilePostNotFound() {
  return <>
    <header className={styles.pageHeading}>
      <h1>글을 찾을 수 없어요.</h1>
    </header>
    <Link href="/board" prefetch={false} className={blog.secondary}><ArrowLeft size={16} aria-hidden="true" />블로그로 돌아가기</Link>
  </>;
}
