import { describe, expect, it } from 'vitest';
import {
  apply, classifyLines, classifySystem, cofactor, cramer2, cross, det, dot, fracParts, fracTex, inverse, matMul,
  nullspace, particularSolution, productTerms, rank, rowReduce, transpose,
} from '../src/learn/math';
import { niceMatrix } from '../src/learn/sims/EchelonSim';

const close = (a: number[][], b: number[][]) => a.every((r, i) => r.every((x, j) => Math.abs(x - b[i][j]) < 1e-9));

describe('математика моделей', () => {
  it('умножение: строка на столбец, слагаемые суммируются в c_ij', () => {
    const A = [[2, -1, 3], [0, 4, -2]];
    const B = [[1, 2], [-3, 0], [2, -1]];
    const C = matMul(A, B);
    expect(C).toEqual([[11, 1], [-16, 2]]);
    expect(productTerms(A, B, 0, 0)).toEqual([2, 3, 6]);
    expect(productTerms(A, B, 1, 1).reduce((a, b) => a + b)).toBe(C[1][1]);
    expect(() => matMul(A, A)).toThrow();
  });

  it('(AB)ᵀ = BᵀAᵀ', () => {
    const A = [[1, 2, 3], [4, 5, 6]];
    const B = [[1, 0], [2, -1], [0, 3]];
    expect(transpose(matMul(A, B))).toEqual(matMul(transpose(B), transpose(A)));
  });

  it('определитель и его свойства', () => {
    expect(det([[1, 2], [3, 4]])).toBe(-2);
    const A = [[2, -3, 0], [1, -1, 1], [-3, 2, -3]];
    expect(det(A)).toBe(2);
    expect(det([A[1], A[0], A[2]])).toBe(-2); // перестановка строк
    expect(det([A[0], A[1].map((x, j) => x + 5 * A[0][j]), A[2]])).toBe(2); // прибавление строки
    expect(det([[1, 2], [2, 4]])).toBe(0);
    expect(det(matMul(A, A))).toBeCloseTo(det(A) ** 2);
    expect(cofactor(A, 0, 1)).toBe(-(1 * -3 - 1 * -3));
  });

  it('обратная матрица: A·A⁻¹ = E, вырожденная — null', () => {
    const A = [[2, -3, 0], [1, -1, 1], [-3, 2, -3]];
    const inv = inverse(A)!;
    expect(close(matMul(A, inv), [[1, 0, 0], [0, 1, 0], [0, 0, 1]])).toBe(true);
    expect(inverse([[1, 2], [0.5, 1]])).toBeNull();
    expect(apply(inverse([[2, 1], [1, 1]])!, apply([[2, 1], [1, 1]], [3, -1])).map((x) => Math.round(x * 1e9) / 1e9)).toEqual([3, -1]);
  });

  it('ранг и ступенчатый вид', () => {
    expect(rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]])).toBe(2);
    expect(rank([[0, 0], [0, 0]])).toBe(0);
    const { steps, result } = rowReduce([[1, 2, -1], [2, 3, 1], [-1, 0, -5], [3, 4, 3]]);
    expect(steps.length).toBeGreaterThan(0);
    expect(result[3].every((x) => x === 0)).toBe(true);
    for (const r of [1, 2, 3]) for (let i = 0; i < 10; i++) expect(rank(niceMatrix(r))).toBe(r);
  });

  it('ФСР: A·E = 0, количество n − r', () => {
    const A = [[1, 2, -1, 2, -1], [2, -2, 3, -1, 3], [3, 0, 2, 1, 2]];
    const E = nullspace(A);
    expect(E.length).toBe(5 - rank(A));
    for (const v of E) apply(A, v).forEach((x) => expect(Math.abs(x)).toBeLessThan(1e-9));
  });

  it('классификация систем (Кронекер–Капелли)', () => {
    expect(classifySystem([[1, 1], [1, -1]], [2, 0]).kind).toBe('unique');
    expect(classifySystem([[1, 1], [2, 2]], [2, 4]).kind).toBe('infinite');
    expect(classifySystem([[1, 1], [2, 2]], [2, 5])).toEqual({ kind: 'none', rankA: 1, rankAb: 2 });
    expect(classifyLines([1, -1, -1], [1, 2, 4])).toEqual({ kind: 'point', point: [2 / 3, 5 / 3] });
    expect(classifyLines([1, -2, -2], [-0.5, 1, -1]).kind).toBe('parallel');
    expect(classifyLines([1, 2, 2], [2, 4, 4]).kind).toBe('same');
    const x = particularSolution([[1, 1, 1], [1, -1, 2], [2, 0, 3]], [2, 1, 3])!;
    expect(apply([[1, 1, 1], [1, -1, 2], [2, 0, 3]], x).map((v) => Math.round(v * 1e9) / 1e9)).toEqual([2, 1, 3]);
    expect(particularSolution([[1, 1, 1], [1, -1, 2], [2, 0, 3]], [2, 1, 5])).toBeNull();
  });

  it('Крамер: x_i = Δ_i / Δ', () => {
    const c = cramer2([[2, 0.5], [0.5, 1.5]], [4.5, 3.5]);
    expect(c.d).toBeCloseTo(2.75);
    const x = c.x!;
    expect(2 * x[0] + 0.5 * x[1]).toBeCloseTo(4.5);
    expect(0.5 * x[0] + 1.5 * x[1]).toBeCloseTo(3.5);
    expect(cramer2([[1, 2], [2, 4]], [1, 2]).x).toBeNull();
  });

  it('векторные операции и дроби', () => {
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(fracParts(-1.5)).toEqual([-3, 2]);
    expect(fracTex(0.5)).toBe('\\tfrac{1}{2}');
    expect(fracTex(-2)).toBe('-2');
  });
});
