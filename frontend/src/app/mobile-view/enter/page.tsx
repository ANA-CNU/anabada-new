import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import Image from "next/image";
import {
  participationEmail,
  participationGroupUrl,
  participationPrizes,
  participationRules,
  participationSteps,
} from "@/components/site/participation-guide";
import { SquircleSurface } from "@/components/ui/squircle";
import { MobileCard, SectionHeading } from "@/mobile/lists";
import styles from "@/mobile/mobile.module.css";
import guide from "@/mobile/participation.module.css";

export const metadata = { title: "참여 안내" };

export default function MobileEnterPage() {
  return <>
    <header className={`${styles.pageHeading} ${guide.heading}`}>
      <h1>참여 안내</h1>
      <p>백준에서 풀고, ANA에서 같이 공부해요.</p>
      <a className={guide.joinAction} href={participationGroupUrl}>
        백준 ANA 그룹 <ArrowUpRight aria-hidden="true" size={17} />
      </a>
    </header>

    <section aria-labelledby="mobile-participation-prizes">
      <SectionHeading id="mobile-participation-prizes" title="월간 랭킹 상품" />
      <ul className={guide.prizes}>
        {participationPrizes.map(({ id, ranks, brand, product }) => (
          <li key={id}>
            <SquircleSurface radius="control" className={guide.prize}>
              <div className={guide.prizePhoto}>
                <Image
                  src={`/images/participation/${id}.jpg`}
                  alt=""
                  fill
                  sizes="(max-width: 560px) calc(50vw - 26px), 254px"
                />
              </div>
              <div className={guide.prizeCopy}>
                <span className={guide.prizeRank}>{ranks}</span>
                <h3>{brand}</h3>
                <p>{product}</p>
              </div>
            </SquircleSurface>
          </li>
        ))}
      </ul>
    </section>

    <section className={styles.section} aria-labelledby="mobile-participation-steps">
      <SectionHeading id="mobile-participation-steps" title="가입 순서" />
      <MobileCard>
        <ol className={styles.rows}>
          {participationSteps.map(({ title, description }, index) => (
            <li key={title} className={guide.step}>
              <span className={guide.stepNumber} aria-hidden="true">{index + 1}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </li>
          ))}
        </ol>
      </MobileCard>
    </section>

    <section className={styles.section} aria-labelledby="mobile-participation-rules">
      <SectionHeading id="mobile-participation-rules" title="같이 공부하는 규칙" />
      <MobileCard><p className={guide.rules}>{participationRules}</p></MobileCard>
    </section>

    <section className={styles.section} aria-labelledby="mobile-participation-contact">
      <SectionHeading id="mobile-participation-contact" title="문의" />
      <MobileCard>
        <ul className={styles.rows}>
          <li className={guide.contactRow}>
            <MapPin size={19} aria-hidden="true" />
            <span><strong>ANA 동아리실</strong><small>공과대학 5호관 315호</small></span>
          </li>
          <li><a className={guide.contactRow} href={`mailto:${participationEmail}`}>
            <Mail size={19} aria-hidden="true" />
            <span><strong>카카오톡 그룹방 담당자</strong><small>{participationEmail}</small></span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a></li>
        </ul>
      </MobileCard>
    </section>
  </>;
}
