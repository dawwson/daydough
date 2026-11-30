import { useEffect, useState } from 'react';
import { DailyFeedbackPage } from '../pages/DailyFeedbackPage';
import { WeeklyFeedbackPage } from '../pages/WeeklyFeedbackPage';
import { WeeklyPage } from '../pages/WeeklyPage';
import { plannerWeekStart } from '../lib/planner-time';

const screens = [
  { path: '#weekly', title: '시간 기록', Page: WeeklyPage },
  { path: '#daily-feedback', title: '데일리 피드백', Page: DailyFeedbackPage },
  { path: '#weekly-feedback', title: '주간 피드백', Page: WeeklyFeedbackPage },
] as const;

function currentScreen() {
  return screens.find((screen) => screen.path === window.location.hash) ?? screens[0];
}

export function App() {
  const [screen, setScreen] = useState(currentScreen);
  const [weekStart, setWeekStart] = useState(() => plannerWeekStart(Date.now()));

  useEffect(() => {
    const syncScreen = () => setScreen(currentScreen());
    window.addEventListener('hashchange', syncScreen);
    return () => window.removeEventListener('hashchange', syncScreen);
  }, []);

  useEffect(() => {
    document.title = screen.title + ' · Daydough';
  }, [screen]);

  return (
    <div className="grid min-h-dvh grid-cols-[var(--sidebar-width)_minmax(0,1fr)] max-md:grid-cols-1">
      <aside className="border-r border-divider bg-panel px-3 py-6 max-md:border-r-0 max-md:border-b">
        <a className="mx-3 mb-6 block text-base font-semibold" href="#weekly">
          daydough
        </a>
        <nav aria-label="화면 메뉴" className="grid gap-1 max-md:flex max-md:flex-wrap">
          {screens.map(({ path, title }) => (
            <a
              key={path}
              href={path}
              aria-current={screen.path === path ? 'page' : undefined}
              className="rounded-control px-3 py-2 text-secondary hover:bg-hover aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent-text"
            >
              {title}
            </a>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 p-6">
        {screen.path === '#weekly' ? (
          <WeeklyPage weekStart={weekStart} onWeekChange={setWeekStart} />
        ) : (
          <>
            <header className="mb-4 border-b border-divider pb-4">
              <h1 className="text-page-title font-semibold">{screen.title}</h1>
            </header>
            <screen.Page />
          </>
        )}
      </main>
    </div>
  );
}
