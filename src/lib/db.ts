import Dexie, { type Table } from 'dexie';
import type { TimeBlock } from './time-block';
import type { CategoryEvaluation, DailyFeedback, WeeklyCategoryGoal, WeeklyGoal, WeeklyReflection } from './notes';
import type { CategoryId } from './categories';

export class DaydoughDatabase extends Dexie {
  declare timeBlocks: Table<TimeBlock, string>;

  declare weeklyGoals: Table<WeeklyGoal, string>;
  declare categoryGoals: Table<WeeklyCategoryGoal, [string, CategoryId]>;
  declare dailyFeedback: Table<DailyFeedback, string>;
  declare weeklyReflections: Table<WeeklyReflection, string>;
  declare categoryEvaluations: Table<CategoryEvaluation, [string, CategoryId]>;

  constructor(name = 'daydough') {
    super(name);
    this.version(1).stores({
      timeBlocks: 'id, end',
    });
    this.version(2).stores({
      weeklyGoals: 'week',
      categoryGoals: '[week+categoryId], week',
      dailyFeedback: 'date',
      weeklyReflections: 'week',
      categoryEvaluations: '[week+categoryId], week',
    });
  }
}

export const db = new DaydoughDatabase();
