/**
 * Чистая математика для моделей «Учебника» (числа с плавающей точкой — для картинок, не для проверки ответов).
 * Всё, что рисуют модели, считается здесь и покрыто тестами (tests/learnMath.test.ts).
 */
export type Vec = number[];
export type Mat = number[][];

export const EPS = 1e-9;

export function matMul(A: Mat, B: Mat): Mat {
  if (A[0].length !== B.length) throw new Error('несогласованные размеры');
  return A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
}

/** Слагаемые a_is·b_sj для элемента c_ij — то, что «бежит» в модели умножения. */
export function productTerms(A: Mat, B: Mat, i: number, j: number): number[] {
  return A[i].map((a, s) => a * B[s][j]);
}

export function transpose(A: Mat): Mat {
  return A[0].map((_, j) => A.map((row) => row[j]));
}

export function apply(A: Mat, v: Vec): Vec {
  return A.map((row) => row.reduce((s, a, k) => s + a * v[k], 0));
}

export function minorMatrix(A: Mat, i: number, j: number): Mat {
  return A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
}

export function det(A: Mat): number {
  const n = A.length;
  if (n === 1) return A[0][0];
  if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  return A[0].reduce((s, a, j) => s + (j % 2 === 0 ? 1 : -1) * a * det(minorMatrix(A, 0, j)), 0);
}

/** Алгебраическое дополнение A_ij = (−1)^{i+j} M_ij. */
export function cofactor(A: Mat, i: number, j: number): number {
  return ((i + j) % 2 === 0 ? 1 : -1) * det(minorMatrix(A, i, j));
}

export function cofactorMatrix(A: Mat): Mat {
  return A.map((row, i) => row.map((_, j) => cofactor(A, i, j)));
}

/** A⁻¹ = (A_ij)ᵀ / det A; null для вырожденной. */
export function inverse(A: Mat): Mat | null {
  const d = det(A);
  if (Math.abs(d) < EPS) return null;
  return transpose(cofactorMatrix(A)).map((row) => row.map((x) => x / d));
}

export interface RowOp {
  /** Описание операции в TeX: R_2 \to R_2 - 2R_1. */
  tex: string;
  matrix: Mat;
}

function opTex(kind: 'swap' | 'add' | 'scale', i: number, j = 0, k = 1): string {
  if (kind === 'swap') return `R_${i + 1} \\leftrightarrow R_${j + 1}`;
  if (kind === 'scale') return `R_${i + 1} \\to ${fracTex(k)}\\,R_${i + 1}`;
  const a = Math.abs(k);
  const coef = Math.abs(a - 1) < EPS ? '' : fracTex(a);
  return `R_${i + 1} \\to R_${i + 1} ${k < 0 ? '-' : '+'} ${coef}R_${j + 1}`;
}

/**
 * Элементарные преобразования строк до ступенчатого (reduce=false) или приведённого вида.
 * ncols — по каким столбцам искать ведущие (для расширенной матрицы — без столбца b).
 * Каждая операция — отдельный шаг (для пошаговой анимации).
 */
export function rowReduce(M: Mat, opts: { reduce?: boolean; ncols?: number } = {}): { steps: RowOp[]; pivots: number[]; result: Mat } {
  const A = M.map((r) => [...r]);
  const m = A.length;
  const n = opts.ncols ?? A[0].length;
  const steps: RowOp[] = [];
  const pivots: number[] = [];
  const snap = () => A.map((r) => r.map((x) => (Math.abs(x) < EPS ? 0 : x)));
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let best = -1;
    for (let i = r; i < m; i++) {
      if (Math.abs(A[i][c]) < EPS) continue;
      if (best < 0 || (Math.abs(Math.abs(A[i][c]) - 1) < EPS && Math.abs(Math.abs(A[best][c]) - 1) >= EPS)) best = i;
    }
    if (best < 0) continue;
    if (best !== r) {
      [A[r], A[best]] = [A[best], A[r]];
      steps.push({ tex: opTex('swap', r, best), matrix: snap() });
    }
    for (let i = r + 1; i < m; i++) {
      if (Math.abs(A[i][c]) < EPS) continue;
      const k = -A[i][c] / A[r][c];
      A[i] = A[i].map((x, j) => x + k * A[r][j]);
      steps.push({ tex: opTex('add', i, r, k), matrix: snap() });
    }
    pivots.push(c);
    r++;
  }
  if (opts.reduce) {
    for (let p = pivots.length - 1; p >= 0; p--) {
      const c = pivots[p];
      if (Math.abs(A[p][c] - 1) > EPS) {
        const k = 1 / A[p][c];
        A[p] = A[p].map((x) => x * k);
        steps.push({ tex: opTex('scale', p, 0, k), matrix: snap() });
      }
      for (let i = 0; i < p; i++) {
        if (Math.abs(A[i][c]) < EPS) continue;
        const k = -A[i][c];
        A[i] = A[i].map((x, j) => x + k * A[p][j]);
        steps.push({ tex: opTex('add', i, p, k), matrix: snap() });
      }
    }
  }
  return { steps, pivots, result: snap() };
}

export function rank(M: Mat): number {
  return rowReduce(M).pivots.length;
}

/** Базис пространства решений Ax = 0 (ФСР): свободным неизвестным по очереди даём 1. */
export function nullspace(A: Mat): Vec[] {
  const n = A[0].length;
  const { result, pivots } = rowReduce(A, { reduce: true });
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v = Array(n).fill(0);
    v[f] = 1;
    pivots.forEach((c, r) => { v[c] = -result[r][f]; });
    return v;
  });
}

export type SystemKind = 'unique' | 'infinite' | 'none';

/** Классификация системы по теореме Кронекера–Капелли. */
export function classifySystem(A: Mat, b: Vec): { kind: SystemKind; rankA: number; rankAb: number } {
  const rankA = rank(A);
  const rankAb = rank(A.map((row, i) => [...row, b[i]]));
  const n = A[0].length;
  const kind: SystemKind = rankA !== rankAb ? 'none' : rankA === n ? 'unique' : 'infinite';
  return { kind, rankA, rankAb };
}

/** Частное решение совместной системы (свободные = 0); null, если несовместна. */
export function particularSolution(A: Mat, b: Vec): Vec | null {
  const n = A[0].length;
  const { result, pivots } = rowReduce(A.map((row, i) => [...row, b[i]]), { reduce: true, ncols: n });
  if (result.some((row) => row.slice(0, n).every((x) => Math.abs(x) < EPS) && Math.abs(row[n]) > EPS)) return null;
  const x = Array(n).fill(0);
  pivots.forEach((c, r) => { x[c] = result[r][n]; });
  return x;
}

/** Крамер для 2×2: Δ, Δ₁, Δ₂ и решение (null при Δ = 0). */
export function cramer2(A: Mat, b: Vec) {
  const d = det(A);
  const d1 = det([[b[0], A[0][1]], [b[1], A[1][1]]]);
  const d2 = det([[A[0][0], b[0]], [A[1][0], b[1]]]);
  return { d, d1, d2, x: Math.abs(d) < EPS ? null : [d1 / d, d2 / d] };
}

/** Две прямые a·x + b·y = c на плоскости. */
export function classifyLines(l1: Vec, l2: Vec): { kind: 'point' | 'parallel' | 'same'; point: Vec | null } {
  const A = [[l1[0], l1[1]], [l2[0], l2[1]]];
  const c = cramer2(A, [l1[2], l2[2]]);
  if (c.x) return { kind: 'point', point: c.x };
  const { kind } = classifySystem(A, [l1[2], l2[2]]);
  return { kind: kind === 'none' ? 'parallel' : 'same', point: null };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpMat(A: Mat, B: Mat, t: number): Mat {
  return A.map((row, i) => row.map((x, j) => lerp(x, B[i][j], t)));
}

export function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function dot(a: Vec, b: Vec): number {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}

export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a));
}

/** Число в виде простой дроби, если оно близко к ней (знаменатель ≤ maxDen): 0.5 → «1/2». */
export function fracParts(x: number, maxDen = 12): [number, number] | null {
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-7) return [n, d];
  }
  return null;
}

export function fracTex(x: number): string {
  const f = fracParts(x);
  if (!f) return x.toFixed(2).replace('.', '{,}');
  const [n, d] = f;
  if (d === 1) return String(n);
  return `${n < 0 ? '-' : ''}\\tfrac{${Math.abs(n)}}{${d}}`;
}

export function fracText(x: number): string {
  const f = fracParts(x);
  if (!f) return x.toFixed(2).replace('.', ',');
  const [n, d] = f;
  return d === 1 ? String(n).replace('-', '−') : `${n < 0 ? '−' : ''}${Math.abs(n)}/${d}`;
}

export function matTex(M: Mat, env = 'pmatrix'): string {
  return `\\begin{${env}}${M.map((r) => r.map(fracTex).join(' & ')).join(' \\\\ ')}\\end{${env}}`;
}

export function augTex(M: Mat, ncols: number): string {
  const spec = 'r'.repeat(ncols) + '|' + 'r'.repeat(M[0].length - ncols);
  return `\\left(\\begin{array}{${spec}}${M.map((r) => r.map(fracTex).join(' & ')).join(' \\\\ ')}\\end{array}\\right)`;
}

/** Пользователь просил меньше движения — анимации заменяем мгновенными переходами. */
export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}
