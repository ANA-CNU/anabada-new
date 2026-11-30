import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { SquircleSurface } from "@/components/ui/squircle";
import { loadRecentSolves } from "./data";
import { SolveArchiveTable } from "./solve-archive-table";
import shared from "./mobile.module.css";
import styles from "./solves.module.css";

const pageSize = 20;

export type SolveArchiveProps = {
  readonly searchParams: Promise<{ readonly page?: string | readonly string[] }>;
};

function pageHref(page: number) {
  return page === 1 ? "/activity" : `/activity?page=${page}`;
}

export async function SolveArchive({ searchParams }: SolveArchiveProps) {
  const query = await searchParams;
  const requested = typeof query.page === "string" && /^\d+$/.test(query.page) ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requested * pageSize) && requested > 0 ? requested : 1;
  const result = await loadRecentSolves(page, pageSize).catch(() => null);

  return <div className={styles.archive}>
    <Link href="/" className={shared.textAction} prefetch={false}><ArrowLeft size={15} aria-hidden="true" /> 홈</Link>
    <header className={styles.archiveHeader}>
      <h1>최근 푼 문제</h1>
      <p>ANA 회원들이 푼 백준 문제를 최근 순으로 모았어요.</p>
    </header>
    {result?.entries.length ? (
      <SolveArchiveTable entries={result.entries} capturedAt={Date.now()} />
    ) : <SquircleSurface className={styles.tableSurface} radius="control">
      <p className={styles.archiveEmpty}>{result ? "이 페이지에 풀이 기록이 없어요." : "최근 풀이를 불러오지 못했어요."}</p>
    </SquircleSurface>}
    {(page > 1 || result?.hasMore) && <nav className={styles.pages} aria-label="최근 풀이 페이지">
      {page > 1 ? <Link href={pageHref(page - 1)} prefetch={false}><ChevronLeft size={16} aria-hidden="true" /> 이전</Link> : <span />}
      <span aria-current="page">{page} 페이지</span>
      {result?.hasMore ? <Link href={pageHref(page + 1)} prefetch={false}>다음 <ChevronRight size={16} aria-hidden="true" /></Link> : <span />}
    </nav>}
  </div>;
}
