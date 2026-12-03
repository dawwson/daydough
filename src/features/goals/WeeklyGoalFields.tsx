import { SavedText } from '../../components/SavedField';
import { useWeeklyGoal, weeklyGoalKey } from './queries';
import { writeWeeklyGoal } from './repository';

export function WeeklyGoalFields({
  week,
  previousApplication,
  loadingPrevious,
}: {
  week: string;
  previousApplication?: string;
  loadingPrevious: boolean;
}) {
  const goal = useWeeklyGoal(week);
  const record = 'goal:' + week;
  return (
    <section aria-label="주간 목표" className="mb-4 grid gap-3 md:grid-cols-3">
      {goal.isPending && <p role="status">목표를 불러오는 중입니다.</p>}
      {goal.isError && (
        <p role="alert">
          목표를 불러오지 못했습니다.{' '}
          <button type="button" className="underline" onClick={() => void goal.refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {goal.data !== undefined && (
        <>
          <SavedText
            id={record + ':goal'}
            record={record}
            label="이번 주 목표"
            stored={goal.data?.goal}
            write={(goal) => writeWeeklyGoal(week, { goal })}
            queryKey={weeklyGoalKey(week)}
          />
          <SavedText
            id={record + ':application'}
            record={record}
            label="이번 주에 적용할 것"
            stored={goal.data?.application}
            write={(application) => writeWeeklyGoal(week, { application })}
            queryKey={weeklyGoalKey(week)}
          />
        </>
      )}
      <div>
        <h2 className="text-sm font-medium">지난주 적용점</h2>
        <p className="mt-1 whitespace-pre-wrap break-words rounded-control bg-panel px-3 py-2 text-secondary">
          {loadingPrevious ? '불러오는 중…' : previousApplication?.trim() || '—'}
        </p>
      </div>
    </section>
  );
}
