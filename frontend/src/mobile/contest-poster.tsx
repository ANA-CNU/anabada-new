"use client";

import { Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useId, useRef } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "./contests.module.css";

export function ContestPoster({ src, alt, width, height }: {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const titleId = `${id}-title`;

  return <>
    <SquircleSurface asChild radius="control">
      <button
        type="button"
        className={styles.posterTrigger}
        aria-label={`${alt} 확대 보기`}
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          dialog.current?.showModal();
        }}
      >
        <Image src={src} alt="" width={width} height={height} sizes="(max-width: 560px) 39vw, 218px" />
        <span className={styles.zoomCue} aria-hidden="true"><Maximize2 size={13} /></span>
      </button>
    </SquircleSurface>
    <dialog
      ref={dialog}
      id={id}
      className={styles.posterDialog}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <SquircleSurface className={styles.posterViewer} radius="surface">
        <header className={styles.viewerHeader}>
          <h2 id={titleId}>{alt}</h2>
          <a href={src} className={styles.viewerAction} aria-label={`${alt} 원본 보기`}><span>원본</span></a>
          <form method="dialog">
            <button type="submit" className={styles.viewerAction} aria-label="포스터 닫기" autoFocus><span><X size={20} aria-hidden="true" /></span></button>
          </form>
        </header>
        <SquircleSurface asChild radius="control">
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes="(max-width: 592px) calc(100vw - 40px), 552px"
            className={styles.viewerImage}
          />
        </SquircleSurface>
      </SquircleSurface>
    </dialog>
  </>;
}
