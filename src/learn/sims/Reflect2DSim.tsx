import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { dot } from '../math';
import { Arrow2D, Dot, Handle, LineABC, Plot2D, SimFigure } from './common2d';
import { Seg } from './Dot2DSim';
import { eqTex, tp, tx } from './geomText';

const VIEW = { xmin: -6, xmax: 6, ymin: -4, ymax: 4 };

/** Прямая Ax + By + C = 0 через две точки: нормаль (y₁ − y₂; x₂ − x₁). */
function lineThrough(p: number[], q: number[]) {
  const n = [p[1] - q[1], q[0] - p[0]];
  return { n, c: -dot(n, p) };
}

/**
 * Симметричная точка: перпендикуляр из M по нормали, основание P — середина MM'. Расстояние до прямой — |MP|.
 * Точки прямой и M можно тащить.
 */
export function Reflect2DSim() {
  const [p1, setP1] = useState([-4, -2]);
  const [p2, setP2] = useState([3, 1.5]);
  const [M, setM] = useState([-1, 2.5]);
  const { n, c } = lineThrough(p1, p2);
  const nn = dot(n, n);
  const ok = nn > 1e-9;
  const val = dot(n, M) + c;
  const t = ok ? -val / nn : 0;
  const P = [M[0] + t * n[0], M[1] + t * n[1]];
  const Ms = [2 * P[0] - M[0], 2 * P[1] - M[1]];
  const dist = ok ? Math.abs(val) / Math.sqrt(nn) : 0;
  const nUnit = ok ? n.map((x) => x / Math.sqrt(nn)) : [0, 0];

  return (
    <SimFigure
      title="Симметрия относительно прямой: перпендикуляр по нормали, середина — на прямой"
      hint="Тащи две точки прямой и точку M (или Tab + стрелки)."
      readouts={ok ? (
        <div className="readout-row">
          <Formula tex={`\\ell:\\ ${eqTex(n, ['x', 'y'], c)},\\quad \\vec n = (${tx(n[0])};\\ ${tx(n[1])})`} display={false} />
          <Formula tex={`x = ${tx(M[0])} + ${tp(n[0])}t,\\ y = ${tx(M[1])} + ${tp(n[1])}t \\;\\Rightarrow\\; ${tx(nn)}t + ${tp(val)} = 0,\\ t = ${tx(t)}`} display={false} />
          <Formula tex={`P(${tx(P[0])};\\ ${tx(P[1])}),\\quad M' = 2P - M = (${tx(Ms[0])};\\ ${tx(Ms[1])}),\\quad d = \\frac{|${tx(val)}|}{\\sqrt{${tx(nn)}}} \\approx ${tx(dist)}`} display={false} />
        </div>
      ) : <span className="muted">Точки прямой совпали — раздвинь их.</span>}
      controls={
        <div className="sim-controls-col">
          <p className="muted small">Синяя стрелка — нормаль прямой (коэффициенты при x и y). Перпендикуляр из M идёт вдоль неё; там, где он пересекает прямую, — проекция P.</p>
          <p className="muted small">Перетащи M на саму прямую: t = 0, точка симметрична сама себе. Перетащи на другую сторону — знак t сменится.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Прямая, точка M, её проекция и симметричная точка">
        {ok && <LineABC a={n[0]} b={n[1]} c={-c} color="accent" />}
        {ok && <Seg a={M} b={Ms} color="yellow" />}
        {ok && <Arrow2D from={P} to={[P[0] + nUnit[0] * 1.4, P[1] + nUnit[1] * 1.4]} color="accent" label="n" width={2} />}
        {ok && <Dot p={P} color="green" label="P" />}
        {ok && <Dot p={Ms} color="violet" label="M'" r={6} />}
        <Handle p={p1} onChange={setP1} color="accent" label="точка прямой 1" />
        <Handle p={p2} onChange={setP2} color="accent" label="точка прямой 2" />
        <Handle p={M} onChange={setM} color="yellow" label="точка M" />
        <Dot p={M} color="yellow" label="M" r={0.1} />
      </Plot2D>
    </SimFigure>
  );
}
