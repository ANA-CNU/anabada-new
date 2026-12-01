"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SquircleSurface } from "@/components/ui/squircle";
import styles from "./blog.module.css";

export function BoardToolbar({ query, tag, oldestFirst, tags }: {
  readonly query?: string;
  readonly tag?: string;
  readonly oldestFirst: boolean;
  readonly tags: readonly string[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const filterForm = useRef<HTMLFormElement>(null);
  const headingId = useId();
  const [titleQuery, setTitleQuery] = useState(query ?? "");
  const [tagQuery, setTagQuery] = useState(tag ?? "");
  const normalizedTag = tagQuery.trim().toLowerCase();
  const matchingTags = tags.filter((name) => name.includes(normalizedTag));

  return <>
    <div className={styles.toolbar}>
      <span className={styles.sortStatus}>{oldestFirst ? "오래된순" : "최신순"}</span>
      <button
        type="button"
        aria-label={tag ? `필터, 선택한 태그 ${tag}` : "필터"}
        aria-haspopup="dialog"
        className={styles.filterButton}
        data-filtered={Boolean(tag) || undefined}
        onClick={(event) => {
          filterForm.current?.reset();
          setTagQuery(tag ?? "");
          event.currentTarget.focus({ preventScroll: true });
          dialog.current?.showModal();
        }}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
      </button>
      <form action="/board" className={styles.searchControl} role="search">
        <input
          type="search"
          name="q"
          aria-label="제목 검색"
          placeholder="제목 검색"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={120}
          value={titleQuery}
          onChange={(event) => setTitleQuery(event.target.value)}
        />
        {tag && <input type="hidden" name="tag" value={tag} />}
        {oldestFirst && <input type="hidden" name="sort" value="oldest" />}
        <button type="submit" aria-label="검색"><Search size={18} aria-hidden="true" /></button>
      </form>
    </div>
    <dialog
      ref={dialog}
      className={styles.filterDialog}
      aria-labelledby={headingId}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <SquircleSurface radius="surface" corners="top" className={styles.filterPanel}>
        <header className={styles.filterHeader}>
          <h2 id={headingId}>필터</h2>
          <button type="button" aria-label="필터 닫기" autoFocus onClick={() => dialog.current?.close()}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        <form ref={filterForm} action="/board" className={styles.filterForm}>
          {titleQuery.trim() && <input type="hidden" name="q" value={titleQuery.trim()} />}
          <fieldset className={styles.sortOptions}>
            <legend>게시일 순</legend>
            <div>
              <label className={styles.filterOption}><input type="radio" name="sort" value="newest" defaultChecked={!oldestFirst} /> 최신순</label>
              <label className={styles.filterOption}><input type="radio" name="sort" value="oldest" defaultChecked={oldestFirst} /> 오래된순</label>
            </div>
          </fieldset>
          <div className={styles.tagFilter}>
            <label htmlFor={`${headingId}-tag`}>태그 검색</label>
            <input
              id={`${headingId}-tag`}
              type="search"
              name="tag"
              placeholder="태그 이름"
              autoComplete="off"
              enterKeyHint="search"
              maxLength={24}
              value={tagQuery}
              onChange={(event) => setTagQuery(event.target.value)}
            />
            {matchingTags.length > 0 && <div className={styles.tagOptions} role="group" aria-label="태그 추천">
              {matchingTags.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={styles.filterOption}
                  aria-pressed={name === normalizedTag}
                  onClick={() => setTagQuery(name === normalizedTag ? "" : name)}
                >
                  #{name}
                </button>
              ))}
            </div>}
          </div>
          <button type="submit" className={styles.primary}>적용</button>
        </form>
      </SquircleSurface>
    </dialog>
  </>;
}
