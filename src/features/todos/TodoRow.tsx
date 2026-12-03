import { useState } from 'react';
import { ChecklistNameForm } from '../../components/ui/ChecklistNameForm';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import type { Todo } from '../../lib/checklist-records';
import { useTodoChange, useTodos } from './queries';

type Day = { date: string; label: string };

export function TodoRow({ days }: { days: Day[] }) {
  const query = useTodos(days[0].date, days[6].date);
  const change = useTodoChange();
  const [editor, setEditor] = useState<{ day: Day; trigger: HTMLElement; todo?: Todo }>();
  const [checkError, setCheckError] = useState('');

  function close() {
    const trigger = editor?.trigger;
    const date = editor?.day.date;
    setEditor(undefined);
    requestAnimationFrame(() => {
      (trigger?.isConnected ? trigger : document.getElementById('todo-add-' + date))?.focus();
    });
  }

  return (
    <>
      <div className="weekly-check-cell weekly-todos" style={{ gridColumn: 1 }}>
        <span className="font-semibold">할 일</span>
        {query.isPending && <p role="status">불러오는 중…</p>}
        {query.isError && (
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            할 일 다시 불러오기
          </button>
        )}
        {checkError && (
          <p role="alert" className="text-red-700">
            {checkError}
          </p>
        )}
      </div>
      {days.map((day, index) => (
        <div key={day.date} className="weekly-check-cell weekly-todos" style={{ gridColumn: index + 2 }}>
          {query.data
            ?.filter((todo) => todo.date === day.date)
            .map((todo) => (
              <div key={todo.id} className="flex items-start gap-1">
                <input
                  type="checkbox"
                  aria-label={day.label + ' ' + todo.name + ' 완료'}
                  checked={todo.completed}
                  disabled={change.isPending}
                  className="mt-1 shrink-0"
                  onChange={(event) => {
                    setCheckError('');
                    change.mutate(
                      { action: 'check', id: todo.id, checked: event.currentTarget.checked },
                      {
                        onError: () => setCheckError('할 일 완료 상태를 저장하지 못했습니다.'),
                      },
                    );
                  }}
                />
                <button
                  type="button"
                  className={
                    'min-w-0 break-all text-left hover:underline ' +
                    (todo.completed ? 'text-muted line-through' : '')
                  }
                  onClick={(event) => setEditor({ day, todo, trigger: event.currentTarget })}
                >
                  {todo.name}
                </button>
              </div>
            ))}
          <button
            id={'todo-add-' + day.date}
            type="button"
            aria-label={day.label + ' 할 일 추가'}
            className="justify-self-start rounded-control px-1 text-accent-text hover:bg-hover"
            disabled={!query.data || change.isPending}
            onClick={(event) => setEditor({ day, trigger: event.currentTarget })}
          >
            + 할 일
          </button>
        </div>
      ))}
      {editor && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !change.isPending) close();
          }}
        >
          <DialogContent>
            <DialogTitle className="text-base font-semibold">
              {editor.todo ? '할 일 편집' : '할 일 추가'} · {editor.day.label}
            </DialogTitle>
            <ChecklistNameForm
              label="할 일 이름"
              initialName={editor.todo?.name}
              busy={change.isPending}
              onCancel={close}
              onSave={async (name) => {
                await change.mutateAsync(
                  editor.todo
                    ? { action: 'rename', id: editor.todo.id, name }
                    : { action: 'add', date: editor.day.date, name },
                );
                close();
              }}
              remove={
                editor.todo && {
                  label: '삭제',
                  prompt: '이 할 일을 삭제할까요?',
                  run: async () => {
                    if (!editor.todo) return;
                    await change.mutateAsync({ action: 'remove', id: editor.todo.id });
                    close();
                  },
                }
              }
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
