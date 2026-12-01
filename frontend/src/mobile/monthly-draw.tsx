import type { MonthlyDrawEntry } from "@/home/components/monthly-draw/data";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import { MobileCard, SectionHeading, mobileNumber } from "./lists";
import styles from "./mobile.module.css";
import draw from "./monthly-draw.module.css";

export function MobileMonthlyDraw({ entries }: { readonly entries: readonly MonthlyDrawEntry[] | null }) {
  return <section className={styles.section} aria-labelledby="mobile-monthly-draw">
    <SectionHeading id="mobile-monthly-draw" title="지난달 추첨 랭킹" />
    <MobileCard>
      {entries?.length ? <div className={draw.results}>
        <div className={draw.columns} aria-hidden="true">
          <span>순위</span>
          <span className={draw.memberLabel}>이름</span>
          <span>문제</span>
          <span>점수</span>
        </div>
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
      </div> : <p className={styles.empty}>
        {entries ? "아직 공개된 추첨 결과가 없어요." : "추첨 결과를 불러오지 못했어요."}
      </p>}
    </MobileCard>
  </section>;
}
