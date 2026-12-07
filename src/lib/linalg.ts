/** Точная линейная алгебра над рациональными дробями — для проверки ответов (ранг, определитель, подстановка). */
import { frac, mf, type Frac } from './parse';

export type FMatrix = Frac[][];

export const ZERO = frac('0');

export function toF(M: string[][]): FMatrix {
  return M.map((row) => row.map(frac));
}

export function isZero(x: Frac): boolean {
  return x.equals(ZERO);
}

/** Ранг (исключение Гаусса). */
export function rank(M: FMatrix): number {
  const A = M.map((r) => [...r]);
  const m = A.length;
  const n = m ? A[0].length : 0;
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    const p = A.findIndex((row, i) => i >= r && !isZero(row[c]));
    if (p < 0) continue;
    [A[r], A[p]] = [A[p], A[r]];
    for (let i = r + 1; i < m; i++) {
      if (isZero(A[i][c])) continue;
      const k = A[i][c].div(A[r][c]);
      A[i] = A[i].map((x, j) => x.sub(k.mul(A[r][j])));
    }
    r++;
  }
  return r;
}

/** Определитель квадратной матрицы. */
export function det(M: FMatrix): Frac {
  const n = M.length;
  const A = M.map((r) => [...r]);
  let d = frac('1');
  for (let c = 0; c < n; c++) {
    const p = A.findIndex((row, i) => i >= c && !isZero(row[c]));
    if (p < 0) return ZERO;
    if (p !== c) {
      [A[c], A[p]] = [A[p], A[c]];
      d = d.neg();
    }
    d = d.mul(A[c][c]);
    for (let i = c + 1; i < n; i++) {
      const k = A[i][c].div(A[c][c]);
      A[i] = A[i].map((x, j) => x.sub(k.mul(A[c][j])));
    }
  }
  return d;
}

/** A·x (x — столбец). */
export function mulVec(A: FMatrix, x: Frac[]): Frac[] {
  return A.map((row) => row.reduce((s, a, j) => s.add(a.mul(x[j])), ZERO));
}

export function vecEq(a: Frac[], b: Frac[]): boolean {
  return a.length === b.length && a.every((x, i) => x.equals(b[i]));
}

export function submatrix(M: FMatrix, rows: number[], cols: number[]): FMatrix {
  return rows.map((i) => cols.map((j) => M[i][j]));
}

export function fracFromNumber(x: number): Frac {
  return mf.fraction(x) as Frac;
}
