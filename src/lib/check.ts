/**
 * Проверка ответов. Ввод любого типа — массив строк:
 * number — [x]; matrix — ячейки построчно; vector — координаты; choice — [id];
 * general — [x1, …, xn] через c1, c2…; minor — [строки, столбцы]; fsr — k·n ячеек (k векторов построчно);
 * plane — [уравнение] («2x - y + 3z - 5 = 0», «y = 2x + 1»).
 */
import { det, isZero, mulVec, rank, submatrix, toF, ZERO, type FMatrix } from './linalg';
import { frac, mf, normalize, numberMatches, parseIndexList, parseNumber, type Frac } from './parse';
import { compileExpr, sameAt } from './expr';
import type { AnswerSpec, ExprSpec, FsrSpec, IntervalsSpec, SetSpec, GeneralSpec, MatrixSpec, MinorSpec, Mistake, NumberSpec, PlaneSpec, VectorSpec } from './types';

export type CheckStatus = 'correct' | 'wrong' | 'invalid' | 'empty';

export interface CheckResult {
  status: CheckStatus;
  /** Пояснение: что именно не так (без раскрытия правильного ответа). */
  message?: string;
  /** Совпадение с «ошибочным эталоном». */
  mistake?: Mistake;
  /** Для матриц и векторов: верна ли каждая ячейка (null — не распознана). */
  cells?: (boolean | null)[];
}

const empty = (values: string[]) => values.every((v) => (v ?? '').trim() === '');

/** «∞», «+∞», «inf», «-infinity», «бесконечность» → знак бесконечности; иначе null. */
export function parseInfinity(raw: string): 1 | -1 | null {
  const m = /^([+-]?)\s*(∞|inf|infinity|бесконечность)$/i.exec(raw.trim().replace(/[−–—]/g, '-'));
  if (!m) return null;
  return m[1] === '-' ? -1 : 1;
}

function numberCheck(spec: NumberSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
  const inf = parseInfinity(raw);
  const target = spec.value === 'inf' ? 1 : spec.value === '-inf' ? -1 : null;
  if (inf !== null || target !== null) {
    if (inf === null && !parseNumber(raw).ok) return { status: 'invalid', message: 'не понял число' };
    return { status: inf === target ? 'correct' : 'wrong' };
  }
  const p = parseNumber(raw);
  if (!p.ok) return { status: 'invalid', message: 'не понял число' };
  return { status: numberMatches(p, spec.value, spec.exact, spec.approx) ? 'correct' : 'wrong' };
}

function cellsCheck(expected: string[], values: string[]): CheckResult {
  if (empty(values)) return { status: 'empty' };
  const cells = expected.map((v, i) => {
    const raw = values[i] ?? '';
    if (raw.trim() === '') return null;
    const p = parseNumber(raw);
    return p.ok ? numberMatches(p, v, true) : null;
  });
  if (cells.some((c, i) => c === null && (values[i] ?? '').trim() !== '')) return { status: 'invalid', message: 'не все ячейки распознаны', cells };
  if (cells.some((c) => c === null)) return { status: 'empty', message: 'заполните все ячейки', cells };
  return { status: cells.every(Boolean) ? 'correct' : 'wrong', cells };
}

// ───────────── общее решение СЛАУ ─────────────

interface Linear {
  constant: Frac;
  coeffs: Map<number, Frac>;
}

/** Линейное выражение от c1…c9 с рациональными коэффициентами. */
export function parseLinear(raw: string): { ok: true; value: Linear } | { ok: false; error: string } {
  const s = normalize(raw);
  if (s === '') return { ok: false, error: 'пусто' };
  let node;
  try {
    node = mf.parse(s);
  } catch {
    return { ok: false, error: 'не понял запись' };
  }
  const names = new Set<string>();
  node.traverse((n, path, parent) => {
    if ((n as { isSymbolNode?: boolean }).isSymbolNode && !((parent as { isFunctionNode?: boolean } | null)?.isFunctionNode && path === 'fn')) {
      names.add((n as unknown as { name: string }).name);
    }
  });
  const params: number[] = [];
  for (const name of names) {
    const m = /^c([1-9])$/.exec(name);
    if (!m) return { ok: false, error: `неизвестное обозначение «${name}»: параметры пишите как c1, c2, …` };
    params.push(Number(m[1]));
  }
  const code = node.compile();
  const at = (vals: Record<number, Frac>): Frac | null => {
    const scope: Record<string, Frac> = {};
    for (const k of params) scope[`c${k}`] = vals[k] ?? ZERO;
    try {
      const v = code.evaluate(scope);
      return (v as { isFraction?: boolean })?.isFraction ? (v as Frac) : null;
    } catch {
      return null;
    }
  };
  const constant = at({});
  if (!constant) return { ok: false, error: 'нужны рациональные коэффициенты (без корней и функций)' };
  const coeffs = new Map<number, Frac>();
  for (const k of params) {
    const v = at({ [k]: frac('1') });
    if (!v) return { ok: false, error: 'не понял запись' };
    const c = v.sub(constant);
    if (!isZero(c)) coeffs.set(k, c);
  }
  // проверка линейности в двух «случайных» точках
  for (const shift of [frac('1/3'), frac('-7/5')]) {
    const vals: Record<number, Frac> = {};
    let expected = constant;
    for (const k of params) {
      vals[k] = frac(String(k)).add(shift);
      expected = expected.add((coeffs.get(k) ?? ZERO).mul(vals[k]));
    }
    const got = at(vals);
    if (!got || !got.equals(expected)) return { ok: false, error: 'выражение должно быть линейным по c1, c2, …' };
  }
  return { ok: true, value: { constant, coeffs } };
}

function generalCheck(spec: GeneralSpec, values: string[]): CheckResult {
  if (empty(values)) return { status: 'empty' };
  const parsed: Linear[] = [];
  for (let i = 0; i < spec.n; i++) {
    const raw = values[i] ?? '';
    if (raw.trim() === '') return { status: 'empty', message: `заполните x${i + 1}` };
    const p = parseLinear(raw);
    if (!p.ok) return { status: 'invalid', message: `x${i + 1}: ${p.error}` };
    parsed.push(p.value);
  }
  const A = toF(spec.A);
  const b = spec.b.map(frac);
  const used = [...new Set(parsed.flatMap((p) => [...p.coeffs.keys()]))].sort((a, c) => a - c);
  const x0 = parsed.map((p) => p.constant);
  const Ax0 = mulVec(A, x0);
  const bad = Ax0.findIndex((v, i) => !v.equals(b[i]));
  if (bad >= 0) return { status: 'wrong', message: `при c = 0 не выполняется уравнение ${bad + 1}` };
  const V = used.map((k) => parsed.map((p) => p.coeffs.get(k) ?? ZERO));
  for (let j = 0; j < V.length; j++) {
    const r = mulVec(A, V[j]).findIndex((v) => !isZero(v));
    if (r >= 0) return { status: 'wrong', message: `при изменении c${used[j]} нарушается уравнение ${r + 1}` };
  }
  const need = spec.n - spec.rank;
  if (used.length !== need) {
    return { status: 'wrong', message: `число свободных параметров должно быть n − r; у вас ${used.length}` };
  }
  if (rank(V) !== need) return { status: 'wrong', message: 'векторы при параметрах линейно зависимы — это не всё множество решений' };
  return { status: 'correct' };
}

// ───────────── базисный минор ─────────────

function minorCheck(spec: MinorSpec, values: string[]): CheckResult {
  if (empty(values)) return { status: 'empty' };
  const rows = parseIndexList(values[0] ?? '');
  const cols = parseIndexList(values[1] ?? '');
  if (!rows || !cols) return { status: 'invalid', message: 'укажите номера через запятую, например 1, 2' };
  const m = spec.matrix.length;
  const n = spec.matrix[0].length;
  if (rows.some((r) => r < 1 || r > m) || cols.some((c) => c < 1 || c > n)) return { status: 'invalid', message: 'номер вне матрицы' };
  if (new Set(rows).size !== rows.length || new Set(cols).size !== cols.length) return { status: 'invalid', message: 'номера повторяются' };
  if (rows.length !== cols.length) return { status: 'wrong', message: 'минор — квадратный: строк и столбцов должно быть поровну' };
  if (rows.length !== spec.rank) return { status: 'wrong', message: 'порядок базисного минора должен быть равен рангу' };
  const d = det(submatrix(toF(spec.matrix), rows.map((r) => r - 1), cols.map((c) => c - 1)));
  return isZero(d) ? { status: 'wrong', message: 'этот минор равен нулю' } : { status: 'correct' };
}

// ───────────── ФСР ─────────────

function fsrCheck(spec: FsrSpec, values: string[]): CheckResult {
  if (empty(values)) return { status: 'empty' };
  const n = spec.n;
  const vectors: Frac[][] = [];
  for (let k = 0; k * n < values.length; k++) {
    const row = values.slice(k * n, k * n + n);
    if (row.every((v) => (v ?? '').trim() === '')) continue;
    const parsed = row.map((v) => parseNumber(v ?? ''));
    if (parsed.some((p) => !p.ok || p.exact === null)) return { status: 'invalid', message: `вектор ${k + 1}: заполните все координаты числами` };
    vectors.push(parsed.map((p) => (p as { exact: Frac }).exact));
  }
  const A: FMatrix = toF(spec.A);
  for (let k = 0; k < vectors.length; k++) {
    const r = mulVec(A, vectors[k]).findIndex((v) => !isZero(v));
    if (r >= 0) return { status: 'wrong', message: `вектор ${k + 1} не удовлетворяет уравнению ${r + 1}` };
  }
  if (vectors.length !== spec.dim) return { status: 'wrong', message: `число векторов ФСР должно равняться n − r; у вас ${vectors.length}` };
  if (rank(vectors) !== spec.dim) return { status: 'wrong', message: 'векторы линейно зависимы' };
  return { status: 'correct' };
}

// ───────────── линейное уравнение (плоскость, прямая) ─────────────

/** Кириллические буквы, похожие на латинские x, y. */
const CYR_VARS: Record<string, string> = { х: 'x', Х: 'x', у: 'y', У: 'y' };

/**
 * Уравнение, линейное по vars: «2x - y + 3z - 5 = 0», «3(x - 1) + 2y = z», «y = 2x + 1» (без «=» — «… = 0»).
 * Возвращает коэффициенты при vars и свободный член (левая часть минус правая).
 */
export function parseEquation(raw: string, vars: string[]): { ok: true; coeffs: Frac[]; constant: Frac } | { ok: false; error: string } {
  const text = raw.replace(/[хХуУ]/g, (ch) => CYR_VARS[ch]);
  const sides = text.split('=');
  if (sides.length > 2) return { ok: false, error: 'знак «=» должен быть один' };
  const exprs = sides.map((p) => normalize(p));
  if (exprs.some((e) => e === '')) return { ok: false, error: sides.length === 2 ? 'одна из частей уравнения пустая' : 'пусто' };
  const codes: { evaluate: (scope: Record<string, unknown>) => unknown }[] = [];
  for (const e of exprs) {
    let node;
    try {
      node = mf.parse(e);
    } catch {
      return { ok: false, error: 'не понял запись' };
    }
    let bad: string | null = null;
    node.traverse((n, path, parent) => {
      if ((n as { isSymbolNode?: boolean }).isSymbolNode && !((parent as { isFunctionNode?: boolean } | null)?.isFunctionNode && path === 'fn')) {
        const name = (n as unknown as { name: string }).name;
        if (!vars.includes(name) && bad === null) bad = name;
      }
    });
    if (bad !== null) return { ok: false, error: `неизвестное обозначение «${bad}»: переменные — ${vars.join(', ')}` };
    codes.push(node.compile());
  }
  const isF = (v: unknown): v is Frac => (v as { isFraction?: boolean } | null)?.isFraction === true;
  const at = (vals: Frac[]): Frac | null => {
    const scope: Record<string, Frac> = {};
    vars.forEach((v, i) => { scope[v] = vals[i]; });
    try {
      const [l, r] = codes.map((c) => c.evaluate(scope));
      if (!isF(l)) return null;
      if (codes.length === 1) return l;
      return isF(r) ? l.sub(r) : null;
    } catch {
      return null;
    }
  };
  const constant = at(vars.map(() => ZERO));
  if (!constant) return { ok: false, error: 'нужны рациональные коэффициенты (без корней и функций)' };
  const coeffs: Frac[] = [];
  for (let i = 0; i < vars.length; i++) {
    const v = at(vars.map((_, j) => (j === i ? frac('1') : ZERO)));
    if (!v) return { ok: false, error: 'не понял запись' };
    coeffs.push(v.sub(constant));
  }
  for (const shift of [frac('1/3'), frac('-7/5')]) {
    const point = vars.map((_, i) => frac(String(i + 2)).mul(shift));
    let expected = constant;
    point.forEach((x, i) => { expected = expected.add(coeffs[i].mul(x)); });
    const got = at(point);
    if (!got || !got.equals(expected)) return { ok: false, error: 'уравнение должно быть линейным (без произведений переменных и степеней)' };
  }
  if (coeffs.every(isZero)) return { ok: false, error: `в уравнении нет переменных ${vars.join(', ')}` };
  return { ok: true, coeffs, constant };
}

/** Пропорциональны ли наборы чисел (с ненулевым множителем). */
function proportional(a: Frac[], b: Frac[]): boolean {
  const i = b.findIndex((x) => !isZero(x));
  if (i < 0 || isZero(a[i])) return false;
  const k = a[i].div(b[i]);
  return a.every((x, j) => x.equals(b[j].mul(k)));
}

function planeCheck(spec: PlaneSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
  const p = parseEquation(raw, spec.vars);
  if (!p.ok) return { status: 'invalid', message: p.error };
  const ref = spec.value.map(frac);
  if (proportional([...p.coeffs, p.constant], ref)) return { status: 'correct' };
  const what = spec.vars.length === 3 ? 'плоскость' : 'прямая';
  if (proportional(p.coeffs, ref.slice(0, -1))) {
    return { status: 'wrong', message: `нормальный вектор верный, но ${what} проходит не через ту точку (проверьте свободный член)` };
  }
  return { status: 'wrong', message: 'нормальный вектор не тот' };
}

// ───────────── сравнение с «ошибочным эталоном» ─────────────

/** В режиме «в точке» ввод — число (без переменных), сравнение — только в этой точке. */
const inputVars = (spec: ExprSpec) => (spec.at ? [] : spec.vars);
const exprPoints = (spec: ExprSpec) => (spec.at ? [spec.at] : spec.points);

function exprCheck(spec: ExprSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
  const input = compileExpr(raw, inputVars(spec));
  if (!input.ok) return { status: 'invalid', message: spec.at ? `${input.error} (нужно число)` : input.error };
  const ref = compileExpr(spec.value, spec.vars);
  if (!ref.ok) return { status: 'invalid', message: 'ошибка в эталоне' };
  return { status: sameAt(input.at, ref.at, exprPoints(spec)) ? 'correct' : 'wrong' };
}

const NONE = /^(нет|нету|-|—|–|∅|none|no)$/i;

/** «-1; 2», «-1, 2» (запятая с пробелом), «нет» → числа. Десятичная запятая без пробела — часть числа: «1,5». */
export function parseNumberList(raw: string): { ok: true; nums: number[] } | { ok: false; error: string } {
  const s = raw.trim().replace(/^x\s*=\s*/i, '');
  if (NONE.test(s)) return { ok: true, nums: [] };
  const parts = (s.includes(';') ? s.split(';') : s.split(/,\s+|\s+и\s+/)).map((x) => x.trim().replace(/^x\s*=\s*/i, '')).filter((x) => x !== '');
  const nums: number[] = [];
  for (const part of parts) {
    const p = parseNumber(part);
    if (!p.ok) return { ok: false, error: `не понял «${part}» — числа разделяйте точкой с запятой` };
    nums.push(p.approx);
  }
  return { ok: true, nums };
}

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...b];
  return a.every((x) => {
    const i = left.findIndex((y) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)));
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  });
}

function setCheck(spec: SetSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
  const p = parseNumberList(raw);
  if (!p.ok) return { status: 'invalid', message: p.error };
  return { status: sameSet(p.nums, spec.value.map((v) => parseNumber(v).ok ? (parseNumber(v) as { approx: number }).approx : NaN)) ? 'correct' : 'wrong' };
}

type Interval = [number, number];

/** «(-∞; 0) ∪ (1; +∞)», «(-inf, 0) U [1, inf)», «нет» → интервалы (концы не различаем: проверка идёт во внутренних точках). */
export function parseIntervals(raw: string): { ok: true; list: Interval[] } | { ok: false; error: string } {
  const s = raw.trim().replace(/^x\s*∈\s*/i, '');
  if (NONE.test(s)) return { ok: true, list: [] };
  // «)U(», «) u [», «)∪(» → единый разделитель ∪
  const norm = s.replace(/([)\]])\s*[uU∪⋃]\s*([([])/g, '$1∪$2');
  const fixed = norm.split(/∪|⋃/).map((x) => x.trim()).filter(Boolean);
  const list: Interval[] = [];
  for (const part of fixed) {
    const m = /^[([]\s*(.+?)\s*[)\]]$/.exec(part);
    if (!m) return { ok: false, error: `не понял «${part}» — пишите интервал в скобках: (a; b)` };
    const ends = m[1].includes(';') ? m[1].split(';') : m[1].split(',');
    if (ends.length !== 2) return { ok: false, error: `в «${part}» концы разделяйте точкой с запятой: (a; b)` };
    const vals = ends.map((e) => {
      const inf = parseInfinity(e);
      if (inf !== null) return inf * Infinity;
      const p = parseNumber(e);
      return p.ok ? p.approx : NaN;
    });
    if (vals.some((v) => Number.isNaN(v))) return { ok: false, error: `не понял концы интервала «${part}»` };
    if (vals[0] >= vals[1]) return { ok: false, error: `в «${part}» левый конец должен быть меньше правого` };
    list.push([vals[0], vals[1]]);
  }
  return { ok: true, list };
}

const inUnion = (list: Interval[], x: number) => list.some(([a, b]) => a < x && x < b);

function sameIntervals(list: Interval[], spec: IntervalsSpec): boolean {
  return spec.probes.every((x, i) => inUnion(list, x) === spec.inside[i]);
}

function intervalsCheck(spec: IntervalsSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
  const p = parseIntervals(raw);
  if (!p.ok) return { status: 'invalid', message: p.error };
  return { status: sameIntervals(p.list, spec) ? 'correct' : 'wrong' };
}

function matchesValue(spec: AnswerSpec, values: string[], value: Mistake['value']): boolean {
  const same = (raw: string, v: string) => {
    const p = parseNumber(raw);
    const ref = parseNumber(v);
    return p.ok && ref.ok && numberMatches(p, v, ref.exact !== null, ref.approx);
  };
  switch (spec.kind) {
    case 'number':
      return typeof value === 'string' && same(values[0] ?? '', value);
    case 'choice':
      return values[0] === value;
    case 'vector':
      return Array.isArray(value) && (value as string[]).every((v, i) => same(values[i] ?? '', v));
    case 'matrix':
      return Array.isArray(value) && (value as string[][]).flat().every((v, i) => same(values[i] ?? '', v));
    case 'set': {
      const p = parseNumberList(values[0] ?? '');
      return p.ok && Array.isArray(value) && sameSet(p.nums, (value as string[]).map((v) => { const q = parseNumber(v); return q.ok ? q.approx : NaN; }));
    }
    case 'intervals': {
      const p = parseIntervals(values[0] ?? '');
      const q = typeof value === 'string' ? parseIntervals(value) : null;
      return p.ok && !!q?.ok && spec.probes.every((x) => inUnion(p.list, x) === inUnion(q.list, x));
    }
    case 'expr': {
      const a = compileExpr(values[0] ?? '', inputVars(spec));
      const b = typeof value === 'string' ? compileExpr(value, spec.vars) : null;
      return a.ok && !!b?.ok && sameAt(a.at, b.at, exprPoints(spec));
    }
    case 'plane': {
      const p = parseEquation(values[0] ?? '', spec.vars);
      return p.ok && Array.isArray(value) && proportional([...p.coeffs, p.constant], (value as string[]).map(frac));
    }
    default:
      return false;
  }
}

export function checkAnswer(spec: AnswerSpec, values: string[], mistakes: Mistake[] = [], index = 0): CheckResult {
  let res: CheckResult;
  switch (spec.kind) {
    case 'number':
      res = numberCheck(spec, values[0] ?? '');
      break;
    case 'matrix':
      res = cellsCheck((spec as MatrixSpec).value.flat(), values);
      break;
    case 'vector':
      res = cellsCheck((spec as VectorSpec).value, values);
      break;
    case 'choice':
      res = !values[0] ? { status: 'empty' } : { status: values[0] === spec.value ? 'correct' : 'wrong' };
      break;
    case 'general':
      res = generalCheck(spec, values);
      break;
    case 'minor':
      res = minorCheck(spec, values);
      break;
    case 'fsr':
      res = fsrCheck(spec, values);
      break;
    case 'plane':
      res = planeCheck(spec, values[0] ?? '');
      break;
    case 'expr':
      res = exprCheck(spec, values[0] ?? '');
      break;
    case 'set':
      res = setCheck(spec, values[0] ?? '');
      break;
    case 'intervals':
      res = intervalsCheck(spec, values[0] ?? '');
      break;
    case 'selfcheck': {
      const marked = spec.items.filter((_, i) => values[i] === '1').length;
      res = { status: marked === 0 ? 'empty' : marked === spec.items.length ? 'correct' : 'wrong' };
      break;
    }
  }
  if (res.status === 'wrong') {
    const m = mistakes.find((mk) => mk.answer === index && matchesValue(spec, values, mk.value));
    if (m) res = { ...res, mistake: m };
  }
  return res;
}

/** Сколько полей ввода нужно ответу (для fsr — начальное число векторов). */
export function initialValues(spec: AnswerSpec): string[] {
  switch (spec.kind) {
    case 'number':
    case 'choice':
    case 'plane':
    case 'expr':
    case 'set':
    case 'intervals':
      return [''];
    case 'selfcheck':
      return spec.items.map(() => '');
    case 'matrix':
      return Array(spec.rows * spec.cols).fill('');
    case 'vector':
      return Array(spec.names.length).fill('');
    case 'general':
      return Array(spec.n).fill('');
    case 'minor':
      return ['', ''];
    case 'fsr':
      return Array(spec.n).fill('');
  }
}

/** Правильный ответ в виде ввода — для тестов и «показать ответ». */
export function referenceValues(spec: AnswerSpec): string[] {
  switch (spec.kind) {
    case 'expr': {
      if (!spec.at) return [spec.value];
      const ref = compileExpr(spec.value, spec.vars);
      return [ref.ok ? String(ref.at(spec.at)) : ''];
    }
    case 'number':
    case 'choice':
    case 'intervals':
      return [spec.value];
    case 'set':
      return [spec.value.length ? spec.value.join('; ') : 'нет'];
    case 'selfcheck':
      return spec.items.map(() => '1');
    case 'matrix':
      return spec.value.flat();
    case 'vector':
      return spec.value;
    case 'minor':
      return [spec.example.rows.join(', '), spec.example.cols.join(', ')];
    case 'fsr':
      return spec.example.flat();
    case 'general':
      return spec.example.x0.map((x, i) => [x, ...spec.example.vecs.map((v, k) => `(${v[i]})*c${k + 1}`)].join(' + '));
    case 'plane':
      return [[...spec.vars.map((v, i) => `(${spec.value[i]})*${v}`), `(${spec.value[spec.vars.length]})`].join(' + ') + ' = 0'];
  }
}

/** Показывать ли поле при текущих ответах (условные поля: «если пересекаются — найти точку»). */
export function isShown(spec: AnswerSpec, values: string[][]): boolean {
  return !spec.showIf || values[spec.showIf.answer]?.[0] === spec.showIf.value;
}

/**
 * Проверка всей задачи. Скрытое условное поле заполнять не нужно — оно засчитывается;
 * поле без ответа (na), открытое неверным выбором, — неверно (сам выбор тоже будет неверным).
 */
export function checkProblem(answers: AnswerSpec[], values: string[][], mistakes: Mistake[] = []): CheckResult[] {
  return answers.map((spec, i) => {
    if (!isShown(spec, values)) return { status: 'correct' };
    if (spec.na) return { status: 'wrong' };
    return checkAnswer(spec, values[i] ?? [], mistakes, i);
  });
}
