import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { loadMobileHome } from "@/mobile/data";
import { HeroCode } from "@/home/hero/hero-code";
import hero from "@/mobile/hero.module.css";
import { MobileHomeEvents } from "@/mobile/home-events";
import { mobileNumber, RankingPanel, SectionHeading } from "@/mobile/lists";
import { HomeSolvePanel } from "@/mobile/solve-cards";
import styles from "@/mobile/mobile.module.css";

async function CommunityTotal({ data }: { readonly data: Promise<number | null> }) {
  const total = await data;
  return total === null ? "ANA에서 알고리즘을 같이 공부해요" : <>커뮤니티 누적 풀이 <b>{mobileNumber.format(total)}문제</b></>;
}

export default function MobileHomePage() {
  const { ranking, solves, total } = loadMobileHome();

  return <>
    <section className={hero.masthead} aria-labelledby="mobile-home-title">
      <div className={hero.opening}>
        <SquircleSurface className={hero.cover} radius="surface">
          <div className={hero.copy}>
            <h1 id="mobile-home-title">ANABADA.</h1>
            <p>충남대학교 ANA 알고리즘 커뮤니티</p>
          </div>
        </SquircleSurface>
        <HeroCode variant="mobile" className={hero.codeDrawing} inkClassName={hero.codeInk} />
      </div>
    </section>
    <SquircleSurface asChild radius="surface">
      <Link href="/enter" prefetch={false} className={styles.joinBanner}>
        <span className={styles.joinBannerCopy}>
          <strong>같이 참여해 보세요!</strong>
          <small>
            <Suspense fallback={<>
              커뮤니티 누적 풀이 <span className={`${styles.skeletonMark} ${styles.totalSkeleton}`} aria-hidden="true" />
            </>}>
              <CommunityTotal data={total} />
            </Suspense>
          </small>
        </span>
        <ArrowRight size={21} aria-hidden="true" />
      </Link>
    </SquircleSurface>
    <section className={styles.section} aria-labelledby="mobile-home-ranking">
      <SectionHeading id="mobile-home-ranking" title="이번 달 랭킹" action={{ href: "/ranking", label: "전체 보기" }} />
      <RankingPanel data={ranking} />
    </section>
    <section className={styles.section} aria-labelledby="mobile-home-solves">
      <SectionHeading id="mobile-home-solves" title="최근 풀이" action={{ href: "/activity", label: "최근 푼 문제 전체 보기" }} />
      <HomeSolvePanel data={solves} />
    </section>
    <Suspense fallback={<span hidden data-mobile-events-pending />}>
      <MobileHomeEvents />
    </Suspense>
  </>;
}
