import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { DaydoughDatabase } from '../../lib/db';
import { readCategoryGoals, writeCategoryGoal } from '../goals/repository';
import { readEvaluations, readReflection, writeEvaluation, writeReflection } from './repository';

let name: string;
let database: DaydoughDatabase;

beforeEach(() => {
  name = crypto.randomUUID();
  database = new DaydoughDatabase(name);
});
afterEach(async () => {
  await database.delete();
});

test('버전 1에서 갱신해도 기존 시간 블록을 그대로 읽을 수 있다', async () => {
  const old = new Dexie(name);
  old.version(1).stores({ timeBlocks: 'id, end' });
  const block = { id: crypto.randomUUID(), title: '이전 기록', categoryId: 'study', start: 0, end: 3600000 };
  await old.table('timeBlocks').add(block);
  old.close();
  expect(await database.timeBlocks.get(block.id)).toEqual(block);
  await writeReflection('2026-11-30', { result: '새 회고' }, database);
  expect(await database.timeBlocks.count()).toBe(1);
});

test('같은 주의 회고와 수면 평가는 독립적이며 같은 기록의 다른 필드도 유지한다', async () => {
  const week = '2026-11-30';
  await writeReflection(week, { nextApplication: '다음 주 계획' }, database);
  await writeEvaluation(week, 'sleep', { cause: '수면 기록' }, database);
  await writeEvaluation(week, 'sleep', { satisfaction: '상' }, database);
  await writeReflection(week, { result: '이번 주 결과' }, database);
  expect(await readReflection(week, database)).toEqual({
    week,
    nextApplication: '다음 주 계획',
    result: '이번 주 결과',
  });
  expect(await readEvaluations(week, database)).toEqual([
    {
      week,
      categoryId: 'sleep',
      cause: '수면 기록',
      satisfaction: '상',
    },
  ]);
});

test('목표 0을 저장하고 셀을 비우면 미설정으로 돌리며 소수는 거부한다', async () => {
  const week = '2026-11-30';
  await writeCategoryGoal(week, 'study', '0', database);
  expect(await readCategoryGoals(week, database)).toEqual([{ week, categoryId: 'study', hours: 0 }]);
  await expect(writeCategoryGoal(week, 'study', '1.5', database)).rejects.toThrow('정수');
  await writeCategoryGoal(week, 'study', '', database);
  expect(await readCategoryGoals(week, database)).toEqual([]);
});
