import { TZDate } from '@date-fns/tz';
import { addDays, format, parse, startOfWeek } from 'date-fns';

export const SEOUL = 'Asia/Seoul';
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export function hourCutoff(timestamp: number) {
  const date = new TZDate(timestamp, SEOUL);
  date.setMinutes(0, 0, 0);
  return date.getTime();
}

export function plannerWeekStart(timestamp: number) {
  const shifted = new TZDate(timestamp - 4 * HOUR, SEOUL);
  return startOfWeek(shifted, { weekStartsOn: 1 }).getTime() + 4 * HOUR;
}

export function plannerDayStart(timestamp: number) {
  const shifted = new TZDate(timestamp - 4 * HOUR, SEOUL);
  shifted.setHours(4, 0, 0, 0);
  return shifted.getTime();
}

export function shiftPlannerDays(timestamp: number, amount: number) {
  return addDays(new TZDate(timestamp, SEOUL), amount).getTime();
}

export function formatSeoul(timestamp: number, pattern: string) {
  return format(new TZDate(timestamp, SEOUL), pattern);
}

export function parseSeoulHour(input: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(input)) return NaN;
  const date = parse(input, "yyyy-MM-dd'T'HH:mm", new TZDate(0, SEOUL));
  return date.getTime();
}

export function isSeoulHour(timestamp: number) {
  return Number.isFinite(timestamp) && timestamp === hourCutoff(timestamp);
}
