import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide, Pt } from './fnplot';
import { d1, d2, num } from './derivCommon';

interface Preset { name: string; tex: string; f: (x: number) => number }

const PRESETS: Preset[] = [
  { name: 'x³ − 3x', tex: 'x^3 - 3x', f: (x) => x ** 3 - 3 * x },
  { name: 'sin x', tex: '\\sin x', f: Math.sin },
  { name: '2x·e^(−x²)', tex: '2xe^{-x^2}', f: (x) => 2 * x * Math.exp(-x * x) },
  { name: 'x⁴ − 2x²', tex: 'x^4 - 2x^2', f: (x) => x ** 4 - 2 * x * x },
];

const VIEW = { xmin: -3, xmax: 3, ymin: -3, ymax: 3 };

/**
 * f, f′ и f″ на одном рисунке: знак f′ — растёт/убывает, знак f″ — куда изогнут график.
 * Пригодится и для КР5 (исследование функции).
 */
export function HigherSim() {
  const [i, setI] = useState(0);
  const [x, setX] = useState(0.6);
  const [show, setShow] = useState({ d1: true, d2: true });
  const p = PRESETS[i];
  const f1 = (t: number) => d1(p.f, t);
  const f2 = (t: number) => d2(p.f, t);
  const y = p.f(x);
  const k = f1(x);
  const c = f2(x);

  return (
    <SimFigure
      title="Вторая производная — скорость изменения наклона"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex}`} display={false} />
          <span>f′({num(x, 2)}) = {num(k)} — {Math.abs(k) < 1e-3 ? 'касательная горизонтальна' : k > 0 ? 'функция растёт' : 'функция убывает'}</span>
          <span>f″({num(x, 2)}) = {num(c)} — {Math.abs(c) < 1e-3 ? 'возможна точка перегиба' : c > 0 ? 'выпукла вниз (наклон растёт)' : 'выпукла вверх (наклон падает)'}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="x" value={x} min={-2.8} max={2.8} step={0.02} onChange={setX} />
          <label className="check-row"><input type="checkbox" checked={show.d1} onChange={(e) => setShow({ ...show, d1: e.target.checked })} /> <span className="violet-text">f′(x)</span></label>
          <label className="check-row"><input type="checkbox" checked={show.d2} onChange={(e) => setShow({ ...show, d2: e.target.checked })} /> <span className="yellow-text">f″(x)</span></label>
          <p className="muted small">Где f′ пересекает ноль — экстремум f; где f″ меняет знак — перегиб. f″ = (f′)′: это производная от графика f′.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Графики функции и её первой и второй производных">
        <Guide x={x} />
        {show.d2 && <Curve f={f2} color="yellow" width={1.8} />}
        {show.d1 && <Curve f={f1} color="violet" width={1.8} />}
        <Curve f={p.f} color="accent" />
        <LineABC a={k} b={-1} c={k * x - y} color="green" dashed />
        <Pt p={[x, y]} color="green" />
      </Plot2D>
    </SimFigure>
  );
}
