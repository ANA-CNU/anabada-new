import { CalendarClock, ChevronDown } from "lucide-react";
import { SquircleSurface } from "@/components/ui/squircle";
import type { HomeEvent } from "@/home/api-schemas";
import { loadHomeEventList } from "@/home/server-data";
import { MobileCard, mobileDate, SectionHeading } from "./lists";
import shared from "./mobile.module.css";
import styles from "./home-events.module.css";

const deadlineFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function problemNumbers(problems: string | null) {
  const numbers = problems?.split(",").map((value) => value.trim()).filter((value) =>
    /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)),
  );
  return [...new Set(numbers)];
}

function ProblemLinks({ numbers }: { readonly numbers: readonly string[] }) {
  const scrollable = numbers.length > 8;
  return <ul
    className={styles.problems}
    data-scroll={scrollable || undefined}
    tabIndex={scrollable ? 0 : undefined}
    aria-label={scrollable ? "백준 문제 번호, 좌우로 스크롤" : "백준 문제 번호"}
  >
    {numbers.map((number) => <li key={number}>
      <a href={`https://www.acmicpc.net/problem/${number}`} aria-label={`백준 ${number}번 문제`}>#{number}</a>
    </li>)}
  </ul>;
}

function OngoingEvent({ event }: { readonly event: HomeEvent }) {
  const problems = problemNumbers(event.problems);
  const deadline = Date.parse(event.endDate);

  return <SquircleSurface asChild radius="surface">
    <article className={styles.ongoing}>
      <header className={styles.ongoingHeader}>
        <SquircleSurface className={styles.icon} radius="compact"><CalendarClock size={19} aria-hidden="true" /></SquircleSurface>
        <div className={styles.eventInfo}>
          <h3>{event.event_title}</h3>
          <p>{Number.isFinite(deadline)
            ? <><time dateTime={event.endDate}>{deadlineFormat.format(deadline)}</time> 마감</>
            : "마감 시각 미정"}</p>
        </div>
        {problems.length > 0 && <span className={styles.eventCount}>{problems.length}문제</span>}
      </header>
      {problems.length > 0
        ? <ProblemLinks numbers={problems} />
        : <p className={styles.noProblems}>등록된 문제가 없어요.</p>}
    </article>
  </SquircleSurface>;
}

function PastEvent({ event }: { readonly event: HomeEvent }) {
  const problems = problemNumbers(event.problems);
  const start = Date.parse(event.startDate);
  const end = Date.parse(event.endDate);
  const period = Number.isFinite(start) && Number.isFinite(end) && start <= end
    ? mobileDate.formatRange(start, end)
    : "기간 미상";

  return <details className={styles.pastEvent} name="mobile-home-past-events">
    <summary>
      <span className={styles.eventInfo}><strong>{event.event_title}</strong><span>{period}</span></span>
      <span className={styles.pastCount}>{problems.length}문제</span>
      <ChevronDown size={16} aria-hidden="true" />
    </summary>
    <div className={styles.pastProblems}>
      {problems.length > 0
        ? <ProblemLinks numbers={problems} />
        : <p className={styles.noProblems}>등록된 문제가 없어요.</p>}
    </div>
  </details>;
}

export async function MobileHomeEvents() {
  const [ongoing, past] = await Promise.allSettled([loadHomeEventList("ongoing"), loadHomeEventList("past")]);

  return <>
    <section className={shared.section} aria-labelledby="mobile-home-events">
      <SectionHeading id="mobile-home-events" title="진행 중인 이벤트" />
      {ongoing.status === "fulfilled" && ongoing.value.length > 0
        ? <ul className={styles.ongoingList}>{ongoing.value.map((event, index) => (
          <li key={`${event.event_title}-${event.startDate}-${index}`}><OngoingEvent event={event} /></li>
        ))}</ul>
        : <MobileCard><p className={styles.message}>{ongoing.status === "fulfilled"
          ? "진행 중인 이벤트가 없어요."
          : "진행 중인 이벤트를 불러오지 못했어요."}</p></MobileCard>}
    </section>
    <section className={shared.section} aria-labelledby="mobile-home-past-events">
      <SectionHeading id="mobile-home-past-events" title="지난 이벤트" />
      <MobileCard>
        {past.status === "fulfilled" && past.value.length > 0
          ? <ul className={shared.rows}>{past.value.map((event, index) => (
            <li key={`${event.event_title}-${event.startDate}-${index}`}><PastEvent event={event} /></li>
          ))}</ul>
          : <p className={styles.message}>{past.status === "fulfilled"
            ? "지난 이벤트가 없어요."
            : "지난 이벤트를 불러오지 못했어요."}</p>}
      </MobileCard>
    </section>
  </>;
}
