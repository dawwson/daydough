import { useState } from 'react';
import { SavedText } from '../components/SavedField';
import { WeekHeader, type WeekProps } from '../components/WeekHeader';
import { dailyFeedbackKey, useDailyFeedback } from '../features/feedback/queries';
import { writeDailyFeedback } from '../features/feedback/repository';
import { DAY, formatSeoul, plannerDayStart } from '../lib/planner-time';

const fields = [
  ['observation', '보고 느낀 것'],
  ['gratitude', '감사한 일'],
  ['application', '적용할 것'],
] as const;

export function DailyFeedbackPage({
  weekStart,
  onWeekChange,
  navigate,
}: WeekProps & {
  navigate: (action: () => void) => void;
}) {
  const [selection, setSelection] = useState<{ week: number; day: number }>();
  const today = plannerDayStart(Date.now());
  const defaultDay = today >= weekStart && today < weekStart + 7 * DAY ? today : weekStart;
  const selected = selection?.week === weekStart ? selection.day : defaultDay;
  const date = formatSeoul(selected, 'yyyy-MM-dd');
  const feedback = useDailyFeedback(date);
  const record = 'daily:' + date;

  return (
    <>
      <WeekHeader title="데일리 피드백" weekStart={weekStart} onWeekChange={onWeekChange} />
      <div className="grid gap-5 md:grid-cols-[148px_minmax(0,1fr)]">
        <div
          aria-label="피드백 날짜"
          className="grid content-start gap-1 md:border-r md:border-divider md:pr-3"
        >
          {Array.from('월화수목금토일', (day, index) => {
            const value = weekStart + index * DAY;
            return (
              <button
                type="button"
                key={value}
                aria-pressed={selected === value}
                className="rounded-control px-3 py-2 text-left hover:bg-hover aria-pressed:bg-accent-soft aria-pressed:font-semibold aria-pressed:text-accent-text"
                onClick={() => navigate(() => setSelection({ week: weekStart, day: value }))}
              >
                {formatSeoul(value, 'MM.dd')} {day}
              </button>
            );
          })}
        </div>
        <section className="grid content-start gap-3" aria-label={date + ' 피드백'}>
          <h2 className="text-base font-semibold">
            {formatSeoul(selected, 'M월 d일')} {'월화수목금토일'[(selected - weekStart) / DAY]}요일
          </h2>
          {feedback.isPending && <p role="status">피드백을 불러오는 중입니다.</p>}
          {feedback.isError && (
            <p role="alert">
              피드백을 불러오지 못했습니다.{' '}
              <button type="button" className="underline" onClick={() => void feedback.refetch()}>
                다시 시도
              </button>
            </p>
          )}
          {feedback.data !== undefined &&
            fields.map(([field, label]) => (
              <SavedText
                key={record + field}
                id={record + ':' + field}
                record={record}
                label={label}
                stored={feedback.data?.[field]}
                write={(value) => writeDailyFeedback(date, { [field]: value })}
                queryKey={dailyFeedbackKey(date)}
              />
            ))}
        </section>
      </div>
    </>
  );
}
