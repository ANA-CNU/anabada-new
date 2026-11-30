import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/mobile/account.module.css";
import mobile from "@/mobile/mobile.module.css";

export default function MobilePoliciesLayout({ children }: { readonly children: ReactNode }) {
  return <>
    <Link href="/" className={mobile.textAction}><ArrowLeft size={16} aria-hidden="true" /> 홈</Link>
    <article className={styles.policy}>{children}</article>
  </>;
}
