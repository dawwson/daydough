import { createContext, useContext, useSyncExternalStore } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { DraftSaves } from './draft-saves';

export const DraftContext = createContext<DraftSaves | null>(null);

export function useDraft(
  key: string,
  record: string,
  stored: string,
  write: (value: string) => Promise<void>,
  queryKey: QueryKey,
) {
  const drafts = useContext(DraftContext);
  if (!drafts) throw new Error('저장 컨텍스트가 필요합니다.');
  const client = useQueryClient();
  const entry = useSyncExternalStore(drafts.subscribe, () => drafts.get(key));

  const change = (value: string, mode: 'auto' | 'compose' | 'manual') => {
    drafts.change(
      key,
      record,
      value,
      async (text) => {
        await write(text);
        await client.invalidateQueries({ queryKey });
      },
      mode,
    );
  };

  return {
    value: entry && entry.status !== 'saved' ? entry.value : stored,
    status: entry?.status,
    error: entry?.error,
    change,
    flush: () => drafts.flush(key),
    discard: () => drafts.discard(key),
  };
}
