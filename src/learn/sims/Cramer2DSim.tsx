import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { cramer2, fracText, type Vec } from '../math';
import { Arrow2D, Handle, Plot2D, Poly, SimFigure } from './common2d';

const VIEW = { xmin: -2, xmax: 8, ymin: -1.4, ymax: 5.4 };

/**
 * Крамер как отношение площадей: b = x₁·u + x₂·w, где u, w — столбцы A.
 * Заменили u на b — площадь стала det[b, w] = x₁·det[u, w], отсюда x₁ = Δ₁/Δ.
 */
export function Cramer2DSim() {
  const [u, setU] = useState<Vec>([2, 0.5]);
  const [w, setW] = useState<Vec>([0.5, 1.5]);
  const [b, setB] = useState<Vec>([4.5, 3.5]);
  const [show, setShow] = useState<'d1' | 'd2'>('d1');
  const A = [[u[0], w[0]], [u[1], w[1]]];
  const c = cramer2(A, b);
  const x = c.x;
  const sum = (p: Vec, q: Vec) => [p[0] + q[0], p[1] + q[1]];
  const f = (v: number) => fracText(Math.round(v * 100) / 100);

  return (
    <SimFigure
      title="Метод Крамера: x₁ = Δ₁/Δ — отношение площадей"
      hint="Тащи концы u, w (столбцы A) и b. Δ — синяя площадь, Δ₁ (или Δ₂) — оранжевая."
      readouts={
        <div className="readout-row">
          <Formula tex={`\\Delta = ${f(c.d).replace('−', '-')},\\quad \\Delta_1 = ${f(c.d1).replace('−', '-')},\\quad \\Delta_2 = ${f(c.d2).replace('−', '-')}`} display={false} />
          {x ? <Formula tex={`x_1 = \\frac{\\Delta_1}{\\Delta} = ${f(x[0]).replace('−', '-')},\\quad x_2 = \\frac{\\Delta_2}{\\Delta} = ${f(x[1]).replace('−', '-')}`} display={false} />
            : <span className="bad-text">Δ = 0: столбцы на одной прямой, Крамер не работает</span>}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="seg">
            <button type="button" className={`seg-btn ${show === 'd1' ? 'active' : ''}`} onClick={() => setShow('d1')}>Δ₁: u → b</button>
            <button type="button" className={`seg-btn ${show === 'd2' ? 'active' : ''}`} onClick={() => setShow('d2')}>Δ₂: w → b</button>
          </div>
          <p className="muted small">Почему это работает: b = x₁u + x₂w. Определитель линеен по столбцу, а det[w, w] = 0, поэтому det[b, w] = x₁·det[u, w]. Площадь «сдвинутого» параллелограмма ровно в x₁ раз больше.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Параллелограммы определителей Крамера">
        <Poly pts={[[0, 0], u, sum(u, w), w]} color="accent" opacity={0.25} />
        {show === 'd1'
          ? <Poly pts={[[0, 0], b, sum(b, w), w]} color="yellow" opacity={0.22} dashed />
          : <Poly pts={[[0, 0], u, sum(u, b), b]} color="yellow" opacity={0.22} dashed />}
        {x && <Arrow2D to={[x[0] * u[0], x[0] * u[1]]} color="muted" width={1.5} />}
        {x && <Arrow2D from={[x[0] * u[0], x[0] * u[1]]} to={b} color="muted" width={1.5} />}
        <Arrow2D to={u} color="accent" label="u" />
        <Arrow2D to={w} color="violet" label="w" />
        <Arrow2D to={b} color="yellow" label="b" />
        <Handle p={u} onChange={setU} color="accent" label="столбец u" />
        <Handle p={w} onChange={setW} color="violet" label="столбец w" />
        <Handle p={b} onChange={setB} color="yellow" label="столбец свободных членов b" />
      </Plot2D>
    </SimFigure>
  );
}
