import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { DaydoughDatabase } from '../../lib/db';
import { addTodo, listTodos, removeTodo, renameTodo, setTodoCompleted } from './repository';

test('할 일을 날짜별로 조회하고 이름은 완료 상태를 유지하며 수정한다', async () => {
  const database = new DaydoughDatabase(crypto.randomUUID());
  try {
    const first = await addTodo('2026-11-30', '기록 정리', database);
    const second = await addTodo('2026-12-01', '기록 정리', database);
    await setTodoCompleted(first.id, true, database);
    await renameTodo(first.id, '기록 검토', database);
    expect(await listTodos('2026-11-30', '2026-11-30', database)).toEqual([
      { ...first, name: '기록 검토', completed: true },
    ]);
    await removeTodo(first.id, database);
    expect(await listTodos('2026-11-30', '2026-12-01', database)).toEqual([second]);
  } finally {
    await database.delete();
  }
});
