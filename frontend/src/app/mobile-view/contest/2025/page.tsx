import { ContestEditionPage } from "@/mobile/contest-edition";
import { MobileCard } from "@/mobile/lists";
import styles from "@/mobile/contests.module.css";

export const metadata = {
  title: "2025 SW-IT Contest",
  description: "2025 SW-IT Contest 당시 대회 안내와 9개 문제의 공식 해설입니다.",
};

const schedule = [
  ["12:00", "특별 특강"],
  ["13:00", "대회 오리엔테이션"],
  ["13:30", "팀 프로그래밍 대회"],
  ["16:30", "문제 해설 및 시상"],
] as const;

export default function MobileContest2025Page() {
  return <ContestEditionPage year="2025">
    <section className={styles.section} aria-labelledby="mobile-swit-schedule">
      <div className={styles.sectionHeader}><h2 id="mobile-swit-schedule">대회 일정</h2></div>
      <MobileCard>
        <div className={styles.scheduleIntro}><strong><time dateTime="2025-09-27">9월 27일 토요일</time></strong><p>충남대학교 · 2025년 대회</p></div>
        <ol className={styles.schedule}>
          {schedule.map(([time, event]) => <li key={time}>
            <time dateTime={time}>{time}</time><strong>{event}</strong>
          </li>)}
        </ol>
      </MobileCard>
    </section>
    <section className={styles.section} aria-labelledby="mobile-swit-teams">
      <div className={styles.sectionHeader}><h2 id="mobile-swit-teams">참가 안내</h2></div>
      <MobileCard><p className={styles.archiveIntro}>충남대학교 및 COSS 컨소시엄 소속 학생들이 1~3인 팀으로 참가해 9개 문제를 풀었습니다.</p></MobileCard>
    </section>
  </ContestEditionPage>;
}
