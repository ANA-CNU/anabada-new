import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { loadRecentSolves } from "@/home/server-data";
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

export async function SolveArchive({ searchParams, stream = false }: SolveArchiveProps & { readonly stream?: boolean }) {
  const query = await searchParams;
  const requested = typeof query.page === "string" && /^\d+$/.test(query.page) ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requested * pageSize) && requested > 0 ? requested : 1;
  const data = loadRecentSolves({ page, limit: pageSize }).catch(() => null);

  return <div className={styles.archive}>
    <Link href="/" className={styles.archiveBack} prefetch={false}><ArrowLeft size={15} aria-hidden="true" /> 홈</Link>
    <header className={styles.archiveHeader}>
      <h1>최근 푼 문제</h1>
      <p>ANA 회원들이 최근에 푼 문제들입니다.</p>
    </header>
    {stream ? <div className={styles.archivePanel}>
      <Suspense fallback={<ArchiveSkeleton />}>
        <ArchiveResults data={data} page={page} stream />
      </Suspense>
    </div> : <ArchiveResults data={data} page={page} stream={false} />}
  </div>;
}

function ArchiveSkeleton() {
  return <SquircleSurface className={`${styles.tableSurface} ${styles.archiveSkeleton}`} radius="control">
    <div data-mobile-loading="archive" role="status">
      <span className="sr-only">최근 푼 문제를 불러오는 중이에요.</span>
      <div aria-hidden="true">
        <div className={styles.archivePlaceholderRow}><span>문제</span><span>난이도</span><span>해결자</span><span>시각</span></div>
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className={styles.archivePlaceholderRow}>
            <span className={shared.skeletonMark} />
            <span className={shared.skeletonMark} />
            <span className={shared.skeletonMark} />
            <span className={shared.skeletonMark} />
          </div>
        ))}
      </div>
    </div>
  </SquircleSurface>;
}

async function ArchiveResults({ data, page, stream }: {
  readonly data: Promise<Awaited<ReturnType<typeof loadRecentSolves>> | null>;
  readonly page: number;
  readonly stream: boolean;
}) {
  const result = await data;
  const table = result?.entries.length ? (
    <SolveArchiveTable entries={result.entries} capturedAt={Date.now()} relativeTime={stream} />
  ) : <SquircleSurface className={styles.tableSurface} radius="control">
    <p className={styles.archiveEmpty}>{result ? "이 페이지에 풀이 기록이 없어요." : "최근 풀이를 불러오지 못했어요."}</p>
  </SquircleSurface>;

  return <>
    {stream && result?.entries.length
      ? <div className={shared.streamScroll} tabIndex={0} role="region" aria-label="최근 푼 문제 목록">{table}</div>
      : table}
    {(page > 1 || result?.hasMore) && <nav className={styles.pages} aria-label="최근 풀이 페이지">
      {page > 1 ? <Link href={pageHref(page - 1)} prefetch={false}><ChevronLeft size={16} aria-hidden="true" /> 이전</Link> : <span />}
      <span aria-current="page">{page} 페이지</span>
      {result?.hasMore ? <Link href={pageHref(page + 1)} prefetch={false}>다음 <ChevronRight size={16} aria-hidden="true" /></Link> : <span />}
    </nav>}
  </>;
}
