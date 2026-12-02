"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "./recent-solves.module.css";

const dwellTime = 5_000;
const swapTime = 720;
const motionQuery = "(prefers-reduced-motion: reduce)";

function observeMotion(onChange: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function observePageVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

export function DesktopSolveDisplay({ featured, previews }: {
  readonly featured: ReactNode;
  readonly previews: readonly ReactNode[];
}) {
  const hero = useRef<HTMLDivElement>(null);
  const previewRow = useRef<HTMLDivElement>(null);
  const [heroVisible, setHeroVisible] = useState(false);
  const [previewsVisible, setPreviewsVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pair, setPair] = useState({ start: 0, swapping: false });
  const reducedMotion = useSyncExternalStore(observeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const pageVisible = useSyncExternalStore(observePageVisibility, () => !document.hidden, () => false);
  const hasPreviews = previews.length > 0;
  const active = pageVisible && !reducedMotion;
  const rotating = active && previewsVisible && !hovered && !focused && previews.length > 2;

  useEffect(() => {
    const feature = hero.current;
    const row = previewRow.current;
    if (!feature) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === row) setPreviewsVisible(entry.isIntersecting);
        else setHeroVisible(entry.isIntersecting);
      }
    });
    observer.observe(feature);
    if (row) observer.observe(row);
    return () => observer.disconnect();
  }, [hasPreviews]);

  useEffect(() => {
    if (!rotating && !pair.swapping) return;
    const timer = window.setTimeout(() => {
      setPair(({ start, swapping }) => {
        if (!rotating) return { start, swapping: false };
        return swapping
          ? { start: (start + 2) % previews.length, swapping: false }
          : { start, swapping: true };
      });
    }, pair.swapping ? (rotating ? swapTime : 0) : dwellTime);
    return () => window.clearTimeout(timer);
  }, [previews.length, rotating, pair]);

  return <>
    <div ref={hero} className={styles.viewport} data-featured-solve data-drift={active && heroVisible ? "playing" : undefined}>
      {featured}
    </div>
    {hasPreviews && <div
      ref={previewRow}
      className={styles.previews}
      role="group"
      aria-label="다른 최근 풀이"
      data-drift={active && previewsVisible && !focused ? "playing" : undefined}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      {previews.slice(0, 2).map((_, slot) => {
        const current = (pair.start + slot) % previews.length;
        const following = (current + 2) % previews.length;
        const swapping = pair.swapping && rotating;
        return <SquircleSurface
          key={slot}
          radius="control"
          className={styles.previewSlot}
          data-swapping={swapping || undefined}
        >
          <div className={styles.previewLayer} data-phase={swapping ? "leaving" : undefined}>
            {previews[current]}
          </div>
          {swapping && <div className={styles.previewLayer} data-phase="arriving" aria-hidden="true" inert>
            {previews[following]}
          </div>}
        </SquircleSurface>;
      })}
    </div>}
  </>;
}
