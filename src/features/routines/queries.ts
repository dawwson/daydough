import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addRoutine,
  hideRoutine,
  listRoutineChecks,
  listRoutines,
  renameRoutine,
  setRoutineChecked,
} from './repository';

const routinesKey = ['routines'];
const checksKey = ['routine-checks'];
type Change =
  | { action: 'add'; name: string; startsOn: string }
  | { action: 'rename'; id: string; name: string }
  | { action: 'hide'; id: string; date: string }
  | { action: 'check'; id: string; date: string; checked: boolean };

export const useRoutines = () => useQuery({ queryKey: routinesKey, queryFn: () => listRoutines() });
export const useRoutineChecks = (first: string, last: string) =>
  useQuery({ queryKey: [...checksKey, first, last], queryFn: () => listRoutineChecks(first, last) });

export function useRoutineChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      switch (change.action) {
        case 'add':
          await addRoutine(change.name, change.startsOn);
          break;
        case 'rename':
          await renameRoutine(change.id, change.name);
          break;
        case 'hide':
          await hideRoutine(change.id, change.date);
          break;
        case 'check':
          await setRoutineChecked(change.id, change.date, change.checked);
          break;
      }
    },
    onSuccess: (_, change) =>
      client.invalidateQueries({ queryKey: change.action === 'check' ? checksKey : routinesKey }),
  });
}
