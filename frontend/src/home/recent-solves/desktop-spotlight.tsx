"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import type { problemTier } from "./solve-details";
import styles from "./recent-solves.module.css";

const rotationDelay = 5_000;
const settleFallback = 650;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

type Selection = { readonly index: number; readonly pending: number | null };
type SolveCard = {
  readonly href: string;
  readonly title: string;
  readonly tier: ReturnType<typeof problemTier>["family"];
  readonly content: ReactNode;
  readonly preview: ReactNode;
};

function observeMotion(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function observeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function wrap(index: number, length: number) {
  return ((index % length) + length) % length;
}

function settle(selection: Selection): Selection {
  return selection.pending === null ? selection : { index: selection.pending, pending: null };
}

export function DesktopSolveSpotlight({ cards, emptyMessage }: {
  readonly cards: readonly SolveCard[];
  readonly emptyMessage: string;
}) {
  const headingId = useId();
  const viewportId = useId();
  const previewsId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const previews = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<Selection>({ index: 0, pending: null });
  const [visible, setVisible] = useState(false);
  const [previewsVisible, setPreviewsVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [rotationRequested, setRotationRequested] = useState(true);
  const reducedMotion = useSyncExternalStore(observeMotion, () => window.matchMedia(reducedMotionQuery).matches, () => false);
  const pageVisible = useSyncExternalStore(observeVisibility, () => !document.hidden, () => false);
  const hasFeatured = cards.length > 0;
  const looping = cards.length > 1;
  const motionEnabled = rotationRequested && pageVisible && !reducedMotion;
  const rotating = looping && motionEnabled && !hovered && visible;
  const currentIndex = cards.length ? wrap(selection.index, cards.length) : 0;
  const pendingIndex = looping && selection.pending !== null ? wrap(selection.pending, cards.length) : null;
  const incomingIndex = pendingIndex === currentIndex ? null : pendingIndex;
  const fading = incomingIndex !== null;
  const featured = cards[currentIndex];

  useEffect(() => {
    const element = viewport.current;
    const previewGroup = previews.current;
    if (!element || !hasFeatured) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === previewGroup) setPreviewsVisible(entry.intersectionRatio >= 0.15);
        else setVisible(entry.intersectionRatio >= 0.6);
      }
    }, { threshold: [0.15, 0.6] });
    observer.observe(element);
    if (previewGroup) observer.observe(previewGroup);
    return () => observer.disconnect();
  }, [hasFeatured, looping]);

  useEffect(() => {
    if (!rotating || fading) return;
    const timer = window.setTimeout(() => {
      setSelection((current) => current.pending === null ? { index: currentIndex, pending: currentIndex + 1 } : current);
    }, rotationDelay);
    return () => window.clearTimeout(timer);
  }, [currentIndex, fading, rotating]);

  useEffect(() => {
    if (selection.pending === null) return;
    const timer = window.setTimeout(() => setSelection(settle), reducedMotion || !fading ? 0 : settleFallback);
    return () => window.clearTimeout(timer);
  }, [fading, reducedMotion, selection.pending]);

  function select(next: number) {
    setSelection((current) => {
      if (current.pending !== null || next === currentIndex) return current;
      return reducedMotion ? { index: next, pending: null } : { index: currentIndex, pending: next };
    });
  }

  return <section
    className={styles.section}
    aria-labelledby={headingId}
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={(event) => {
      if (event.target.matches(":focus-visible")) setRotationRequested(false);
    }}
  >
    <header className={styles.copy} data-tier={featured?.tier}>
      <h2 id={headingId}>최근 풀이</h2>
      {featured && <a className={styles.challenge} href={featured.href}>
        도전해 보세요! <ArrowUpRight size={32} aria-hidden="true" />
      </a>}
      <div className={styles.actions}>
        {featured && (looping || !reducedMotion) && <div className={styles.controls} data-single={!looping || undefined} aria-label="최근 풀이 제어" role="group">
          {!reducedMotion && <button type="button" className={styles.rotationToggle} aria-controls={looping ? `${viewportId} ${previewsId}` : viewportId}
            aria-label={rotationRequested ? "최근 풀이 일시정지" : "최근 풀이 재생"}
            onClick={() => setRotationRequested(!rotationRequested)}>
            {rotationRequested ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>}
          {looping && <>
            <button type="button" aria-label="이전 풀이" aria-controls={viewportId} aria-disabled={fading} onClick={() => select(currentIndex - 1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="다음 풀이" aria-controls={viewportId} aria-disabled={fading} onClick={() => select(currentIndex + 1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>}
        </div>}
        <Link className="site-text-link" href="/activity">전체 보기 <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </header>
    <div id={viewportId} ref={viewport} className={styles.viewport} data-drift={motionEnabled && visible ? "playing" : undefined}>
      {featured ? (incomingIndex === null ? [currentIndex] : [currentIndex, incomingIndex]).map((index) => {
        const incoming = index === incomingIndex;
        const phase = incoming ? "arriving" : fading ? "leaving" : "current";
        return <div key={index} className={styles.layer} data-solve-slide={phase} aria-hidden={incoming || undefined} inert={incoming}
          onAnimationEnd={(event) => {
            if (incoming && event.target === event.currentTarget) setSelection(settle);
          }}>
          {cards[index].content}
        </div>;
      }) : <p className={styles.empty}>{emptyMessage}</p>}
    </div>
    {looping && <div id={previewsId} ref={previews} className={styles.previews} data-drift={motionEnabled && previewsVisible ? "playing" : undefined} aria-label="다른 최근 풀이" role="group">
      {cards.slice(1).map((_, slot) => {
        const index = wrap(currentIndex + slot + 1, cards.length);
        const card = cards[index];
        return <SquircleSurface key={slot} asChild radius="control">
          <button type="button" className={styles.preview} data-tier={card.tier} aria-controls={viewportId}
            aria-disabled={fading} onClick={() => select(index)}>
            {card.preview}
          </button>
        </SquircleSurface>;
      })}
    </div>}
    {looping && <span className="sr-only" aria-live={rotating ? "off" : "polite"}>{featured.title}, {cards.length}개 중 {currentIndex + 1}번째 풀이</span>}
  </section>;
}
