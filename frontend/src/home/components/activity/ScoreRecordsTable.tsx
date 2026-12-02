"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useEffect, useRef, useState } from "react";
import type { ScoreRecord } from './types';
import { formatRelativeTime, formatExactTime, getScoreColor, mapScoreRecords, recentScorePageSize } from './types';
import { URL } from "@/resource/constant";
import type { RecentScore } from "@/types";
import { ScoreReasonText } from "@/components/ScoreReasonText";
import { ActivityUser, ActivityUserHead } from "./ActivityUser";
import styles from "./activity.module.css";

interface ScoreRecordsTableProps {
  records: ScoreRecord[];
  readonly now: number;
}

function ScoreRecordsTable({ records, now }: ScoreRecordsTableProps) {
  const [items, setItems] = useState<ScoreRecord[]>(records);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(records.length === recentScorePageSize);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  interface ApiResponse {
    success: boolean;
    data: RecentScore[];
    message: string;
  }

  useEffect(() => {
    if (page === 1) return;
    let cancelled = false;
    const fetchPage = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${URL}/api/statistics/recently-score?page=${page}&limit=${recentScorePageSize}`);
        const json: ApiResponse = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || "점수 기록을 가져오지 못했습니다.");
        if (!cancelled) {
          const mapped = mapScoreRecords(json.data, page);
          setItems(prev => [...prev, ...mapped]);
          setHasMore(mapped.length === recentScorePageSize);
        }
      } catch (e) {
        console.error('최근 점수 기록 가져오기 실패:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchPage();
    return () => { cancelled = true; };
  }, [page]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || loading || !hasMore) return;
    const threshold = 32; // px
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - threshold) {
      setPage(p => p + 1);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-blue-400/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-base flex items-center gap-2">
          <Trophy className="w-4 h-4 md:w-5 md:h-5 text-yellow-400" />
          최근 점수 획득
        </CardTitle>
      </CardHeader>
      <CardContent ref={scrollRef} onScroll={handleScroll} className={`${styles.scrollArea} p-3 px-7`}>
        <Table>
          <TableHeader>
            <TableRow className="border-white/10">
              <ActivityUserHead />
              <TableHead className="px-7 text-center text-white/70">점수</TableHead>
              <TableHead className="text-center text-white/70">시간</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((record) => (
              <Tooltip disableHoverableContent={false} key={record.id}>
                <TooltipTrigger asChild>
                  <TableRow className="border-white/10 hover:bg-white/5 cursor-help">
                    <TableCell className="w-full max-w-0">
                      <ActivityUser handle={record.user} name={record.user} />
                    </TableCell>
                    <TableCell className="px-7 text-center">
                      <Badge className={getScoreColor(record.score, record.user)}>
                        {record.score > 0 ? "+" : ""}{record.score}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-xs text-white/60">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help hover:text-white/80 transition-colors">
                            {formatRelativeTime(record.time, now)}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="text-sm">
                            <div className="font-semibold">정확한 시간:</div>
                            <div className="text-xs text-gray-300">
                              {formatExactTime(record.time)}
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm">
                    <div className="font-semibold">획득 이유:</div>
                    <div className="text-xs text-gray-300">
                      <ScoreReasonText>{record.reason}</ScoreReasonText>
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            ))}
            {loading && (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-white/70 py-3">
                  더 불러오는 중...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default ScoreRecordsTable;
