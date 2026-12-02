import ScoreRecordsTable from "./activity/ScoreRecordsTable";
import MonthlyProblemsTable from "./activity/MonthlyProblemsTable";
import type { ScoreRecord, MonthlyProblem } from "./activity/types";
import type { MonthlyDrawEntry } from "./monthly-draw/data";
import { MonthlyDrawTable } from "./monthly-draw/MonthlyDrawTable";

export type ActivityData = {
  readonly capturedAt: number;
  readonly scores: ScoreRecord[];
  readonly monthly: MonthlyProblem[];
};

function ActivitySection({ initialActivity, draw }: {
  readonly initialActivity: ActivityData;
  readonly draw: readonly MonthlyDrawEntry[] | null;
}) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <ScoreRecordsTable records={initialActivity.scores} now={initialActivity.capturedAt} />
      <MonthlyProblemsTable problems={initialActivity.monthly} />
      <MonthlyDrawTable entries={draw} />
    </div>
  );
}

export default ActivitySection;
