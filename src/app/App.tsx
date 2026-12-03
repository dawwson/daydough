import { BackupDialog } from '../features/backup/BackupDialog';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { DailyFeedbackPage } from '../pages/DailyFeedbackPage';
import { WeeklyFeedbackPage } from '../pages/WeeklyFeedbackPage';
import { WeeklyPage } from '../pages/WeeklyPage';
import { plannerWeekStart } from '../lib/planner-time';
import { DraftSaves } from '../lib/draft-saves';
import { DraftContext } from '../lib/use-draft';

const screens = [
  { path: '#weekly', title: '시간 기록' },
  { path: '#daily-feedback', title: '데일리 피드백' },
  { path: '#weekly-feedback', title: '주간 피드백' },
] as const;

function currentScreen() {
  return screens.find((screen) => screen.path === window.location.hash) ?? screens[0];
}

export function App() {
  const [screen, setScreen] = useState(currentScreen);
  const [weekStart, setWeekStart] = useState(() => plannerWeekStart(Date.now()));

  const [restoreGeneration, setRestoreGeneration] = useState(0);
  const [drafts] = useState(() => new DraftSaves());
  const [blocked, setBlocked] = useState<() => void>();
  const navigating = useRef(false);

  const navigate = useCallback(
    (action: () => void) => {
      if (navigating.current) return;
      navigating.current = true;
      void drafts
        .flushAll()
        .then((saved) => {
          if (saved) {
            drafts.discardAll();
            setBlocked(undefined);
            action();
          } else {
            setBlocked(() => action);
          }
        })
        .finally(() => {
          navigating.current = false;
        });
    },
    [drafts],
  );

  useEffect(() => {
    const syncScreen = () => {
      const next = currentScreen();
      if (next === screen) return;
      window.history.replaceState(null, '', screen.path);
      navigate(() => {
        window.history.replaceState(null, '', next.path);
        setScreen(next);
      });
    };
    window.addEventListener('hashchange', syncScreen);
    return () => window.removeEventListener('hashchange', syncScreen);
  }, [navigate, screen]);

  function follow(event: MouseEvent<HTMLAnchorElement>, next: typeof screen) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (next === screen) return;
    navigate(() => {
      window.history.pushState(null, '', next.path);
      setScreen(next);
    });
  }

  function changeWeek(next: number) {
    if (next !== weekStart) navigate(() => setWeekStart(next));
  }

  useEffect(() => {
    document.title = screen.title + ' · Daydough';
  }, [screen]);

  return (
    <DraftContext.Provider value={drafts}>
      <div className="grid min-h-dvh grid-cols-[var(--sidebar-width)_minmax(0,1fr)] max-md:grid-cols-1">
        <aside className="border-r border-divider bg-panel px-3 py-6 max-md:border-r-0 max-md:border-b">
          <a
            className="mx-3 mb-6 block text-base font-semibold"
            href="#weekly"
            onClick={(event) => follow(event, screens[0])}
          >
            daydough
          </a>
          <nav aria-label="화면 메뉴" className="grid gap-1 max-md:flex max-md:flex-wrap">
            {screens.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(event) => follow(event, item)}
                aria-current={screen.path === item.path ? 'page' : undefined}
                className="rounded-control px-3 py-2 text-secondary hover:bg-hover aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent-text"
              >
                {item.title}
              </a>
            ))}
          </nav>
          <BackupDialog
            drafts={drafts}
            onRestored={() => {
              setBlocked(undefined);
              setRestoreGeneration((generation) => generation + 1);
            }}
          />
        </aside>
        <main className="min-w-0 p-6">
          {blocked && (
            <div
              role="alert"
              className="mb-3 flex flex-wrap items-center gap-2 rounded-control border border-divider p-3"
            >
              <p>저장을 완료하지 못했습니다. 입력한 내용은 그대로 남아 있습니다.</p>
              <button type="button" className="weekly-button" onClick={() => navigate(blocked)}>
                다시 저장하고 이동
              </button>
              <button
                type="button"
                className="weekly-button"
                onClick={() => {
                  drafts.discardAll();
                  setBlocked(undefined);
                  blocked();
                }}
              >
                초안을 폐기하고 이동
              </button>
            </div>
          )}
          {screen.path === '#weekly' ? (
            <WeeklyPage
              restoreGeneration={restoreGeneration}
              weekStart={weekStart}
              onWeekChange={changeWeek}
            />
          ) : screen.path === '#daily-feedback' ? (
            <DailyFeedbackPage weekStart={weekStart} onWeekChange={changeWeek} navigate={navigate} />
          ) : (
            <WeeklyFeedbackPage
              restoreGeneration={restoreGeneration}
              weekStart={weekStart}
              onWeekChange={changeWeek}
            />
          )}
        </main>
      </div>
    </DraftContext.Provider>
  );
}
