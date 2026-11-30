import { isCategoryId } from '../../lib/categories';
import { isSeoulHour } from '../../lib/planner-time';
import type { TimeBlock } from '../../lib/time-block';

export type { TimeBlock } from '../../lib/time-block';
export type BlockInput = Omit<TimeBlock, 'id'>;

export class TimeBlockError extends Error {}

export function validateBlock(input: BlockInput) {
  if (!input.title.trim()) throw new TimeBlockError('활동명을 입력하세요.');
  if (!isCategoryId(input.categoryId)) throw new TimeBlockError('카테고리를 선택하세요.');
  if (!isSeoulHour(input.start) || !isSeoulHour(input.end) || input.start >= input.end) {
    throw new TimeBlockError('정각을 입력하고 종료 시각을 시작 이후로 지정하세요.');
  }
}

export function intersects(block: Pick<TimeBlock, 'start' | 'end'>, start: number, end: number) {
  return block.start < end && start < block.end;
}
