import type { ReactNode } from 'react';
import { DAY, formatSeoul, plannerWeekStart, shiftPlannerDays } from '../lib/planner-time';

export type WeekProps = {
  weekStart: number;
  onWeekChange: (weekStart: number) => void;
};

export function WeekHeader({
  title,
  weekStart,
  onWeekChange,
  children,
}: WeekProps & { title: string; children?: ReactNode }) {
  const range = formatSeoul(weekStart, 'yyyy.MM.dd') + '–' + formatSeoul(weekStart + 6 * DAY, 'MM.dd');
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-divider pb-4">
      <h1 className="text-page-title font-semibold">{title}</h1>
      <div className="flex flex-wrap items-center gap-2 tabular-nums">
        <button
          type="button"
          className="weekly-button"
          aria-label="이전 주"
          onClick={() => onWeekChange(shiftPlannerDays(weekStart, -7))}
        >
          ‹
        </button>
        <span aria-live="polite">{range}</span>
        <button
          type="button"
          className="weekly-button"
          aria-label="다음 주"
          onClick={() => onWeekChange(shiftPlannerDays(weekStart, 7))}
        >
          ›
        </button>
        <button
          type="button"
          className="weekly-button"
          onClick={() => onWeekChange(plannerWeekStart(Date.now()))}
        >
          오늘
        </button>
        {children}
      </div>
    </header>
  );
}
