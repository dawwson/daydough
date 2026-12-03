import { useRef } from 'react';
import type { QueryKey } from '@tanstack/react-query';
import { useDraft } from '../lib/use-draft';

export type SavedFieldProps = {
  id: string;
  record: string;
  label: string;
  stored?: string;
  write: (value: string) => Promise<void>;
  queryKey: QueryKey;
};

export function SaveStatus({
  status,
  error,
  retry,
}: {
  status?: string;
  error?: string;
  retry: () => Promise<boolean>;
}) {
  if (error)
    return (
      <div role="alert" className="text-xs text-red-700">
        {error}{' '}
        <button type="button" className="underline" onClick={() => void retry()}>
          다시 시도
        </button>
      </div>
    );
  return (
    <span aria-live="polite" className="min-h-4 text-xs text-muted">
      {status === 'saving' ? '저장 중…' : status === 'saved' ? '저장됨' : ''}
    </span>
  );
}

export function SavedText({ id, record, label, stored = '', write, queryKey }: SavedFieldProps) {
  const draft = useDraft(id, record, stored, write, queryKey);
  const composing = useRef(false);
  return (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        className="w-full resize-y rounded-control border border-divider px-3 py-2"
        value={draft.value}
        onCompositionStart={(event) => {
          composing.current = true;
          draft.change(event.currentTarget.value, 'compose');
        }}
        onCompositionEnd={(event) => {
          composing.current = false;
          draft.change(event.currentTarget.value, 'auto');
        }}
        onChange={(event) => draft.change(event.currentTarget.value, composing.current ? 'compose' : 'auto')}
        onBlur={() => {
          if (!composing.current) void draft.flush();
        }}
      />
      <SaveStatus status={draft.status} error={draft.error} retry={draft.flush} />
    </div>
  );
}
