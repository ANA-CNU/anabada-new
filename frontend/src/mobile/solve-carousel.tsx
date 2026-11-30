"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./solves.module.css";

const rotationDelay = 5_000;
const settleDelay = 140;
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function centerOffset(track: HTMLOListElement, index: number) {
  const slide = track.children.item(index);
  if (!(slide instanceof HTMLElement)) return track.scrollLeft;
  return slide.offsetLeft + (slide.offsetWidth - track.clientWidth) / 2;
}

function nearestSlide(track: HTMLOListElement) {
  const stride = centerOffset(track, 1) - centerOffset(track, 0);
  return Math.max(0, Math.min(track.children.length - 1, Math.round(track.scrollLeft / stride)));
}

export function SolveCarousel({ cards }: {
  readonly cards: readonly { readonly id: string; readonly content: ReactNode }[];
}) {
  const trackRef = useRef<HTMLOListElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastManual = useRef(-Infinity);
  const touching = useRef(false);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [rotationRequested, setRotationRequested] = useState(true);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const trackId = useId();
  const count = cards.length;
  const looping = count > 1;
  const rotating = looping && rotationRequested && !reducedMotion && !hovered && visible;

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !looping) return;
    track.dataset.loopReady = "true";
    track.scrollLeft = centerOffset(track, 1);
    return () => {
      clearTimeout(settleTimer.current);
      settleTimer.current = undefined;
    };
  }, [looping]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !looping) return;
    const observer = new IntersectionObserver(([entry]) => setVisible((entry?.intersectionRatio ?? 0) >= 0.6), { threshold: 0.6 });
    observer.observe(track);
    return () => observer.disconnect();
  }, [looping]);

  useEffect(() => {
    if (!rotating) return;
    const rotation = setInterval(() => {
      const track = trackRef.current;
      if (!track || touching.current || settleTimer.current || document.hidden || performance.now() - lastManual.current < rotationDelay) return;
      track.scrollTo({ left: centerOffset(track, nearestSlide(track) + 1), behavior: "smooth" });
    }, rotationDelay);
    return () => clearInterval(rotation);
  }, [active, rotating]);

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    lastManual.current = performance.now();
    track.scrollTo({ left: centerOffset(track, nearestSlide(track) + direction), behavior: reducedMotion ? "instant" : "smooth" });
  }

  function releaseTouch() {
    touching.current = false;
    lastManual.current = performance.now();
  }

  function settle() {
    const track = trackRef.current;
    if (!track || !looping) return;
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const index = nearestSlide(track);
      const realIndex = index === 0 ? count : index === count + 1 ? 1 : index;
      if (realIndex !== index) track.scrollLeft = centerOffset(track, realIndex);
      setActive(realIndex - 1);
      settleTimer.current = undefined;
    }, settleDelay);
  }

  return (
    <div
      className={styles.carousel}
      data-single={!looping}
      role="group"
      aria-roledescription="캐러셀"
      aria-labelledby="mobile-home-solves"
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) setRotationRequested(false);
      }}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
    >
      <ol
        id={trackId}
        ref={trackRef}
        className={styles.track}
        onScroll={settle}
        onPointerDown={(event) => {
          touching.current = event.pointerType === "touch";
          lastManual.current = performance.now();
        }}
        onPointerUp={releaseTouch}
        onPointerCancel={releaseTouch}
      >
        {looping && <li aria-hidden="true" inert data-loop-copy>{cards.at(-1)?.content}</li>}
        {cards.map(({ id, content }, index) => <li key={id} inert={index !== active} aria-hidden={index !== active || undefined}>{content}</li>)}
        {looping && <li aria-hidden="true" inert data-loop-copy>{cards[0]?.content}</li>}
      </ol>
      {looping && <div className={styles.controls}>
        <button type="button" aria-label="이전 풀이" aria-controls={trackId} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
        <div className={styles.dots} aria-hidden="true">{cards.map(({ id }, index) => <span key={id} data-current={index === active} />)}</div>
        <span className="sr-only" aria-live={rotating ? "off" : "polite"}>{count}개 중 {active + 1}번째 풀이</span>
        <button type="button" aria-label="다음 풀이" aria-controls={trackId} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
        {!reducedMotion && <button className={styles.rotation} type="button" aria-controls={trackId}
          aria-label={rotationRequested ? "자동 넘김 일시정지" : "자동 넘김 재생"}
          onClick={() => setRotationRequested(!rotationRequested)}>
          {rotationRequested ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        </button>}
      </div>}
    </div>
  );
}
