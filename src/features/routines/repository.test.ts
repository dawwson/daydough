import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { DaydoughDatabase } from '../../lib/db';
import {
  addRoutine,
  hideRoutine,
  listRoutineChecks,
  listRoutines,
  renameRoutine,
  routineVisible,
  setRoutineChecked,
} from './repository';

let database: DaydoughDatabase;
let name: string;
const monday = '2026-11-30';
const tuesday = '2026-12-01';
const wednesday = '2026-12-02';

beforeEach(() => {
  name = crypto.randomUUID();
  database = new DaydoughDatabase(name);
});
afterEach(async () => {
  await database.delete();
});

test('같은 루틴의 체크를 한 날짜에서 해제해도 다른 날짜의 체크는 유지된다', async () => {
  const routine = await addRoutine('독서', monday, database);
  await setRoutineChecked(routine.id, monday, true, database);
  await setRoutineChecked(routine.id, tuesday, true, database);
  await setRoutineChecked(routine.id, tuesday, false, database);
  expect(await listRoutineChecks(monday, tuesday, database)).toEqual([
    { routineId: routine.id, date: monday },
  ]);
});

test('루틴 이름 변경과 비활성화 이후에도 이전 날짜의 체크가 남는다', async () => {
  const routine = await addRoutine('독서', monday, database);
  await setRoutineChecked(routine.id, monday, true, database);
  await setRoutineChecked(routine.id, tuesday, true, database);
  await renameRoutine(routine.id, '아침 독서', database);
  await hideRoutine(routine.id, wednesday, database);
  const [updated] = await listRoutines(database);
  expect(updated).toEqual({ ...routine, name: '아침 독서', inactiveFrom: wednesday });
  expect(routineVisible(updated, tuesday)).toBe(true);
  expect(routineVisible(updated, wednesday)).toBe(false);
  await expect(setRoutineChecked(routine.id, wednesday, true, database)).rejects.toThrow('체크할 수 없는');
  expect(await listRoutineChecks(monday, wednesday, database)).toEqual([
    { routineId: routine.id, date: monday },
    { routineId: routine.id, date: tuesday },
  ]);
});

test('버전 2에서 체크리스트 저장소를 추가해도 기존 목표와 피드백이 유지된다', async () => {
  const previous = new Dexie(name);
  previous.version(1).stores({ timeBlocks: 'id, end' });
  previous.version(2).stores({
    weeklyGoals: 'week',
    categoryGoals: '[week+categoryId], week',
    dailyFeedback: 'date',
    weeklyReflections: 'week',
    categoryEvaluations: '[week+categoryId], week',
  });
  const goal = { week: monday, goal: '시간 기록 시작' };
  const feedback = { date: monday, observation: '기존 피드백' };
  await previous.table('weeklyGoals').add(goal);
  await previous.table('dailyFeedback').add(feedback);
  previous.close();

  await addRoutine('독서', monday, database);
  expect(await database.weeklyGoals.get(monday)).toEqual(goal);
  expect(await database.dailyFeedback.get(monday)).toEqual(feedback);
});

test('시작 전에 목록에서 뺀 미래 루틴은 시작일에도 표시하지 않는다', async () => {
  const routine = await addRoutine('독서', wednesday, database);
  await hideRoutine(routine.id, monday, database);
  const [hidden] = await listRoutines(database);
  expect(hidden.inactiveFrom).toBe(wednesday);
  expect(routineVisible(hidden, wednesday)).toBe(false);
  expect(routineVisible(hidden, '2026-12-07')).toBe(false);
});
