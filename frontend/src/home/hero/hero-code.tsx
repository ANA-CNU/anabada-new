"use client";

import { useEffect, useRef } from "react";
import { heroArt, type HeroVariant } from "./hero-art";
import styles from "./hero-code.module.css";
import { createHeroSequence, heroSampleTime, sequenceDuration } from "./hero-sequence";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const desktopPlaybackRate = 0.72;
const desktopPaintInterval = 1000 / 60;

type HeroCodeProps = {
  readonly variant: HeroVariant;
  readonly className: string;
  readonly inkClassName: string;
};

export function HeroCode({ variant, className, inkClassName }: HeroCodeProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLPreElement>(null);
  const { codeMark } = heroArt[variant];

  useEffect(() => {
    const layer = layerRef.current;
    const text = textRef.current;
    if (!layer || !text || typeof IntersectionObserver !== "function") return;
    const ink = text.firstChild;
    if (!(ink instanceof Text)) return;

    const motion = window.matchMedia(reducedMotionQuery);
    const playbackRate = variant === "desktop" ? desktopPlaybackRate : 1;
    let inView = false;
    let request = 0;
    let previousTime: number | undefined;
    let nextPaintTime: number | undefined;
    let elapsed = 0;
    let frameTime = 0;
    let frameText = codeMark;
    let scene = "code-mark";
    let frameAt: ReturnType<typeof createHeroSequence> | undefined;

    const draw = (time: number) => {
      const frame = time === 0
        ? { scene: "code-mark", text: codeMark }
        : (frameAt ??= createHeroSequence(variant))(time);
      if (frameText !== frame.text) {
        ink.data = frame.text;
        frameText = frame.text;
      }
      if (scene !== frame.scene) {
        layer.dataset.heroScene = frame.scene;
        scene = frame.scene;
      }
    };

    function tick(timestamp: number) {
      if (previousTime !== undefined) {
        const delta = Math.min(timestamp - previousTime, 100);
        elapsed = (elapsed + delta * playbackRate) % sequenceDuration;
      }
      previousTime = timestamp;

      if (variant === "mobile" || nextPaintTime === undefined || timestamp + 0.5 >= nextPaintTime) {
        nextPaintTime = Math.max((nextPaintTime ?? timestamp) + desktopPaintInterval, timestamp + 1);
        const nextFrameTime = heroSampleTime(variant, elapsed);
        if (nextFrameTime !== frameTime) {
          frameTime = nextFrameTime;
          draw(frameTime);
        }
      }
      request = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(request);
      request = 0;
      previousTime = undefined;
      nextPaintTime = undefined;
    }

    function updatePlayback() {
      const shouldPlay = inView && !document.hidden && !motion.matches;
      if (shouldPlay && !request) request = requestAnimationFrame(tick);
      if (!shouldPlay) stop();
      if (motion.matches && frameTime !== 0) {
        elapsed = 0;
        frameTime = 0;
        draw(0);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      updatePlayback();
    });
    observer.observe(layer);
    document.addEventListener("visibilitychange", updatePlayback);
    motion.addEventListener("change", updatePlayback);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
      motion.removeEventListener("change", updatePlayback);
      draw(0);
    };
  }, [codeMark, variant]);

  return (
    <div ref={layerRef} className={className} data-hero-scene="code-mark" aria-hidden="true">
      <pre ref={textRef} className={`${styles.ink} ${inkClassName}`}>{codeMark}</pre>
    </div>
  );
}
