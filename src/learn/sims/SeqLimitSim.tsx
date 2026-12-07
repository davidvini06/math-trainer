import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, Plot2D, SimFigure } from './common2d';
import { Band, Guide, Pt } from './fnplot';
import { tx } from './geomText';

const NMAX = 60;

/**
 * Определение предела последовательности «на картинке»: aₙ = √(n² + an) − n → a/2.
 * Какую бы узкую ε-полосу ни взять, начиная с некоторого номера N все точки в ней.
 */
export function SeqLimitSim() {
  const [a, setA] = useState(3);
  const [eps, setEps] = useState(0.1);
  const seq = (n: number) => Math.sqrt(n * n + a * n) - n;
  const L = a / 2;
  let N = 1;
  for (let n = NMAX; n >= 1; n--) {
    if (Math.abs(seq(n) - L) >= eps) { N = n + 1; break; }
  }
  const pts = Array.from({ length: NMAX }, (_, i) => [i + 1, seq(i + 1)]);
  const ys = pts.map((p) => p[1]).filter(Number.isFinite);
  const lo = Math.min(L - 0.6, ...ys);
  const hi = Math.max(L + 0.6, ...ys);
  const view = { xmin: 0, xmax: NMAX + 1, ymin: lo - 0.2, ymax: hi + 0.2 };

  return (
    <SimFigure
      title="Предел последовательности: все члены, начиная с номера N, — в ε-полосе"
      readouts={
        <div className="readout-row">
          <Formula tex={`a_n = \\sqrt{n^2 ${a < 0 ? '-' : '+'} ${Math.abs(a)}n} - n = \\frac{${a}n}{\\sqrt{n^2 ${a < 0 ? '-' : '+'} ${Math.abs(a)}n} + n} \\;\\to\\; \\frac{${a}}{2} = ${tx(L)}`} display={false} />
          <span>{N <= NMAX ? <>при ε = {String(eps).replace('.', ',')} подходит <strong>N = {N}</strong>: дальше все точки в полосе</> : <>при таком ε номер N больше {NMAX} — полоса слишком узкая для картинки, но N всё равно существует</>}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <NumSlider label="a" value={a} min={-4} max={6} step={1} onChange={setA} />
          <NumSlider label="ε (ширина полосы)" value={eps} min={0.02} max={0.5} step={0.02} onChange={setEps} />
          <p className="muted small">Уменьшай ε — номер N растёт, но всегда находится. Это и есть определение: для любого ε &gt; 0 найдётся N, что |aₙ − L| &lt; ε при всех n ≥ N.</p>
          <p className="muted small">«∞ − ∞» здесь не ноль: √(n² + an) и n растут почти одинаково, а их разность стремится к a/2.</p>
        </div>
      }
    >
      <Plot2D view={view} grid={false} label="Члены последовательности и ε-полоса вокруг предела">
        <Band y0={L} h={eps} />
        <Guide y={L} color="green" />
        {N <= NMAX && <Guide x={N - 0.5} color="yellow" />}
        {pts.map(([n, y]) => <Pt key={n} p={[n, y]} r={3.2} color={n >= N ? 'green' : 'accent'} />)}
      </Plot2D>
    </SimFigure>
  );
}
