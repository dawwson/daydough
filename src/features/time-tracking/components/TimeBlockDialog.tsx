import { useRef, useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../../components/ui/dialog';
import { categories, isCategoryId } from '../../../lib/categories';
import { formatSeoul, HOUR, parseSeoulHour } from '../../../lib/planner-time';
import { useTimeBlockChange } from '../queries';
import { TimeBlockError, type TimeBlock } from '../rules';

type Props = {
  initialStart: number;
  block?: TimeBlock;
  trigger: HTMLElement;
  onClose: () => void;
  onCommit: () => void;
};

const formTime = (timestamp: number) => formatSeoul(timestamp, "yyyy-MM-dd'T'HH:mm");

export function TimeBlockDialog({ initialStart, block, trigger, onClose, onCommit }: Props) {
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const firstInput = useRef<HTMLInputElement>(null);
  const change = useTimeBlockChange();

  async function run(operation: Parameters<typeof change.mutateAsync>[0]) {
    setError('');
    try {
      await change.mutateAsync(operation);
      onCommit();
      onClose();
    } catch (cause) {
      setError(
        cause instanceof TimeBlockError ? cause.message : '기록을 저장하지 못했습니다. 다시 시도해 주세요.',
      );
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (change.isPending) return;
    const data = new FormData(event.currentTarget);
    const categoryId = String(data.get('category'));
    if (!isCategoryId(categoryId)) {
      setError('카테고리를 선택하세요.');
      return;
    }
    void run({
      id: block?.id,
      input: {
        title: String(data.get('title')),
        start: parseSeoulHour(String(data.get('start'))),
        end: parseSeoulHour(String(data.get('end'))),
        categoryId,
        memo: String(data.get('memo')).trim() || undefined,
      },
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !change.isPending) onClose();
      }}
    >
      <DialogContent
        initialFocus={firstInput}
        finalFocus={() => (trigger.isConnected ? trigger : document.getElementById('add-time-block'))}
      >
        <DialogTitle className="text-base font-semibold">
          {block ? '시간 기록 편집' : '시간 기록 추가'}
        </DialogTitle>
        <DialogDescription className="mt-1 text-xs text-secondary">
          한국 시간 기준으로 시작과 종료를 정각에 입력하세요.
        </DialogDescription>
        <form onSubmit={submit} className="mt-4">
          <fieldset className="grid gap-3" disabled={change.isPending}>
            <label className="grid gap-1">
              활동명
              <input
                ref={firstInput}
                name="title"
                className="time-input"
                defaultValue={block?.title}
                required
              />
            </label>
            <label className="grid gap-1">
              카테고리
              <select name="category" className="time-input" defaultValue={block?.categoryId ?? ''} required>
                <option value="" disabled>
                  선택
                </option>
                {categories.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              시작 시각
              <input
                name="start"
                type="datetime-local"
                step="3600"
                className="time-input"
                defaultValue={formTime(block?.start ?? initialStart)}
                aria-describedby={error ? 'block-error' : undefined}
                required
              />
            </label>
            <label className="grid gap-1">
              종료 시각
              <input
                name="end"
                type="datetime-local"
                step="3600"
                className="time-input"
                defaultValue={formTime(block?.end ?? initialStart + HOUR)}
                aria-describedby={error ? 'block-error' : undefined}
                required
              />
            </label>
            {error && (
              <p role="alert" id="block-error" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="grid gap-1">
              메모
              <textarea name="memo" rows={2} className="time-input" defaultValue={block?.memo} />
            </label>
          </fieldset>
          {confirmRemove && <p className="mt-3 text-secondary">이 시간 기록을 삭제할까요?</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {block && (
              <button
                type="button"
                className="weekly-button mr-auto text-red-700"
                disabled={change.isPending}
                onClick={() => (confirmRemove ? void run({ remove: block.id }) : setConfirmRemove(true))}
              >
                {confirmRemove ? '삭제 확인' : '삭제'}
              </button>
            )}
            <button
              type="button"
              className="weekly-button"
              disabled={change.isPending}
              onClick={() => (confirmRemove ? setConfirmRemove(false) : onClose())}
            >
              취소
            </button>
            <button
              type="submit"
              className="weekly-button weekly-primary"
              disabled={change.isPending || confirmRemove}
            >
              {change.isPending ? '처리 중…' : '저장'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
