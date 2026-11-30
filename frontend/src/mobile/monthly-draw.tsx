import type { MonthlyDrawEntry } from "@/home/components/monthly-draw/data";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import { MobileCard, SectionHeading, mobileNumber } from "./lists";
import styles from "./mobile.module.css";
import draw from "./monthly-draw.module.css";

export function MobileMonthlyDraw({ entries }: { readonly entries: readonly MonthlyDrawEntry[] | null }) {
  return <section className={styles.section} aria-labelledby="mobile-monthly-draw">
    <SectionHeading id="mobile-monthly-draw" title="지난달 추첨 랭킹" />
    <MobileCard>
      {entries?.length ? <ol className={styles.rows}>
        {entries.map(({ rank, handle, displayName, solved, score }) => (
          <li key={rank}>
            <a href={`https://solved.ac/u/${encodeURIComponent(handle)}`} className={draw.row}>
              <strong className={draw.rank} data-rank={rank}>{rank}위</strong>
              <ProfileAvatar handle={handle} size={28} />
              <span className={draw.identity}>
                <strong>{displayName}</strong>
                <small>{mobileNumber.format(solved)}문제</small>
              </span>
              <span className={draw.score}>{mobileNumber.format(score)}점</span>
            </a>
          </li>
        ))}
      </ol> : <p className={styles.empty}>
        {entries ? "아직 공개된 추첨 결과가 없어요." : "추첨 결과를 불러오지 못했어요."}
      </p>}
    </MobileCard>
  </section>;
}
