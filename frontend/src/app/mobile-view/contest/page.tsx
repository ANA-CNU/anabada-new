import { ArrowUpRight, ChevronRight, FileText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { SquircleSurface } from "@/components/ui/squircle";
import { aojOrigin, bojContestArchive, contestSeries, type ContestSeries } from "@/contest/contest-archive";
import { showcasePrints, thinkingPreviews } from "@/contest/contest-showcase";
import shared from "@/mobile/mobile.module.css";
import styles from "@/mobile/contests.module.css";
import { ContestPoster } from "@/mobile/contest-poster";

export const metadata: Metadata = { title: "대회" };

const posters = {
  "sw-it": showcasePrints.swItPoster,
  anagetdon: showcasePrints.anagetdonPoster,
} as const;

function ThinkingProblemPoster() {
  const problem = thinkingPreviews[0];

  return (
    <SquircleSurface asChild radius="control">
      <a className={styles.thinkingPoster} href={problem.href}>
        <span className={styles.thinkingPosterMeta}>
          <span>{problem.judge} {problem.id}</span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </span>
        <strong>{problem.title}</strong>
        <span className={styles.thinkingPosterArt}>
          <Image
            src={problem.src}
            alt=""
            width={problem.width}
            height={problem.height}
            sizes="(max-width: 560px) 92vw, 550px"
          />
        </span>
      </a>
    </SquircleSurface>
  );
}

function EditionList({ series }: { readonly series: ContestSeries }) {
  return (
    <ul className={styles.editions} aria-label="회차별 문제">
      {series.editions.map((edition) => {
        const displayLabel = edition.year ?? edition.label;
        return (
          <li key={edition.label}>
            <strong>{displayLabel}</strong>
            <div className={styles.editionActions}>
              {edition.links.map(({ href, label, judge }) => (
                <a key={href} href={href} className={styles.editionLink} aria-label={`${series.name} ${displayLabel} ${judge} ${label}`}>
                  <span>{label}<ArrowUpRight size={11} aria-hidden="true" /></span>
                </a>
              ))}
              {edition.editorial && <a href={edition.editorial} className={`${styles.editionLink} ${styles.editorialLink}`} aria-label={`${series.name} ${displayLabel} 해설 PDF`}>
                <span>해설<FileText size={11} aria-hidden="true" /></span>
              </a>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ContestCard({ series }: { readonly series: ContestSeries }) {
  const titleId = `mobile-${series.id}-title`;
  const poster = series.id === "thinking" ? null : posters[series.id];

  return (
    <SquircleSurface asChild radius="surface">
      <section
        id={`contest-series-${series.id}`}
        className={`${styles.card} ${styles.posterCard}`}
        aria-labelledby={titleId}
      >
        {poster ? <ContestPoster {...poster} /> : <ThinkingProblemPoster />}
        <div className={styles.details}>
          <header><h2 id={titleId}>{series.name}</h2><p>{series.description}</p></header>
          <EditionList series={series} />
        </div>
      </section>
    </SquircleSurface>
  );
}

export default function MobileContestPage() {
  return <>
    <header className={shared.pageHeading}>
      <h1>대회</h1>
      <p>ANA 대회의 문제와 공식 해설</p>
    </header>
    <div className={styles.collection}>
      {contestSeries.map((series) => <ContestCard key={series.id} series={series} />)}
    </div>
    <section className={styles.records} aria-labelledby="mobile-contest-records">
      <div className={styles.sectionHeader}><h2 id="mobile-contest-records">대회 기록</h2></div>
      <SquircleSurface asChild radius="control">
        <nav className={`${styles.card} ${styles.recordLinks}`} aria-label="SW-IT Contest 대회 기록">
          <Link href="/contest/2026" className={styles.recordLink}>2026 대회 기록 <ChevronRight size={16} aria-hidden="true" /></Link>
          <Link href="/contest/2025" className={styles.recordLink}>2025 대회 기록 <ChevronRight size={16} aria-hidden="true" /></Link>
        </nav>
      </SquircleSurface>
    </section>
    <div className={styles.externalLinks}>
      <a href={aojOrigin + "/contests"} className={styles.contextLink}><span>AOJ 대회 목록 <ArrowUpRight size={14} aria-hidden="true" /></span></a>
      <a href={bojContestArchive} className={styles.contextLink}><span>백준 대회 목록 <ArrowUpRight size={14} aria-hidden="true" /></span></a>
    </div>
  </>;
}
