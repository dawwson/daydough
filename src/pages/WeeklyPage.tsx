import { useState } from 'react';
import { summarizeWeek } from '../features/time-tracking/aggregation';
import { TimeBlockDialog } from '../features/time-tracking/components/TimeBlockDialog';
import { WeeklySummary } from '../features/time-tracking/components/WeeklySummary';
import { WeeklyTimeline } from '../features/time-tracking/components/WeeklyTimeline';
import { useTimeBlocks } from '../features/time-tracking/queries';
import type { TimeBlock } from '../features/time-tracking/rules';
import {
  DAY,
  formatSeoul,
  hourCutoff,
  plannerDayStart,
  plannerWeekStart,
  shiftPlannerDays,
} from '../lib/planner-time';
import { WeekHeader, type WeekProps } from '../components/WeekHeader';
import { useCalculationTime } from '../features/time-tracking/use-calculation-time';
import { useReflection } from '../features/feedback/queries';
import { useCategoryGoals } from '../features/goals/queries';
import { WeeklyGoalFields } from '../features/goals/WeeklyGoalFields';
import { GoalHoursField } from '../features/goals/GoalHoursField';
import { attainment } from '../features/goals/rules';
import { TodoRow } from '../features/todos/TodoRow';
import { RoutineRow } from '../features/routines/RoutineRow';
import './weekly.css';

type Editor = { start: number; trigger: HTMLElement; block?: TimeBlock };
export function WeeklyPage({
  weekStart,
  onWeekChange,
  restoreGeneration,
}: WeekProps & { restoreGeneration: number }) {
  const [calculatedAt, refresh] = useCalculationTime(weekStart, restoreGeneration);
  const [editor, setEditor] = useState<Editor>();
  const query = useTimeBlocks(weekStart);
  const week = formatSeoul(weekStart, 'yyyy-MM-dd');
  const previous = useReflection(formatSeoul(shiftPlannerDays(weekStart, -7), 'yyyy-MM-dd'));
  const targets = useCategoryGoals(week);

  function closeEditor() {
    const trigger = editor?.trigger;
    setEditor(undefined);
    requestAnimationFrame(() => {
      (trigger?.isConnected ? trigger : document.getElementById('add-time-block'))?.focus();
    });
  }

  const now = Date.now();
  const blocks = query.data;
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = weekStart + index * DAY;
    return { date: formatSeoul(day, 'yyyy-MM-dd'), label: formatSeoul(day, 'M월 d일') };
  });

  return (
    <>
      <WeekHeader
        title="시간 기록"
        weekStart={weekStart}
        onWeekChange={(next) => {
          if (next === weekStart) refresh();
          else onWeekChange(next);
        }}
      >
        <button
          type="button"
          id="add-time-block"
          className="weekly-button weekly-primary"
          disabled={!blocks}
          onClick={(event) =>
            setEditor({
              start: plannerWeekStart(now) === weekStart ? hourCutoff(now) : weekStart,
              trigger: event.currentTarget,
            })
          }
        >
          + 기록
        </button>
      </WeekHeader>
      <WeeklyGoalFields
        week={week}
        previousApplication={previous.data?.nextApplication}
        loadingPrevious={previous.isPending}
      />
      {previous.isError && (
        <p role="alert" className="mb-3 text-red-700">
          지난주 적용점을 불러오지 못했습니다.{' '}
          <button type="button" className="underline" onClick={() => void previous.refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {targets.isError && (
        <p role="alert" className="mb-3 text-red-700">
          목표 시간을 불러오지 못했습니다.{' '}
          <button type="button" className="underline" onClick={() => void targets.refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {query.isPending && (
        <p role="status" className="text-secondary">
          시간 기록을 불러오는 중입니다.
        </p>
      )}
      {query.isError && (
        <div role="alert" className="mb-4 flex items-center gap-2 text-red-700">
          시간 기록을 불러오지 못했습니다.
          <button type="button" className="weekly-button" onClick={() => void query.refetch()}>
            다시 시도
          </button>
        </div>
      )}
      {blocks && (
        <div className="max-h-[calc(100dvh-8rem)] overflow-auto max-md:max-h-[70dvh]">
          <div className="weekly-sheet">
            <WeeklyTimeline
              weekStart={weekStart}
              today={plannerDayStart(calculatedAt)}
              blocks={blocks}
              planningRows={
                <>
                  <RoutineRow days={days} />
                  <TodoRow days={days} />
                </>
              }
              onAdd={(start, trigger) => setEditor({ start, trigger })}
              onEdit={(block, trigger) => setEditor({ start: block.start, block, trigger })}
            />
            <WeeklySummary
              summary={summarizeWeek(blocks, weekStart, calculatedAt)}
              calculatedAt={calculatedAt}
              onRefresh={refresh}
              renderGoal={(id, name, actual) => {
                const goal = targets.data?.find((row) => row.categoryId === id)?.hours;
                return (
                  <>
                    {targets.data && (
                      <GoalHoursField key={week + id} week={week} categoryId={id} name={name} hours={goal} />
                    )}
                    <span className="block text-xs text-secondary">달성률 {attainment(actual, goal)}</span>
                  </>
                );
              }}
            />
          </div>
        </div>
      )}
      {editor && (
        <TimeBlockDialog
          initialStart={editor.start}
          block={editor.block}
          trigger={editor.trigger}
          onClose={closeEditor}
          onCommit={refresh}
        />
      )}
    </>
  );
}
