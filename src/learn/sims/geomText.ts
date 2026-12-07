/** Подписи для моделей блока «Векторы и геометрия»: числа и уравнения в KaTeX. */
import { fracTex } from '../math';

/** Число: простая дробь или два знака после запятой. */
export const tx = (x: number) => fracTex(Math.abs(x) < 1e-9 ? 0 : x);
/** Число в подстановке: отрицательное — в скобках. */
export const tp = (x: number) => (x < -1e-9 ? `(${tx(x)})` : tx(x));
/** Координаты точки или вектора: (1;\ -2;\ 3). */
export const vtx = (v: number[]) => `(${v.map(tx).join(';\\ ')})`;

/** Общее уравнение: 2x - y + 3z - 5 = 0 (коэффициенты при names и свободный член). */
export function eqTex(coeffs: number[], names: string[], c: number): string {
  let s = '';
  const term = (k: number, v: string) => {
    if (Math.abs(k) < 1e-9) return;
    const sign = k < 0 ? '-' : s === '' ? '' : '+';
    const abs = Math.abs(k);
    s += `${sign} ${Math.abs(abs - 1) < 1e-9 && v ? '' : tx(abs)}${v} `;
  };
  coeffs.forEach((k, i) => term(k, names[i]));
  term(c, '');
  return `${s.trim() || '0'} = 0`;
}
