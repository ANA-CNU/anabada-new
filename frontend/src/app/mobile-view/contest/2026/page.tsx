import Image from "next/image";
import { SquircleSurface } from "@/components/ui/squircle";
import { showcasePrints, swIt2026Problems, swItPhotos } from "@/contest/contest-showcase";
import { ContestEditionPage } from "@/mobile/contest-edition";
import { ContestPoster } from "@/mobile/contest-poster";
import { MobileCard } from "@/mobile/lists";
import styles from "@/mobile/contests.module.css";

export const metadata = {
  title: "2026 SW-IT Contest",
  description: "2026 SW-IT Contest의 14개 문제와 공식 에디토리얼을 확인하세요.",
};

export default function MobileContest2026Page() {
  return <ContestEditionPage year="2026">
    <section className={styles.section} aria-labelledby="mobile-swit-problems">
      <div className={styles.sectionHeader}><h2 id="mobile-swit-problems">출제 문제</h2><span>{swIt2026Problems.length}문제</span></div>
      <MobileCard>
        <ol className={styles.problemList}>
          {swIt2026Problems.map(([id, title, difficulty]) => <li key={id}>
            <div className={styles.problem}><span>{id}</span><strong>{title}</strong><small>{difficulty}</small></div>
          </li>)}
        </ol>
      </MobileCard>
    </section>
    <section className={styles.section} aria-labelledby="mobile-swit-gallery">
      <div className={styles.sectionHeader}><h2 id="mobile-swit-gallery">대회 현장</h2><span>{swItPhotos.length}장</span></div>
      <ul className={styles.gallery} tabIndex={0} aria-label="대회 사진 가로 스크롤">
        {swItPhotos.map((photo) => <li key={photo.src}>
          <SquircleSurface asChild radius="control">
            <Image {...photo} sizes="(max-width: 560px) 74vw, 400px" />
          </SquircleSurface>
        </li>)}
      </ul>
    </section>
    <section className={styles.section} aria-labelledby="mobile-swit-poster">
      <div className={styles.sectionHeader}><h2 id="mobile-swit-poster">대회 포스터</h2></div>
      <MobileCard><div className={styles.posterArchive}><ContestPoster {...showcasePrints.swItPoster} /><p>포스터를 누르면 크게 볼 수 있어요.</p></div></MobileCard>
    </section>
  </ContestEditionPage>;
}
