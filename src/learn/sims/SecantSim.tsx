import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Pt } from './fnplot';
import { Toggle } from '../three/SimFrame';
import { d1, num } from './derivCommon';

interface Preset { name: string; tex: string; f: (x: number) => number; dtex: string }

const PRESETS: Preset[] = [
  { name: 'x²', tex: 'x^2', f: (x) => x * x, dtex: '2x' },
  { name: 'x³ − 2x', tex: 'x^3 - 2x', f: (x) => x ** 3 - 2 * x, dtex: '3x^2 - 2' },
  { name: 'sin x', tex: '\\sin x', f: Math.sin, dtex: '\\cos x' },
  { name: 'eˣ', tex: 'e^x', f: Math.exp, dtex: 'e^x' },
  { name: '√x', tex: '\\sqrt x', f: (x) => (x >= 0 ? Math.sqrt(x) : NaN), dtex: '\\frac{1}{2\\sqrt x}' },
];

const VIEW = { xmin: -3, xmax: 3, ymin: -2.5, ymax: 3.5 };

/**
 * Касательная как предел секущих: h → 0, и секущая через (x₀; f(x₀)) и (x₀ + h; f(x₀ + h)) поворачивается к касательной.
 * Переключатель добавляет нормаль — прямую, перпендикулярную касательной.
 */
export function SecantSim() {
  const [i, setI] = useState(0);
  const [x0, setX0] = useState(1);
  const [h, setH] = useState(1.2);
  const [show, setShow] = useState('secant');
  const p = PRESETS[i];
  const y0 = p.f(x0);
  const x1 = x0 + h;
  const y1 = p.f(x1);
  const ks = (y1 - y0) / h;
  const k = d1(p.f, x0);
  const ok = Number.isFinite(y0) && Number.isFinite(k);

  return (
    <SimFigure
      title="Производная — угловой коэффициент касательной, предел наклона секущих"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex},\\quad f'(x) = ${p.dtex}`} display={false} />
          <span>наклон секущей <strong>{num(ks)}</strong> → наклон касательной <strong className="green-text">f′({num(x0, 2)}) = {num(k)}</strong></span>
          {show === 'normal' && ok && Math.abs(k) > 1e-9 && <span className="muted">нормаль: k = −1/f′(x₀) = {num(-1 / k)}</span>}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => { setI(j); if (j === 4 && x0 <= 0) setX0(1); }}>{q.name}</button>)}
          </div>
          <NumSlider label="x₀" value={x0} min={i === 4 ? 0.2 : -2.5} max={2.5} step={0.1} onChange={setX0} />
          <NumSlider label="h (шаг секущей)" value={h} min={-2} max={2} step={0.05} onChange={(v) => setH(Math.abs(v) < 0.01 ? 0.01 : v)} />
          <Toggle options={[{ value: 'secant', label: 'секущая и касательная' }, { value: 'normal', label: '+ нормаль' }]} value={show} onChange={setShow} />
          <p className="muted small">Тяни h к нулю: наклон секущей Δy/Δx стремится к f′(x₀). Касательная: y = f(x₀) + f′(x₀)(x − x₀).</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="График функции, секущая и касательная">
        <Curve f={p.f} color="accent" />
        {ok && Number.isFinite(y1) && <LineABC a={ks} b={-1} c={ks * x0 - y0} color="yellow" width={1.8} />}
        {ok && <LineABC a={k} b={-1} c={k * x0 - y0} color="green" dashed />}
        {ok && show === 'normal' && <LineABC a={1} b={k} c={x0 + k * y0} color="violet" />}
        {ok && <Pt p={[x0, y0]} color="green" />}
        {ok && Number.isFinite(y1) && <Pt p={[x1, y1]} color="yellow" r={4} />}
      </Plot2D>
    </SimFigure>
  );
}
