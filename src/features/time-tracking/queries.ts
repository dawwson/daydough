import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DAY } from '../../lib/planner-time';
import { deleteTimeBlock, listTimeBlocks, saveTimeBlock } from './repository';
import type { BlockInput } from './rules';

const blocksKey = ['time-blocks'];

export function useTimeBlocks(weekStart: number) {
  return useQuery({
    queryKey: [...blocksKey, weekStart],
    queryFn: () => listTimeBlocks(weekStart, weekStart + 7 * DAY),
  });
}

export function useTimeBlockChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: { input: BlockInput; id?: string } | { remove: string }) => {
      if ('remove' in change) await deleteTimeBlock(change.remove);
      else await saveTimeBlock(change.input, change.id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: blocksKey }),
  });
}
