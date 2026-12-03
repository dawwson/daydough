import { useQuery } from '@tanstack/react-query';
import { readDailyFeedback, readEvaluations, readReflection } from './repository';

export const dailyFeedbackKey = (date: string) => ['daily-feedback', date];
export const reflectionKey = (week: string) => ['weekly-reflection', week];
export const evaluationsKey = (week: string) => ['category-evaluations', week];

export function useDailyFeedback(date: string) {
  return useQuery({
    queryKey: dailyFeedbackKey(date),
    queryFn: async () => (await readDailyFeedback(date)) ?? null,
  });
}

export function useReflection(week: string) {
  return useQuery({
    queryKey: reflectionKey(week),
    queryFn: async () => (await readReflection(week)) ?? null,
  });
}

export function useEvaluations(week: string) {
  return useQuery({ queryKey: evaluationsKey(week), queryFn: () => readEvaluations(week) });
}
