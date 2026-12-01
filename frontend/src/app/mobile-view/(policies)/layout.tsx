import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "@/mobile/account.module.css";

export default function MobilePoliciesLayout({ children }: { readonly children: ReactNode }) {
  return <>
    <SquircleSurface asChild radius="compact">
      <Link href="/" className={styles.backLink}><ArrowLeft size={16} aria-hidden="true" /> 홈</Link>
    </SquircleSurface>
    <article className={styles.policy}>{children}</article>
  </>;
}
