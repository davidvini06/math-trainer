import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide } from './fnplot';
import { num } from './derivCommon';

interface Preset { name: string; tex: string; f: (x: number) => number; k: number; b: number; poles: number[]; asTex: string }

const PRESETS: Preset[] = [
  { name: '(x² + 1)/(x − 1)', tex: '\\frac{x^2 + 1}{x - 1}', f: (x) => (x * x + 1) / (x - 1), k: 1, b: 1, poles: [1], asTex: 'y = x + 1' },
  { name: 'x³/(x − 1)²', tex: '\\frac{x^3}{(x - 1)^2}', f: (x) => x ** 3 / (x - 1) ** 2, k: 1, b: 2, poles: [1], asTex: 'y = x + 2' },
  { name: '(x² + 3)/(x² − 4)', tex: '\\frac{x^2 + 3}{x^2 - 4}', f: (x) => (x * x + 3) / (x * x - 4), k: 0, b: 1, poles: [-2, 2], asTex: 'y = 1' },
  { name: '2x/(x² + 1)', tex: '\\frac{2x}{x^2 + 1}', f: (x) => (2 * x) / (x * x + 1), k: 0, b: 0, poles: [], asTex: 'y = 0' },
];

/**
 * Асимптоты: вертикальные — в нулях знаменателя, наклонная y = kx + b — куда «выпрямляется» график вдали.
 * Ползунок отдаляет камеру: на большом масштабе график почти сливается с асимптотой.
 */
export function AsymptoteSim() {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(1);
  const p = PRESETS[i];
  const w = 4 * 10 ** (zoom - 1);
  const h = w * 0.68;
  const cy = p.k * 0 + p.b;
  const view = { xmin: -w, xmax: w, ymin: cy - h, ymax: cy + h };
  const far = 10 * w;
  const gap = p.f(far) - (p.k * far + p.b);

  return (
    <SimFigure
      title="Асимптоты: вертикальные у нулей знаменателя и наклонная вдали"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex}:\\quad k = \\lim\\frac{f(x)}{x} = ${p.k},\\ b = \\lim\\bigl(f(x) - kx\\bigr) = ${p.b}\\ \\Rightarrow\\ ${p.asTex}`} display={false} />
          <span className="muted">при x = {num(far, 0)} график отстоит от асимптоты на {num(gap, 5)}{p.poles.length ? `; вертикальные: x = ${p.poles.join(', x = ')}` : '; вертикальных нет — знаменатель не обращается в ноль'}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="отдалить (×10ⁿ)" value={zoom} min={1} max={3} step={0.25} onChange={setZoom} />
          <p className="muted small">Степень числителя на 1 больше степени знаменателя — наклонная асимптота; равны — горизонтальная y = отношение старших коэффициентов; меньше — y = 0.</p>
        </div>
      }
    >
      <Plot2D view={view} grid={zoom < 1.5} label="График функции и её асимптоты">
        {p.poles.map((q) => <Guide key={q} x={q} color="red" />)}
        <LineABC a={p.k} b={-1} c={-p.b} color="violet" dashed width={1.8} />
        <Curve f={p.f} color="accent" samples={1200} />
      </Plot2D>
    </SimFigure>
  );
}
