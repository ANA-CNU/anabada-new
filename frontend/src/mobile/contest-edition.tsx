import { ArrowLeft, ArrowUpRight, ChevronRight, FileText } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { swIt2025Edition, swIt2026Edition } from "@/contest/contest-archive";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "./contests.module.css";

const editions = { "2025": swIt2025Edition, "2026": swIt2026Edition };

export function ContestEditionPage({ year, children }: {
  readonly year: keyof typeof editions;
  readonly children: ReactNode;
}) {
  const edition = editions[year];
  const related = year === "2025" ? "2026" : "2025";

  return <>
    <Link href="/contest" className={styles.contextLink}><span><ArrowLeft size={16} aria-hidden="true" /> 대회</span></Link>
    <header className={styles.editionHeader}>
      <h1><span>{year}</span>{" "}SW-IT Contest</h1>
      <p>충남대학교 팀 프로그래밍 대회</p>
    </header>
    <nav className={styles.resourceActions} aria-label="출제 문제와 해설">
      <a href={edition.links[0].href} className={styles.primaryResource}>{edition.links[0].judge}에서 문제 풀기 <ArrowUpRight size={16} aria-hidden="true" /></a>
      <a href={edition.editorial} className={styles.secondaryResource}><FileText size={16} aria-hidden="true" /> 공식 해설 PDF</a>
    </nav>
    {children}
    <SquircleSurface asChild radius="control">
      <Link href={`/contest/${related}`} className={`${styles.card} ${styles.recordLink} ${styles.relatedLink}`}>
        {related} SW-IT Contest <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </SquircleSurface>
  </>;
}
