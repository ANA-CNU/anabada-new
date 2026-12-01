import type { Metadata } from "next";
import { loadMobileMonthlyDraw, loadMobileRanking } from "@/mobile/data";
import { MobileMonthlyDraw } from "@/mobile/monthly-draw";
import { mobileMonth, RankingPanel } from "@/mobile/lists";
import styles from "@/mobile/mobile.module.css";

export const metadata: Metadata = { title: "월간 랭킹" };

export default function MobileRankingPage() {
  const ranking = loadMobileRanking().catch(() => null);
  const draw = loadMobileMonthlyDraw().catch(() => null);

  return <>
    <header className={styles.pageHeading}>
      <p className={styles.pageEyebrow}>{mobileMonth.format(Date.now())}</p>
      <h1>월간 랭킹</h1>
      <p>이번 달 ANA 부원의 BIA 점수와 풀이 기록</p>
    </header>
    <RankingPanel data={ranking} full />
    <MobileMonthlyDraw data={draw} />
  </>;
}
