import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { loadMobileHome } from "@/mobile/data";
import { MobileHomeEvents } from "@/mobile/home-events";
import { mobileNumber, RankList, SectionHeading } from "@/mobile/lists";
import { SolveCards } from "@/mobile/solve-cards";
import styles from "@/mobile/mobile.module.css";

export default async function MobileHomePage() {
  const { ranking, solves, total, capturedAt } = await loadMobileHome();

  return <>
    <SquircleSurface asChild radius="surface">
      <section className={styles.hero} aria-labelledby="mobile-home-title">
        <div className={styles.heroCopy}>
          <h1 id="mobile-home-title">ANABADA.</h1>
          <p>충남대학교 ANA 알고리즘 커뮤니티</p>
        </div>
      </section>
    </SquircleSurface>
    <SquircleSurface asChild radius="surface">
      <Link href="/enter" prefetch={false} className={styles.joinBanner}>
        <span className={styles.joinBannerCopy}>
          <strong>같이 참여해 보세요!</strong>
          <small>{total === null ? "ANA에서 알고리즘을 같이 공부해요" : <>커뮤니티 누적 풀이 <b>{mobileNumber.format(total)}문제</b></>}</small>
        </span>
        <ArrowRight size={21} aria-hidden="true" />
      </Link>
    </SquircleSurface>
    <section className={styles.section} aria-labelledby="mobile-home-ranking">
      <SectionHeading id="mobile-home-ranking" title="이번 달 랭킹" action={{ href: "/ranking", label: "전체 보기" }} />
      <RankList entries={ranking} />
    </section>
    <section className={styles.section} aria-labelledby="mobile-home-solves">
      <SectionHeading id="mobile-home-solves" title="최근 풀이" action={{ href: "/activity", label: "최근 푼 문제 전체 보기" }} />
      <SolveCards entries={solves} capturedAt={capturedAt} />
    </section>
    <Suspense fallback={<p className={`${styles.section} ${styles.empty}`} role="status">이벤트를 불러오는 중이에요.</p>}>
      <MobileHomeEvents />
    </Suspense>
  </>;
}
