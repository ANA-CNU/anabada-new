import Image from "next/image";
import { Suspense } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { formatRelativeTime } from "@/home/components/activity/types";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import type { MobileSolve } from "./data";
import { MobileCard } from "./lists";
import { SolveCarousel } from "./solve-carousel";
import { problemTier, problemTitle, solveTime } from "./solve-details";
import styles from "./solves.module.css";
import shared from "./mobile.module.css";
import flames from "./solve-art-flames.module.css";
import luminous from "./solve-art-luminous.module.css";
import metals from "./solve-art-metals.module.css";

const tierArt = {
  bronze: { src: "/images/solve-art/bronze.webp" },
  silver: { src: "/images/solve-art/silver.webp" },
  gold: { className: luminous.art },
  platinum: { src: "/images/solve-art/platinum.webp" },
  diamond: { className: flames.art },
  ruby: { className: flames.art },
  unrated: { src: "/images/solve-art/unrated.webp" },
} satisfies Record<ReturnType<typeof problemTier>["family"], { readonly src: string } | { readonly className: string }>;

export function HomeSolvePanel({ data }: { readonly data: Promise<readonly MobileSolve[] | null> }) {
  return <div className={styles.solvePanel}>
    <Suspense fallback={<SolveSkeleton />}>
      <SolveCards data={data} />
    </Suspense>
  </div>;
}

function SolveSkeleton() {
  return <div data-mobile-loading="solves" className={styles.carousel} role="status">
    <span className="sr-only">최근 풀이를 불러오는 중이에요.</span>
    <div className={styles.track} aria-hidden="true">
      <SquircleSurface className={`${styles.solveCard} ${styles.solveSkeleton}`} radius="surface">
        <div className={styles.cardProblem}>
          <span className={`${shared.skeletonMark} ${styles.tierPlaceholder}`} />
          <span className={`${shared.skeletonMark} ${styles.titlePlaceholder}`} />
        </div>
        <span className={`${shared.skeletonMark} ${styles.numberPlaceholder}`} />
        <div className={styles.cardFooter}>
          <div className={styles.cardMember}>
            <span className={`${shared.skeletonMark} ${styles.avatarPlaceholder}`} />
            <span className={`${shared.skeletonMark} ${styles.memberPlaceholder}`} />
          </div>
          <span className={`${shared.skeletonMark} ${styles.numberPlaceholder}`} />
        </div>
      </SquircleSurface>
    </div>
    <div className={styles.controls} aria-hidden="true">
      <span className={`${shared.skeletonMark} ${styles.memberPlaceholder}`} />
    </div>
  </div>;
}

async function SolveCards({ data }: { readonly data: Promise<readonly MobileSolve[] | null> }) {
  const entries = await data;
  const capturedAt = Date.now();
  if (!entries?.length) {
    return <MobileCard className={styles.solveEmpty}><p className={shared.empty}>{entries ? "최근 풀이가 없어요." : "최근 풀이를 불러오지 못했어요."}</p></MobileCard>;
  }

  return <SolveCarousel key={entries.map((entry) => entry.jungol_name).join(",")} cards={entries.map((entry) => {
    const tier = problemTier(entry.problem_tier);
    const art = tierArt[tier.family];
    const solvedAt = solveTime(entry);
    return {
      id: entry.jungol_name,
      content: <SquircleSurface asChild radius="surface">
        <a className={styles.solveCard} data-tier={tier.family} href={`https://www.acmicpc.net/problem/${entry.problem}`}>
          <span className={`${styles.light} ${"src" in art ? metals.art : art.className}`} data-art-tier={tier.family} aria-hidden="true">
            {"src" in art ? (
              <Image src={art.src} alt="" width={512} height={512} unoptimized draggable={false} />
            ) : <>
              <span data-art-layer="primary" />
              <span data-art-layer="secondary" />
              <span data-art-layer="detail" />
            </>}
          </span>
          <span className={styles.cardProblem}>
            <span className={styles.cardTier}><span>{tier.label}</span>{tier.step && <b>{tier.step}</b>}</span>
            <strong>{problemTitle(entry)}</strong>
          </span>
          <small className={styles.cardNumber}>#{entry.problem}</small>
          <span className={styles.cardFooter}>
            <span className={styles.cardMember}>
              <ProfileAvatar handle={entry.jungol_name} size={32} />
              <span>{entry.display_name}</span>
            </span>
            {solvedAt === null
              ? <span className={styles.cardTime}>시각 미상</span>
              : <time className={styles.cardTime} dateTime={entry.submitted_at}>{formatRelativeTime(entry.submitted_at, capturedAt)}</time>}
          </span>
        </a>
      </SquircleSurface>,
    };
  })} />;
}
