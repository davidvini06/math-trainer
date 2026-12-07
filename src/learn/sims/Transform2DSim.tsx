import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { det, fracText, matTex, type Mat } from '../math';
import { Arrow2D, Handle, NumSlider, Plot2D, Poly, SimFigure, usePlot } from './common2d';

const VIEW = { xmin: -5, xmax: 5, ymin: -3.4, ymax: 3.4 };

const PRESETS: [string, Mat][] = [
  ['Единичная', [[1, 0], [0, 1]]],
  ['Растяжение', [[2, 0], [0, 1.5]]],
  ['Поворот 90°', [[0, -1], [1, 0]]],
  ['Сдвиг (скос)', [[1, 1], [0, 1]]],
  ['Отражение', [[-1, 0], [0, 1]]],
  ['Вырожденная', [[1, 2], [0.5, 1]]],
];

/** Сетка плоскости после преобразования: образы линий x = k и y = k. */
function GridImage({ M }: { M: Mat }) {
  const { sx, sy } = usePlot();
  const map = (x: number, y: number) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
  const lines = [];
  for (let k = -6; k <= 6; k++) {
    const a = map(k, -8), b = map(k, 8), c = map(-8, k), d = map(8, k);
    lines.push(<line key={`v${k}`} x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className="tgrid" />);
    lines.push(<line key={`h${k}`} x1={sx(c[0])} y1={sy(c[1])} x2={sx(d[0])} y2={sy(d[1])} className="tgrid" />);
  }
  return <g>{lines}</g>;
}

/**
 * Матрица 2×2 как преобразование плоскости: столбцы — образы базисных векторов (их концы можно тащить),
 * единичный квадрат → параллелограмм, его ориентированная площадь — определитель.
 */
export function Transform2DSim() {
  const [M, setM] = useState<Mat>([[2, 1], [0.5, 1.5]]);
  const d = det(M);
  const e1 = [M[0][0], M[1][0]];
  const e2 = [M[0][1], M[1][1]];
  const set = (i: number, j: number, v: number) => setM((m) => m.map((row, r) => row.map((x, c) => (r === i && c === j ? v : x))));
  const color = Math.abs(d) < 1e-9 ? 'muted' : d > 0 ? 'accent' : 'red';

  return (
    <SimFigure
      title="Матрица 2×2 переносит сетку: единичный квадрат становится параллелограммом"
      hint="Тащи концы векторов мышью или выбери точку Tab-ом и двигай стрелками (Shift — мелкий шаг)."
      readouts={
        <div className="readout-row">
          <Formula tex={`A = ${matTex(M)}`} display={false} />
          <Formula tex={`\\det A = ${fracText(M[0][0])}\\cdot${fracText(M[1][1])} - ${fracText(M[0][1])}\\cdot${fracText(M[1][0])} = ${fracText(d)}`.replace(/−/g, '-')} display={false} />
          <span className={`det-note ${color}-text`}>
            {Math.abs(d) < 1e-9 ? 'det = 0: плоскость схлопнулась в прямую — обратно не развернуть'
              : d > 0 ? `площадь выросла в ${fracText(d)} раза, ориентация сохранилась`
                : `площадь ×${fracText(Math.abs(d))}, ориентация перевернулась (как в зеркале)`}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map(([name, P]) => <button key={name} type="button" className="btn small-btn" onClick={() => setM(P)}>{name}</button>)}
          </div>
          <NumSlider label="a₁₁" value={M[0][0]} min={-3} max={3} step={0.5} onChange={(v) => set(0, 0, v)} />
          <NumSlider label="a₁₂" value={M[0][1]} min={-3} max={3} step={0.5} onChange={(v) => set(0, 1, v)} />
          <NumSlider label="a₂₁" value={M[1][0]} min={-3} max={3} step={0.5} onChange={(v) => set(1, 0, v)} />
          <NumSlider label="a₂₂" value={M[1][1]} min={-3} max={3} step={0.5} onChange={(v) => set(1, 1, v)} />
          <div className="muted small">Элементарные преобразования строк:</div>
          <div className="preset-row">
            <button type="button" className="btn small-btn" onClick={() => setM([M[1], M[0]])}>R₁ ↔ R₂ (знак det меняется)</button>
            <button type="button" className="btn small-btn" onClick={() => setM([M[0], M[1].map((x, j) => x + M[0][j])])}>R₂ → R₂ + R₁ (det тот же)</button>
            <button type="button" className="btn small-btn" onClick={() => setM([M[0], M[1].map((x, j) => x - M[0][j])])}>R₂ → R₂ − R₁</button>
          </div>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Преобразование плоскости матрицей 2×2">
        <GridImage M={M} />
        <Poly pts={[[0, 0], [1, 0], [1, 1], [0, 1]]} color="muted" opacity={0.08} dashed />
        <Poly pts={[[0, 0], e1, [e1[0] + e2[0], e1[1] + e2[1]], e2]} color={color} opacity={0.3} />
        <Arrow2D to={e1} color="accent" label="A·e₁" />
        <Arrow2D to={e2} color="violet" label="A·e₂" />
        <Handle p={e1} color="accent" label="образ e₁ (первый столбец)" onChange={(p) => setM([[p[0], M[0][1]], [p[1], M[1][1]]])} />
        <Handle p={e2} color="violet" label="образ e₂ (второй столбец)" onChange={(p) => setM([[M[0][0], p[0]], [M[1][0], p[1]]])} />
      </Plot2D>
    </SimFigure>
  );
}
