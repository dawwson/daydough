export interface Todo {
  id: string;
  date: string;
  name: string;
  completed: boolean;
}

export interface Routine {
  id: string;
  name: string;
  registeredOn: string;
  inactiveFrom?: string;
}

export interface RoutineCheck {
  routineId: string;
  date: string;
}

export function checklistName(input: string) {
  const name = input.trim();
  if (!name) throw new Error('이름을 입력하세요.');
  return name;
}
