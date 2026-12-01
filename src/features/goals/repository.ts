import type { CategoryId } from '../../lib/categories';
import { db } from '../../lib/db';
import type { WeeklyGoal } from '../../lib/notes';
import { parseGoalHours } from './rules';

export const readWeeklyGoal = (week: string, database = db) => database.weeklyGoals.get(week);
export const readCategoryGoals = (week: string, database = db) =>
  database.categoryGoals.where('week').equals(week).toArray();

export async function writeWeeklyGoal(week: string, patch: Partial<Omit<WeeklyGoal, 'week'>>, database = db) {
  await database.weeklyGoals.upsert(week, patch);
}

export async function writeCategoryGoal(week: string, categoryId: CategoryId, value: string, database = db) {
  const hours = parseGoalHours(value);
  if (hours === undefined) await database.categoryGoals.delete([week, categoryId]);
  else await database.categoryGoals.put({ week, categoryId, hours });
}
