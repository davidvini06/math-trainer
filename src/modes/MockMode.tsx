import { useEffect, useState } from 'react';
import { AnswerFields } from '../components/AnswerFields';
import { HotkeyBar, useOptionHotkeys } from '../components/Hotkeys';
import { MistakeNote, SolutionSteps } from '../components/ProblemSolver';
import { RichText } from '../components/RichText';
import { useBank, type Bank } from '../data/bank';
import { TASK_TYPES, WORKS, workById } from '../data/taskTypes';
import { checkProblem, initialValues } from '../lib/check';
import { clock } from '../lib/format';
import { Rng } from '../lib/random';
import { makeMock } from '../lib/select';
import type { BankProblem } from '../lib/types';
import { recordAttempt, type AppState, type MockState, type MockTask } from '../state/appState';
import { useAppState } from '../state/AppStateContext';

/** Баллы за задачу: доля верных ответов от баллов задачи (ориентировочно, с шагом 0,5). */
export function gradeTask(problem: BankProblem, inputs: string[][] | undefined, points: number) {
  const results = checkProblem(problem.answers, inputs ?? problem.answers.map(initialValues), problem.mistakes);
  const correct = results.filter((r) => r.status === 'correct').length;
  const score = Math.round((points * correct * 2) / problem.answers.length) / 2;
  return { results, correct, score, full: correct === problem.answers.length };
}

function finishMock(s: AppState, bank: Bank, at: number): AppState {
  const mock = s.mock;
  if (!mock || mock.finishedAt) return s;
  let next = s;
  let score = 0;
  let total = 0;
  for (const t of mock.tasks) {
    const p = bank.byId.get(t.problemId);
    if (!p) continue;
    const inputs = mock.inputs[t.problemId];
    const g = gradeTask(p, inputs, t.points);
    score += g.score;
    total += t.points;
    const answered = (inputs ?? []).some((a) => a.some((v) => v.trim() !== ''));
    if (answered) next = recordAttempt(next, p.type, g.full, g.results.find((r) => r.mistake)?.mistake?.id, at);
  }
  return {
    ...next,
    mock: { ...mock, finishedAt: at },
    mockHistory: [...next.mockHistory, { work: mock.work, finishedAt: at, score, total }].slice(-30),
  };
}

export function MockMode() {
  const { state } = useAppState();
  const bank = useBank();
  if (!bank) return <p className="muted">Загружаю банк задач…</p>;
  const mock = state.mock;
  if (!mock) return <MockStart bank={bank} />;
  return mock.finishedAt ? <MockReview mock={mock} bank={bank} /> : <MockRunning mock={mock} bank={bank} />;
}

function MockStart({ bank }: { bank: Bank }) {
  const { state, update } = useAppState();
  const works = WORKS.filter((w) => w.slots.every((s) => s.types.some((t) => bank.byType.has(t))));
  const [workId, setWorkId] = useState(works[0]?.id);
  const work = works.find((w) => w.id === workId);
  const [minutes, setMinutes] = useState(work?.minutes ?? 90);

  const start = () => {
    if (!work) return;
    const tasks = makeMock(work, bank, state.settings.variationsInMock, new Rng(Date.now()), state.recent);
    update((s) => ({ ...s, mock: { work: work.id, startedAt: Date.now(), minutes, tasks, inputs: {}, selfMarks: {}, finishedAt: null } }));
  };

  return (
    <section className="narrow">
      <header className="mode-head">
        <h2>Пробная КР</h2>
        <p className="muted">Вариант собирается по структуре настоящей работы: те же номера задач и баллы. Подсказок нет, разбор с решениями — после сдачи.
          Вариант сохраняется: можно закрыть вкладку и вернуться.</p>
      </header>
      <div className="card">
        <div className="field-row">
          <span className="field-label">Работа</span>
          <div className="seg">
            {works.map((w) => (
              <button key={String(w.id)} type="button" className={`seg-btn ${w.id === workId ? 'active' : ''}`} onClick={() => { setWorkId(w.id); setMinutes(w.minutes); }}>{w.short}</button>
            ))}
          </div>
        </div>
        {work && (
          <>
            <p><strong>{work.title}</strong> — {work.total} баллов: {work.slots.map((s) => s.points).join(' + ')}.</p>
            {work.note && <p className="muted small">{work.note}</p>}
            <div className="field-row">
              <label className="field-label" htmlFor="mock-min">Время</label>
              <select id="mock-min" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[45, 60, 80, 90, 120, 150, 180].map((m) => <option key={m} value={m}>{m} мин</option>)}
              </select>
            </div>
          </>
        )}
        <label className="switch">
          <input type="checkbox" checked={state.settings.variationsInMock}
            onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, variationsInMock: e.target.checked } }))} />
          Включать вариации в пробную КР <span className="muted small">(формулировки, которых нет в примере варианта; по умолчанию выключено)</span>
        </label>
        <div className="row actions">
          <button type="button" className="btn primary big" onClick={start} disabled={!work} autoFocus>Начать вариант</button>
        </div>
      </div>
      {state.mockHistory.length > 0 && (
        <div className="card">
          <div className="panel-title">Прошлые попытки</div>
          <ul className="history">
            {[...state.mockHistory].reverse().map((h, i) => (
              <li key={i}>
                <span>{workById(h.work)?.short ?? String(h.work)} · {new Date(h.finishedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</span>
                <span className={h.score / h.total >= 0.6 ? 'ok-text' : 'bad-text'}>{h.score} / {h.total}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function statementOf(p: BankProblem, t: MockTask) {
  return t.linked && p.statementLinked ? p.statementLinked : p.statement;
}

function isAnswered(inputs: string[][] | undefined) {
  return (inputs ?? []).some((a) => a.some((v) => v.trim() !== ''));
}

function MockRunning({ mock, bank }: { mock: MockState; bank: Bank }) {
  const { update } = useAppState();
  const [now, setNow] = useState(Date.now());
  const [current, setCurrent] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const endAt = mock.startedAt + mock.minutes * 60_000;
  const remaining = endAt - now;
  const work = workById(mock.work);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (remaining <= 0) update((s) => finishMock(s, bank, endAt));
  }, [remaining, endAt, bank, update]);

  useOptionHotkeys({
    KeyN: () => setCurrent((c) => Math.min(mock.tasks.length - 1, c + 1)),
    KeyR: () => setCurrent((c) => Math.max(0, c - 1)),
  });

  const task = mock.tasks[current];
  const problem = bank.byId.get(task.problemId)!;
  const values = mock.inputs[task.problemId] ?? problem.answers.map(initialValues);
  const setValues = (v: string[][]) => update((s) => (s.mock ? { ...s, mock: { ...s.mock, inputs: { ...s.mock.inputs, [task.problemId]: v } } } : s));

  return (
    <section className="mock">
      <div className={`timer-bar ${remaining < 5 * 60_000 ? 'urgent' : ''}`} role="timer" aria-label="Осталось времени">
        <span>{work?.title}</span>
        <span className="timer-clock">⏱ {clock(remaining / 1000)}</span>
        {confirm ? (
          <span className="row">
            Сдать? Изменить ответы будет нельзя.
            <button type="button" className="btn primary small-btn" onClick={() => update((s) => finishMock(s, bank, Date.now()))}>Да, сдать</button>
            <button type="button" className="btn small-btn" onClick={() => setConfirm(false)}>Отмена</button>
          </span>
        ) : (
          <button type="button" className="btn small-btn" onClick={() => setConfirm(true)}>Сдать работу</button>
        )}
      </div>
      <div className="mock-grid">
        <nav className="mock-side" aria-label="Задачи">
          {mock.tasks.map((t, i) => (
            <button key={t.problemId} type="button" className={`mock-task ${i === current ? 'active' : ''} ${isAnswered(mock.inputs[t.problemId]) ? 'answered' : ''}`} onClick={() => setCurrent(i)}>
              <span className="mock-n">{t.slot}</span>
              <span className="mock-title"><RichText text={TASK_TYPES[bank.byId.get(t.problemId)!.type].title} /></span>
              <span className="mock-points">{t.points} б</span>
            </button>
          ))}
        </nav>
        <article className="card problem-card mock-main" key={task.problemId}>
          <div className="exam-index">Задача {task.slot} · {task.points} б{TASK_TYPES[problem.type].variation ? ' · вариация' : ''}</div>
          <RichText className="statement" text={statementOf(problem, task)} block />
          <AnswerFields idPrefix={`mock-${task.problemId}`} answers={problem.answers} values={values} onChange={setValues}
            onSubmit={() => setCurrent((c) => Math.min(mock.tasks.length - 1, c + 1))} />
          <div className="row actions">
            <button type="button" className="btn" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>← Предыдущая <kbd>⌥R</kbd></button>
            <button type="button" className="btn primary" disabled={current === mock.tasks.length - 1} onClick={() => setCurrent((c) => c + 1)}>Следующая <kbd>⌥N</kbd></button>
          </div>
          <p className="muted small">Ответы сохраняются автоматически. Enter в поле — к следующей задаче.</p>
        </article>
      </div>
      <HotkeyBar items={[['⌥N', 'следующая задача'], ['⌥R', 'предыдущая'], ['Tab ←↑↓→', 'по полям'], ['↵', 'дальше']]} />
    </section>
  );
}

function MockReview({ mock, bank }: { mock: MockState; bank: Bank }) {
  const { update } = useAppState();
  const graded = mock.tasks.map((t) => {
    const p = bank.byId.get(t.problemId)!;
    return { t, p, g: gradeTask(p, mock.inputs[t.problemId], t.points) };
  });
  const score = graded.reduce((s, x) => s + x.g.score, 0);
  const total = graded.reduce((s, x) => s + x.t.points, 0);
  const spent = Math.round(((mock.finishedAt ?? mock.startedAt) - mock.startedAt) / 60000);
  return (
    <section>
      <header className="mode-head">
        <h2>Разбор: {workById(mock.work)?.title}</h2>
        <p className={`score ${score / total >= 0.6 ? 'ok-text' : 'bad-text'}`}>{score} из {total} баллов · затрачено {spent} мин</p>
        <p className="muted small">Баллы ориентировочные: за задачу — доля верных ответов. На настоящей КР оценивают и ход решения.</p>
      </header>
      {graded.map(({ t, p, g }) => (
        <article key={t.problemId} className={`card problem-card ${g.full ? 'border-ok' : 'border-bad'}`}>
          <div className="exam-index">Задача {t.slot} — {g.score} / {t.points} б</div>
          <RichText className="statement" text={statementOf(p, t)} block />
          <AnswerFields idPrefix={`rev-${t.problemId}`} answers={p.answers} values={mock.inputs[t.problemId] ?? p.answers.map(initialValues)} onChange={() => {}} results={g.results} disabled autoFocus={false} />
          {g.results.flatMap((r) => (r.mistake ? [r.mistake] : [])).map((m) => <MistakeNote key={m.id} m={m} />)}
          <SolutionSteps problem={p} />
        </article>
      ))}
      <button type="button" className="btn primary big" onClick={() => update((s) => ({ ...s, mock: null }))} autoFocus>Новый вариант</button>
    </section>
  );
}
