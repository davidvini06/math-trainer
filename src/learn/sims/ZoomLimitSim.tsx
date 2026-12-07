import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide, Pt } from './fnplot';

interface Preset { name: string; tex: string; f: (x: number) => number; a: number; L: number; Ltex: string; why: string }

const PRESETS: Preset[] = [
  { name: '(x² − 4)/(x − 2)', tex: '\\frac{x^2 - 4}{x - 2}', f: (x) => (x * x - 4) / (x - 2), a: 2, L: 4, Ltex: '4', why: 'x² − 4 = (x − 2)(x + 2): после сокращения остаётся x + 2 → 4' },
  { name: '(x³ − 1)/(x² − 1)', tex: '\\frac{x^3 - 1}{x^2 - 1}', f: (x) => (x ** 3 - 1) / (x * x - 1), a: 1, L: 1.5, Ltex: '\\tfrac32', why: 'сокращаем (x − 1): (x² + x + 1)/(x + 1) → 3/2' },
  { name: 'sin x / x', tex: '\\frac{\\sin x}{x}', f: (x) => Math.sin(x) / x, a: 0, L: 1, Ltex: '1', why: 'первый замечательный предел: sin x ~ x' },
  { name: '(eˣ − 1)/x', tex: '\\frac{e^x - 1}{x}', f: (x) => Math.expm1(x) / x, a: 0, L: 1, Ltex: '1', why: 'эквивалентность eˣ − 1 ~ x' },
  { name: '(1 − cos x)/x²', tex: '\\frac{1 - \\cos x}{x^2}', f: (x) => (1 - Math.cos(x)) / (x * x), a: 0, L: 0.5, Ltex: '\\tfrac12', why: '1 − cos x ~ x²/2' },
];

/**
 * Неопределённость 0/0: в самой точке функция не определена (дырка), но рядом её значения
 * подходят к одному числу. Ползунок приближает окно к точке.
 */
export function ZoomLimitSim() {
  const [k, setK] = useState(0);
  const [zoom, setZoom] = useState(0);
  const p = PRESETS[k];
  const w = 3 * 10 ** -zoom;
  const h = Math.max(w * 1.2, 1e-9) * Math.max(1, Math.abs(p.L));
  const view = { xmin: p.a - w, xmax: p.a + w, ymin: p.L - h, ymax: p.L + h };
  const near = p.a + w / 10;

  return (
    <SimFigure
      title="0/0 — не ответ: в точке дырка, а предел — куда стремятся значения рядом"
      readouts={
        <div className="readout-row">
          <Formula tex={`\\lim_{x\\to ${p.a}} ${p.tex} = ${p.Ltex}`} display={false} />
          <span>f({near.toPrecision(6).replace('.', ',')}) = {p.f(near).toPrecision(8).replace('.', ',')}</span>
          <span className="muted">{p.why}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, i) => <button key={q.name} type="button" className={`btn small-btn ${k === i ? 'primary' : ''}`} onClick={() => { setK(i); setZoom(0); }}>{q.name}</button>)}
          </div>
          <NumSlider label="приближение (×10ⁿ)" value={zoom} min={0} max={4} step={0.5} onChange={setZoom} />
          <p className="muted small">Сколько ни приближай, график остаётся гладкой линией с одной выколотой точкой — подставить x = a нельзя, но предел есть.</p>
        </div>
      }
    >
      <Plot2D view={view} grid={zoom === 0} label="График функции вблизи точки">
        <Guide x={p.a} />
        <Guide y={p.L} color="green" />
        <Curve f={p.f} color="accent" />
        <Pt p={[p.a, p.L]} filled={false} color="yellow" r={6} />
      </Plot2D>
    </SimFigure>
  );
}
