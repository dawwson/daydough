import { expect, test } from 'vitest';
import { DAY, HOUR, parseSeoulHour, plannerDayStart, plannerWeekStart } from '../../lib/planner-time';
import { summarizeWeek } from './aggregation';
import { validateBlock, type TimeBlock } from './rules';

const at = (dateTime: string) => Date.parse(dateTime + ':00+09:00');
const monday = at('2026-11-30T04:00');
const study = (start: number, end: number): TimeBlock => ({
  id: 'study-fixture',
  title: '개발 공부',
  categoryId: 'study',
  start,
  end,
});

test('서울 시간 월요일 04시에 주차가 바뀌고 그 전은 일요일에 속한다', () => {
  expect(plannerWeekStart(monday - 1)).toBe(monday - 7 * DAY);
  expect(plannerDayStart(monday - 1)).toBe(monday - DAY);
  expect(plannerWeekStart(monday)).toBe(monday);
  expect(plannerDayStart(monday)).toBe(monday);
});

test('서울 정각만 유효하며 존재하지 않는 날짜와 종료 역전을 거부한다', () => {
  expect(parseSeoulHour('2026-11-30T04:00')).toBe(monday);
  expect(parseSeoulHour('2026-11-31T04:00')).toBeNaN();
  expect(parseSeoulHour('2026-11-30T04:30')).toBeNaN();
  expect(() => validateBlock(study(monday, monday))).toThrow('종료 시각');
});

test('자정을 지난 수면은 04시와 주차 경계에서 나눠 합산한다', () => {
  const block = { ...study(monday - 5 * HOUR, monday + 3 * HOUR), categoryId: 'sleep' as const };
  const first = summarizeWeek([block], monday - 7 * DAY, monday + 3 * HOUR);
  const second = summarizeWeek([block], monday, monday + 3 * HOUR);
  expect(first.rows.find(({ id }) => id === 'sleep')?.hours[6]).toBe(5);
  expect(second.rows.find(({ id }) => id === 'sleep')?.hours[0]).toBe(3);
});

test('완료된 한 시간 단위만 기록과 미기록에 반영한다', () => {
  const block = study(at('2026-11-30T18:00'), at('2026-11-30T20:00'));
  const before = summarizeWeek([block], monday, at('2026-11-30T18:30'));
  const middle = summarizeWeek([block], monday, at('2026-11-30T19:30'));
  const after = summarizeWeek([block], monday, at('2026-11-30T20:00'));
  expect([before.recorded, middle.recorded, after.recorded]).toEqual([0, 1, 2]);
  expect([before.unrecorded, middle.unrecorded, after.unrecorded]).toEqual([14, 14, 14]);
  expect(summarizeWeek([block], monday + 7 * DAY, monday).unrecorded).toBe(0);
});

test('낭비 시간은 버리는 시간 카테고리의 완료된 기록만 합산한다', () => {
  const block = { ...study(monday, monday + HOUR), categoryId: 'waste' as const };
  const other = study(monday + HOUR, monday + 2 * HOUR);
  const summary = summarizeWeek([block, other], monday, monday + 2 * HOUR);
  expect(summary).toMatchObject({ recorded: 2, waste: 1, unrecorded: 0 });
});
