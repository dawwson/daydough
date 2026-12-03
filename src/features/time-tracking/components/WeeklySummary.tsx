import type { ReactNode } from 'react';
import type { CategoryId } from '../../../lib/categories';
import { formatSeoul } from '../../../lib/planner-time';
import type { summarizeWeek } from '../aggregation';

type Props = {
  renderGoal: (id: CategoryId, name: string, actual: number) => ReactNode;
  summary: ReturnType<typeof summarizeWeek>;
  calculatedAt: number;
  onRefresh: () => void;
};

export function WeeklySummary({ renderGoal, summary, calculatedAt, onRefresh }: Props) {
  return (
    <section className="mt-6" aria-labelledby="weekly-summary">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="weekly-summary" className="text-base font-semibold">
          주간 집계
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">기준 {formatSeoul(calculatedAt, 'M/d HH:mm')}</span>
          <button type="button" className="weekly-button" onClick={onRefresh}>
            집계 갱신
          </button>
        </div>
      </div>
      <table className="weekly-summary">
        <colgroup>
          <col className="weekly-summary-label" />
          <col className="weekly-target" />
          <col span={7} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">카테고리</th>
            <th scope="col">목표 시간</th>
            {Array.from('월화수목금토일', (day) => (
              <th key={day} scope="col">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summary.rows.map(({ id, name, hours, total }) => (
            <tr key={id}>
              <th scope="row">
                <span data-category={id} className="weekly-category-mark" />
                {name}
                <span className="block text-xs font-normal text-secondary">
                  {total}시간 · {Number(((total / 168) * 100).toFixed(1))}%
                </span>
              </th>
              <td>{renderGoal(id, name, total)}</td>
              {hours.map((hour, day) => (
                <td key={day}>{hour ? hour + '시간' : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-secondary">
        <p>
          주간 합계 <strong className="text-primary">{summary.recorded}시간</strong>
        </p>
        <p>
          낭비 시간 <strong className="text-primary">{summary.waste}시간</strong>
        </p>
        <p>
          미기록 시간 <strong className="text-primary">{summary.unrecorded}시간</strong>
        </p>
      </div>
    </section>
  );
}
