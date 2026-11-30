import Dexie, { type Table } from 'dexie';
import type { TimeBlock } from './time-block';

export class DaydoughDatabase extends Dexie {
  declare timeBlocks: Table<TimeBlock, string>;

  constructor(name = 'daydough') {
    super(name);
    this.version(1).stores({
      timeBlocks: 'id, end',
    });
  }
}

export const db = new DaydoughDatabase();
