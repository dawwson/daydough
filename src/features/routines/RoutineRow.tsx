import { useRef, useState } from 'react';
import { ChecklistNameForm } from '../../components/ui/ChecklistNameForm';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import type { Routine } from '../../lib/checklist-records';
import { formatSeoul, plannerDayStart } from '../../lib/planner-time';
import { useRoutineChange, useRoutineChecks, useRoutines } from './queries';
import { routineVisible } from './repository';

type Day = { date: string; label: string };
const currentDate = () => formatSeoul(plannerDayStart(Date.now()), 'yyyy-MM-dd');

export function RoutineRow({ days }: { days: Day[] }) {
  const routines = useRoutines();
  const checks = useRoutineChecks(days[0].date, days[6].date);
  const change = useRoutineChange();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<'new' | Routine>();
  const [checkError, setCheckError] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const checked = new Set(checks.data?.map(({ routineId, date }) => routineId + ':' + date));

  function close() {
    setEditing(undefined);
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <>
      <div className="weekly-check-cell weekly-routines" style={{ gridColumn: 1 }}>
        <button
          type="button"
          ref={trigger}
          className="justify-self-start font-semibold text-accent-text hover:underline"
          disabled={!routines.data}
          onClick={() => setOpen(true)}
        >
          루틴 관리
        </button>
        {(routines.isPending || checks.isPending) && <p role="status">불러오는 중…</p>}
        {(routines.isError || checks.isError) && (
          <button
            type="button"
            className="underline"
            onClick={() => {
              if (routines.isError) void routines.refetch();
              if (checks.isError) void checks.refetch();
            }}
          >
            루틴 다시 불러오기
          </button>
        )}
        {checkError && (
          <p role="alert" className="text-red-700">
            {checkError}
          </p>
        )}
      </div>
      {days.map((day, index) => (
        <div key={day.date} className="weekly-check-cell weekly-routines" style={{ gridColumn: index + 2 }}>
          {routines.data
            ?.filter((routine) => routineVisible(routine, day.date))
            .map((routine) => (
              <label key={routine.id} className="flex items-start gap-1">
                <input
                  type="checkbox"
                  aria-label={day.label + ' ' + routine.name + ' 실천'}
                  className="mt-1 shrink-0"
                  checked={checked.has(routine.id + ':' + day.date)}
                  disabled={!checks.data || change.isPending}
                  onChange={(event) => {
                    setCheckError('');
                    change.mutate(
                      {
                        action: 'check',
                        id: routine.id,
                        date: day.date,
                        checked: event.currentTarget.checked,
                      },
                      {
                        onError: () => setCheckError('루틴 체크를 저장하지 못했습니다.'),
                      },
                    );
                  }}
                />
                <span className="break-all">{routine.name}</span>
              </label>
            ))}
        </div>
      ))}
      {open && (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next && !change.isPending) close();
          }}
        >
          <DialogContent>
            <DialogTitle className="text-base font-semibold">루틴 관리</DialogTitle>
            {editing ? (
              <ChecklistNameForm
                key={editing === 'new' ? 'new' : editing.id}
                label="루틴 이름"
                initialName={editing === 'new' ? '' : editing.name}
                busy={change.isPending}
                onCancel={() => setEditing(undefined)}
                onSave={async (name) => {
                  await change.mutateAsync(
                    editing === 'new'
                      ? { action: 'add', name, startsOn: days[0].date }
                      : { action: 'rename', id: editing.id, name },
                  );
                  setEditing(undefined);
                }}
                remove={
                  editing === 'new'
                    ? undefined
                    : {
                        label: '목록에서 빼기',
                        prompt: '오늘부터 목록에서 숨깁니다. 이전 날짜의 체크는 남습니다.',
                        run: async () => {
                          await change.mutateAsync({ action: 'hide', id: editing.id, date: currentDate() });
                          setEditing(undefined);
                        },
                      }
                }
              />
            ) : (
              <>
                <ul className="mt-3 max-h-60 divide-y divide-divider overflow-auto">
                  {routines.data
                    ?.filter((routine) => !routine.inactiveFrom)
                    .map((routine) => (
                      <li key={routine.id}>
                        <button
                          type="button"
                          className="w-full break-all px-2 py-2 text-left hover:bg-hover"
                          onClick={() => setEditing(routine)}
                        >
                          {routine.name}
                        </button>
                      </li>
                    ))}
                </ul>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" className="weekly-button" onClick={close}>
                    닫기
                  </button>
                  <button
                    type="button"
                    className="weekly-button weekly-primary"
                    onClick={() => setEditing('new')}
                  >
                    루틴 추가
                  </button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
