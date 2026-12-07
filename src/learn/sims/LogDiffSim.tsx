import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, SimFigure } from './common2d';
import { d1, num } from './derivCommon';

/**
 * Логарифмическое дифференцирование: y = xᵖ·(x − 1)^q / (x + 2)^r.
 * ln y раскладывается в сумму, и y′/y — это сумма вкладов p/x + q/(x − 1) − r/(x + 2).
 * Столбики показывают вклады, итог сравнивается с численной производной.
 */
export function LogDiffSim() {
  const [p, setP] = useState(3);
  const [q, setQ] = useState(0.5);
  const [r, setR] = useState(2);
  const [x, setX] = useState(2);
  const y = (t: number) => t ** p * (t - 1) ** q / (t + 2) ** r;
  const terms = [
    { tex: `\\frac{${p}}{x}`, v: p / x, color: 'accent' },
    { tex: `\\frac{${num(q, 2)}}{x - 1}`, v: q / (x - 1), color: 'violet' },
    { tex: `-\\frac{${r}}{x + 2}`, v: -r / (x + 2), color: 'yellow' },
  ];
  const sum = terms.reduce((s, t) => s + t.v, 0);
  const yv = y(x);
  const numeric = d1(y, x);
  const max = Math.max(1, ...terms.map((t) => Math.abs(t.v)), Math.abs(sum));

  return (
    <SimFigure
      title="ln превращает произведение в сумму — и производная складывается из вкладов"
      readouts={
        <div className="readout-row">
          <Formula tex={`y = \\frac{x^{${p}}(x - 1)^{${num(q, 2).replace(',', '.')}}}{(x + 2)^{${r}}},\\quad \\ln y = ${p}\\ln x + ${num(q, 2).replace(',', '.')}\\ln(x - 1) - ${r}\\ln(x + 2)`} display={false} />
          <span>y′ = y · (сумма) = {num(yv)} · {num(sum)} = <strong className="green-text">{num(yv * sum)}</strong>; численно: {num(numeric)}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <NumSlider label="p (степень x)" value={p} min={1} max={4} step={1} onChange={setP} />
          <NumSlider label="q (степень x − 1; ½ — корень)" value={q} min={0.25} max={3} step={0.25} onChange={setQ} />
          <NumSlider label="r (степень x + 2 в знаменателе)" value={r} min={1} max={4} step={1} onChange={setR} />
          <NumSlider label="x" value={x} min={1.1} max={5} step={0.05} onChange={setX} />
          <p className="muted small">Множитель в числителе — вклад с плюсом, в знаменателе — с минусом, корень n-й степени — коэффициент 1/n. В конце не забудь умножить на y.</p>
        </div>
      }
    >
      <div className="logdiff-bars">
        {[...terms, { tex: '\\frac{y\'}{y}', v: sum, color: 'green' }].map((t, k) => (
          <div key={k} className="logdiff-row">
            <span className="logdiff-label"><Formula tex={t.tex} display={false} /></span>
            <div className="logdiff-track">
              <span className="logdiff-zero" />
              <span className={`logdiff-bar bg-${t.color}`} style={{ left: t.v >= 0 ? '50%' : `${50 - (Math.abs(t.v) / max) * 48}%`, width: `${(Math.abs(t.v) / max) * 48}%` }} />
            </div>
            <span className="logdiff-val">{num(t.v)}</span>
          </div>
        ))}
      </div>
    </SimFigure>
  );
}
