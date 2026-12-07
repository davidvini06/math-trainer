/** Общее для моделей блока «Производные»: численная производная и подписи чисел. */

/** Центральная разность: f'(x) с точностью ~1e-8. */
export const d1 = (f: (x: number) => number, x: number, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
/** Вторая производная центральной разностью. */
export const d2 = (f: (x: number) => number, x: number, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);

/** Число с запятой: 3 значащих после запятой, без «−0». */
export function num(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return x > 0 ? '+∞' : x < 0 ? '−∞' : '—';
  const v = Math.abs(x) < 10 ** -digits / 2 ? 0 : x;
  return v.toFixed(digits).replace(/\.?0+$/, '').replace('.', ',').replace('-', '−');
}
