import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Formula, RichText } from '../components/RichText';
import { TASK_TYPES } from '../data/taskTypes';
import { BLOCKS, CHAPTERS, type Block, type Chapter, type QuizItem, type SimId } from '../learn/chapters';
import { CofactorSim } from '../learn/sims/CofactorSim';
import { ComboLengthSim } from '../learn/sims/ComboLengthSim';
import { Cross3DSim } from '../learn/sims/Cross3DSim';
import { Dot2DSim } from '../learn/sims/Dot2DSim';
import { LinePlaneSim } from '../learn/sims/LinePlaneSim';
import { SeqLimitSim } from '../learn/sims/SeqLimitSim';
import { ZoomLimitSim } from '../learn/sims/ZoomLimitSim';
import { ELimitSim } from '../learn/sims/ELimitSim';
import { LittleOSim } from '../learn/sims/LittleOSim';
import { ContinuitySim } from '../learn/sims/ContinuitySim';
import { SecantSim } from '../learn/sims/SecantSim';
import { ChainSim } from '../learn/sims/ChainSim';
import { LogDiffSim } from '../learn/sims/LogDiffSim';
import { ImplicitSim } from '../learn/sims/ImplicitSim';
import { HigherSim } from '../learn/sims/HigherSim';
import { ExtremumSim } from '../learn/sims/ExtremumSim';
import { ConvexSim } from '../learn/sims/ConvexSim';
import { AsymptoteSim } from '../learn/sims/AsymptoteSim';
import { StudySim } from '../learn/sims/StudySim';
import { PlanePerpSim } from '../learn/sims/PlanePerpSim';
import { Reflect2DSim } from '../learn/sims/Reflect2DSim';
import { TripleSim } from '../learn/sims/TripleSim';
import { Cramer2DSim } from '../learn/sims/Cramer2DSim';
import { EchelonSim } from '../learn/sims/EchelonSim';
import { Inverse2DSim } from '../learn/sims/Inverse2DSim';
import { Lines2Sim } from '../learn/sims/Lines2Sim';
import { MatMulCubeSim } from '../learn/sims/MatMulCubeSim';
import { MatMulSim } from '../learn/sims/MatMulSim';
import { Planes3Sim } from '../learn/sims/Planes3Sim';
import { RankSpanSim } from '../learn/sims/RankSpanSim';
import { SolutionSpaceSim } from '../learn/sims/SolutionSpaceSim';
import { Transform2DSim } from '../learn/sims/Transform2DSim';
import { Transform3DSim } from '../learn/sims/Transform3DSim';
import { TransposeSim } from '../learn/sims/TransposeSim';
import { navigate } from '../lib/router';
import { useAppState } from '../state/AppStateContext';

export const SIMS: Record<SimId, ComponentType> = {
  matmul: MatMulSim,
  'matmul-cube': MatMulCubeSim,
  transform2d: Transform2DSim,
  transform3d: Transform3DSim,
  transpose: TransposeSim,
  inverse2d: Inverse2DSim,
  cofactor: CofactorSim,
  'rank-span': RankSpanSim,
  echelon: EchelonSim,
  lines2: Lines2Sim,
  planes3: Planes3Sim,
  cramer2d: Cramer2DSim,
  'solution-space': SolutionSpaceSim,
  dot2d: Dot2DSim,
  'combo-length': ComboLengthSim,
  cross3d: Cross3DSim,
  triple3d: TripleSim,
  reflect2d: Reflect2DSim,
  'plane-perp3d': PlanePerpSim,
  'line-plane3d': LinePlaneSim,
  'seq-limit': SeqLimitSim,
  'zoom-limit': ZoomLimitSim,
  'e-limit': ELimitSim,
  'little-o': LittleOSim,
  continuity: ContinuitySim,
  secant: SecantSim,
  chain: ChainSim,
  'log-diff': LogDiffSim,
  implicit: ImplicitSim,
  higher: HigherSim,
  extremum: ExtremumSim,
  convex: ConvexSim,
  asymptote: AsymptoteSim,
  study: StudySim,
};

const LAST_KEY = 'math-trainer:learn-chapter';

const TIP_META = {
  hack: { icon: '💡', title: 'Лайфхак' },
  trap: { icon: '⚠️', title: 'Ловушка' },
  idea: { icon: '🧠', title: 'Фишка' },
} as const;

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'h':
      return <h4 className="learn-h4">{block.text}</h4>;
    case 'text':
      return <RichText className="learn-text" text={block.text} block />;
    case 'formula':
      return (
        <div className="learn-formula">
          <Formula tex={block.tex} />
          {block.caption && <RichText className="learn-caption" text={block.caption} block />}
        </div>
      );
    case 'tip': {
      const meta = TIP_META[block.kind];
      return (
        <aside className={`learn-tip ${block.kind}`}>
          <span className="tip-icon" aria-hidden>{meta.icon}</span>
          <div><div className="tip-title">{meta.title}</div><RichText text={block.text} block /></div>
        </aside>
      );
    }
  }
}

function Quiz({ items }: { items: QuizItem[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  return (
    <div className="quiz">
      {items.map((it, qi) => {
        const p = picked[qi];
        return (
          <div className="quiz-item" key={qi}>
            <div className="quiz-q"><span className="quiz-n">{qi + 1}.</span> <RichText text={it.q} /></div>
            <div className="quiz-options" role="radiogroup">
              {it.options.map((o, oi) => {
                const state = p === null ? '' : oi === it.correct ? 'ok' : oi === p ? 'bad' : 'dim';
                return (
                  <button key={oi} type="button" className={`quiz-opt ${state}`} aria-pressed={p === oi}
                    onClick={() => setPicked((arr) => arr.map((x, i) => (i === qi ? oi : x)))}>
                    <RichText text={o} />
                  </button>
                );
              })}
            </div>
            {p !== null && (
              <div className={`quiz-explain ${p === it.correct ? 'ok-text' : 'bad-text'}`}>
                {p === it.correct ? '✓ Верно. ' : '✗ Не совсем. '}<RichText text={it.explain} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Section({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`learn-section ${className}`}>
      <h3 className="learn-h">{title}</h3>
      {children}
    </section>
  );
}

function ChapterView({ chapter, index, onGo }: { chapter: Chapter; index: number; onGo: (id: string) => void }) {
  const { state, update } = useAppState();
  const done = state.learnDone.includes(chapter.id);
  const prev = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  const toggleDone = () => update((s) => ({ ...s, learnDone: done ? s.learnDone.filter((x) => x !== chapter.id) : [...s.learnDone, chapter.id] }));

  return (
    <article className="chapter">
      <header className="chapter-head">
        <div className="card-topic">{BLOCKS[chapter.block]} · глава {index + 1}</div>
        <h2>{chapter.title}</h2>
        <p className="chapter-tagline">{chapter.tagline}</p>
      </header>

      <Section title="Зачем это вообще"><RichText className="learn-text" text={chapter.why} block /></Section>
      <Section title="Суть за 30 секунд" className="essence"><RichText className="learn-text" text={chapter.essence} block /></Section>
      <Section title="Покрути сам">
        {chapter.sims.map((id) => { const Sim = SIMS[id]; return <Sim key={id} />; })}
      </Section>
      <Section title="Формулы и определения">{chapter.theory.map((b, i) => <BlockView key={i} block={b} />)}</Section>
      <Section title="Как решать">
        <ol className="howto">{chapter.howto.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ol>
      </Section>
      <Section title="Типичные факапы">
        <div className="fails">
          {chapter.fails.map((f, i) => (
            <div key={i} className="fail"><div className="fail-title">⚠️ <RichText text={f.title} /></div><RichText text={f.text} block /></div>
          ))}
        </div>
      </Section>
      <Section title="Мини-проверка"><Quiz items={chapter.quiz} /></Section>
      <Section title="Шпаргалка">
        <div className="cheat">
          <div><div className="panel-title">Знать наизусть</div><ul>{chapter.cheat.know.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ul></div>
          <div><div className="panel-title">Уметь выводить</div><ul>{chapter.cheat.derive.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ul></div>
        </div>
      </Section>

      <div className="chapter-end">
        <div className="row">
          <span className="muted">Решить такое:</span>
          {chapter.practice.filter((t) => TASK_TYPES[t]).map((t) => (
            <button key={t} type="button" className="btn primary small-btn" onClick={() => navigate('practice', t)}>
              <RichText text={TASK_TYPES[t].title} />
            </button>
          ))}
        </div>
        <button type="button" className={`btn big ${done ? 'ok' : 'primary'}`} onClick={toggleDone}>
          {done ? '✓ Глава разобрана' : 'Я разобрался — отметить главу'}
        </button>
        <div className="row nav-row">
          <button type="button" className="btn" disabled={!prev} onClick={() => prev && onGo(prev.id)}>← {prev ? prev.title : ''}</button>
          <button type="button" className="btn" disabled={!next} onClick={() => next && onGo(next.id)}>{next ? next.title : ''} →</button>
        </div>
      </div>
    </article>
  );
}

function readLast(): string {
  try {
    const id = localStorage.getItem(LAST_KEY);
    return CHAPTERS.some((c) => c.id === id) ? id! : CHAPTERS[0].id;
  } catch {
    return CHAPTERS[0].id;
  }
}

export function LearnMode({ arg }: { arg: string | null }) {
  const { state } = useAppState();
  const current = arg && CHAPTERS.some((c) => c.id === arg) ? arg : readLast();
  const index = CHAPTERS.findIndex((c) => c.id === current);
  const chapter = CHAPTERS[index];
  const go = (id: string) => navigate('learn', id);

  useEffect(() => {
    try { localStorage.setItem(LAST_KEY, current); } catch { /* не критично */ }
    document.title = `${chapter.title} — Учебник`;
    return () => { document.title = 'Математика: тренажёр к КР и экзамену'; };
  }, [current, chapter.title]);

  const blocks = [...new Set(CHAPTERS.map((c) => c.block))];
  return (
    <section className="learn">
      <header className="mode-head">
        <h2>Учебник</h2>
        <p className="muted">Сначала картинка — потом формула. Каждая глава: интерактивные модели, алгоритм решения, типичные ошибки и мини-проверка. Разобрано глав: {state.learnDone.filter((id) => CHAPTERS.some((c) => c.id === id)).length} из {CHAPTERS.length}.</p>
      </header>
      {blocks.map((b) => (
        <nav key={b} className="chapter-nav" aria-label={BLOCKS[b]}>
          <span className="chapter-block">{BLOCKS[b]}</span>
          {CHAPTERS.filter((c) => c.block === b).map((c) => {
            const i = CHAPTERS.indexOf(c);
            return (
              <button type="button" key={c.id} className={`chapter-chip ${c.id === current ? 'active' : ''} ${state.learnDone.includes(c.id) ? 'done' : ''}`} aria-current={c.id === current} onClick={() => go(c.id)}>
                <span className="chapter-num">{state.learnDone.includes(c.id) ? '✓' : i + 1}</span>
                {c.title}
              </button>
            );
          })}
        </nav>
      ))}
      <ChapterView key={chapter.id} chapter={chapter} index={index} onGo={go} />
    </section>
  );
}
