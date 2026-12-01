"use client";

import { useEffect, useRef } from "react";
import { codeMark } from "./hero-art";
import { frameInterval, heroFrameAt, sequenceDuration } from "./hero-sequence";
import styles from "./hero.module.css";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function HeroCode() {
  const layerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const text = textRef.current;
    if (!layer || !text || typeof IntersectionObserver !== "function") return;

    const motion = window.matchMedia(reducedMotionQuery);
    let inView = false;
    let request = 0;
    let previousTime: number | undefined;
    let elapsed = 0;
    let frameTime = 0;

    function draw(time: number) {
      if (!layer || !text) return;
      const frame = heroFrameAt(time);
      if (text.textContent !== frame.text) text.textContent = frame.text;
      if (layer.dataset.heroScene !== frame.scene) layer.dataset.heroScene = frame.scene;
    }

    function tick(timestamp: number) {
      if (previousTime !== undefined) {
        elapsed = (elapsed + Math.min(timestamp - previousTime, 100)) % sequenceDuration;
      }
      previousTime = timestamp;
      const nextFrameTime = Math.floor(elapsed / frameInterval) * frameInterval;
      if (nextFrameTime !== frameTime) {
        frameTime = nextFrameTime;
        draw(frameTime);
      }
      request = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(request);
      request = 0;
      previousTime = undefined;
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
  }, []);

  return (
    <div ref={layerRef} className={styles.codeDrawing} data-hero-scene="code-mark" aria-hidden="true">
      <pre ref={textRef} className={styles.codeInk}>{codeMark}</pre>
    </div>
  );
}
