import { SquircleSurface } from "@/components/ui/squircle";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import type { RecentSolve } from "@/home/server-data";
import { DesktopSolveSpotlight } from "./desktop-spotlight";
import { formatRelativeSolveTime, problemTier, problemTitle, solveTime } from "./solve-details";
import { selectSpotlightSolves } from "./spotlight-selection";
import styles from "./recent-solves.module.css";
import art from "./spotlight-art.module.css";
import planet from "./preview-planet.module.css";

export function DesktopRecentSolves({ entries, capturedAt }: {
  readonly entries: readonly RecentSolve[] | null;
  readonly capturedAt: number;
}) {
  return <DesktopSolveSpotlight
    emptyMessage={entries ? "최근 풀이가 없습니다." : "최근 풀이를 불러오지 못했습니다."}
    cards={selectSpotlightSolves(entries ?? [], capturedAt).map((entry) => {
      const tier = problemTier(entry.problem_tier);
      const href = `https://www.acmicpc.net/problem/${entry.problem}`;
      const title = problemTitle(entry);
      const tierLabel = [tier.label, tier.step].filter(Boolean).join(" ");
      const timestamp = solveTime(entry);
      const time = timestamp === null
        ? <span className={styles.timestamp}>시각 미상</span>
        : <time className={styles.timestamp} dateTime={entry.submitted_at}>{formatRelativeSolveTime(timestamp, capturedAt)}</time>;
      return {
        href,
        title,
        tier: tier.family,
        content: <SquircleSurface asChild radius="surface">
          <a className={styles.card} data-tier={tier.family} href={href}>
            <span className={art.scene} aria-hidden="true">
              <span className={art.atmosphere} />
              <span className={art.eclipse}>
                <span className={art.corona} />
                <span className={art.disc} />
              </span>
              <span className={art.terrain} />
              <span className={art.trace} />
            </span>
            <span className={styles.tier}>{tierLabel}</span>
            <span className={styles.number}>#{entry.problem}</span>
            <strong className={styles.title}>{title}</strong>
            <span className={styles.metadata}>
              <span className={styles.member}>
                <ProfileAvatar handle={entry.jungol_name} size={40} />
                <span>{entry.display_name}</span>
              </span>
              {time}
            </span>
          </a>
        </SquircleSurface>,
        preview: <>
          <span className={planet.space} aria-hidden="true">
            <span className={planet.haze} />
            <span className={planet.stars} />
            <span className={planet.system}><span className={planet.sphere} /></span>
            <span className={planet.moon} />
            <span className={planet.dust} />
          </span>
          <strong className={styles.previewTitle}>{title}</strong>
          <span className={styles.previewMeta}>
            <span className={styles.tier}>{tierLabel}</span>
            <span className={styles.member}>
              <ProfileAvatar handle={entry.jungol_name} size={22} />
              <span>{entry.display_name}</span>
            </span>
            {time}
          </span>
        </>,
      };
    })}
  />;
}
