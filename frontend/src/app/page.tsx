import { ArrowUpRight, FileText } from "lucide-react";
import Link from "next/link";
import { SquircleSurface } from "@/components/ui/squircle";
import { PublicShell } from "@/components/site/public-shell";
import { ContestArchiveCards } from "@/contest/ContestArchiveCards";
import { ContestLinkContent } from "@/contest/ContestLinkContent";
import ActivitySection from "@/home/components/ActivitySection";
import EventSection from "@/home/components/EventSection";
import UnifiedRankList from "@/home/components/UnifiedRankList";
import { HeroCode } from "@/home/hero/hero-code";
import { DesktopRecentSolves, desktopPreviewCount } from "@/home/recent-solves/desktop-section";
import { loadDashboard, loadHardestSolve, loadHomeEventList, loadMonthlyDraw, loadRecentSolves, loadTotalProblems } from "@/home/server-data";
import StatsSection from "@/home/stats/StatsSection";
import { listLatestPosts } from "@/server/board/repository";
import { BoardPostCards } from "./board/BoardPostCards";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

async function loadEvents() {
  try {
    const [ongoing, past] = await Promise.all([
      loadHomeEventList("ongoing"),
      loadHomeEventList("past"),
    ]);
    return { ongoing, past, capturedAt: Date.now() };
  } catch {
    return undefined;
  }
}

export default async function HomePage() {
  const [data, hardest, recent, draw, total, events, posts] = await Promise.all([
    loadDashboard(),
    loadHardestSolve().catch(() => undefined),
    loadRecentSolves({ page: 1, limit: desktopPreviewCount + 1 }).then(({ entries }) => entries).catch(() => null),
    loadMonthlyDraw().catch(() => null),
    loadTotalProblems().catch(() => undefined),
    loadEvents(),
    listLatestPosts(3).catch(() => null),
  ]);

  return (
    <PublicShell>
      <main className={styles.main}>
        <div className={styles.opening}>
          <SquircleSurface asChild radius="hero">
            <section className={styles.cover} aria-labelledby="home-title">
              <HeroCode variant="desktop" className={styles.coverArt} inkClassName={styles.coverArtInk} />
              <div className={styles.coverTitle}>
                <h1 id="home-title">ANABADA.</h1>
                <p>충남대학교 ANA 알고리즘 커뮤니티</p>
              </div>
            </section>
          </SquircleSurface>
          <section className={styles.ranking} aria-label="월간 랭킹">
            <UnifiedRankList ranking={data.initialRanking} initialUpdateTime={data.initialUpdateTime} />
          </section>
        </div>

        <DesktopRecentSolves hardest={hardest} entries={recent} capturedAt={Date.now()} />

        <section className={styles.section} aria-labelledby="contests-title">
          <header className={styles.sectionHeading}>
            <h2 id="contests-title">대회</h2>
            <Link className="site-text-link" href="/contest"><ContestLinkContent>대회 모두 보기</ContestLinkContent></Link>
          </header>
          <ContestArchiveCards />
        </section>

        <div className={styles.legacySection}><ActivitySection initialActivity={data.initialActivity} draw={draw} /></div>
        <div className={styles.legacySection}><StatsSection initialTotal={total} /></div>
        <div className={styles.legacySection}><EventSection initialEvents={events} /></div>

        <section className={styles.section} aria-labelledby="posts-title">
          <header className={styles.sectionHeading}>
            <h2 id="posts-title">최신 글</h2>
            <Link className="site-text-link" href="/board">블로그 모두 보기 <ArrowUpRight aria-hidden="true" size={17} /></Link>
          </header>
          {posts?.length ? <BoardPostCards posts={posts} variant="home" /> : (
            <div className={styles.empty}>
              {posts && <FileText aria-hidden="true" size={28} strokeWidth={1.5} />}
              <p>{posts ? "아직 게시글이 없습니다." : "게시글을 불러오지 못했습니다."}</p>
              {posts && <Link className="site-button site-button-primary" href="/board/new">첫 글을 작성해 보세요!</Link>}
            </div>
          )}
        </section>
      </main>
    </PublicShell>
  );
}
