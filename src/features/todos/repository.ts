import { checklistName } from '../../lib/checklist-records';
import { db } from '../../lib/db';

export const listTodos = (first: string, last: string, database = db) =>
  database.todos.where('date').between(first, last, true, true).toArray();

export async function addTodo(date: string, input: string, database = db) {
  const todo = { id: crypto.randomUUID(), date, name: checklistName(input), completed: false };
  await database.todos.add(todo);
  return todo;
}

export async function renameTodo(id: string, input: string, database = db) {
  if (!(await database.todos.update(id, { name: checklistName(input) }))) {
    throw new Error('이 할 일은 이미 삭제되었습니다.');
  }
}

export async function setTodoCompleted(id: string, completed: boolean, database = db) {
  if (!(await database.todos.update(id, { completed }))) {
    throw new Error('이 할 일은 이미 삭제되었습니다.');
  }
}

export const removeTodo = (id: string, database = db) => database.todos.delete(id);
