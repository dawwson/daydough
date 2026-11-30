import type { CategoryId } from './categories';

export interface TimeBlock {
  id: string;
  title: string;
  categoryId: CategoryId;
  start: number;
  end: number;
  memo?: string;
}
