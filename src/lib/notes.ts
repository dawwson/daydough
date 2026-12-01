import type { CategoryId } from './categories';

export interface WeeklyGoal {
  week: string;
  goal?: string;
  application?: string;
}

export interface WeeklyCategoryGoal {
  week: string;
  categoryId: CategoryId;
  hours: number;
}

export interface DailyFeedback {
  date: string;
  observation?: string;
  gratitude?: string;
  application?: string;
}

export interface WeeklyReflection {
  week: string;
  result?: string;
  cause?: string;
  unexpected?: string;
  keepOrDrop?: string;
  nextApplication?: string;
}

export interface CategoryEvaluation {
  week: string;
  categoryId: CategoryId;
  cause?: string;
  nextApplication?: string;
  improvement?: string;
  satisfaction?: '상' | '중' | '하';
}
