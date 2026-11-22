import { PublicShell } from "@/components/site/public-shell";
import { aojOrigin, bojContestArchive } from "@/contest/contest-archive";
import { ContestLinkContent } from "@/contest/ContestLinkContent";
import { ContestShowcase } from "@/contest/ContestShowcase";
import styles from "@/contest/contest-archive.module.css";
import spread from "@/contest/contest-showcase.module.css";

export const metadata = {
  title: "대회",
  description: "생각하는 프로그래밍 대회, SW-IT Contest, ANAGETDON의 문제와 공식 해설을 만나보세요.",
};

export default function ContestRoute() {
  return (
    <PublicShell>
      <main className={spread.showcasePage}>
        <ContestShowcase />
        <div className={`site-frame ${styles.archiveFooter}`}>
          <a className="site-text-link" href={`${aojOrigin}/contests`}><ContestLinkContent>AOJ 대회 목록</ContestLinkContent></a>
          <a className="site-text-link" href={bojContestArchive} target="_blank" rel="noopener noreferrer"><ContestLinkContent>백준 대회 목록</ContestLinkContent></a>
        </div>
      </main>
    </PublicShell>
  );
}
