import { useEffect, useRef, useState } from 'react';
import { Formula } from '../../components/RichText';
import { apply, det, inverse, lerp, matTex, nullspace, reducedMotion, type Mat } from '../math';
import { Dot, NumSlider, Plot2D, SimFigure, usePlot } from './common2d';

const VIEW = { xmin: -5, xmax: 5, ymin: -3.4, ymax: 3.4 };
/** Фигура «флажок»: несимметричная, чтобы были видны повороты и отражения. */
const SHAPE = [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.1], [1, 1.1], [1, 0.7], [0.4, 0.7], [0.4, 0]];

function Shape({ pts, color }: { pts: number[][]; color: string }) {
  const { sx, sy } = usePlot();
  return <polygon points={pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} className={`fill-${color} stroke-${color}`} fillOpacity={0.35} strokeWidth={2} />;
}

/** Преобразование и обратное: A уносит фигуру, A⁻¹ возвращает. Для вырожденной A вернуть нельзя — точки слиплись. */
export function Inverse2DSim() {
  const [M, setM] = useState<Mat>([[1, 1], [-0.5, 1]]);
  const [stage, setStage] = useState(0);
  const [t, setT] = useState(1);
  const from = useRef(0);
  const inv = inverse(M);
  const d = det(M);

  const go = (s: number) => {
    from.current = stage;
    setStage(s);
    setT(reducedMotion() ? 1 : 0);
  };
  useEffect(() => {
    if (t >= 1) return;
    const id = requestAnimationFrame(() => setT((v) => Math.min(1, v + 0.035)));
    return () => cancelAnimationFrame(id);
  }, [t]);

  const at = (s: number) => {
    if (s === 0) return SHAPE;
    const img = SHAPE.map((p) => apply(M, p));
    if (s === 1 || !inv) return img;
    return img.map((p) => apply(inv, p));
  };
  const a = at(from.current);
  const b = at(stage);
  const pts = b.map((p, i) => [lerp(a[i][0], p[0], t), lerp(a[i][1], p[1], t)]);
  const kernel = !inv ? nullspace(M)[0] : null;
  const set = (i: number, j: number, v: number) => { setM((m) => m.map((row, r) => row.map((x, c) => (r === i && c === j ? v : x)))); setStage(0); setT(1); };

  return (
    <SimFigure
      title="A уносит фигуру, A⁻¹ возвращает её на место"
      readouts={
        <div className="readout-row">
          <Formula tex={`A = ${matTex(M)}`} display={false} />
          {inv ? <Formula tex={`A^{-1} = ${matTex(inv)}`} display={false} /> : <span className="bad-text">det A = 0 — обратной матрицы нет</span>}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            <button type="button" className={`btn small-btn ${stage === 0 ? 'primary' : ''}`} onClick={() => go(0)}>Исходная</button>
            <button type="button" className={`btn small-btn ${stage === 1 ? 'primary' : ''}`} onClick={() => go(1)}>Применить A</button>
            <button type="button" className={`btn small-btn ${stage === 2 ? 'primary' : ''}`} disabled={!inv || stage !== 1} onClick={() => go(2)}>Применить A⁻¹</button>
          </div>
          <NumSlider label="a₁₁" value={M[0][0]} min={-2} max={2} step={0.5} onChange={(v) => set(0, 0, v)} />
          <NumSlider label="a₁₂" value={M[0][1]} min={-2} max={2} step={0.5} onChange={(v) => set(0, 1, v)} />
          <NumSlider label="a₂₁" value={M[1][0]} min={-2} max={2} step={0.5} onChange={(v) => set(1, 0, v)} />
          <NumSlider label="a₂₂" value={M[1][1]} min={-2} max={2} step={0.5} onChange={(v) => set(1, 1, v)} />
          <button type="button" className="btn small-btn" onClick={() => { setM([[1, 2], [0.5, 1]]); setStage(0); setT(1); }}>Сделать вырожденной (det = 0)</button>
          {Math.abs(d) < 1e-9 && kernel && (
            <p className="small bad-text">Вся плоскость легла на одну прямую. Точки 0 и v = ({kernel.map((x) => x.toFixed(1).replace('.', ',')).join('; ')}) перешли в одну и ту же точку — по результату уже не понять, откуда какая пришла.</p>
          )}
        </div>
      }
    >
      <Plot2D view={VIEW} label="Фигура до и после преобразования">
        <Shape pts={SHAPE} color="muted" />
        <Shape pts={pts} color={stage === 2 && t >= 1 ? 'green' : 'accent'} />
        {kernel && stage === 1 && <><Dot p={[0, 0]} color="red" label="0" /><Dot p={kernel} color="red" label="v" /></>}
      </Plot2D>
    </SimFigure>
  );
}
