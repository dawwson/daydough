import { useEffect, useState } from 'react';
import { summarizeWeek } from '../features/time-tracking/aggregation';
import { TimeBlockDialog } from '../features/time-tracking/components/TimeBlockDialog';
import { WeeklySummary } from '../features/time-tracking/components/WeeklySummary';
import { WeeklyTimeline } from '../features/time-tracking/components/WeeklyTimeline';
import { useTimeBlocks } from '../features/time-tracking/queries';
import type { TimeBlock } from '../features/time-tracking/rules';
import { DAY, formatSeoul, hourCutoff, plannerDayStart, plannerWeekStart, shiftPlannerDays } from '../lib/planner-time';
import './weekly.css';

type Editor = { start: number; trigger: HTMLElement; block?: TimeBlock };
type Props = { weekStart: number; onWeekChange: (weekStart: number) => void };

export function WeeklyPage({ weekStart, onWeekChange }: Props) {
  const [calculatedAt, setCalculatedAt] = useState(Date.now);
  const [editor, setEditor] = useState<Editor>();
  const query = useTimeBlocks(weekStart);
  const refresh = () => setCalculatedAt(Date.now());

  useEffect(() => {
    function onVisible() {
      if (!document.hidden) setCalculatedAt(Date.now());
    }
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  function moveWeek(start: number) {
    onWeekChange(start);
    refresh();
  }

  function closeEditor() {
    const trigger = editor?.trigger;
    setEditor(undefined);
    requestAnimationFrame(() => {
      (trigger?.isConnected ? trigger : document.getElementById('add-time-block'))?.focus();
    });
  }

  const now = Date.now();
  const range = formatSeoul(weekStart, 'yyyy.MM.dd') + '–' + formatSeoul(weekStart + 6 * DAY, 'MM.dd');
  const blocks = query.data;

  return (
    <>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-divider pb-4">
        <h1 className="text-page-title font-semibold">시간 기록</h1>
        <div className="flex flex-wrap items-center gap-2 tabular-nums">
          <button type="button" className="weekly-button" aria-label="이전 주" onClick={() => moveWeek(shiftPlannerDays(weekStart, -7))}>‹</button>
          <span aria-live="polite">{range}</span>
          <button type="button" className="weekly-button" aria-label="다음 주" onClick={() => moveWeek(shiftPlannerDays(weekStart, 7))}>›</button>
          <button type="button" className="weekly-button" onClick={() => moveWeek(plannerWeekStart(Date.now()))}>오늘</button>
          <button type="button" id="add-time-block" className="weekly-button weekly-primary" disabled={!blocks}
            onClick={(event) => setEditor({ start: plannerWeekStart(now) === weekStart ? hourCutoff(now) : weekStart, trigger: event.currentTarget })}>
            + 기록
          </button>
        </div>
      </header>
      {query.isPending && <p role="status" className="text-secondary">시간 기록을 불러오는 중입니다.</p>}
      {query.isError && (
        <div role="alert" className="mb-4 flex items-center gap-2 text-red-700">
          시간 기록을 불러오지 못했습니다.
          <button type="button" className="weekly-button" onClick={() => void query.refetch()}>다시 시도</button>
        </div>
      )}
      {blocks && (
        <div className="max-h-[calc(100dvh-8rem)] overflow-auto max-md:max-h-[70dvh]">
          <div className="weekly-sheet">
            <WeeklyTimeline weekStart={weekStart} today={plannerDayStart(calculatedAt)} blocks={blocks}
              onAdd={(start, trigger) => setEditor({ start, trigger })}
              onEdit={(block, trigger) => setEditor({ start: block.start, block, trigger })} />
            <WeeklySummary summary={summarizeWeek(blocks, weekStart, calculatedAt)} calculatedAt={calculatedAt} onRefresh={refresh} />
          </div>
        </div>
      )}
      {editor && <TimeBlockDialog initialStart={editor.start} block={editor.block} trigger={editor.trigger}
        onClose={closeEditor} onCommit={refresh} />}
    </>
  );
}
