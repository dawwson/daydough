import { categories } from '../../lib/categories';
import { DAY, HOUR, hourCutoff } from '../../lib/planner-time';
import type { TimeBlock } from './rules';

export function summarizeWeek(blocks: TimeBlock[], weekStart: number, now: number) {
  const cutoff = hourCutoff(now);
  const rows = categories.map((category) => {
    const hours = Array<number>(7).fill(0);
    for (const block of blocks) {
      if (block.categoryId !== category.id) continue;
      for (let day = 0; day < hours.length; day++) {
        const dayStart = weekStart + day * DAY;
        const overlap = Math.max(
          0,
          Math.min(block.end, dayStart + DAY, cutoff) - Math.max(block.start, dayStart),
        );
        hours[day] += overlap / HOUR;
      }
    }
    return { ...category, hours, total: hours.reduce((sum, value) => sum + value, 0) };
  });
  const recorded = rows.reduce((sum, row) => sum + row.total, 0);
  const elapsed = Math.max(0, Math.min(cutoff - weekStart, 7 * DAY)) / HOUR;
  return {
    rows,
    recorded,
    unrecorded: Math.max(0, elapsed - recorded),
    waste: rows.find(({ id }) => id === 'waste')?.total ?? 0,
  };
}
