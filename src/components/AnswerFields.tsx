import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { isShown, parseIntervals, parseNumberList, type CheckResult } from '../lib/check';
import { parseMatrixText } from '../lib/parse';
import { previewTex } from '../lib/expr';
import type { AnswerSpec, ExprSpec } from '../lib/types';
import { Formula, RichText } from './RichText';

interface FieldProps {
  values: string[];
  onChange: (v: string[]) => void;
  onSubmit?: () => void;
  result?: CheckResult;
  disabled?: boolean;
  idPrefix: string;
  autoFocus?: boolean;
}

function statusClass(res: CheckResult | undefined, cell?: boolean | null): string {
  if (cell === true) return 'ok';
  if (cell === false) return 'bad';
  if (!res || cell === null) return '';
  return res.status === 'correct' ? 'ok' : res.status === 'wrong' || res.status === 'invalid' ? 'bad' : '';
}

const INPUT_PROPS = { type: 'text', autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off', spellCheck: false } as const;

/**
 * Сетка полей (матрица, вектор, ФСР): стрелки ↑↓ — по строкам, ←→ на краю текста — в соседнюю ячейку,
 * Tab — по порядку, Enter — проверить. Вставка «1 2; 3 4» (или построчно) раскладывается по ячейкам.
 */
export function Grid({ rows, cols, values, onChange, onSubmit, result, disabled, idPrefix, colLabels, rowLabels, autoFocus, bracket = true }: FieldProps & {
  rows: number;
  cols: number;
  colLabels?: string[];
  rowLabels?: string[];
  bracket?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
    const el = refs.current[r * cols + c];
    el?.focus();
    el?.select();
    return true;
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length;
    if (e.key === 'Enter') { e.preventDefault(); onSubmit?.(); return; }
    if (e.altKey || e.metaKey) return;
    if (e.key === 'ArrowUp' && focus(r - 1, c)) e.preventDefault();
    else if (e.key === 'ArrowDown' && focus(r + 1, c)) e.preventDefault();
    else if (e.key === 'ArrowLeft' && atStart && (focus(r, c - 1) || focus(r - 1, cols - 1))) e.preventDefault();
    else if (e.key === 'ArrowRight' && atEnd && (focus(r, c + 1) || focus(r + 1, 0))) e.preventDefault();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>, r: number, c: number) => {
    const grid = parseMatrixText(e.clipboardData.getData('text'));
    if (!grid || (grid.length === 1 && grid[0].length === 1)) return;
    e.preventDefault();
    // вся матрица целиком — с левого верхнего угла, иначе — от текущей ячейки
    const [r0, c0] = grid.length === rows && grid[0].length === cols ? [0, 0] : [r, c];
    const next = [...values];
    grid.forEach((row, i) => row.forEach((v, j) => {
      if (r0 + i < rows && c0 + j < cols) next[(r0 + i) * cols + c0 + j] = v;
    }));
    onChange(next);
  };

  return (
    <div className={`grid-input ${bracket ? 'bracket' : ''}`} style={{ gridTemplateColumns: `${rowLabels ? 'auto ' : ''}repeat(${cols}, minmax(3.2em, 5.5em))` }} role="group">
      {colLabels && (
        <>
          {rowLabels && <span />}
          {colLabels.map((l, j) => <span key={j} className="grid-col-label"><RichText text={`$${l}$`} /></span>)}
        </>
      )}
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="grid-row" style={{ display: 'contents' }}>
          {rowLabels && <span className="grid-row-label"><RichText text={rowLabels[r]} /></span>}
          {Array.from({ length: cols }, (_, c) => {
            const i = r * cols + c;
            return (
              <input
                key={c}
                {...INPUT_PROPS}
                id={`${idPrefix}-${i}`}
                ref={(el) => { refs.current[i] = el; }}
                className={`cell ${statusClass(result, result?.cells?.[i])}`}
                aria-label={`строка ${r + 1}, столбец ${c + 1}`}
                value={values[i] ?? ''}
                disabled={disabled}
                autoFocus={autoFocus && i === 0}
                onChange={(e) => { const next = [...values]; next[i] = e.target.value; onChange(next); }}
                onKeyDown={(e) => onKey(e, r, c)}
                onPaste={(e) => onPaste(e, r, c)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function TextField({ values, onChange, onSubmit, result, disabled, idPrefix, autoFocus, placeholder, index = 0, wide }: FieldProps & { placeholder: string; index?: number; wide?: boolean }) {
  return (
    <input
      {...INPUT_PROPS}
      id={`${idPrefix}-${index}`}
      className={`text-input ${wide ? 'wide' : ''} ${statusClass(result)}`}
      placeholder={placeholder}
      value={values[index] ?? ''}
      disabled={disabled}
      autoFocus={autoFocus}
      onChange={(e) => { const next = [...values]; next[index] = e.target.value; onChange(next); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit?.(); } }}
    />
  );
}

export function AnswerInput({ spec, ...p }: FieldProps & { spec: AnswerSpec }) {
  switch (spec.kind) {
    case 'number':
      return <TextField {...p} placeholder={spec.allowInf ? 'число, ∞ или -∞ (можно inf)' : 'например, 3/2, -1,5, 2√3 или e^2'} />;
    case 'plane':
      return (
        <div className="plane-input">
          <TextField {...p} wide placeholder={spec.vars.length === 3 ? 'например, 2x - y + 3z - 5 = 0' : 'например, 3x - 4y + 1 = 0'} />
          <div className="muted small">Любое уравнение той же {spec.vars.length === 3 ? 'плоскости' : 'прямой'}: можно не сокращать и не раскрывать скобки.</div>
        </div>
      );
    case 'expr':
      return <ExprField spec={spec} {...p} />;
    case 'set':
      return <SetField {...p} />;
    case 'intervals':
      return <IntervalsField {...p} />;
    case 'selfcheck':
      return (
        <div className="selfcheck">
          {spec.items.map((item, i) => (
            <label key={i} className={`selfcheck-item ${p.values[i] === '1' ? 'active' : ''}`}>
              <input type="checkbox" checked={p.values[i] === '1'} disabled={p.disabled} autoFocus={p.autoFocus && i === 0}
                onChange={(e) => { const next = [...p.values]; next[i] = e.target.checked ? '1' : ''; p.onChange(next); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); p.onSubmit?.(); } }} />
              <RichText text={item} />
            </label>
          ))}
          <div className="muted small">Самопроверка: напишите ответ на листе, откройте эталон в решении и честно отметьте, что у вас есть.</div>
        </div>
      );
    case 'matrix':
      return <Grid {...p} rows={spec.rows} cols={spec.cols} />;
    case 'vector':
      return <Grid {...p} rows={1} cols={spec.names.length} colLabels={spec.names} bracket={false} />;
    case 'choice':
      return (
        <div className="choice" role="radiogroup">
          {spec.options.map((o, i) => (
            <label key={o.id} className={`choice-opt ${p.values[0] === o.id ? 'active' : ''} ${p.result && p.values[0] === o.id ? statusClass(p.result) : ''}`}>
              <input
                type="radio"
                name={p.idPrefix}
                value={o.id}
                checked={p.values[0] === o.id}
                disabled={p.disabled}
                autoFocus={p.autoFocus && i === 0}
                onChange={() => p.onChange([o.id])}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); p.onSubmit?.(); } }}
              />
              {o.label}
            </label>
          ))}
        </div>
      );
    case 'general':
      return (
        <div className="general-input">
          {Array.from({ length: spec.n }, (_, i) => (
            <label key={i} className="general-row">
              <RichText text={`$x_{${i + 1}} =$`} />
              <TextField {...p} index={i} autoFocus={p.autoFocus && i === 0} placeholder={i === 0 ? 'например, 3 - 2c1 + c2' : ''} wide />
            </label>
          ))}
          <div className="muted small">Параметры пишите как c1, c2, … Ответ проверяется подстановкой в систему, поэтому подойдёт любая верная форма.</div>
        </div>
      );
    case 'minor':
      return (
        <div className="minor-input">
          <label>строки <TextField {...p} index={0} placeholder="1, 2" /></label>
          <label>столбцы <TextField {...p} index={1} autoFocus={false} placeholder="1, 3" /></label>
        </div>
      );
    case 'fsr': {
      const k = Math.max(1, Math.ceil(p.values.length / spec.n));
      const resize = (count: number) => {
        const next = p.values.slice(0, count * spec.n);
        while (next.length < count * spec.n) next.push('');
        p.onChange(next);
      };
      return (
        <div className="fsr-input">
          <Grid {...p} rows={k} cols={spec.n} colLabels={Array.from({ length: spec.n }, (_, i) => `x_{${i + 1}}`)} rowLabels={Array.from({ length: k }, (_, i) => `$E_{${i + 1}}$`)} bracket={false} />
          <div className="row">
            <button type="button" className="btn small-btn" disabled={p.disabled || k >= spec.n} onClick={() => resize(k + 1)}>+ вектор</button>
            <button type="button" className="btn small-btn" disabled={p.disabled || k <= 1} onClick={() => resize(k - 1)}>− вектор</button>
            <span className="muted small">Каждая строка — один вектор ФСР. Подойдёт любая верная ФСР.</span>
          </div>
        </div>
      );
    }
  }
}

/** Все ответы задачи с подписями и результатом проверки. */
export function AnswerFields({ answers, values, onChange, results, disabled, onSubmit, idPrefix, autoFocus = true }: {
  answers: AnswerSpec[];
  values: string[][];
  onChange: (values: string[][]) => void;
  results?: CheckResult[] | null;
  disabled?: boolean;
  onSubmit?: () => void;
  idPrefix: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="answer-fields">
      {answers.map((spec, i) => {
        if (!isShown(spec, values)) return null;
        const res = results?.[i];
        return (
          <div className="answer-block" key={i}>
            <div className="answer-label">
              <RichText text={spec.label} />
              {res && res.status === 'correct' && <span className="ok-text"> ✓</span>}
              {res && res.status === 'wrong' && <span className="bad-text"> ✗</span>}
              {res?.message && <span className={`field-msg ${res.status === 'correct' ? '' : 'bad-text'}`}> — {res.message}</span>}
            </div>
            <AnswerInput
              spec={spec}
              values={values[i] ?? []}
              onChange={(v) => { const next = [...values]; next[i] = v; onChange(next); }}
              onSubmit={onSubmit}
              result={res}
              disabled={disabled}
              idPrefix={`${idPrefix}-${i}`}
              autoFocus={autoFocus && i === 0}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Поле-выражение: «y' =» слева, под полем — как программа поняла ввод (LaTeX). */
function ExprField({ spec, ...p }: FieldProps & { spec: ExprSpec }) {
  const vars = spec.at ? [] : spec.vars;
  const tex = p.values[0] ? previewTex(p.values[0], vars) : null;
  const hint = spec.at ? 'число' : spec.vars.includes('y') && spec.vars.includes('x') ? 'через x и y' : spec.vars.includes('t') ? 'через t' : 'через x';
  return (
    <div className="expr-input">
      <div className="expr-row">
        <span className="expr-prefix"><Formula tex={spec.prefix} display={false} /></span>
        <TextField {...p} wide placeholder={spec.at ? 'число: например, 3/2, 2 + ln 3, √2/4, -0.75' : `${hint}: например, 2x·cos(x^2) + e^(3x)/ln 2`} />
      </div>
      <div className="muted small expr-preview" tabIndex={-1}>
        {p.values[0] ? (tex ? <>понял как <Formula tex={tex} display={false} /></> : 'пока не понимаю запись')
          : spec.at ? 'Точное значение или десятичная дробь (6 значащих цифр); можно ln, √, π, e.' : 'Можно tg, arctg, ln, sqrt или √, sin^2(x); умножение «*» необязательно. Упрощать ответ не нужно.'}
      </div>
    </div>
  );
}

const fmt = (x: number) => (x === Infinity ? '+∞' : x === -Infinity ? '−∞' : String(Number(x.toFixed(4))).replace('.', ',').replace('-', '−'));

/** Набор чисел: «-1; 2» или «нет»; под полем — как понят ввод. */
function SetField(p: FieldProps) {
  const raw = p.values[0] ?? '';
  const parsed = raw.trim() ? parseNumberList(raw) : null;
  return (
    <div className="expr-input">
      <TextField {...p} wide placeholder="через «;», например: -1; 2 — или «нет»" />
      <div className="muted small expr-preview" tabIndex={-1}>
        {!parsed ? 'Несколько чисел — через точку с запятой; можно √3, 1/2. Если таких точек нет, напишите «нет».'
          : parsed.ok ? (parsed.nums.length ? `понял: ${parsed.nums.map(fmt).join('; ')}` : 'понял: таких точек нет') : parsed.error}
      </div>
    </div>
  );
}

/** Объединение интервалов: «(-∞; 0) ∪ (1; +∞)». */
function IntervalsField(p: FieldProps) {
  const raw = p.values[0] ?? '';
  const parsed = raw.trim() ? parseIntervals(raw) : null;
  return (
    <div className="expr-input">
      <TextField {...p} wide placeholder="например: (-inf; 0) U (1; +inf) — или «нет»" />
      <div className="muted small expr-preview" tabIndex={-1}>
        {!parsed ? 'Интервалы в скобках, концы через «;», объединение — U или ∪; бесконечность — inf или ∞.'
          : parsed.ok ? (parsed.list.length ? `понял: ${parsed.list.map(([a, b]) => `(${fmt(a)}; ${fmt(b)})`).join(' ∪ ')}` : 'понял: таких интервалов нет') : parsed.error}
      </div>
    </div>
  );
}
