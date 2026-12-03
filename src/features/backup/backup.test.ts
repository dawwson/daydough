import 'fake-indexeddb/auto';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DaydoughDatabase } from '../../lib/db';
import { DraftSaves } from '../../lib/draft-saves';
import { parseSeoulHour } from '../../lib/planner-time';
import { parseBackup } from './contract';
import { exportBackup } from './repository';
import { refreshBackupViews, restoreBackup } from './restore';

const id = '12345678-1234-4234-8234-123456789abc';
let database: DaydoughDatabase;

beforeEach(() => {
  database = new DaydoughDatabase(crypto.randomUUID());
});
afterEach(async () => {
  await database.delete();
});

async function fixture() {
  await database.timeBlocks.add({
    id,
    title: '점심',
    categoryId: 'other',
    start: parseSeoulHour('2026-11-30T12:00'),
    end: parseSeoulHour('2026-11-30T13:00'),
  });
  await database.categoryEvaluations.add({ week: '2026-11-30', categoryId: 'other', satisfaction: '중' });
  await database.todos.add({ id, date: '2026-11-30', name: '이전 할 일', completed: false });
  return exportBackup(database);
}

describe('JSON 백업과 복원', () => {
  it('기타 기록과 평가를 그대로 읽고 기존 카테고리만 사용한 백업도 허용한다', async () => {
    const backup = await fixture();
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
    backup.data.timeBlocks[0].categoryId = 'study';
    backup.data.categoryEvaluations = [];
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it('잘못된 버전, 카테고리, 참조, 중복과 겹침을 거부하고 저장 데이터는 유지한다', async () => {
    const original = await fixture();
    function invalid(change: (backup: typeof original) => void) {
      const backup = structuredClone(original);
      change(backup);
      expect(() => parseBackup(JSON.stringify(backup))).toThrow();
    }
    expect(() => parseBackup(JSON.stringify({ ...original, formatVersion: 2 }))).toThrow();
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...original,
          data: { ...original.data, timeBlocks: [{ ...original.data.timeBlocks[0], categoryId: 'unknown' }] },
        }),
      ),
    ).toThrow();
    invalid(({ data }) => data.routineChecks.push({ routineId: id, date: '2026-11-30' }));
    invalid(({ data }) => data.timeBlocks.push(data.timeBlocks[0]));
    invalid(({ data }) => data.timeBlocks.push({ ...data.timeBlocks[0], id: crypto.randomUUID() }));
    expect(await exportBackup(database)).toEqual(original);
  });

  it('교체 중 쓰기 실패 시 전체 트랜잭션을 롤백하고 초안과 이후 저장을 보존한다', async () => {
    const original = await fixture();
    const backup = structuredClone(original);
    backup.data.timeBlocks[0].title = '새 점심';
    const drafts = new DraftSaves();
    const save = vi.fn(async () => {});
    drafts.change('goal', 'week', '원래 초안', save, 'auto');
    database.todos.hook('creating', () => {
      throw new Error('쓰기 실패');
    });

    await expect(restoreBackup(database, new QueryClient(), drafts, backup)).rejects.toThrow();
    expect(await exportBackup(database)).toEqual(original);
    expect(drafts.get('goal')?.value).toBe('원래 초안');
    expect(save).not.toHaveBeenCalled();
    expect(await drafts.flush('goal')).toBe(true);
    expect(save).toHaveBeenCalledWith('원래 초안');
  });

  it('커밋 후 조회 실패 시 복원 데이터를 유지하고 조회만 재시도한다', async () => {
    const backup = await fixture();
    backup.data.timeBlocks[0].title = '복원된 점심';
    backup.data.todos = [];
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const read = vi.fn(() => database.timeBlocks.toArray());
    const observer = new QueryObserver(client, { queryKey: ['blocks'], queryFn: read });
    await observer.refetch();
    const unsubscribe = observer.subscribe(() => {});
    const drafts = new DraftSaves();
    const save = vi.fn(async () => {});
    drafts.change('goal', 'week', '폐기할 초안', save, 'auto');

    try {
      read.mockRejectedValueOnce(new Error('재조회 실패'));
      expect(await restoreBackup(database, client, drafts, backup)).toBe('refresh-failed');
      expect(await exportBackup(database)).toEqual(backup);
      expect(drafts.get('goal')).toBeUndefined();
      drafts.change('new', 'week', '복원 이후 초안', save, 'manual');
      expect(await drafts.flush('new')).toBe(true);
      expect(save.mock.calls).toEqual([['복원 이후 초안']]);

      await database.timeBlocks.update(id, { title: '복원 이후 수정' });
      await refreshBackupViews(client);
      expect(client.getQueryData(['blocks'])).toEqual([
        { ...backup.data.timeBlocks[0], title: '복원 이후 수정' },
      ]);
    } finally {
      unsubscribe();
      client.clear();
    }
  });
});
