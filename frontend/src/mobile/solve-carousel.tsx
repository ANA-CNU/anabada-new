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

function subscribeToPageVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function centerOffset(track: HTMLOListElement, index: number) {
  const slide = track.children.item(index);
  if (!(slide instanceof HTMLElement)) return track.scrollLeft;
  return slide.offsetLeft + (slide.offsetWidth - track.clientWidth) / 2;
}

function slidePosition(track: HTMLOListElement) {
  const start = centerOffset(track, 0);
  const stride = centerOffset(track, 1) - start;
  return stride > 0 ? (track.scrollLeft - start) / stride : 0;
}

function nearestSlide(track: HTMLOListElement) {
  return Math.max(0, Math.min(track.children.length - 1, Math.round(slidePosition(track))));
}

function updateSlideProminence(track: HTMLOListElement) {
  const position = slidePosition(track);
  for (const [index, slide] of Array.from(track.children).entries()) {
    if (slide instanceof HTMLElement) {
      const prominence = Math.max(0, 1 - Math.abs(index - position));
      slide.style.setProperty("--slide-prominence", String(prominence));
    }
  }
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
  const pageVisible = useSyncExternalStore(subscribeToPageVisibility, () => !document.hidden, () => false);
  const trackId = useId();
  const count = cards.length;
  const looping = count > 1;
  const artPlaying = visible && pageVisible && !reducedMotion;
  const rotating = looping && rotationRequested && artPlaying && !hovered;

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !looping) return;
    track.dataset.loopReady = "true";
    track.scrollLeft = centerOffset(track, 1);
    updateSlideProminence(track);
    const observer = new ResizeObserver(() => updateSlideProminence(track));
    observer.observe(track);
    return () => {
      observer.disconnect();
      clearTimeout(settleTimer.current);
      settleTimer.current = undefined;
    };
  }, [looping]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(([entry]) => setVisible((entry?.intersectionRatio ?? 0) >= 0.6), { threshold: 0.6 });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const rotation = setInterval(() => {
      const track = trackRef.current;
      if (!track || touching.current || settleTimer.current || performance.now() - lastManual.current < rotationDelay) return;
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
    trackRef.current?.removeAttribute("data-card-held");
    lastManual.current = performance.now();
  }

  function settle() {
    const track = trackRef.current;
    if (!track || !looping) return;
    updateSlideProminence(track);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const index = nearestSlide(track);
      const realIndex = index === 0 ? count : index === count + 1 ? 1 : index;
      if (realIndex !== index) {
        track.scrollLeft = centerOffset(track, realIndex);
        updateSlideProminence(track);
      }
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
          if (touching.current && event.target instanceof Element && event.target.closest(`.${styles.solveCard}`)) {
            event.currentTarget.dataset.cardHeld = "";
          }
        }}
        onPointerUp={releaseTouch}
        onPointerCancel={releaseTouch}
      >
        {looping && <li aria-hidden="true" inert data-loop-copy>{cards.at(-1)?.content}</li>}
        {cards.map(({ id, content }, index) => (
          <li
            key={id}
            inert={index !== active}
            aria-hidden={index !== active || undefined}
            data-solve-art-playing={index === active && artPlaying ? "" : undefined}
          >
            {content}
          </li>
        ))}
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
