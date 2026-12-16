"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { swItPhotos } from "./contest-showcase";
import styles from "./contest-showcase.module.css";

export function SwItPhotoGallery() {
  const [index, setIndex] = useState(0);
  const photo = swItPhotos[index];

  function move(step: -1 | 1) {
    setIndex((current) => (current + step + swItPhotos.length) % swItPhotos.length);
  }

  return (
    <figure className={styles.eventPrint} aria-label="2026 SW-IT Contest 현장 사진">
      <div className={styles.galleryFrame}>
        <Image
          key={photo.src}
          className={styles.printImage}
          {...photo}
          sizes="(max-width: 960px) 100vw, 720px"
        />
      </div>
      <div className={styles.galleryBar}>
        <span className={styles.galleryCount} aria-live="polite" aria-atomic="true">
          <span className="sr-only">{photo.alt} </span>
          {index + 1} / {swItPhotos.length}
        </span>
        <span className={styles.galleryControls}>
          <button type="button" aria-label="이전 사진" onClick={() => move(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" aria-label="다음 사진" onClick={() => move(1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </span>
      </div>
    </figure>
  );
}
