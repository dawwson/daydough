import { useQuery } from '@tanstack/react-query';
import { readCategoryGoals, readWeeklyGoal } from './repository';

export const weeklyGoalKey = (week: string) => ['weekly-goal', week];
export const categoryGoalsKey = (week: string) => ['category-goals', week];

export function useWeeklyGoal(week: string) {
  return useQuery({
    queryKey: weeklyGoalKey(week),
    queryFn: async () => (await readWeeklyGoal(week)) ?? null,
  });
}

export function useCategoryGoals(week: string) {
  return useQuery({ queryKey: categoryGoalsKey(week), queryFn: () => readCategoryGoals(week) });
}
