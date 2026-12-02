"use client";

import { ArrowUpRight, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import type { MobileSolve } from "./data";
import { formatRelativeSolveTime, problemTier, problemTitle, solveTime } from "@/home/recent-solves/solve-details";
import styles from "./solves.module.css";

const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
const clock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function formatSolveTime(entry: MobileSolve, today: string, relativeAt?: number) {
  const time = solveTime(entry);
  if (time === null) return { dateTime: null, full: "시각 미상", short: "미상" };
  const date = day.format(time);
  const hours = clock.format(time);
  const short = date === today ? hours : date.slice(5).replace("-", "/");
  return {
    dateTime: entry.submitted_at,
    full: `${date} ${hours}`,
    short: relativeAt === undefined ? short : formatRelativeSolveTime(time, relativeAt),
  };
}

export function SolveArchiveTable({ entries, capturedAt, relativeTime = false }: {
  readonly entries: readonly MobileSolve[];
  readonly capturedAt: number;
  readonly relativeTime?: boolean;
}) {
  const [liveTime, setLiveTime] = useState(capturedAt);
  const [selected, setSelected] = useState<MobileSolve | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const titleId = `${dialogId}-title`;
  const today = day.format(capturedAt);
  const relativeAt = relativeTime ? Math.max(capturedAt, liveTime) : undefined;

  useEffect(() => {
    if (!relativeTime) return;
    const refresh = () => setLiveTime(Date.now());
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [relativeTime]);

  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
  }, [selected]);

  return <>
    <SquircleSurface className={styles.tableSurface} radius="control">
      <table className={relativeTime ? `${styles.table} ${styles.relativeTimeTable}` : styles.table}>
        <caption className="sr-only">최근 해결한 백준 문제, 난이도, 해결자 및 한국 시간 기준 풀이 시각</caption>
        <colgroup><col className={styles.problemColumn} /><col className={styles.tierColumn} /><col className={styles.memberColumn} /><col className={styles.timeColumn} /></colgroup>
        <thead><tr><th scope="col">문제</th><th scope="col">난이도</th><th scope="col">해결자</th><th scope="col">시각</th></tr></thead>
        <tbody>{entries.map((entry, index) => {
          const tier = problemTier(entry.problem_tier);
          const time = formatSolveTime(entry, today, relativeAt);
          const title = problemTitle(entry);
          return (
            <tr key={`${entry.jungol_name}-${entry.problem}-${index}`} onClick={(event) => {
              event.currentTarget.querySelector("button")?.focus({ preventScroll: true });
              setSelected(entry);
            }}>
              <td>
                <button type="button" className={styles.archiveProblem} aria-label={`${title} 풀이 상세 보기`} aria-haspopup="dialog" aria-controls={dialogId}>
                  <span className={styles.truncate}>{title}</span>
                  <ChevronRight size={13} aria-hidden="true" />
                </button>
              </td>
              <td><span className={`${styles.tableTier} ${styles.compactTier}`} data-tier={tier.family}>
                <span className={styles.truncate}>{tier.label}</span>
                {tier.step && <b>{tier.step}</b>}
              </span></td>
              <td><span className={styles.truncate}>{entry.jungol_name}</span></td>
              <td className={styles.timeCell}>{time.dateTime === null ? time.short : <time dateTime={time.dateTime} title={relativeTime ? `${time.full} KST` : undefined}>
                <span className={styles.timeShort}>{time.short}</span>
                <span className={styles.timeFull}>{time.full}</span>
              </time>}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </SquircleSurface>
    <dialog
      ref={dialog}
      id={dialogId}
      className={styles.detailDialog}
      aria-labelledby={titleId}
      onClose={() => setSelected(null)}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      {selected && <SolveDetail entry={selected} titleId={titleId} today={today} />}
    </dialog>
  </>;
}

function SolveDetail({ entry, titleId, today }: {
  readonly entry: MobileSolve;
  readonly titleId: string;
  readonly today: string;
}) {
  const tier = problemTier(entry.problem_tier);
  const time = formatSolveTime(entry, today);
  return (
    <SquircleSurface className={styles.detailPanel} radius="surface">
      <header className={styles.detailHeader}>
        <div><p>백준 #{entry.problem}</p><h2 id={titleId}>{problemTitle(entry)}</h2></div>
        <form method="dialog"><button type="submit" aria-label="풀이 상세 닫기" autoFocus><X size={20} aria-hidden="true" /></button></form>
      </header>
      <dl className={styles.detailFacts}>
        <div><dt>난이도</dt><dd className={styles.tableTier} data-tier={tier.family}>{tier.label}{tier.step && <> <b>{tier.step}</b></>}</dd></div>
        <div><dt>해결자</dt><dd><a href={`https://solved.ac/u/${encodeURIComponent(entry.jungol_name)}`}>
          {entry.jungol_name}
          <ArrowUpRight size={14} aria-hidden="true" />
        </a></dd></div>
        <div><dt>풀이 시각</dt><dd>{time.dateTime === null ? time.full : <time dateTime={time.dateTime}>{time.full} KST</time>}</dd></div>
      </dl>
      <SquircleSurface asChild radius="control">
        <a className={styles.detailAction} href={`https://www.acmicpc.net/problem/${entry.problem}`}>백준에서 문제 보기 <ArrowUpRight size={16} aria-hidden="true" /></a>
      </SquircleSurface>
    </SquircleSurface>
  );
}
