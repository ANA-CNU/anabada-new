import { Ticket } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActivityUser, ActivityUserHead } from "../activity/ActivityUser";
import type { MonthlyDrawEntry } from "./data";

const formatNumber = new Intl.NumberFormat("ko-KR");
const podiumColors: Record<number, string> = {
  1: "text-amber-300",
  2: "text-slate-200",
  3: "text-orange-300",
};

export function MonthlyDrawTable({ entries }: { readonly entries: readonly MonthlyDrawEntry[] | null }) {
  return <Card role="region" aria-labelledby="desktop-monthly-draw" className="min-w-0 border-amber-400/30 bg-white/5">
    <CardHeader className="pb-2">
      <CardTitle className="flex items-center gap-2 text-base text-white">
        <Ticket className="size-4 text-amber-300 md:size-5" aria-hidden="true" />
        <h2 id="desktop-monthly-draw">지난달 추첨 현황</h2>
      </CardTitle>
    </CardHeader>
    <CardContent className="px-6 py-3">
      {entries?.length ? <Table className="table-fixed tabular-nums" aria-labelledby="desktop-monthly-draw">
        <TableHeader>
          <TableRow className="border-white/10">
            <TableHead scope="col" className="w-11 text-center text-white/70">순위</TableHead>
            <ActivityUserHead />
            <TableHead scope="col" className="w-16 text-center text-white/70">문제</TableHead>
            <TableHead scope="col" className="w-20 text-center text-white/70">점수</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map(({ rank, handle, displayName, solved, score }) => (
            <TableRow key={rank} className="border-white/10 hover:bg-white/5">
              <TableCell className={`h-10 text-center font-semibold ${podiumColors[rank] ?? "text-white/70"}`}>{rank}위</TableCell>
              <TableCell>
                <a href={`https://solved.ac/u/${encodeURIComponent(handle)}`} className="ranking-user-link block" title={displayName}>
                  <ActivityUser handle={handle} name={displayName} />
                </a>
              </TableCell>
              <TableCell className="text-center text-white/70">{formatNumber.format(solved)}개</TableCell>
              <TableCell className="text-center font-semibold text-white">
                {formatNumber.format(score)} <span className="text-xs font-medium text-white/70">BIA</span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table> : <p className="px-2 text-sm text-white/70">
        {entries ? "공개된 추첨 결과가 없습니다." : "추첨 결과를 불러오지 못했습니다."}
      </p>}
    </CardContent>
  </Card>;
}
