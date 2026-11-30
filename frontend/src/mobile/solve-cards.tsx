import { ArrowUpRight, Gem, Sparkles } from "lucide-react";
import { SquircleSurface } from "@/components/ui/squircle";
import { formatRelativeTime } from "@/home/components/activity/types";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import type { MobileSolve } from "./data";
import { MobileCard } from "./lists";
import { SolveCarousel } from "./solve-carousel";
import { problemTier, problemTitle, solveTime } from "./solve-details";
import styles from "./solves.module.css";
import shared from "./mobile.module.css";

export function SolveCards({ entries, capturedAt }: {
  readonly entries: readonly MobileSolve[] | null;
  readonly capturedAt: number;
}) {
  if (!entries?.length) {
    return <MobileCard><p className={shared.empty}>{entries ? "최근 풀이가 없어요." : "최근 풀이를 불러오지 못했어요."}</p></MobileCard>;
  }

  return <SolveCarousel key={entries.map((entry) => entry.jungol_name).join(",")} cards={entries.map((entry) => {
    const tier = problemTier(entry.problem_tier);
    const time = solveTime(entry);
    const Ornament = tier.family === "gold" ? Sparkles : Gem;
    return {
      id: entry.jungol_name,
      content: <SquircleSurface asChild radius="surface">
        <a className={styles.solveCard} data-tier={tier.family} href={`https://www.acmicpc.net/problem/${entry.problem}`}>
          <span className={styles.light} aria-hidden="true"><Ornament strokeWidth={1} /></span>
          <span className={styles.cardTop}>
            <span className={styles.cardTier}><span>{tier.label}</span>{tier.step && <b>{tier.step}</b>}</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </span>
          <span className={styles.cardProblem}>
            {entry.problem_name?.trim() && <small>백준 #{entry.problem}</small>}
            <strong>{problemTitle(entry)}</strong>
          </span>
          <span className={styles.cardFooter}>
            <span className={styles.cardMember}><ProfileAvatar handle={entry.jungol_name} size={24} /><span>{entry.display_name}</span></span>
            {time === null
              ? <span>시각 미상</span>
              : <time dateTime={entry.submitted_at}>{formatRelativeTime(entry.submitted_at, capturedAt)}</time>}
          </span>
        </a>
      </SquircleSurface>,
    };
  })} />;
}
