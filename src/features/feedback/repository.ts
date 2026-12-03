import type { CategoryId } from '../../lib/categories';
import { db } from '../../lib/db';
import type { CategoryEvaluation, DailyFeedback, WeeklyReflection } from '../../lib/notes';

export const readDailyFeedback = (date: string, database = db) => database.dailyFeedback.get(date);
export const readReflection = (week: string, database = db) => database.weeklyReflections.get(week);
export const readEvaluations = (week: string, database = db) =>
  database.categoryEvaluations.where('week').equals(week).toArray();

export async function writeDailyFeedback(
  date: string,
  patch: Partial<Omit<DailyFeedback, 'date'>>,
  database = db,
) {
  await database.dailyFeedback.upsert(date, patch);
}

export async function writeReflection(
  week: string,
  patch: Partial<Omit<WeeklyReflection, 'week'>>,
  database = db,
) {
  await database.weeklyReflections.upsert(week, patch);
}

export async function writeEvaluation(
  week: string,
  categoryId: CategoryId,
  patch: Partial<Omit<CategoryEvaluation, 'week' | 'categoryId'>>,
  database = db,
) {
  await database.categoryEvaluations.upsert([week, categoryId], patch);
}
