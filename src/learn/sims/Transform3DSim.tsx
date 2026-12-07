import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { det, fracText, matTex, type Mat } from '../math';
import { Arrow, COLORS, makeAxes, makeLabel, type Stage, v3 } from '../three/stage';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';

const PRESETS: [string, Mat][] = [
  ['Единичная', [[1, 0, 0], [0, 1, 0], [0, 0, 1]]],
  ['Растяжение', [[2, 0, 0], [0, 1, 0], [0, 0, 1.5]]],
  ['Скос', [[1, 0.5, 0.5], [0, 1, 0.5], [0, 0, 1]]],
  ['Наклон', [[1.5, 0.5, 0], [0, 1, 0.5], [0.5, 0, 1.2]]],
  ['Вырожденная', [[1, 0, 1], [0, 1, 1], [0.5, 0.5, 1]]],
];

/** P: координаты задачи → сцена (y вверх). */
const P = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
const mul3 = (A: Mat, B: Mat): Mat => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const T3 = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));

/** Матрица 3×3 превращает единичный куб в параллелепипед; его объём со знаком — определитель. */
export function Transform3DSim() {
  const [M, setM] = useState<Mat>(PRESETS[3][1]);
  const params = useLatest(M);
  const d = det(M);
  const set = (i: number, j: number, v: number) => setM((m) => m.map((row, r) => row.map((x, c) => (r === i && c === j ? v : x))));

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.6));
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0.5, 0.5, -0.5);
    const unit = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0x5b6884, transparent: true, opacity: 0.6 }));
    const solidMat = new THREE.MeshStandardMaterial({ color: COLORS.accent, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const solid = new THREE.Mesh(box, solidMat);
    solid.matrixAutoUpdate = false;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: COLORS.accent }));
    solid.add(edges);
    const arrows = [new Arrow(COLORS.accent, 0.03), new Arrow(COLORS.violet, 0.03), new Arrow(COLORS.green, 0.03)];
    const labels = ['A·e₁', 'A·e₂', 'A·e₃'].map((t, i) => makeLabel(t, ['#6ea8fe', '#b3a8ff', '#3ecf8e'][i], 0.3));
    stage.scene.add(unit, solid, ...arrows, ...labels);
    return {
      frame() {
        const A = params.current;
        const T = mul3(mul3(P, A), T3(P));
        solid.matrix.set(T[0][0], T[0][1], T[0][2], 0, T[1][0], T[1][1], T[1][2], 0, T[2][0], T[2][1], T[2][2], 0, 0, 0, 0, 1);
        solid.matrixWorldNeedsUpdate = true;
        const dd = det(A);
        const color = Math.abs(dd) < 1e-9 ? 0x8d98b3 : dd > 0 ? COLORS.accent : COLORS.red;
        solidMat.color.setHex(color);
        (edges.material as THREE.LineBasicMaterial).color.setHex(color);
        for (let j = 0; j < 3; j++) {
          const col = [A[0][j], A[1][j], A[2][j]];
          arrows[j].setVector(v3(col));
          labels[j].position.copy(v3(col).multiplyScalar(1.12));
        }
      },
    };
  };

  return (
    <SimFrame
      title="Матрица 3×3: единичный куб → параллелепипед, объём = |det A|"
      stage={{ cameraPosition: [4.2, 3.4, 4.8], target: [0.6, 0.5, -0.4], grid: false }}
      setup={setup}
      readouts={
        <div className="readout-row">
          <Formula tex={`\\det ${matTex(M, 'vmatrix')} = ${fracText(d).replace('−', '-')}`} display={false} />
          <span className={Math.abs(d) < 1e-9 ? 'muted' : d > 0 ? 'ok-text' : 'bad-text'}>
            {Math.abs(d) < 1e-9 ? 'объём 0: куб сплющился в плоскость' : d > 0 ? 'правая тройка, ориентация сохранена' : 'ориентация перевернулась'}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map(([name, Pm]) => <button key={name} type="button" className="btn small-btn" onClick={() => setM(Pm)}>{name}</button>)}
          </div>
          <div className="mini-matrix" role="group" aria-label="элементы матрицы">
            {M.map((row, i) => row.map((x, j) => (
              <label key={`${i}${j}`} className="mini-cell" title={`a${i + 1}${j + 1}`}>
                <input type="range" min={-2} max={2} step={0.5} value={x} onChange={(e) => set(i, j, Number(e.target.value))} aria-label={`a ${i + 1} ${j + 1}`} />
                <span>{fracText(x)}</span>
              </label>
            )))}
          </div>
          <div className="preset-row">
            <button type="button" className="btn small-btn" onClick={() => setM([M[1], M[0], M[2]])}>R₁ ↔ R₂</button>
            <button type="button" className="btn small-btn" onClick={() => setM([M[0], M[1], M[2].map((x, j) => x + M[0][j])])}>R₃ → R₃ + R₁</button>
          </div>
        </div>
      }
    />
  );
}
