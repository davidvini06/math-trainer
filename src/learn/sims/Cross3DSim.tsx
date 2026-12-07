import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { cross, norm } from '../math';
import { makeParallelogram } from '../three/shapes';
import { Arrow, COLORS, makeAxes, makeLabel, type Stage, v3 } from '../three/stage';
import { SimFrame, Slider, Toggle, useLatest, type SimLoop } from '../three/SimFrame';
import { tp, tx } from './geomText';

/**
 * Векторное произведение: перпендикуляр к a и b, длина — площадь параллелограмма, направление — по правилу правой руки.
 * Если поменять множители местами, вектор развернётся.
 */
export function Cross3DSim() {
  const [la, setLa] = useState(2);
  const [lb, setLb] = useState(1.5);
  const [deg, setDeg] = useState(60);
  const [order, setOrder] = useState('ab');
  const phi = (deg * Math.PI) / 180;
  const a = [la, 0, 0];
  const b = [lb * Math.cos(phi), lb * Math.sin(phi), 0];
  const c = order === 'ab' ? cross(a, b) : cross(b, a);
  const S = norm(c);
  const params = useLatest({ a, b, c });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.6));
    const par = makeParallelogram(COLORS.accent, 0.25);
    const arrows = [new Arrow(COLORS.accent, 0.035), new Arrow(COLORS.violet, 0.035), new Arrow(COLORS.green, 0.04)];
    const labels = ['a', 'b', ''].map((t, i) => makeLabel(t || 'a×b', ['#6ea8fe', '#b3a8ff', '#3ecf8e'][i], 0.32));
    stage.scene.add(par, ...arrows, ...labels);
    return {
      frame() {
        const p = params.current;
        par.setPoints([[0, 0, 0], p.a, p.a.map((x, i) => x + p.b[i]), p.b]);
        [p.a, p.b, p.c].forEach((v, i) => {
          arrows[i].setVector(v3(v));
          labels[i].position.copy(v3(v).multiplyScalar(1.12).add(v3([0, 0, 0.15])));
        });
      },
    };
  };

  return (
    <SimFrame
      title="Векторное произведение: перпендикуляр, длина = площадь параллелограмма"
      stage={{ cameraPosition: [3.8, 4.2, 5.2], target: [0.6, 0.8, -0.4], grid: false }}
      setup={setup}
      readouts={
        <div className="readout-row">
          <Formula tex={`|\\vec a\\times\\vec b| = |\\vec a|\\,|\\vec b|\\sin\\varphi = ${tx(la)}\\cdot${tx(lb)}\\cdot\\sin ${deg}^\\circ \\approx ${tx(S)} = S_{\\text{пар}}`} display={false} />
          <Formula tex={`${order === 'ab' ? '\\vec a\\times\\vec b' : '\\vec b\\times\\vec a'} \\approx (${tx(c[0])};\\ ${tx(c[1])};\\ ${tp(c[2])})`} display={false} />
          <span className={c[2] > 1e-9 ? 'green-text' : c[2] < -1e-9 ? 'red-text' : 'yellow-text'}>
            {Math.abs(c[2]) < 1e-9 ? 'векторы коллинеарны: параллелограмм выродился, произведение — нулевой вектор'
              : c[2] > 0 ? 'смотрит вверх: поворот от первого множителя ко второму — против часовой стрелки, если смотреть сверху'
                : 'смотрит вниз: поворот от первого множителя ко второму — по часовой стрелке'}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <Slider label="|a|" value={la} min={0.5} max={2.5} step={0.25} onChange={setLa} />
          <Slider label="|b|" value={lb} min={0.5} max={2.5} step={0.25} onChange={setLb} />
          <Slider label="угол φ между a и b" value={deg} min={0} max={360} step={5} onChange={setDeg} unit="°" />
          <Toggle options={[{ value: 'ab', label: 'a × b' }, { value: 'ba', label: 'b × a' }]} value={order} onChange={setOrder} />
          <p className="muted small">При φ = 0° и 180° произведение исчезает (векторы коллинеарны), при 90° оно максимально. b × a = −(a × b): антикоммутативность.</p>
        </div>
      }
    />
  );
}
