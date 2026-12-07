import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { norm } from '../math';
import { Arrow2D, NumSlider, Plot2D, SimFigure } from './common2d';
import { Seg } from './Dot2DSim';
import { tp, tx } from './geomText';

const ANGLES = [30, 45, 60, 90, 120, 135, 150];
const COS_TEX: Record<number, string> = { 30: '\\tfrac{\\sqrt3}{2}', 45: '\\tfrac{\\sqrt2}{2}', 60: '\\tfrac12', 90: '0', 120: '-\\tfrac12', 135: '-\\tfrac{\\sqrt2}{2}', 150: '-\\tfrac{\\sqrt3}{2}' };

/**
 * Длина αa + βb по |a|, |b| и углу: треугольник из векторов αa и βb, третья сторона — c.
 * Формула через скалярный квадрат — это теорема косинусов; модель сравнивает её с измеренной длиной.
 */
export function ComboLengthSim() {
  const [la, setLa] = useState(2);
  const [lb, setLb] = useState(3);
  const [deg, setDeg] = useState(60);
  const [al, setAl] = useState(2);
  const [be, setBe] = useState(-1);
  const phi = (deg * Math.PI) / 180;
  const a = [la, 0];
  const b = [lb * Math.cos(phi), lb * Math.sin(phi)];
  const A = a.map((x) => al * x);
  const B = b.map((x) => be * x);
  const c = [A[0] + B[0], A[1] + B[1]];
  const ab = la * lb * Math.cos(phi);
  const sq = al * al * la * la + 2 * al * be * ab + be * be * lb * lb;
  const pts = [[0, 0], a, b, A, c];
  const ext = Math.max(3, ...pts.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1]) * 1.5))) + 1;
  const view = { xmin: -ext, xmax: ext, ymin: -ext / 1.5, ymax: ext / 1.5 };

  return (
    <SimFigure
      title="|αa + βb|: скалярный квадрат = теорема косинусов"
      readouts={
        <div className="readout-row">
          <Formula tex={`|\\vec c|^2 = \\alpha^2|\\vec a|^2 + 2\\alpha\\beta\\,|\\vec a||\\vec b|\\cos\\varphi + \\beta^2|\\vec b|^2 = ${tx(al * al)}\\cdot${tx(la * la)} + ${tp(2 * al * be)}\\cdot${la}\\cdot${lb}\\cdot${COS_TEX[deg].startsWith('-') ? `(${COS_TEX[deg]})` : COS_TEX[deg]} + ${tx(be * be)}\\cdot${tx(lb * lb)} \\approx ${tx(sq)}`} display={false} />
          <span>по формуле: |c| = √{tx(sq).replace('{,}', ',')} ≈ {Math.sqrt(Math.max(sq, 0)).toFixed(3).replace('.', ',')}; линейкой на картинке: {norm(c).toFixed(3).replace('.', ',')}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <NumSlider label="|a|" value={la} min={1} max={4} step={1} onChange={setLa} />
          <NumSlider label="|b|" value={lb} min={1} max={4} step={1} onChange={setLb} />
          <label className="slider">
            <span className="slider-top"><span className="slider-label">угол φ</span><span className="slider-value">{deg}°</span></span>
            <input type="range" min={0} max={ANGLES.length - 1} step={1} value={ANGLES.indexOf(deg)} onChange={(e) => setDeg(ANGLES[Number(e.target.value)])} />
          </label>
          <NumSlider label="α" value={al} min={-3} max={3} step={1} onChange={setAl} />
          <NumSlider label="β" value={be} min={-3} max={3} step={1} onChange={setBe} />
          <p className="muted small">Поставь φ = 90°: среднее слагаемое исчезнет, останется теорема Пифагора. При тупом угле косинус отрицательный — следи за знаком.</p>
        </div>
      }
    >
      <Plot2D view={view} label="Векторы αa, βb и их сумма">
        <Seg a={[0, 0]} b={a} color="muted" dashed={false} />
        <Seg a={[0, 0]} b={b} color="muted" dashed={false} />
        <Arrow2D to={A} color="accent" label="αa" />
        <Arrow2D from={A} to={c} color="violet" label="βb" />
        <Arrow2D to={c} color="yellow" label="c" width={3.5} />
      </Plot2D>
    </SimFigure>
  );
}
