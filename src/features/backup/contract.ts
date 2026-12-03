import { categories } from '../../lib/categories';
import type { Todo, Routine, RoutineCheck } from '../../lib/checklist-records';
import type {
  WeeklyGoal,
  WeeklyCategoryGoal,
  DailyFeedback,
  WeeklyReflection,
  CategoryEvaluation,
} from '../../lib/notes';
import type { TimeBlock } from '../../lib/time-block';
import { formatSeoul, parseSeoulHour, plannerWeekStart } from '../../lib/planner-time';
import { validateBlock } from '../time-tracking/rules';

export const backupTables = [
  'timeBlocks',
  'weeklyGoals',
  'categoryGoals',
  'dailyFeedback',
  'weeklyReflections',
  'categoryEvaluations',
  'todos',
  'routines',
  'routineChecks',
] as const;
type TableName = (typeof backupTables)[number];
export type BackupData = {
  timeBlocks: TimeBlock[];
  weeklyGoals: WeeklyGoal[];
  categoryGoals: WeeklyCategoryGoal[];
  dailyFeedback: DailyFeedback[];
  weeklyReflections: WeeklyReflection[];
  categoryEvaluations: CategoryEvaluation[];
  todos: Todo[];
  routines: Routine[];
  routineChecks: RoutineCheck[];
};
export type Backup = { formatVersion: 1; data: BackupData };

type RecordValue = Record<string, unknown>;
const object = (value: unknown): value is RecordValue =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const uuid = (value: unknown) =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const name = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const date = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const timestamp = parseSeoulHour(value + 'T04:00');
  return Number.isFinite(timestamp) && formatSeoul(timestamp, 'yyyy-MM-dd') === value;
};
const week = (value: unknown) =>
  date(value) && formatSeoul(plannerWeekStart(parseSeoulHour(value + 'T04:00')), 'yyyy-MM-dd') === value;
const category = (value: unknown) => categories.find(({ id }) => id === value);

function optionalText(row: RecordValue, fields: string[]) {
  return fields.every((field) => row[field] === undefined || typeof row[field] === 'string');
}

const rules: Record<TableName, { key: string[]; valid: (row: RecordValue) => unknown }> = {
  timeBlocks: {
    key: ['id'],
    valid: (row) => {
      const { title, start, end, categoryId } = row;
      const match = category(categoryId);
      if (
        !uuid(row.id) ||
        typeof title !== 'string' ||
        typeof start !== 'number' ||
        typeof end !== 'number' ||
        !match ||
        !optionalText(row, ['memo'])
      )
        return false;
      try {
        validateBlock({ title, start, end, categoryId: match.id });
        return true;
      } catch {
        return false;
      }
    },
  },
  weeklyGoals: {
    key: ['week'],
    valid: (row) => week(row.week) && optionalText(row, ['goal', 'application']),
  },
  categoryGoals: {
    key: ['week', 'categoryId'],
    valid: (row) =>
      week(row.week) &&
      category(row.categoryId) &&
      typeof row.hours === 'number' &&
      Number.isSafeInteger(row.hours) &&
      row.hours >= 0,
  },
  dailyFeedback: {
    key: ['date'],
    valid: (row) => date(row.date) && optionalText(row, ['observation', 'gratitude', 'application']),
  },
  weeklyReflections: {
    key: ['week'],
    valid: (row) =>
      week(row.week) && optionalText(row, ['result', 'cause', 'unexpected', 'keepOrDrop', 'nextApplication']),
  },
  categoryEvaluations: {
    key: ['week', 'categoryId'],
    valid: (row) => {
      const mode = category(row.categoryId)?.evaluation;
      if (!mode || !week(row.week) || !optionalText(row, ['cause', 'nextApplication', 'improvement']))
        return false;
      if (
        row.satisfaction !== undefined &&
        (mode !== 'satisfaction' || !['상', '중', '하'].some((value) => value === row.satisfaction))
      )
        return false;
      return mode === 'usage' ? row.nextApplication === undefined : row.improvement === undefined;
    },
  },
  todos: {
    key: ['id'],
    valid: (row) => uuid(row.id) && date(row.date) && name(row.name) && typeof row.completed === 'boolean',
  },
  routines: {
    key: ['id'],
    valid: (row) =>
      uuid(row.id) &&
      name(row.name) &&
      date(row.registeredOn) &&
      (row.inactiveFrom === undefined || (date(row.inactiveFrom) && row.inactiveFrom >= row.registeredOn)),
  },
  routineChecks: { key: ['routineId', 'date'], valid: (row) => uuid(row.routineId) && date(row.date) },
};

export function parseBackup(source: string): Backup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error('올바른 JSON 파일을 선택하세요.');
  }
  if (!object(parsed) || parsed.formatVersion !== 1) throw new Error('지원하지 않는 백업 버전입니다.');
  if (!object(parsed.data)) throw new Error('백업 데이터가 없습니다.');

  for (const table of backupTables) {
    const rows = parsed.data[table];
    if (!Array.isArray(rows)) throw new Error(`${table} 목록이 없습니다.`);
    const rule = rules[table];
    const keys = new Set<string>();
    for (const [index, row] of rows.entries()) {
      if (!object(row) || !rule.valid(row))
        throw new Error(`${table}의 ${index + 1}번째 항목이 올바르지 않습니다.`);
      const key = JSON.stringify(rule.key.map((field) => row[field]));
      if (keys.has(key)) throw new Error(`${table}에 중복된 기록이 있습니다.`);
      keys.add(key);
    }
  }

  const data = parsed.data as BackupData;
  const blocks = [...data.timeBlocks].sort((a, b) => a.start - b.start);
  if (blocks.some((block, index) => index > 0 && blocks[index - 1].end > block.start)) {
    throw new Error('겹치는 시간 블록이 있습니다.');
  }
  const routines = new Map(data.routines.map((routine) => [routine.id, routine]));
  if (
    data.routineChecks.some((check) => {
      const routine = routines.get(check.routineId);
      return !routine || check.date < routine.registeredOn;
    })
  ) {
    throw new Error('루틴 체크의 참조 또는 날짜가 올바르지 않습니다.');
  }
  return { formatVersion: 1, data };
}
