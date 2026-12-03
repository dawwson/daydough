import { SavedText } from '../components/SavedField';
import { WeekHeader, type WeekProps } from '../components/WeekHeader';
import { EvaluationFields } from '../features/feedback/EvaluationFields';
import { reflectionKey, useEvaluations, useReflection } from '../features/feedback/queries';
import { writeReflection } from '../features/feedback/repository';
import { useCategoryGoals, useWeeklyGoal } from '../features/goals/queries';
import { summarizeWeek } from '../features/time-tracking/aggregation';
import { useTimeBlocks } from '../features/time-tracking/queries';
import { formatSeoul } from '../lib/planner-time';
import { useCalculationTime } from '../features/time-tracking/use-calculation-time';

const reflectionFields = [
  ['result', '이번 주 결과'],
  ['cause', '원인 분석'],
  ['unexpected', '예상치 못한 성공과 실패'],
  ['keepOrDrop', '계속해야 할 것과 버려야 할 것'],
  ['nextApplication', '다음 주에 적용할 것'],
] as const;

export function WeeklyFeedbackPage({
  weekStart,
  onWeekChange,
  restoreGeneration,
}: WeekProps & { restoreGeneration: number }) {
  const week = formatSeoul(weekStart, 'yyyy-MM-dd');
  const [calculatedAt, refresh] = useCalculationTime(weekStart, restoreGeneration);
  const blocks = useTimeBlocks(weekStart);
  const goal = useWeeklyGoal(week);
  const targets = useCategoryGoals(week);
  const reflection = useReflection(week);
  const evaluations = useEvaluations(week);
  const summary = blocks.data && summarizeWeek(blocks.data, weekStart, calculatedAt);
  const evaluationRows = evaluations.data;
  const targetRows = targets.data;
  const record = 'reflection:' + week;
  const queries = [blocks, goal, targets, reflection, evaluations];
  const failed = queries.filter((query) => query.isError);

  return (
    <>
      <WeekHeader title="주간 피드백" weekStart={weekStart} onWeekChange={onWeekChange} />
      {queries.some((query) => query.isPending) && <p role="status">주간 데이터를 불러오는 중입니다.</p>}
      {failed.length > 0 && (
        <p role="alert">
          주간 데이터를 불러오지 못했습니다.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              for (const query of failed) void query.refetch();
            }}
          >
            다시 시도
          </button>
        </p>
      )}
      {summary && evaluationRows && targetRows && (
        <section aria-labelledby="evaluation-title">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 id="evaluation-title" className="text-base font-semibold">
              시간 사용 피드백
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">기준 {formatSeoul(calculatedAt, 'M/d HH:mm')}</span>
              <button type="button" className="weekly-button" onClick={refresh}>
                집계 갱신
              </button>
            </div>
          </div>
          {summary.rows.map((category) => (
            <EvaluationFields
              key={week + category.id}
              week={week}
              category={category}
              actual={category.total}
              target={targetRows.find((row) => row.categoryId === category.id)?.hours}
              entry={evaluationRows.find((row) => row.categoryId === category.id)}
            />
          ))}
        </section>
      )}
      {reflection.data !== undefined && (
        <section aria-labelledby="reflection-title" className="mt-5 grid gap-3 border-t border-divider pt-4">
          <h2 id="reflection-title" className="text-base font-semibold">
            주간 회고
          </h2>
          <div>
            <h3 className="text-sm font-medium">이번 주 목표</h3>
            <p className="mt-1 whitespace-pre-wrap break-words rounded-control bg-panel px-3 py-2 text-secondary">
              {goal.data?.goal?.trim() || '—'}
            </p>
          </div>
          {reflectionFields.map(([field, label]) => (
            <SavedText
              key={record + field}
              id={record + ':' + field}
              record={record}
              label={label}
              stored={reflection.data?.[field]}
              queryKey={reflectionKey(week)}
              write={(value) => writeReflection(week, { [field]: value })}
            />
          ))}
        </section>
      )}
    </>
  );
}
