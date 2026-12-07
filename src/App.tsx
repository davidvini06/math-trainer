import { LearnMode } from './modes/LearnMode';
import { MockMode } from './modes/MockMode';
import { PracticeMode } from './modes/PracticeMode';
import { ProgressMode } from './modes/ProgressMode';
import { TheoryMode } from './modes/TheoryMode';
import { navigate, useRoute } from './lib/router';
import { useAppState } from './state/AppStateContext';

const MODES = [
  { id: 'learn', label: 'Учебник', icon: '§' },
  { id: 'practice', label: 'Практика', icon: '✎' },
  { id: 'mock', label: 'Пробная КР', icon: '⏱' },
  { id: 'theory', label: 'Теория', icon: '?' },
  { id: 'progress', label: 'Прогресс', icon: '▤' },
] as const;

export function App() {
  const route = useRoute();
  const { state } = useAppState();
  const mode = MODES.some((m) => m.id === route.mode) ? route.mode : 'learn';
  const mockRunning = state.mock !== null && state.mock.finishedAt === null;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">∑</span>
          <div>
            <div className="brand-title">Математика</div>
            <div className="brand-sub">тренажёр к КР и экзамену</div>
          </div>
        </div>
        <nav className="tabs" aria-label="Режимы">
          {MODES.map((m) => (
            <button key={m.id} type="button" className={`tab ${mode === m.id ? 'active' : ''}`} aria-current={mode === m.id ? 'page' : undefined} onClick={() => navigate(m.id)}>
              <span className="tab-icon" aria-hidden>{m.icon}</span>
              <span className="tab-label">{m.label}</span>
              {m.id === 'mock' && mockRunning && <span className="dot" title="Идёт пробная КР" />}
            </button>
          ))}
        </nav>
      </header>
      <main className="content">
        {mode === 'learn' && <LearnMode arg={route.arg} />}
        {mode === 'practice' && <PracticeMode arg={route.arg} />}
        {mode === 'mock' && <MockMode />}
        {mode === 'theory' && <TheoryMode />}
        {mode === 'progress' && <ProgressMode />}
      </main>
    </div>
  );
}
