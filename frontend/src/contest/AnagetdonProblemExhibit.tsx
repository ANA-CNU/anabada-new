"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { anagetdonPreviews } from "./contest-showcase";
import styles from "./contest-showcase.module.css";

const positions = ["front", "left", "outer-left", "outer-right", "right"] as const;

export function AnagetdonProblemExhibit() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = anagetdonPreviews[activeIndex];

  return (
    <div className={styles.exhibit}>
      <div>
        <h3>출제 문제</h3>
        <div className={styles.exhibitChoices} role="group" aria-label="미리 볼 문제">
          {anagetdonPreviews.map(({ href, title }, index) => (
            <button key={href} type="button" aria-pressed={index === activeIndex} onClick={() => setActiveIndex(index)}>
              <span>{title}</span>
              {index === activeIndex && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <a className={styles.exhibitLink} href={active.href} aria-label={`${active.title} 문제 보기 (${active.judge})`}>
        <div className={styles.exhibitStage}>
          <div className={styles.plateStack}>
            {anagetdonPreviews.map(({ src, href, width, height }, index) => (
              <div key={href} className={styles.plate} data-position={positions[(index - activeIndex + positions.length) % positions.length]}>
                <Image
                  className={styles.plateFace}
                  src={src}
                  alt=""
                  width={width}
                  height={height}
                  sizes="(max-width: 960px) 80vw, 360px"
                />
              </div>
            ))}
          </div>
        </div>
      </a>
    </div>
  );
}
