import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide, Pt } from './fnplot';
import { Toggle } from '../three/SimFrame';
import { tx } from './geomText';

const X0 = 1;
const VIEW = { xmin: -2, xmax: 4, ymin: -3, ymax: 5 };
const left = (x: number) => x + 1;

/**
 * Типы точки x₀ = 1: левая часть фиксирована (x + 1), правую можно сдвигать, менять на гиперболу,
 * а значение в точке — переносить. Классификация пересчитывается по трём числам f(x₀ − 0), f(x₀ + 0), f(x₀).
 */
export function ContinuitySim() {
  const [mode, setMode] = useState('shift');
  const [d, setD] = useState(1.5);
  const [own, setOwn] = useState('left');
  const [v, setV] = useState(3.5);

  let right: (x: number) => number;
  let R: number;
  let rightTex: string;
  let V: number;
  if (mode === 'pole') {
    right = (x) => 1 / (x - X0);
    R = Infinity;
    rightTex = '\\frac{1}{x - 1}';
    V = left(X0);
  } else if (mode === 'removable') {
    right = left;
    R = left(X0);
    rightTex = 'x + 1';
    V = v;
  } else {
    right = (x) => x + 1 + d;
    R = 2 + d;
    rightTex = d === 0 ? 'x + 1' : `x + ${tx(1 + d)}`.replace('+ -', '- ');
    V = own === 'left' ? 2 : R;
  }
  const L = left(X0);
  const kind = !Number.isFinite(R) ? 'second' : Math.abs(L - R) > 1e-9 ? 'jump' : Math.abs(V - L) > 1e-9 ? 'removable' : 'cont';
  const text = {
    cont: ['непрерывна: f(1 − 0) = f(1 + 0) = f(1)', 'green-text'],
    removable: ['устранимый разрыв: пределы равны, но значение «выбито» — достаточно переопределить f(1)', 'yellow-text'],
    jump: ['разрыв I рода (скачок): пределы конечны, но разные', 'red-text'],
    second: ['разрыв II рода: справа предел бесконечен', 'red-text'],
  }[kind];
  const cases = mode === 'removable'
    ? `\\begin{cases} x + 1, & x \\ne 1 \\\\ ${tx(v)}, & x = 1 \\end{cases}`
    : `\\begin{cases} x + 1, & x ${own === 'left' || mode === 'pole' ? '\\le' : '<'} 1 \\\\ ${rightTex}, & x ${own === 'left' || mode === 'pole' ? '>' : '\\ge'} 1 \\end{cases}`;

  return (
    <SimFigure
      title="Точка разрыва: сравниваем три числа — предел слева, справа и значение"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${cases}`} display={false} />
          <Formula tex={`f(1 - 0) = ${tx(L)},\\quad f(1 + 0) = ${Number.isFinite(R) ? tx(R) : '+\\infty'},\\quad f(1) = ${tx(V)}`} display={false} />
          <span className={text[1]}>{text[0]}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <Toggle options={[{ value: 'shift', label: 'две прямые' }, { value: 'removable', label: 'выбитая точка' }, { value: 'pole', label: 'гипербола' }]} value={mode} onChange={setMode} />
          {mode === 'shift' && (
            <>
              <NumSlider label="сдвиг правой части" value={d} min={-3} max={3} step={0.5} onChange={setD} />
              <Toggle options={[{ value: 'left', label: 'x = 1 в левой части' }, { value: 'right', label: 'x = 1 в правой' }]} value={own} onChange={setOwn} />
            </>
          )}
          {mode === 'removable' && <NumSlider label="значение f(1)" value={v} min={-2} max={4} step={0.5} onChange={setV} />}
          <p className="muted small">Сдвиг 0 — линии стыкуются, функция непрерывна. Любой другой — скачок, и неважно, какой части принадлежит точка: значение не спасает.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Кусочная функция вблизи точки x = 1">
        <Guide x={X0} />
        <Curve f={left} from={VIEW.xmin} to={mode === 'removable' ? VIEW.xmax : X0} color="accent" />
        {mode !== 'removable' && <Curve f={right} from={X0 + 1e-3} to={VIEW.xmax} color="violet" />}
        <Pt p={[X0, L]} filled={Math.abs(V - L) < 1e-9} color="accent" r={6} />
        {Number.isFinite(R) && mode !== 'removable' && <Pt p={[X0, R]} filled={Math.abs(V - R) < 1e-9} color="violet" r={6} />}
        {mode === 'removable' && Math.abs(V - L) > 1e-9 && <Pt p={[X0, V]} color="yellow" r={6} />}
      </Plot2D>
    </SimFigure>
  );
}
