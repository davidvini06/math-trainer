import { useEffect, useMemo, useState } from 'react';
import { ProblemSolver } from '../components/ProblemSolver';
import { RichText } from '../components/RichText';
import { useBank, type Bank } from '../data/bank';
import { TASK_TYPES, TYPE_CHAPTER, WORK_LABELS, typesOfWork, type TaskType } from '../data/taskTypes';
import { atPointEligible, atPointProblem } from '../lib/atPoint';
import { Rng } from '../lib/random';
import { navigate } from '../lib/router';
import { pickProblem, pickWeighted, weaknessWeight } from '../lib/select';
import type { WorkId } from '../lib/types';
import { recordAttempt, rememberSeen, type AppState } from '../state/appState';
import { useAppState } from '../state/AppStateContext';

const WORK_IDS: WorkId[] = [1, 2, 3, 4, 5, 'exam'];
const rng = new Rng(Date.now());

function parseSelection(arg: string | null): { work: WorkId; type: string | null } {
  if (arg && TASK_TYPES[arg]) return { work: TASK_TYPES[arg].kr, type: arg };
  const m = /^mix-(\w+)$/.exec(arg ?? '');
  const work = m ? (m[1] === 'exam' ? 'exam' : (Number(m[1]) as WorkId)) : 1;
  return { work, type: null };
}

/** Следующая задача: конкретный тип — без недавних повторов; «вперемешку» — слабые типы чаще. */
function nextProblemId(bank: Bank, state: AppState, work: WorkId, type: string | null): string | undefined {
  let typeId = type;
  if (!typeId) {
    const types = typesOfWork(work).filter((t) => (bank.byType.get(t.id) ?? []).length > 0);
    typeId = pickWeighted(types, (t) => weaknessWeight(state.stats[t.id]) * (t.variation ? 0.4 : 1), rng)?.id ?? null;
  }
  if (!typeId) return undefined;
  return pickProblem(bank.byType.get(typeId) ?? [], state.recent[typeId] ?? [], rng)?.id;
}

function TypeChip({ t, active, onClick, stat }: { t: TaskType; active: boolean; onClick: () => void; stat?: { attempts: number; correct: number } }) {
  return (
    <button type="button" className={`type-chip ${active ? 'active' : ''}`} onClick={onClick} aria-current={active}>
      <RichText text={t.title} />
      {t.variation && <span className="badge">вариация</span>}
      {stat && stat.attempts > 0 && <span className="type-stat">{stat.correct}/{stat.attempts}</span>}
    </button>
  );
}

export function PracticeMode({ arg }: { arg: string | null }) {
  const bank = useBank();
  const { state, update } = useAppState();
  const { work, type } = parseSelection(arg);
  const [problemId, setProblemId] = useState<string | undefined>();
  const [seq, setSeq] = useState(0);
  const selKey = `${work}:${type}`;

  const types = useMemo(() => typesOfWork(work), [work]);
  const available = (t: TaskType) => (bank?.byType.get(t.id) ?? []).length > 0;

  const next = () => {
    if (!bank) return;
    const id = nextProblemId(bank, state, work, type);
    setProblemId(id);
    setSeq((s) => s + 1);
    if (id) update((s) => rememberSeen(s, bank.byId.get(id)!.type, id));
  };

  // новая задача при смене выбора или после загрузки банка
  useEffect(() => {
    if (bank) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, selKey]);

  const original = problemId ? bank?.byId.get(problemId) : undefined;
  const canAtPoint = original ? atPointEligible(original) : false;
  const atPoint = state.settings.atPoint;
  const problem = useMemo(() => (original && atPoint && canAtPoint ? atPointProblem(original) ?? original : original), [original, atPoint, canAtPoint]);
  const chapter = problem ? TYPE_CHAPTER[problem.type] : undefined;
  const ptype = problem ? TASK_TYPES[problem.type] : undefined;

  return (
    <section className="practice">
      <header className="mode-head">
        <h2>Практика</h2>
        <nav className="seg work-tabs" aria-label="Работа">
          {WORK_IDS.map((w) => {
            const has = typesOfWork(w).some((t) => !bank || available(t));
            return (
              <button key={String(w)} type="button" className={`seg-btn ${w === work ? 'active' : ''}`} disabled={!has} title={has ? '' : 'Задачи этой работы появятся в следующих итерациях'}
                onClick={() => navigate('practice', `mix-${w}`)}>
                {WORK_LABELS[String(w)]}
              </button>
            );
          })}
        </nav>
      </header>
      <div className="type-list">
        <button type="button" className={`type-chip mix ${type === null ? 'active' : ''}`} onClick={() => navigate('practice', `mix-${work}`)}>
          Вперемешку <span className="muted small">слабые места чаще</span>
        </button>
        {types.filter(available).map((t) => (
          <TypeChip key={t.id} t={t} active={type === t.id} stat={state.stats[t.id]} onClick={() => navigate('practice', t.id)} />
        ))}
      </div>
      {!bank && <p className="muted">Загружаю банк задач…</p>}
      {bank && !problem && <p className="muted">В этой работе пока нет задач.</p>}
      {canAtPoint && (
        <label className="check-row at-point-toggle">
          <input type="checkbox" checked={atPoint}
            onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, atPoint: e.target.checked } }))} />
          <span>Ответ — значение в точке x₀ <span className="muted small">(число вместо всей производной; удобно для быстрой самопроверки)</span></span>
        </label>
      )}
      {problem && ptype && (
        <ProblemSolver
          key={`${problem.id}-${seq}-${atPoint && canAtPoint ? 'at' : 'expr'}`}
          problem={problem}
          head={
            <div className="problem-head">
              <span className="card-topic">{WORK_LABELS[String(ptype.kr)]} · {ptype.topic}</span>
              <RichText className="problem-type" text={ptype.title} />
              {ptype.variation && <span className="badge" title="В примере варианта такой формулировки нет, но на КР она возможна">вариация</span>}
              <span className="muted small problem-id">{problem.id}</span>
            </div>
          }
          onAttempt={(ok, mistakeId) => update((s) => recordAttempt(s, problem.type, ok, mistakeId))}
          onNext={next}
          onChapter={chapter ? () => navigate('learn', chapter) : undefined}
        />
      )}
    </section>
  );
}
