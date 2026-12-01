import { ArrowLeft, ArrowUpRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoreReasonText } from "@/components/ScoreReasonText";
import { SquircleSurface } from "@/components/ui/squircle";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import { loadProfile } from "@/home/server-data";
import { calculateAccuracy, getTierName } from "@/lib/utils";
import { MobileCard, SectionHeading, mobileDate, mobileNumber } from "@/mobile/lists";
import styles from "@/mobile/account.module.css";
import mobile from "@/mobile/mobile.module.css";
import { BackendHttpError } from "@/server/backend";

export const metadata = { title: "사용자 프로필" };
const historyLimit = 10;

export default async function MobileUserPage({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const { initialUser: user, initialActivity: activity } = await loadProfile(id, historyLimit).catch((error: unknown) => {
    if (error instanceof BackendHttpError && (error.status === 400 || error.status === 404)) notFound();
    throw error;
  });
  const monthly = activity.monthly;

  return <div className={styles.page}>
    <SquircleSurface asChild radius="compact">
      <Link href="/ranking" className={styles.backLink}><ArrowLeft size={16} aria-hidden="true" /> 랭킹</Link>
    </SquircleSurface>
    <SquircleSurface className={styles.profileCard} radius="surface">
        <div className={styles.identity}>
          <ProfileAvatar handle={user.jungol_name} size={54} />
          <div>
            <h1>{user.korean_name || user.jungol_name}</h1>
            <p>@{user.jungol_name}</p>
            <span className={styles.tier}>{getTierName(user.tier)}</span>
          </div>
        </div>
        <dl className={styles.stats}>
          <div><dt>누적 풀이</dt><dd>{mobileNumber.format(user.corrects)}</dd></div>
          <div><dt>정답률</dt><dd>{calculateAccuracy(user.corrects, user.submissions)}%</dd></div>
        </dl>
        <SquircleSurface asChild radius="compact">
          <a className={styles.profileLink} href={`https://solved.ac/u/${encodeURIComponent(user.jungol_name)}`}>
            solved.ac 프로필 <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </SquircleSurface>
    </SquircleSurface>
    <section className={styles.section} aria-labelledby="mobile-user-month">
      <SectionHeading id="mobile-user-month" title="이번 달" />
      <MobileCard>
        {monthly ? <dl className={styles.monthStats}>
          <div><dt>푼 문제</dt><dd>{mobileNumber.format(monthly.total_solved)}</dd></div>
          <div><dt>획득 점수</dt><dd>{mobileNumber.format(monthly.total_score)}</dd></div>
        </dl> : <p className={mobile.empty}>이번 달 기록을 불러오지 못했어요.</p>}
      </MobileCard>
    </section>
    <section className={styles.section} aria-labelledby="mobile-user-solves">
      <SectionHeading id="mobile-user-solves" title="최근 푼 문제" />
      <MobileCard>
        {activity.problems?.length ? <ul className={mobile.rows}>
          {activity.problems.slice(0, historyLimit).map((problem) => <li key={problem.id}>
            <a className={styles.problemRow} href={`https://www.acmicpc.net/problem/${problem.problem}`}>
              <span className={styles.problemCopy}><strong>{problem.problem_name?.trim() || `${problem.problem}번`}</strong><small>백준 #{problem.problem}</small></span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </li>)}
        </ul> : <p className={mobile.empty}>{activity.problems ? "아직 풀이 기록이 없어요." : "풀이 기록을 불러오지 못했어요."}</p>}
      </MobileCard>
    </section>
    <section className={styles.section} aria-labelledby="mobile-user-activity">
      <SectionHeading id="mobile-user-activity" title="점수와 순위" />
      <MobileCard>
        <details className={styles.history}>
          <summary><span>최근 점수</span><ChevronDown size={17} aria-hidden="true" /></summary>
          {activity.scores?.length ? <ul className={mobile.rows}>
            {activity.scores.slice(0, historyLimit).map((score) => <li key={score.id}>
              <div className={styles.historyRow}>
                <ScoreReasonText>{score.desc || "점수 반영"}</ScoreReasonText>
                <strong>{mobileNumber.format(score.bias)}점</strong>
              </div>
            </li>)}
          </ul> : <p className={mobile.empty}>{activity.scores ? "아직 점수 기록이 없어요." : "점수 기록을 불러오지 못했어요."}</p>}
        </details>
        <details className={styles.history}>
          <summary><span>최근 순위</span><ChevronDown size={17} aria-hidden="true" /></summary>
          {activity.ranks?.length ? <ul className={mobile.rows}>
            {activity.ranks.slice(-historyLimit).reverse().map((rank) => <li key={rank.board_id}>
              <div className={styles.historyRow}>
                <time dateTime={rank.created_at}>{mobileDate.format(new Date(rank.created_at))}</time>
                <strong>{rank.rank}위</strong>
              </div>
            </li>)}
          </ul> : <p className={mobile.empty}>{activity.ranks ? "아직 순위 기록이 없어요." : "순위 기록을 불러오지 못했어요."}</p>}
        </details>
      </MobileCard>
    </section>
  </div>;
}
