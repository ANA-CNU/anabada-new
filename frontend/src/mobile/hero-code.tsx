"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./hero.module.css";

const codeArt = [
  "            .           +    ",
  "         <<       ///   >>   ",
  "        <<<      ///     >>> ",
  "      <<<       ///       >>>",
  "    <<<        ///         >>>",
  "  <<<         ///           >>>",
  "    <<<      ///           >>>",
  "      <<<   ///           >>>",
  "        << ///           >>",
  "         <///           >>   ",
  "  +       ///             .  ",
].join("\n");

export function HeroCode() {
  const layerRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof IntersectionObserver !== "function") return;

    let inView = false;
    const updateVisibility = () => {
      layer.toggleAttribute("data-in-view", inView && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      updateVisibility();
    });

    observer.observe(layer);
    document.addEventListener("visibilitychange", updateVisibility);
    layer.setAttribute("data-motion-ready", "");
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      layer.removeAttribute("data-in-view");
      layer.removeAttribute("data-motion-ready");
    };
  }, []);

  return <div ref={layerRef} className={styles.codeLayer} data-paused={paused || undefined}>
    <div className={styles.codeDrawing} aria-hidden="true">
      <pre className={styles.codeInk}>{codeArt}</pre>
    </div>
    <button
      type="button"
      className={styles.pauseControl}
      aria-label={paused ? "커버 애니메이션 재생" : "커버 애니메이션 일시 정지"}
      onClick={() => setPaused((current) => !current)}
    >
      {paused ? <Play aria-hidden="true" size={15} /> : <Pause aria-hidden="true" size={15} />}
    </button>
  </div>;
}
