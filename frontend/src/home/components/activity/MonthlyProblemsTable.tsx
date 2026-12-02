import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";
import { getProblemCountColor, getTotalSolvedColor, type MonthlyProblem } from './types';
import { ActivityUser, ActivityUserHead } from "./ActivityUser";
import styles from "./activity.module.css";

function MonthlyProblemsTable({ problems }: { readonly problems: readonly MonthlyProblem[] }) {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-purple-400/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-base flex items-center gap-2">
          <Calendar className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
          이번 달 문제 해결
        </CardTitle>
      </CardHeader>
      <CardContent className={`${styles.scrollArea} p-3 px-7`}>
        <Table>
          <TableHeader>
            <TableRow className="border-white/10">
              <ActivityUserHead />
              <TableHead className="text-center text-white/70">이번 달 해결</TableHead>
              <TableHead className="text-center text-white/70">누적 해결</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {problems.map((problem) => (
              <TableRow key={problem.id} className="border-white/10 hover:bg-white/5">
                <TableCell className="w-full max-w-0">
                  <ActivityUser handle={problem.handle} name={problem.user} />
                </TableCell>
                <TableCell className="text-center">
                  <Badge className={getProblemCountColor(problem.problemCount)}>
                    {problem.problemCount}개
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <Badge className={getTotalSolvedColor(problem.totalSolved ?? 0)}>
                    {problem.totalSolved ?? 0}개
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default MonthlyProblemsTable;
