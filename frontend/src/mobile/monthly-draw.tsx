import { Suspense } from "react";
import type { MonthlyDrawEntry } from "@/home/components/monthly-draw/data";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import { MobileCard, SectionHeading, mobileNumber } from "./lists";
import styles from "./mobile.module.css";
import draw from "./monthly-draw.module.css";

const resultSlots = 7;

export function MobileMonthlyDraw({ data }: { readonly data: Promise<readonly MonthlyDrawEntry[] | null> }) {
  return <section className={styles.section} aria-labelledby="mobile-monthly-draw">
    <SectionHeading id="mobile-monthly-draw" title="지난달 추첨 랭킹" />
    <MobileCard className={draw.panel}>
      <Suspense fallback={<DrawSkeleton />}>
        <DrawResults data={data} />
      </Suspense>
    </MobileCard>
  </section>;
}

function DrawColumns() {
  return <div className={draw.columns} aria-hidden="true">
    <span>순위</span>
    <span className={draw.memberLabel}>이름</span>
    <span>문제</span>
    <span>점수</span>
  </div>;
}

function DrawSkeleton() {
  return <div data-mobile-loading="draw" role="status">
    <span className="sr-only">추첨 결과를 불러오는 중이에요.</span>
    <div className={draw.results} aria-hidden="true">
      <DrawColumns />
      <ol className={`${styles.rows} ${draw.list}`}>
        {Array.from({ length: resultSlots }, (_, index) => (
          <li key={index}>
            <div className={`${draw.row} ${draw.skeletonRow}`}>
              <span className={styles.skeletonMark} />
              <span className={draw.identity}>
                <span className={`${styles.skeletonMark} ${styles.rankSkeletonAvatar} ${draw.skeletonAvatar}`} />
                <span className={`${styles.skeletonMark} ${styles.rankSkeletonName}`} />
              </span>
              <span className={styles.skeletonMark} />
              <span className={styles.skeletonMark} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  </div>;
}

async function DrawResults({ data }: { readonly data: Promise<readonly MonthlyDrawEntry[] | null> }) {
  const entries = await data;
  if (!entries?.length) {
    return <p className={styles.empty}>
      {entries ? "아직 공개된 추첨 결과가 없어요." : "추첨 결과를 불러오지 못했어요."}
    </p>;
  }

  return <div className={styles.streamScroll} role="region" aria-label="지난달 추첨 순위 목록" tabIndex={0}>
    <div className={draw.results}>
      <DrawColumns />
      <ol className={`${styles.rows} ${draw.list}`}>
        {entries.map(({ rank, handle, displayName, solved, score }) => (
          <li key={rank}>
            <a href={`https://solved.ac/u/${encodeURIComponent(handle)}`} className={draw.row}>
              <strong className={draw.rank} data-rank={rank}>{rank}위</strong>
              <span className={draw.identity}>
                <ProfileAvatar handle={handle} size={28} />
                <strong title={displayName}>{displayName}</strong>
              </span>
              <span className={draw.solved}>
                <span className="sr-only">문제 </span>{mobileNumber.format(solved)}<small>개</small>
              </span>
              <span className={draw.score}>
                <span className="sr-only">점수 </span>{mobileNumber.format(score)}<small>점</small>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  </div>;
}
