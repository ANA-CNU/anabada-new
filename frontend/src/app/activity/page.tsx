import { PublicShell } from "@/components/site/public-shell";
import { SolveArchive, type SolveArchiveProps } from "@/mobile/solve-archive";
import styles from "@/mobile/solves.module.css";

export const metadata = { title: "최근 푼 문제" };

export default function ActivityPage(props: SolveArchiveProps) {
  return <PublicShell><main className={styles.desktopArchive}><SolveArchive {...props} /></main></PublicShell>;
}
