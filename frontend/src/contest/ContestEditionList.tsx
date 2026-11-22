import type { ContestSeries } from "./contest-archive";
import { ContestLinkContent } from "./ContestLinkContent";
import styles from "./contest-archive.module.css";

export function ContestEditionList({ series }: { readonly series: ContestSeries }) {
  return (
    <ul className={styles.editions} aria-label={`${series.name} 회차`}>
      {series.editions.map((edition) => {
        const editionName = `${edition.label} ${series.name}`;
        return (
          <li className={styles.edition} key={edition.label}>
            <span className={styles.editionLabel}>{edition.label}</span>
            <div className={styles.editionActions}>
              {edition.links.map(({ href, label, judge }) => (
                <a key={href} href={href} aria-label={`${editionName} ${label} (${judge})`}>
                  <ContestLinkContent size={14}>{label}</ContestLinkContent>
                </a>
              ))}
              {edition.editorial && (
                <a href={edition.editorial} target="_blank" rel="noopener noreferrer" aria-label={`${editionName} 공식 해설 PDF (새 탭)`}>
                  <ContestLinkContent icon="editorial" size={14}>해설</ContestLinkContent>
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
