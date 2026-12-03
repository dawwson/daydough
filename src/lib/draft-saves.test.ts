import { afterEach, expect, test, vi } from 'vitest';
import { DraftSaves } from './draft-saves';

afterEach(() => vi.useRealTimers());

test('한글 조합 중에는 저장하지 않고 마지막 입력으로부터 500ms 뒤에 저장한다', async () => {
  vi.useFakeTimers();
  const drafts = new DraftSaves();
  const write = vi.fn<(_value: string) => Promise<void>>().mockResolvedValue(undefined);
  drafts.change('field', 'date', 'ㅎ', write, 'compose');
  await vi.advanceTimersByTimeAsync(600);
  expect(write).not.toHaveBeenCalled();
  drafts.change('field', 'date', '한', write, 'auto');
  await vi.advanceTimersByTimeAsync(450);
  drafts.change('field', 'date', '한글', write, 'auto');
  await vi.advanceTimersByTimeAsync(499);
  expect(write).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(write).toHaveBeenCalledExactlyOnceWith('한글');
});

test('이동 전 예약 저장을 실행하고 같은 기록의 쓰기를 순서대로 처리한다', async () => {
  vi.useFakeTimers();
  const drafts = new DraftSaves();
  let release!: () => void;
  const first = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  const second = vi.fn<(_value: string) => Promise<void>>().mockResolvedValue(undefined);
  drafts.change('one', 'day', '첫 입력', first, 'auto');
  const inFlight = drafts.flush('one');
  drafts.change('two', 'day', '둘째 입력', second, 'auto');
  const leaving = drafts.flushAll();
  await vi.advanceTimersByTimeAsync(0);
  expect(second).not.toHaveBeenCalled();
  release();
  expect(await inFlight).toBe(true);
  expect(await leaving).toBe(true);
  expect(first).toHaveBeenCalledExactlyOnceWith('첫 입력');
  expect(second).toHaveBeenCalledExactlyOnceWith('둘째 입력');
});

test('저장이 실패하면 초안을 유지하고 같은 값으로 재시도한다', async () => {
  const drafts = new DraftSaves();
  const write = vi
    .fn<(_value: string) => Promise<void>>()
    .mockRejectedValueOnce(new Error('쓰기 실패'))
    .mockResolvedValueOnce(undefined);
  drafts.change('field', 'day', '보존할 초안', write, 'manual');
  expect(await drafts.flushAll()).toBe(false);
  expect(drafts.get('field')).toMatchObject({ value: '보존할 초안', status: 'error' });
  expect(await drafts.flush('field')).toBe(true);
  expect(write.mock.calls).toEqual([['보존할 초안'], ['보존할 초안']]);
});
