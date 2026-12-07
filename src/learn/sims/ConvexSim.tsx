import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide, Pt } from './fnplot';
import { usePlot } from './common2d';
import { d1, d2, num } from './derivCommon';

interface Preset { name: string; tex: string; f: (x: number) => number; infl: number[]; poles: number[] }

const PRESETS: Preset[] = [
  { name: 'x³ − 3x', tex: 'x^3 - 3x', f: (x) => x ** 3 - 3 * x, infl: [0], poles: [] },
  { name: '3x/(x² + 1)', tex: '\\frac{3x}{x^2 + 1}', f: (x) => (3 * x) / (x * x + 1), infl: [-Math.sqrt(3), 0, Math.sqrt(3)], poles: [] },
  { name: 'x³/(4(x − 1)²)', tex: '\\frac{x^3}{4(x - 1)^2}', f: (x) => x ** 3 / (x - 1) ** 2 / 4, infl: [0], poles: [1] },
  { name: '1/x', tex: '\\frac1x', f: (x) => 1 / x, infl: [], poles: [0] },
];

const VIEW = { xmin: -3, xmax: 3, ymin: -2.6, ymax: 2.6 };

/** Полосы под графиком: зелёная — y″ > 0 (выпукла вниз), жёлтая — y″ < 0 (выпукла вверх). */
function SignBands({ f }: { f: (x: number) => number }) {
  const { sx, sy, view } = usePlot();
  const n = 240;
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = view.xmin + ((view.xmax - view.xmin) * k) / n;
    const b = view.xmin + ((view.xmax - view.xmin) * (k + 1)) / n;
    const s = d2(f, (a + b) / 2);
    if (!Number.isFinite(s) || Math.abs(s) > 1e6) continue;
    out.push(<rect key={k} x={sx(a)} width={sx(b) - sx(a) + 0.5} y={sy(view.ymin + 0.35)} height={sy(view.ymin) - sy(view.ymin + 0.35)} className={s > 0 ? 'fill-green' : 'fill-yellow'} fillOpacity={0.55} />);
  }
  return <g>{out}</g>;
}

/**
 * Выпуклость: касательная лежит под графиком (выпукла вниз, y″ > 0) или над ним (выпукла вверх, y″ < 0).
 * В точке перегиба касательная пересекает график. Через вертикальную асимптоту выпуклость меняется, но перегиба нет.
 */
export function ConvexSim() {
  const [i, setI] = useState(0);
  const [x, setX] = useState(0.9);
  const p = PRESETS[i];
  const near = p.poles.some((q) => Math.abs(x - q) < 0.08);
  const y = p.f(x);
  const k = d1(p.f, x);
  const c = d2(p.f, x);

  return (
    <SimFigure
      title="Выпуклость: где касательная — под графиком, а где над ним"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex}`} display={false} />
          {!near && <span>y″({num(x, 2)}) = {num(c)} → {Math.abs(c) < 0.02 ? <strong className="yellow-text">возможен перегиб</strong> : c > 0 ? <strong className="green-text">выпукла вниз (касательная под графиком)</strong> : <strong className="yellow-text">выпукла вверх (касательная над графиком)</strong>}</span>}
          <span className="muted">перегибы: {p.infl.length ? p.infl.map((v) => num(v, 2)).join('; ') : 'нет'}{p.poles.length ? `; в x = ${p.poles.join(', ')} разрыв — там перегиба нет` : ''}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="x" value={x} min={-2.8} max={2.8} step={0.02} onChange={setX} />
          <p className="muted small">Полоса внизу — знак y″: зелёный — выпукла вниз, жёлтый — вверх. Интервалы выпуклости — это участки одного цвета; концы — нули y″ и точки разрыва.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="График функции, касательная и знак второй производной">
        <SignBands f={p.f} />
        {p.poles.map((q) => <Guide key={q} x={q} color="red" />)}
        <Curve f={p.f} color="accent" />
        {!near && Number.isFinite(y) && <LineABC a={k} b={-1} c={k * x - y} color="violet" dashed />}
        {p.infl.map((v) => <Pt key={v} p={[v, p.f(v)]} color="yellow" r={4} />)}
        {!near && Number.isFinite(y) && <Pt p={[x, y]} color="violet" />}
      </Plot2D>
    </SimFigure>
  );
}
