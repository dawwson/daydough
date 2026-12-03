import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { DaydoughDatabase } from '../../lib/db';
import { DAY, HOUR, parseSeoulHour } from '../../lib/planner-time';
import { deleteTimeBlock, listTimeBlocks, saveTimeBlock } from './repository';

const start = parseSeoulHour('2026-11-30T04:00');
const input = { title: '개발 공부', categoryId: 'study' as const, start, end: start + HOUR };
let database: DaydoughDatabase;

beforeEach(() => {
  database = new DaydoughDatabase(crypto.randomUUID());
});
afterEach(async () => {
  await database.delete();
});

test('맞닿는 블록은 저장하고 겹치는 블록은 거부한다', async () => {
  await saveTimeBlock(input, undefined, database);
  await saveTimeBlock({ ...input, start: start + HOUR, end: start + 2 * HOUR }, undefined, database);
  await expect(saveTimeBlock({ ...input, end: start + 2 * HOUR }, undefined, database)).rejects.toThrow(
    '겹치는',
  );
  expect(await listTimeBlocks(start, start + DAY, database)).toHaveLength(2);
});

test('동시에 요청한 겹치는 블록은 하나만 커밋된다', async () => {
  const results = await Promise.allSettled([
    saveTimeBlock(input, undefined, database),
    saveTimeBlock(input, undefined, database),
  ]);
  expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
  expect(results.filter(({ status }) => status === 'rejected')).toHaveLength(1);
  expect(await listTimeBlocks(start, start + DAY, database)).toHaveLength(1);
});

test('주차 경계를 넘는 블록 한 건을 양쪽 주에서 조회하고 수정과 삭제를 반영한다', async () => {
  const block = await saveTimeBlock({ ...input, start: start - HOUR }, undefined, database);
  expect(await listTimeBlocks(start - 7 * DAY, start, database)).toEqual([block]);
  expect(await listTimeBlocks(start, start + 7 * DAY, database)).toEqual([block]);
  const updated = await saveTimeBlock(input, block.id, database);
  expect(updated.id).toBe(block.id);
  expect(await listTimeBlocks(start - 7 * DAY, start, database)).toEqual([]);
  expect(await listTimeBlocks(start, start + 7 * DAY, database)).toEqual([updated]);
  await deleteTimeBlock(block.id, database);
  expect(await listTimeBlocks(start, start + DAY, database)).toEqual([]);
});
