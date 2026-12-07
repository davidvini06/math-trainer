import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { det, matTex } from '../math';
import { BoxEdges, makeTetra } from '../three/shapes';
import { Arrow, COLORS, makeAxes, makeLabel, type Stage, v3 } from '../three/stage';
import { SimFrame, Slider, useLatest, type SimLoop } from '../three/SimFrame';
import { tx } from './geomText';

const A = [2, 0, 0];
const B = [0.5, 1.5, 0];

/**
 * Смешанное произведение — объём параллелепипеда со знаком; тетраэдр на тех же трёх рёбрах занимает ровно 1/6.
 * Конец c двигается ползунками: когда c ложится в плоскость a, b, объём (и определитель) обнуляется.
 */
export function TripleSim() {
  const [c, setC] = useState([0.5, 0.5, 1.5]);
  const set = (i: number, v: number) => setC((p) => p.map((x, j) => (j === i ? v : x)));
  const d = det([A, B, c]);
  const params = useLatest({ c, d });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.6));
    const box = new BoxEdges(0x8d98b3, 0.6);
    const tetra = makeTetra(COLORS.yellow, 0.4);
    const arrows = [new Arrow(COLORS.accent, 0.035), new Arrow(COLORS.violet, 0.035), new Arrow(COLORS.green, 0.035)];
    const labels = ['a', 'b', 'c'].map((t, i) => makeLabel(t, ['#6ea8fe', '#b3a8ff', '#3ecf8e'][i], 0.34));
    stage.scene.add(box, tetra, ...arrows, ...labels);
    return {
      frame() {
        const p = params.current;
        box.set(A, B, p.c);
        tetra.setPoints([[0, 0, 0], A, B, p.c]);
        tetra.setColor(Math.abs(p.d) < 1e-9 ? 0x8d98b3 : p.d > 0 ? COLORS.yellow : COLORS.red);
        [A, B, p.c].forEach((v, i) => {
          arrows[i].setVector(v3(v));
          labels[i].position.copy(v3(v).multiplyScalar(1.1).add(v3([0, 0, 0.18])));
        });
      },
    };
  };

  return (
    <SimFrame
      title="Смешанное произведение: объём параллелепипеда, тетраэдр — его шестая часть"
      stage={{ cameraPosition: [4.4, 3.6, 5], target: [1, 0.7, -0.6], grid: false }}
      setup={setup}
      readouts={
        <div className="readout-row">
          <Formula tex={`(\\vec a,\\vec b,\\vec c) = ${matTex([A, B, c], 'vmatrix')} = ${tx(d)}`} display={false} />
          <Formula tex={`V_{\\text{пар}} = |${tx(d)}| = ${tx(Math.abs(d))},\\qquad V_{\\text{тетр}} = \\tfrac16\\cdot${tx(Math.abs(d))} = ${tx(Math.abs(d) / 6)}`} display={false} />
          <span className={Math.abs(d) < 1e-9 ? 'yellow-text' : d > 0 ? 'green-text' : 'red-text'}>
            {Math.abs(d) < 1e-9 ? 'c лежит в плоскости a и b: векторы компланарны, объём ноль'
              : d > 0 ? 'правая тройка: знак плюс' : 'левая тройка: знак минус — объём всё равно берём по модулю'}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <Slider label="c: x" value={c[0]} min={-2} max={2} step={0.25} onChange={(v) => set(0, v)} />
          <Slider label="c: y" value={c[1]} min={-2} max={2} step={0.25} onChange={(v) => set(1, v)} />
          <Slider label="c: z (высота над плоскостью a, b)" value={c[2]} min={-2} max={2} step={0.25} onChange={(v) => set(2, v)} />
          <p className="muted small">Двигай c по x и y: объём не меняется — основание то же, высота та же (это сдвиг, «скос»). Меняется он только от z. Опусти z ниже нуля — тройка станет левой.</p>
        </div>
      }
    />
  );
}
