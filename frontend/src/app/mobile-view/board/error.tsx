"use client";

import { ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";
import styles from "@/mobile/mobile.module.css";
import blog from "@/mobile/blog.module.css";

export default function MobileBoardError({ reset }: { readonly reset: () => void }) {
  return <section className={blog.error}>
    <header className={styles.pageHeading}>
      <h1>글을 불러오지 못했어요.</h1>
      <p>잠시 후 다시 시도해 주세요. 작성 중인 내용이 있다면 먼저 복사해 두세요.</p>
    </header>
    <div className={blog.actions}>
      <button type="button" className={blog.primary} onClick={reset}>다시 불러오기<RotateCw size={16} aria-hidden="true" /></button>
      <Link href="/" className={styles.textAction}><ArrowLeft size={15} aria-hidden="true" />홈으로</Link>
    </div>
  </section>;
}
