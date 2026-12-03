import { SaveStatus } from '../../components/SavedField';
import { useDraft } from '../../lib/use-draft';
import type { CategoryId } from '../../lib/categories';
import { categoryGoalsKey } from './queries';
import { writeCategoryGoal } from './repository';

export function GoalHoursField({
  week,
  categoryId,
  name,
  hours,
}: {
  week: string;
  categoryId: CategoryId;
  name: string;
  hours?: number;
}) {
  const key = 'goal-hours:' + week + ':' + categoryId;
  const draft = useDraft(
    key,
    key,
    hours?.toString() ?? '',
    (value) => writeCategoryGoal(week, categoryId, value),
    categoryGoalsKey(week),
  );

  return (
    <div className="grid gap-1">
      <input
        aria-label={name + ' 목표 시간'}
        inputMode="numeric"
        placeholder="—"
        value={draft.value}
        className="w-full rounded-control border border-divider bg-canvas px-1 py-0.5 tabular-nums"
        onChange={(event) => draft.change(event.currentTarget.value, 'manual')}
        onBlur={() => void draft.flush()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            draft.discard();
            event.currentTarget.blur();
          }
        }}
      />
      <SaveStatus status={draft.status} error={draft.error} retry={draft.flush} />
    </div>
  );
}
