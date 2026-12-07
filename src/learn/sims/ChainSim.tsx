import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { LineABC, NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Pt } from './fnplot';
import { d1, num } from './derivCommon';

interface Preset { name: string; tex: string; g: (x: number) => number; f: (u: number) => number; gtex: string; ftex: string; dtex: string }

const PRESETS: Preset[] = [
  { name: 'sin(x²)', tex: '\\sin(x^2)', g: (x) => x * x, f: Math.sin, gtex: 'u = x^2', ftex: 'y = \\sin u', dtex: "y' = \\cos(x^2)\\cdot 2x" },
  { name: 'e^(sin x)', tex: 'e^{\\sin x}', g: Math.sin, f: Math.exp, gtex: 'u = \\sin x', ftex: 'y = e^u', dtex: "y' = e^{\\sin x}\\cdot\\cos x" },
  { name: 'ln(1 + x²)', tex: '\\ln(1 + x^2)', g: (x) => 1 + x * x, f: Math.log, gtex: 'u = 1 + x^2', ftex: 'y = \\ln u', dtex: "y' = \\frac{1}{1 + x^2}\\cdot 2x" },
  { name: '(2x − 1)³', tex: '(2x - 1)^3', g: (x) => 2 * x - 1, f: (u) => u ** 3, gtex: 'u = 2x - 1', ftex: 'y = u^3', dtex: "y' = 3(2x - 1)^2\\cdot 2" },
];

const VIEW = { xmin: -2.5, xmax: 2.5, ymin: -2, ymax: 3 };

/**
 * Цепное правило «на пальцах»: маленький сдвиг dx растягивается внутренней функцией в du = g′(x)·dx,
 * а внешняя растягивает его в dy = f′(u)·du. Итог — произведение коэффициентов растяжения.
 */
export function ChainSim() {
  const [i, setI] = useState(0);
  const [x, setX] = useState(0.8);
  const p = PRESETS[i];
  const comp = (t: number) => p.f(p.g(t));
  const u = p.g(x);
  const gd = d1(p.g, x);
  const fd = d1(p.f, u);
  const k = gd * fd;
  const y = comp(x);
  const dx = 0.5;
  const scale = 60;
  const bar = (len: number, color: string, label: string) => (
    <div className="chain-bar-row">
      <span className="chain-bar-label">{label}</span>
      <span className={`chain-bar bg-${color}`} style={{ width: `${Math.min(260, Math.abs(len) * scale)}px`, opacity: len < 0 ? 0.55 : 1 }} />
      <span className="muted">{num(len, 2)}{len < 0 ? ' (в обратную сторону)' : ''}</span>
    </div>
  );

  return (
    <SimFigure
      title="Цепное правило: коэффициенты растяжения перемножаются"
      readouts={
        <div className="readout-row">
          <Formula tex={`y = ${p.tex}:\\quad ${p.gtex},\\ ${p.ftex},\\quad ${p.dtex}`} display={false} />
          <span>g′(x) = {num(gd)}, f′(u) = {num(fd)} → <strong className="green-text">y′ = {num(gd)} · {num(fd)} = {num(k)}</strong></span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <NumSlider label="x" value={x} min={-2} max={2} step={0.05} onChange={setX} />
          <div className="chain-bars">
            {bar(dx, 'accent', 'dx')}
            {bar(gd * dx, 'violet', 'du = g′·dx')}
            {bar(k * dx, 'green', 'dy = f′·du')}
          </div>
          <p className="muted small">Забыть производную внутренней функции — значит выбросить средний шаг: длина dy получится неверной.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="График сложной функции и касательная">
        <Curve f={comp} color="accent" />
        {Number.isFinite(y) && <LineABC a={k} b={-1} c={k * x - y} color="green" dashed />}
        {Number.isFinite(y) && <Pt p={[x, y]} color="green" />}
      </Plot2D>
    </SimFigure>
  );
}
