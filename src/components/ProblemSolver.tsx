import { useState, type ReactNode } from 'react';
import { StudyPlot } from './StudyPlot';
import { checkProblem, initialValues, type CheckResult } from '../lib/check';
import type { BankProblem, Mistake } from '../lib/types';
import { AnswerFields } from './AnswerFields';
import { HotkeyBar, useOptionHotkeys } from './Hotkeys';
import { Formula, RichText } from './RichText';

export function MistakeNote({ m }: { m: Mistake }) {
  return (
    <div className="panel mistake" role="note">
      <div className="panel-title">Похоже на типичную ошибку: {m.title}</div>
      <RichText text={m.explanation} block />
    </div>
  );
}

export function SolutionSteps({ problem }: { problem: BankProblem }) {
  return (
    <div className="panel solution">
      <div className="panel-title">Решение</div>
      <ol className="steps">
        {problem.steps.map((s, i) => <li key={i}><RichText text={s} block /></li>)}
      </ol>
      {problem.plot && <StudyPlot plot={problem.plot} />}
      <div className="final-answer">
        <div className="muted">Ответ:</div>
        {problem.answers.map((a, i) => !a.na && (
          <div key={i} className="answer-line">
            <span className="muted small">{a.label}: </span>
            <Formula tex={a.tex} display={false} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Практика: слева условие и поля ответа, справа подсказка и решение.
 * Enter — проверить (после верного ответа — следующая задача), ⌥N — следующая, ⌥H — подсказка, ⌥S — решение, ⌥L — глава.
 * Перемонтируйте компонент (key) при смене задачи.
 */
export function ProblemSolver({ problem, onAttempt, onNext, onChapter, head }: {
  problem: BankProblem;
  onAttempt: (correct: boolean, mistakeId?: string) => void;
  onNext: () => void;
  onChapter?: () => void;
  head?: ReactNode;
}) {
  const [values, setValues] = useState<string[][]>(() => problem.answers.map(initialValues));
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [recorded, setRecorded] = useState(false);

  const allCorrect = results?.every((r) => r.status === 'correct') ?? false;
  const anyEmpty = results?.some((r) => r.status === 'empty' || r.status === 'invalid');
  const mistakes = results?.flatMap((r) => (r.mistake ? [r.mistake] : [])) ?? [];

  const check = () => {
    if (allCorrect) { onNext(); return; }
    const res = checkProblem(problem.answers, values, problem.mistakes);
    setResults(res);
    const complete = res.every((r) => r.status === 'correct' || r.status === 'wrong');
    // в статистику идёт первая полная попытка (до подсмотренного решения)
    if (complete && !recorded) {
      setRecorded(true);
      const ok = res.every((r) => r.status === 'correct');
      onAttempt(ok && !showSolution, res.find((r) => r.mistake)?.mistake?.id);
    }
  };

  useOptionHotkeys({
    KeyH: () => setShowHint((v) => !v),
    KeyS: () => setShowSolution((v) => !v),
    KeyN: onNext,
    KeyL: () => onChapter?.(),
  });

  return (
    <div className="solver-grid">
      <div className="solver-main">
        {head}
        <RichText className="statement" text={problem.statement} block />
        <AnswerFields
          idPrefix={problem.id}
          answers={problem.answers}
          values={values}
          onChange={(v) => { setValues(v); if (!allCorrect) setResults(null); }}
          results={results}
          onSubmit={check}
        />
        {results && !anyEmpty && (
          <div className={`verdict ${allCorrect ? 'ok' : 'bad'}`} role="status">
            {allCorrect ? '✓ Верно. Enter — следующая задача' : '✗ Есть ошибки — исправьте или откройте подсказку'}
          </div>
        )}
        {results && anyEmpty && <div className="verdict neutral" role="status">Заполните поля, отмеченные выше</div>}
        {mistakes.map((m) => <MistakeNote key={m.id} m={m} />)}
        <div className="row actions">
          <button type="button" className="btn primary" onClick={check}>{allCorrect ? 'Следующая' : 'Проверить'} <kbd>↵</kbd></button>
          <button type="button" className="btn" onClick={onNext}>Другая задача <kbd>⌥N</kbd></button>
          {onChapter && <button type="button" className="btn link-btn" onClick={onChapter}>Не помню, как — открыть главу <kbd>⌥L</kbd></button>}
        </div>
      </div>
      <aside className="solver-side">
        <button type="button" className={`side-toggle ${showHint ? 'open' : ''}`} aria-expanded={showHint} onClick={() => setShowHint((v) => !v)}>
          <span>Подсказка</span><kbd>⌥H</kbd>
        </button>
        {showHint && <div className="panel hint"><RichText text={problem.hint} block /></div>}
        <button type="button" className={`side-toggle ${showSolution ? 'open' : ''}`} aria-expanded={showSolution} onClick={() => setShowSolution((v) => !v)}>
          <span>Пошаговое решение</span><kbd>⌥S</kbd>
        </button>
        {showSolution && <SolutionSteps problem={problem} />}
      </aside>
      <HotkeyBar items={[['↵', 'проверить / дальше'], ['⌥N', 'следующая'], ['⌥H', 'подсказка'], ['⌥S', 'решение'], ['⌥L', 'глава'], ['Tab ←↑↓→', 'по полям']]} />
    </div>
  );
}
