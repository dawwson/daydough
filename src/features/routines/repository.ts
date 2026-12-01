import { checklistName, type Routine } from '../../lib/checklist-records';
import { db } from '../../lib/db';

export const listRoutines = (database = db) => database.routines.toArray();
export const listRoutineChecks = (first: string, last: string, database = db) =>
  database.routineChecks.where('date').between(first, last, true, true).toArray();

export function routineVisible(routine: Routine, date: string) {
  return routine.registeredOn <= date && (!routine.inactiveFrom || date < routine.inactiveFrom);
}

export async function addRoutine(input: string, startsOn: string, database = db) {
  const routine = { id: crypto.randomUUID(), name: checklistName(input), registeredOn: startsOn };
  await database.routines.add(routine);
  return routine;
}

export async function renameRoutine(id: string, input: string, database = db) {
  if (!(await database.routines.update(id, { name: checklistName(input) }))) {
    throw new Error('루틴을 찾을 수 없습니다.');
  }
}

export async function hideRoutine(id: string, date: string, database = db) {
  await database.transaction('rw', database.routines, async () => {
    const routine = await database.routines.get(id);
    if (!routine) throw new Error('루틴을 찾을 수 없습니다.');
    if (routine.inactiveFrom) return;
    const inactiveFrom = date < routine.registeredOn ? routine.registeredOn : date;
    await database.routines.update(id, { inactiveFrom });
  });
}

export async function setRoutineChecked(routineId: string, date: string, checked: boolean, database = db) {
  await database.transaction('rw', database.routines, database.routineChecks, async () => {
    const routine = await database.routines.get(routineId);
    if (!routine || !routineVisible(routine, date)) throw new Error('이 날짜에 체크할 수 없는 루틴입니다.');
    if (checked) await database.routineChecks.put({ routineId, date });
    else await database.routineChecks.delete([routineId, date]);
  });
}
