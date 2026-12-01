import { ChevronRight, Triangle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import type { MobileRankingEntry } from "./data";
import styles from "./mobile.module.css";

export const mobileNumber = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
export const mobileDate = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" });
export const mobileMonth = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long" });

export function MobileCard({ children }: { readonly children: ReactNode }) {
  return <SquircleSurface className={styles.card} radius="control">{children}</SquircleSurface>;
}

export function SectionHeading({ id, title, action }: {
  readonly id: string;
  readonly title: string;
  readonly action?: { readonly href: string; readonly label: string };
}) {
  return (
    <div className={styles.sectionHeading}>
      <h2 id={id}>{title}</h2>
      {action && <Link href={action.href} prefetch={false} className={styles.headingAction}>
        <span>{action.label}</span><ChevronRight size={13} aria-hidden="true" />
      </Link>}
    </div>
  );
}

const trophyImages: Readonly<Partial<Record<number, string>>> = {
  1: "/gold_tropy.png",
  2: "/silver_tropy.png",
  3: "/bronze_tropy.png",
};

export function RankList({ entries, full = false }: {
  readonly entries: readonly MobileRankingEntry[] | null;
  readonly full?: boolean;
}) {
  if (!entries?.length) {
    return <MobileCard><p className={styles.empty}>{entries ? "아직 집계된 순위가 없어요." : "랭킹을 불러오지 못했어요."}</p></MobileCard>;
  }

  return <MobileCard>
    <ol className={styles.rows}>
      {entries.map((entry) => {
        const trophy = trophyImages[entry.rank];
        return (
          <li key={entry.jungol_name}>
            <a href={`https://solved.ac/u/${encodeURIComponent(entry.jungol_name)}`} className={full ? `${styles.rankRow} ${styles.rankRowFull}` : styles.rankRow}>
              <span className={styles.rankNumber}>
                {trophy
                  ? <Image src={trophy} alt={`${entry.rank}위`} width={32} height={32} />
                  : <>{entry.rank}<span className="sr-only">위</span></>}
              </span>
              <ProfileAvatar handle={entry.jungol_name} size={full ? 32 : 28} />
              <span className={styles.rowCopy}>
                <span className={styles.rankIdentity}>
                  <strong>{entry.display_name}<span className="sr-only"> solved.ac 프로필</span></strong>
                  {full && entry.delta !== 0 && <span className={styles.rankDelta} data-up={entry.delta > 0}>
                    <Triangle size={8} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                    <span aria-hidden="true">{mobileNumber.format(Math.abs(entry.delta))}</span>
                    <span className="sr-only">{Math.abs(entry.delta)}계단 {entry.delta > 0 ? "상승" : "하락"}</span>
                  </span>}
                </span>
                {full && <span className={styles.rankCounts}>
                  <span>월간 <b>{mobileNumber.format(entry.monthly_problem)}</b>문제</span>
                  <span>누적 <b>{mobileNumber.format(entry.total_problem)}</b>문제</span>
                </span>}
              </span>
              <span className={styles.score}>{mobileNumber.format(entry.bias)} <small>BIA</small></span>
            </a>
          </li>
        );
      })}
    </ol>
  </MobileCard>;
}
