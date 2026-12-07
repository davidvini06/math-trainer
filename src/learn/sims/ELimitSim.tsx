import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide } from './fnplot';
import { tx } from './geomText';

/**
 * Второй замечательный предел: (1 + k/x)^x → e^k. «Чуть больше единицы» в огромной степени — не 1.
 * Рядом пунктиром — e^{x·(u − 1)} = e^k: так работает формула для 1^∞.
 */
export function ELimitSim() {
  const [k, setK] = useState(1);
  const f = (x: number) => (1 + k / x) ** x;
  const target = Math.exp(k);
  const xmax = 40;
  const view = { xmin: 0, xmax, ymin: Math.min(0, target) - 0.3, ymax: Math.max(target, f(Math.max(1, Math.abs(k) + 0.5))) * 1.25 + 0.3 };
  const samples = [1, 2, 5, 10, 100, 1000];

  return (
    <SimFigure
      title="1^∞: основание → 1, степень → ∞, а результат → e^k"
      readouts={
        <div className="readout-row">
          <Formula tex={`\\left(1 + \\frac{${k}}{x}\\right)^x = e^{x\\ln\\left(1 + \\frac{${k}}{x}\\right)},\\quad x\\ln\\Bigl(1 + \\frac{${k}}{x}\\Bigr) \\sim x\\cdot\\frac{${k}}{x} = ${k}\\;\\Rightarrow\\; \\to e^{${k}} \\approx ${tx(target)}`} display={false} />
          <span className="muted">{samples.filter((x) => 1 + k / x > 0).map((x) => `x = ${x}: ${f(x).toFixed(4).replace('.', ',')}`).join(';  ')}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <NumSlider label="k" value={k} min={-2} max={3} step={0.5} onChange={setK} />
          <p className="muted small">При k = 1 это число e ≈ 2,718. Попробуй k = 0: основание ровно 1 — тогда и ответ 1, но это уже не неопределённость.</p>
          <p className="muted small">Формула для любой 1^∞: lim u^v = e^(lim v(u − 1)). Здесь u − 1 = k/x, v = x, произведение ровно k.</p>
        </div>
      }
    >
      <Plot2D view={view} grid={false} label="График (1 + k/x)^x и асимптота e^k">
        <Guide y={target} color="green" />
        <Guide y={1} />
        <Curve f={f} from={Math.max(0.05, -k + 0.05)} to={xmax} color="accent" />
      </Plot2D>
    </SimFigure>
  );
}
