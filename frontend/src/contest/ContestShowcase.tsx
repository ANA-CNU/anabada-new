import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { AnagetdonProblemExhibit } from "./AnagetdonProblemExhibit";
import { ContestEditionList } from "./ContestEditionList";
import { ContestEventPrint } from "./ContestEventPrint";
import { ContestLinkContent } from "./ContestLinkContent";
import { SwItPhotoGallery } from "./SwItPhotoGallery";
import { contestSeries, type ContestSeries } from "./contest-archive";
import { archiveDescriptions, swItPreviews, thinkingPreviews, type ProblemPreview } from "./contest-showcase";
import styles from "./contest-archive.module.css";
import spread from "./contest-showcase.module.css";

function ProblemPrint({ problem, eager = false }: {
  readonly problem: ProblemPreview;
  readonly eager?: boolean;
}) {
  return (
    <a className={spread.problemPrint} href={problem.href} aria-label={`${problem.title} 문제 보기 (${problem.judge})`}>
      <Image
        className={spread.printImage}
        src={problem.src}
        alt=""
        width={problem.width}
        height={problem.height}
        sizes="(max-width: 960px) 100vw, 480px"
        loading={eager ? "eager" : "lazy"}
      />
    </a>
  );
}

function ThinkingSpread({ heading }: { readonly heading: ReactNode }) {
  const [first, ...portraits] = thinkingPreviews;
  return (
    <div className={spread.thinking}>
      <div>
        {heading}
        <ProblemPrint problem={first} eager />
      </div>
      <div className={spread.thinkingPortraits}>
        {portraits.map((problem) => <ProblemPrint key={problem.href} problem={problem} />)}
      </div>
    </div>
  );
}

function SwItSpread({ heading }: { readonly heading: ReactNode }) {
  return (
    <>
      <div className={spread.swItHeader}>
        {heading}
        <Link className="site-text-link" href="/contest/2026">
          <ContestLinkContent>2026 대회 보기</ContestLinkContent>
        </Link>
      </div>
      <div className={spread.swItMedia}>
        <SwItPhotoGallery />
        <ContestEventPrint name="swItPoster" />
      </div>
      <div className={spread.swItPrints}>
        <h3>출제 문제</h3>
        <div className={spread.swItPrintGrid}>
          {swItPreviews.map((problem) => (
            <ProblemPrint key={problem.href} problem={problem} />
          ))}
        </div>
      </div>
    </>
  );
}

function AnagetdonSpread({ heading }: { readonly heading: ReactNode }) {
  return (
    <>
      <div className={spread.anagetdon}>
        <div className={spread.anagetdonPoster}><ContestEventPrint name="anagetdonPoster" /></div>
        <div className={spread.anagetdonStory}>
          {heading}
          <ContestEventPrint name="anagetdonPhoto" />
        </div>
      </div>
      <AnagetdonProblemExhibit />
    </>
  );
}

const showcaseLayouts = {
  thinking: ThinkingSpread,
  "sw-it": SwItSpread,
  anagetdon: AnagetdonSpread,
} satisfies Record<ContestSeries["id"], (props: { readonly heading: ReactNode }) => ReactNode>;

function SeriesArchive({ series }: { readonly series: ContestSeries }) {
  return (
    <div className={spread.seriesArchive}>
      <SquircleSurface className={spread.seriesIntro}>
        <h3>{series.name}</h3>
        <div>
          {archiveDescriptions[series.id].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </SquircleSurface>
      <div className={spread.seriesEditionList}>
        <h3>회차별 문제</h3>
        <ContestEditionList series={series} />
      </div>
    </div>
  );
}

export function ContestShowcase() {
  return contestSeries.map((series) => {
    const isOpening = series.id === "thinking";
    const Heading = isOpening ? "h1" : "h2";
    const ShowcaseLayout = showcaseLayouts[series.id];
    const titleId = `contest-title-${series.id}`;
    const subtitle = series.id === "sw-it" ? "충남대학교의 팀 프로그래밍 대회" : series.description;
    const heading = (
      <header className={spread.featureCopy}>
        <Heading id={titleId}>{series.name}</Heading>
        <p>{subtitle}</p>
      </header>
    );

    return (
      <section
        key={series.id}
        id={`contest-series-${series.id}`}
        aria-labelledby={titleId}
        className={`${styles.showcaseSeries} ${spread.seriesBackdrop}`}
        data-series={series.id}
      >
        <div className="site-frame">
          <ShowcaseLayout heading={heading} />
          <SeriesArchive series={series} />
        </div>
      </section>
    );
  });
}
