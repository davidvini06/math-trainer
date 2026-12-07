import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide, Pt } from './fnplot';
import { d1, num } from './derivCommon';

interface Preset { name: string; tex: string; f: (x: number) => number; note: string }

const PRESETS: Preset[] = [
  { name: 'x³ − 3x', tex: 'x^3 - 3x', f: (x) => x ** 3 - 3 * x, note: 'максимум в x = −1, минимум в x = 1' },
  { name: 'x³', tex: 'x^3', f: (x) => x ** 3, note: 'f′(0) = 0, но экстремума нет: знак f′ не меняется' },
  { name: '|x|', tex: '|x|', f: Math.abs, note: 'минимум в x = 0, но f′(0) не существует (излом)' },
  { name: 'x⁴ − 2x²', tex: 'x^4 - 2x^2', f: (x) => x ** 4 - 2 * x * x, note: 'два минимума и максимум между ними' },
];

const VIEW = { xmin: -2.6, xmax: 2.6, ymin: -2.6, ymax: 2.6 };

/**
 * Теорема Ферма на картинке: в точке экстремума дифференцируемой функции касательная горизонтальна.
 * Обратное неверно (x³), а без дифференцируемости теорема молчит (|x|).
 */
export function ExtremumSim() {
  const [i, setI] = useState(0);
  const [x, setX] = useState(-1.4);
  const p = PRESETS[i];
  const y = p.f(x);
  const corner = i === 2 && Math.abs(x) < 0.03;
  const k = d1(p.f, x);
  const left = d1(p.f, x - 0.05);
  const right = d1(p.f, x + 0.05);
  const flat = Math.abs(k) < 0.06 && !corner;
  const sign = (v: number) => (Math.abs(v) < 1e-3 ? '0' : v > 0 ? '+' : '−');

  return (
    <SimFigure
      title="Теорема Ферма: в экстремуме касательная горизонтальна"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex}`} display={false} />
          <span>{corner ? <strong className="yellow-text">f′(0) не существует: слева наклон −1, справа +1</strong>
            : <>f′({num(x, 2)}) = <strong className={flat ? 'green-text' : ''}>{num(k)}</strong>{flat ? ' — касательная горизонтальна' : ''}</>}</span>
          <span className="muted">знак f′: слева {sign(left)}, справа {sign(right)} → {sign(left) === '+' && sign(right) === '−' ? 'максимум' : sign(left) === '−' && sign(right) === '+' ? 'минимум' : 'не экстремум'}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="x" value={x} min={-2.2} max={2.2} step={0.02} onChange={setX} />
          <p className="muted small">{p.note}.</p>
          <p className="muted small">Доказательство Ферма: справа от максимума разностное отношение ≤ 0, слева ≥ 0. Предел у них общий — f′(x₀), значит, f′(x₀) = 0.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="График функции и касательная в точке">
        <Guide y={0} />
        <Curve f={p.f} color="accent" />
        {!corner && <LineABC a={k} b={-1} c={k * x - y} color={flat ? 'green' : 'yellow'} dashed />}
        <Pt p={[x, y]} color={flat ? 'green' : 'yellow'} />
      </Plot2D>
    </SimFigure>
  );
}
