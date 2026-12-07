import { useMemo, useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Pt } from './fnplot';
import { usePlot } from './common2d';
import { num } from './derivCommon';

interface Preset {
  name: string;
  tex: string;
  F: (x: number, y: number) => number;
  Fx: (x: number, y: number) => number;
  Fy: (x: number, y: number) => number;
  ytex: string;
  theta: [number, number];
}

const PRESETS: Preset[] = [
  { name: 'окружность', tex: 'x^2 + y^2 = 4', F: (x, y) => x * x + y * y - 4, Fx: (x) => 2 * x, Fy: (_, y) => 2 * y, ytex: "y' = -\\frac{x}{y}", theta: [-Math.PI, Math.PI] },
  { name: 'эллипс', tex: 'x^2 + xy + y^2 = 3', F: (x, y) => x * x + x * y + y * y - 3, Fx: (x, y) => 2 * x + y, Fy: (x, y) => x + 2 * y, ytex: "y' = -\\frac{2x + y}{x + 2y}", theta: [-Math.PI, Math.PI] },
  { name: 'декартов лист', tex: 'x^3 + y^3 = 3xy', F: (x, y) => x ** 3 + y ** 3 - 3 * x * y, Fx: (x, y) => 3 * x * x - 3 * y, Fy: (x, y) => 3 * y * y - 3 * x, ytex: "y' = \\frac{y - x^2}{y^2 - x}", theta: [0.02, Math.PI / 2 - 0.02] },
];

// пропорции окна 560×380 — масштаб по осям одинаковый, окружность круглая
const VIEW = { xmin: -3.2, xmax: 3.2, ymin: -2.17, ymax: 2.17 };

/** Наименьший положительный корень F вдоль луча под углом θ (r ≤ 5), иначе null. */
function rayRoot(F: Preset['F'], th: number): [number, number] | null {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const g = (r: number) => F(r * c, r * s);
  let r0 = 0.02;
  let v0 = g(r0);
  for (let r = 0.04; r <= 5; r += 0.02) {
    const v = g(r);
    if (Math.sign(v) !== Math.sign(v0)) {
      let lo = r0;
      let hi = r;
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        if (Math.sign(g(mid)) === Math.sign(g(lo))) lo = mid; else hi = mid;
      }
      return [lo * c, lo * s];
    }
    r0 = r;
    v0 = v;
  }
  return null;
}

function CurvePath({ pts }: { pts: ([number, number] | null)[] }) {
  const { sx, sy } = usePlot();
  let d = '';
  let pen = false;
  for (const p of pts) {
    if (!p) { pen = false; continue; }
    d += `${pen ? ' L' : ' M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`;
    pen = true;
  }
  return <path d={d} fill="none" className="stroke-accent" strokeWidth={2.5} />;
}

/**
 * Неявная функция: кривая F(x, y) = 0 — не график одной функции, но рядом с точкой, где F′_y ≠ 0,
 * её кусок — график y(x). Касательная там имеет наклон y′ = −F′ₓ/F′_y.
 */
export function ImplicitSim() {
  const [i, setI] = useState(0);
  const [t, setT] = useState(0.35);
  const p = PRESETS[i];
  const curve = useMemo(() => {
    const out: ([number, number] | null)[] = [];
    for (let k = 0; k <= 600; k++) out.push(rayRoot(p.F, -Math.PI + (2 * Math.PI * k) / 600));
    return out;
  }, [p]);
  const th = p.theta[0] + t * (p.theta[1] - p.theta[0]);
  const pt = rayRoot(p.F, th);
  const fy = pt ? p.Fy(pt[0], pt[1]) : NaN;
  const fx = pt ? p.Fx(pt[0], pt[1]) : NaN;
  const vertical = Math.abs(fy) < 1e-6;
  const k = -fx / fy;

  return (
    <SimFigure
      title="Неявная функция: наклон касательной y′ = −F′ₓ / F′ᵧ"
      readouts={
        <div className="readout-row">
          <Formula tex={`${p.tex}\\;\\Rightarrow\\; ${p.ytex}`} display={false} />
          {pt && <span>точка ({num(pt[0], 2)}; {num(pt[1], 2)}): {vertical ? <strong className="yellow-text">F′ᵧ = 0 — касательная вертикальна, y′ не существует</strong> : <strong className="green-text">y′ = {num(k)}</strong>}</span>}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="положение точки" value={t} min={0} max={1} step={0.005} onChange={setT} />
          <p className="muted small">Дифференцируем обе части по x, помня, что y = y(x): (y²)′ = 2y·y′. Ответ выражается через x и y — это нормально.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Кривая, заданная уравнением, и касательная в точке">
        <CurvePath pts={curve} />
        {pt && (vertical ? <LineABC a={1} b={0} c={pt[0]} color="yellow" dashed /> : <LineABC a={k} b={-1} c={k * pt[0] - pt[1]} color="green" dashed />)}
        {pt && <Pt p={pt} color="green" />}
      </Plot2D>
    </SimFigure>
  );
}
