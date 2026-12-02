import { ArrowUpRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { SquircleSurface } from "@/components/ui/squircle";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import type { HardestSolve, RecentSolve } from "@/home/server-data";
import { DesktopSolveDisplay } from "./desktop-spotlight";
import { formatRelativeSolveTime, problemTier, problemTitle, solveTime } from "./solve-details";
import styles from "./recent-solves.module.css";
import art from "./spotlight-art.module.css";
import planet from "./preview-planet.module.css";

export const desktopPreviewCount = 8;

const problemHref = (problem: number) => `https://www.acmicpc.net/problem/${problem}`;
const solveDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric",
});

function TierLabel({ tier }: { readonly tier: ReturnType<typeof problemTier> }) {
  return <span className={styles.tier}>{tier.label}{tier.step && ` ${tier.step}`}</span>;
}

function SolveMetadata({ entry, capturedAt, compact = false }: {
  readonly entry: RecentSolve;
  readonly capturedAt: number;
  readonly compact?: boolean;
}) {
  const timestamp = solveTime(entry);
  return <>
    <span className={styles.member}>
      <ProfileAvatar handle={entry.jungol_name} size={compact ? 22 : 40} />
      <span>{entry.display_name}</span>
    </span>
    {timestamp === null
      ? <span className={styles.timestamp}>시각 미상</span>
      : <time className={styles.timestamp} dateTime={entry.submitted_at}>{formatRelativeSolveTime(timestamp, capturedAt)}</time>}
  </>;
}

function FeaturedSolve({ hardest, capturedAt }: {
  readonly hardest: HardestSolve;
  readonly capturedAt: number;
}) {
  const { day, solve } = hardest;
  const tier = problemTier(solve.problem_tier);
  const dateLabel = day === "earlier" ? solveDate.format(new Date(solve.submitted_at)) : day === "today" ? "오늘" : "어제";
  return <SquircleSurface asChild radius="surface">
    <a className={styles.card} data-tier={tier.family} href={problemHref(solve.problem)}>
      <span className={art.scene} aria-hidden="true">
        <span className={art.atmosphere} />
        <span className={art.eclipse}>
          <span className={art.corona} />
          <span className={art.disc} />
        </span>
        <span className={art.terrain} />
        <span className={art.trace} />
      </span>
      <span className={styles.featureIntro}>
        <span className={styles.timestamp}>{dateLabel}의 가장 어려운 문제</span>
        <TierLabel tier={tier} />
      </span>
      <span className={styles.number}>#{solve.problem}</span>
      <strong className={styles.title}>{problemTitle(solve)}</strong>
      <span className={styles.metadata}><SolveMetadata entry={solve} capturedAt={capturedAt} /></span>
    </a>
  </SquircleSurface>;
}

function SolvePreview({ entry, capturedAt }: { readonly entry: RecentSolve; readonly capturedAt: number }) {
  const tier = problemTier(entry.problem_tier);
  return <a className={styles.preview} data-tier={tier.family} href={problemHref(entry.problem)}>
    <span className={planet.space} aria-hidden="true">
      <span className={planet.haze} />
      <span className={planet.stars} />
      <span className={planet.system}><span className={planet.sphere} /></span>
      <span className={planet.moon} />
      <span className={planet.dust} />
    </span>
    <strong className={styles.previewTitle}>{problemTitle(entry)}</strong>
    <span className={styles.previewMeta}>
      <TierLabel tier={tier} />
      <SolveMetadata entry={entry} capturedAt={capturedAt} compact />
    </span>
  </a>;
}

export function DesktopRecentSolves({ hardest, entries, capturedAt }: {
  readonly hardest: HardestSolve | null | undefined;
  readonly entries: readonly RecentSolve[] | null;
  readonly capturedAt: number;
}) {
  const recent = entries?.filter((entry) => entry.problem !== hardest?.solve.problem).slice(0, desktopPreviewCount) ?? [];
  return <section className={styles.section} aria-labelledby="desktop-recent-solves">
    <header className={styles.copy}>
      <h2 id="desktop-recent-solves">최근 풀이</h2>
      {hardest && <a className={styles.challenge} href={problemHref(hardest.solve.problem)}>
        도전해 보세요! <ArrowUpRight size={32} aria-hidden="true" />
      </a>}
      <div className={styles.actions}>
        <Link className="site-button site-button-primary" href="/activity">
          전체 보기 <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </header>
    <DesktopSolveDisplay
      featured={hardest ? <FeaturedSolve hardest={hardest} capturedAt={capturedAt} />
        : <p className={styles.empty}>{hardest === null ? "아직 기록된 풀이가 없습니다." : "가장 어려운 문제를 불러오지 못했습니다."}</p>}
      previews={recent.map((entry) => <SolvePreview key={`${entry.jungol_name}:${entry.problem}:${entry.submitted_at}`} entry={entry} capturedAt={capturedAt} />)}
    />
  </section>;
}
