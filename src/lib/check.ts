/**
 * Проверка ответов. Ввод любого типа — массив строк:
 * number — [x]; matrix — ячейки построчно; vector — координаты; choice — [id];
 * general — [x1, …, xn] через c1, c2…; minor — [строки, столбцы]; fsr — k·n ячеек (k векторов построчно).
 */
import { det, isZero, mulVec, rank, submatrix, toF, ZERO, type FMatrix } from './linalg';
import { frac, mf, normalize, numberMatches, parseIndexList, parseNumber, type Frac } from './parse';
import type { AnswerSpec, FsrSpec, GeneralSpec, MatrixSpec, MinorSpec, Mistake, NumberSpec, VectorSpec } from './types';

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

function numberCheck(spec: NumberSpec, raw: string): CheckResult {
  if (raw.trim() === '') return { status: 'empty' };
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

// ───────────── сравнение с «ошибочным эталоном» ─────────────

function matchesValue(spec: AnswerSpec, values: string[], value: Mistake['value']): boolean {
  const same = (raw: string, v: string) => {
    const p = parseNumber(raw);
    return p.ok && numberMatches(p, v, true);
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
      return [''];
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
    case 'number':
    case 'choice':
      return [spec.value];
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
  }
}
