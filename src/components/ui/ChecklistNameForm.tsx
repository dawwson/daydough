import { useState, type FormEvent } from 'react';

export function ChecklistNameForm({
  label,
  initialName = '',
  busy,
  onSave,
  onCancel,
  remove,
}: {
  label: string;
  initialName?: string;
  busy: boolean;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
  remove?: { label: string; prompt: string; run: () => Promise<void> };
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);

  async function run(action: () => Promise<void>) {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '변경을 저장하지 못했습니다.');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy && !confirm) void run(() => onSave(name));
  }

  return (
    <form className="mt-3 grid gap-2" onSubmit={submit}>
      <label className="grid gap-1">
        {label}
        <input
          autoFocus
          className="time-input"
          value={name}
          disabled={busy}
          onChange={(event) => setName(event.currentTarget.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {confirm && <p className="text-sm text-secondary">{remove?.prompt}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {remove && (
          <button
            type="button"
            className="weekly-button mr-auto text-red-700"
            disabled={busy}
            onClick={() => (confirm ? void run(remove.run) : setConfirm(true))}
          >
            {confirm ? '확인' : remove.label}
          </button>
        )}
        <button
          type="button"
          className="weekly-button"
          disabled={busy}
          onClick={() => (confirm ? setConfirm(false) : onCancel())}
        >
          취소
        </button>
        <button type="submit" className="weekly-button weekly-primary" disabled={busy || confirm}>
          저장
        </button>
      </div>
    </form>
  );
}
