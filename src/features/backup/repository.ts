import type { DaydoughDatabase } from '../../lib/db';
import { backupTables, type Backup, type BackupData } from './contract';

export function exportBackup(database: DaydoughDatabase): Promise<Backup> {
  return database.transaction(
    'r',
    backupTables.map((name) => database[name]),
    async () => {
      const entries = await Promise.all(
        backupTables.map(async (name) => [name, await database[name].toArray()]),
      );
      return { formatVersion: 1, data: Object.fromEntries(entries) as BackupData };
    },
  );
}

export function replaceFromBackup(database: DaydoughDatabase, backup: Backup) {
  return database.transaction(
    'rw',
    backupTables.map((name) => database[name]),
    async () => {
      for (const name of backupTables) {
        const table = database.table(name);
        await table.clear();
        await table.bulkAdd(backup.data[name]);
      }
    },
  );
}
