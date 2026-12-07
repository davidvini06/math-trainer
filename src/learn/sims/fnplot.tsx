/** График функции и точки для моделей «Пределы и непрерывность» (рисуют внутри Plot2D). */
import { usePlot } from './common2d';

/**
 * Кривая y = f(x) на [from, to]. Путь рвётся там, где значение не конечно или прыгает
 * больше чем на высоту окна (вертикальная асимптота), — иначе рисовалась бы ложная вертикальная линия.
 */
export function Curve({ f, from, to, color = 'accent', width = 2.5, samples = 400, dashed }: {
  f: (x: number) => number;
  from?: number;
  to?: number;
  color?: string;
  width?: number;
  samples?: number;
  dashed?: boolean;
}) {
  const { sx, sy, view } = usePlot();
  const a = from ?? view.xmin;
  const b = to ?? view.xmax;
  const H = view.ymax - view.ymin;
  let d = '';
  let prev: number | null = null;
  for (let i = 0; i <= samples; i++) {
    const x = a + ((b - a) * i) / samples;
    const y = f(x);
    if (!Number.isFinite(y) || (prev !== null && Math.abs(y - prev) > H)) {
      prev = Number.isFinite(y) ? y : null;
      if (Number.isFinite(y)) d += ` M${sx(x).toFixed(1)},${sy(clamp(y, view.ymin - H, view.ymax + H)).toFixed(1)}`;
      continue;
    }
    const cy = clamp(y, view.ymin - H, view.ymax + H);
    d += `${prev === null ? ' M' : ' L'}${sx(x).toFixed(1)},${sy(cy).toFixed(1)}`;
    prev = y;
  }
  return <path d={d} fill="none" className={`stroke-${color}`} strokeWidth={width} strokeDasharray={dashed ? '7 5' : undefined} />;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

/** Выколотая (filled = false) или закрашенная точка. */
export function Pt({ p, color = 'yellow', filled = true, r = 5 }: { p: number[]; color?: string; filled?: boolean; r?: number }) {
  const { sx, sy } = usePlot();
  return <circle cx={sx(p[0])} cy={sy(p[1])} r={r} className={filled ? `fill-${color}` : `stroke-${color}`} fill={filled ? undefined : '#0f1420'} strokeWidth={2} />;
}

/** Горизонтальная полоса [y0 − h, y0 + h] (ε-окрестность предела). */
export function Band({ y0, h, color = 'green' }: { y0: number; h: number; color?: string }) {
  const { sx, sy, view } = usePlot();
  return <rect x={sx(view.xmin)} y={sy(y0 + h)} width={sx(view.xmax) - sx(view.xmin)} height={Math.max(0, sy(y0 - h) - sy(y0 + h))} className={`fill-${color}`} fillOpacity={0.12} />;
}

/** Горизонтальная или вертикальная пунктирная прямая. */
export function Guide({ x, y, color = 'muted' }: { x?: number; y?: number; color?: string }) {
  const { sx, sy, view } = usePlot();
  if (x !== undefined) return <line x1={sx(x)} x2={sx(x)} y1={sy(view.ymin)} y2={sy(view.ymax)} className={`stroke-${color}`} strokeWidth={1.5} strokeDasharray="6 5" />;
  return <line x1={sx(view.xmin)} x2={sx(view.xmax)} y1={sy(y!)} y2={sy(y!)} className={`stroke-${color}`} strokeWidth={1.5} strokeDasharray="6 5" />;
}
