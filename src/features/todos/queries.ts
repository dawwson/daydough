import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addTodo, listTodos, removeTodo, renameTodo, setTodoCompleted } from './repository';

const key = ['todos'];
type Change =
  | { action: 'add'; date: string; name: string }
  | { action: 'rename'; id: string; name: string }
  | { action: 'check'; id: string; checked: boolean }
  | { action: 'remove'; id: string };

export const useTodos = (first: string, last: string) =>
  useQuery({ queryKey: [...key, first, last], queryFn: () => listTodos(first, last) });

export function useTodoChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      switch (change.action) {
        case 'add':
          await addTodo(change.date, change.name);
          break;
        case 'rename':
          await renameTodo(change.id, change.name);
          break;
        case 'check':
          await setTodoCompleted(change.id, change.checked);
          break;
        case 'remove':
          await removeTodo(change.id);
          break;
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}
