import { DaydoughDatabase, db } from '../../lib/db';
import { intersects, TimeBlockError, validateBlock, type BlockInput } from './rules';

function overlapping(database: DaydoughDatabase, start: number, end: number) {
  return database.timeBlocks
    .where('end')
    .above(start)
    .filter((block) => intersects(block, start, end));
}

export function listTimeBlocks(start: number, end: number, database = db) {
  return overlapping(database, start, end).sortBy('start');
}

export async function saveTimeBlock(input: BlockInput, id?: string, database = db) {
  const fields = { ...input, title: input.title.trim() };
  validateBlock(fields);
  const block = { ...fields, id: id ?? crypto.randomUUID() };

  return database.transaction('rw', database.timeBlocks, async () => {
    if (id && !(await database.timeBlocks.get(id))) {
      throw new TimeBlockError('이 기록은 이미 삭제되었습니다.');
    }
    const collision = await overlapping(database, block.start, block.end)
      .filter((other) => other.id !== block.id)
      .first();
    if (collision) throw new TimeBlockError('이 시간에 겹치는 기록이 있습니다.');
    if (id) await database.timeBlocks.put(block);
    else await database.timeBlocks.add(block);
    return block;
  });
}

export async function deleteTimeBlock(id: string, database = db) {
  await database.timeBlocks.delete(id);
}
