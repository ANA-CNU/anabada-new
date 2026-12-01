import { SolveArchive, type SolveArchiveProps } from "@/mobile/solve-archive";

export const metadata = { title: "최근 푼 문제" };

export default function MobileActivityPage(props: SolveArchiveProps) {
  return <SolveArchive {...props} stream />;
}
