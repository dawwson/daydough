import type { QueryClient } from '@tanstack/react-query';
import type { DaydoughDatabase } from '../../lib/db';
import type { DraftSaves } from '../../lib/draft-saves';
import type { Backup } from './contract';
import { replaceFromBackup } from './repository';

export function refreshBackupViews(client: QueryClient) {
  return client.refetchQueries({ type: 'active' }, { throwOnError: true });
}

export function waitForMutations(client: QueryClient) {
  if (!client.isMutating()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const unsubscribe = client.getMutationCache().subscribe(() => {
      if (client.isMutating()) return;
      unsubscribe();
      resolve();
    });
  });
}

export async function restoreBackup(
  database: DaydoughDatabase,
  client: QueryClient,
  drafts: DraftSaves,
  backup: Backup,
) {
  const settlingDrafts = drafts.pause();
  try {
    await Promise.all([settlingDrafts, waitForMutations(client)]);
    await client.cancelQueries();
    await replaceFromBackup(database, backup);
    drafts.discardAll();
    try {
      await client.resetQueries({}, { throwOnError: true });
      return 'restored';
    } catch {
      return 'refresh-failed';
    }
  } finally {
    drafts.resume();
  }
}
