import { SquircleSurface } from "@/components/ui/squircle";
import { contestSeries } from "./contest-archive";
import { ContestEditionList } from "./ContestEditionList";
import styles from "./contest-archive.module.css";

export function ContestArchiveCards() {
  return (
    <div className={styles.cards}>
      {contestSeries.map((series) => {
        const titleId = `contest-series-${series.id}`;
        return (
          <section key={series.id} aria-labelledby={titleId} className={styles.series}>
            <SquircleSurface asChild radius="surface">
              <header className={`${styles.seriesCover} ${styles[series.tone]}`}>
                <h3 id={titleId}>{series.name}</h3>
                <p>{series.description}</p>
              </header>
            </SquircleSurface>
            <ContestEditionList series={series} />
          </section>
        );
      })}
    </div>
  );
}
