import type { ReactNode } from 'react';
import { categories } from '../../../lib/categories';
import { DAY, formatSeoul, HOUR } from '../../../lib/planner-time';
import type { TimeBlock } from '../rules';

type Props = {
  weekStart: number;
  today: number;
  blocks: TimeBlock[];
  planningRows: ReactNode;
  onAdd: (start: number, trigger: HTMLElement) => void;
  onEdit: (block: TimeBlock, trigger: HTMLElement) => void;
};

export function WeeklyTimeline({ weekStart, today, blocks, planningRows, onAdd, onEdit }: Props) {
  const days = Array.from({ length: 7 }, (_, day) => weekStart + day * DAY);

  return (
    <div className="weekly-grid" aria-label="위클리 시간표">
      <div className="weekly-day-header weekly-axis">시각</div>
      {days.map((day, index) => (
        <div
          key={day}
          className="weekly-day-header"
          data-today={day === today}
          style={{ gridColumn: index + 2 }}
        >
          {'월화수목금토일'[index]} {formatSeoul(day, 'd')}
          {day === today && <span className="sr-only"> 오늘</span>}
        </div>
      ))}
      {planningRows}
      {Array.from({ length: 24 }, (_, hour) => {
        const label = formatSeoul(weekStart + hour * HOUR, 'HH:mm');
        return (
          <div key={hour} className="weekly-time-label weekly-axis" style={{ gridRow: hour + 4 }}>
            {label}
            {hour >= 20 && <span className="ml-1">+1일</span>}
          </div>
        );
      })}
      {days.map((day, column) => {
        const dayEnd = day + DAY;
        const segments = blocks.filter((block) => block.start < dayEnd && day < block.end);
        return (
          <div key={day} className="contents">
            {Array.from({ length: 24 }, (_, hour) => {
              const start = day + hour * HOUR;
              const covered = segments.some((block) => block.start <= start && start < block.end);
              return covered ? null : (
                <button
                  key={start}
                  type="button"
                  className="weekly-slot"
                  aria-label={formatSeoul(start, 'M월 d일 HH:mm') + ' 기록 추가'}
                  style={{ gridColumn: column + 2, gridRow: hour + 4 }}
                  onClick={(event) => onAdd(start, event.currentTarget)}
                />
              );
            })}
            {segments.map((block) => {
              const start = Math.max(day, block.start);
              const end = Math.min(dayEnd, block.end);
              const category = categories.find(({ id }) => id === block.categoryId);
              return (
                <button
                  key={block.id}
                  type="button"
                  className="weekly-block"
                  data-category={block.categoryId}
                  style={{
                    gridColumn: column + 2,
                    gridRow: (start - day) / HOUR + 4 + ' / span ' + (end - start) / HOUR,
                  }}
                  title={block.title}
                  aria-label={
                    block.title + ' · ' + category?.name + ' · ' + formatSeoul(start, 'M월 d일 HH:mm')
                  }
                  onClick={(event) => onEdit(block, event.currentTarget)}
                >
                  {block.title}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
