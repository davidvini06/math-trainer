import { useState } from 'react';
import { Formula, RichText } from '../../components/RichText';
import { dot, norm } from '../math';
import { Arrow2D, Handle, Plot2D, SimFigure, usePlot } from './common2d';
import { tp, tx } from './geomText';

const VIEW = { xmin: -5, xmax: 5, ymin: -3.4, ymax: 3.4 };

/** Отрезок в мировых координатах (по умолчанию пунктир). */
export function Seg({ a, b, color = 'muted', dashed = true, width = 1.5 }: { a: number[]; b: number[]; color?: string; dashed?: boolean; width?: number }) {
  const { sx, sy } = usePlot();
  return <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className={`stroke-${color}`} strokeWidth={width} strokeDasharray={dashed ? '6 5' : undefined} />;
}


/**
 * Скалярное произведение на картинке: проекция a на направление b, умноженная на |b|.
 * Знак произведения — знак проекции: острый угол — плюс, тупой — минус, прямой — ноль.
 */
export function Dot2DSim() {
  const [a, setA] = useState([3, 1.5]);
  const [b, setB] = useState([2, -1]);
  const ab = dot(a, b);
  const nb = norm(b);
  const proj = nb > 1e-9 ? ab / nb : 0;
  const foot = nb > 1e-9 ? b.map((x) => (x * ab) / (nb * nb)) : [0, 0];
  const cos = norm(a) * nb > 1e-9 ? ab / (norm(a) * nb) : 0;
  const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const kind = Math.abs(ab) < 1e-9 ? 'zero' : ab > 0 ? 'pos' : 'neg';
  const color = kind === 'zero' ? 'yellow' : kind === 'pos' ? 'green' : 'red';

  return (
    <SimFigure
      title="Скалярное произведение = длина b × проекция a на b"
      hint="Тащи концы векторов мышью или выбери точку Tab-ом и двигай стрелками."
      readouts={
        <div className="readout-row">
          <Formula tex={`\\vec a\\cdot\\vec b = x_1x_2 + y_1y_2 = ${tx(a[0])}\\cdot${tp(b[0])} + ${tp(a[1])}\\cdot${tp(b[1])} = ${tx(ab)}`} display={false} />
          <Formula tex={`\\varphi \\approx ${Math.round(deg)}^\\circ,\\quad |\\vec a|\\,|\\vec b|\\cos\\varphi \\approx ${tx(norm(a))}\\cdot${tx(nb)}\\cdot${tp(cos)} \\approx ${tx(ab)}`} display={false} />
          <span className={`${color}-text`}>
            {kind === 'zero' ? 'угол прямой: векторы перпендикулярны, a·b = 0'
              : kind === 'pos' ? 'угол острый: проекция смотрит вдоль b, a·b > 0' : 'угол тупой: проекция смотрит против b, a·b < 0'}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            <button type="button" className="btn small-btn" onClick={() => { setA([3, 1]); setB([2, 0]); }}>Острый угол</button>
            <button type="button" className="btn small-btn" onClick={() => { setA([1, 2]); setB([2, -1]); }}>Прямой угол</button>
            <button type="button" className="btn small-btn" onClick={() => { setA([-2.5, 1.5]); setB([2, 0.5]); }}>Тупой угол</button>
          </div>
          <RichText className="muted small" block text={`Толстый отрезок — проекция $\\vec a$ на прямую $\\vec b$ (со знаком): $${tx(proj)}$. Произведение $=$ проекция $\\times\\ |\\vec b| = ${tp(proj)}\\cdot${tx(nb)}$.`} />
          <RichText className="muted small" block text="Найди положение, где $\vec a\cdot\vec b = 0$, не трогая $\vec b$: конец $\vec a$ должен лечь на прямую, перпендикулярную $\vec b$." />
        </div>
      }
    >
      <Plot2D view={VIEW} label="Векторы a и b и проекция a на b">
        <Seg a={b.map((x) => -x * 4)} b={b.map((x) => x * 4)} />
        <Seg a={a} b={foot} />
        <Seg a={[0, 0]} b={foot} color={color} dashed={false} width={6} />
        <Arrow2D to={b} color="violet" label="b" />
        <Arrow2D to={a} color="accent" label="a" />
        <Handle p={a} onChange={setA} color="accent" label="конец вектора a" />
        <Handle p={b} onChange={setB} color="violet" label="конец вектора b" />
      </Plot2D>
    </SimFigure>
  );
}
