import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { augTex, classifySystem, lerpMat, nullspace, particularSolution, reducedMotion, rowReduce, type Mat } from '../math';
import { COLORS, makeAxes, makePlane, Rod, setPlane, type Stage, v3 } from '../three/stage';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';
import { Stepper } from './common2d';

const PRESETS: [string, Mat][] = [
  ['Одна точка', [[1, 1, 1, 2], [1, -1, 2, 0], [2, 1, -1, 3]]],
  ['Прямая (пучок)', [[1, 1, 1, 2], [1, -1, 2, 1], [2, 0, 3, 3]]],
  ['Нет решений (призма)', [[1, 1, 1, 2], [1, -1, 2, 1], [2, 0, 3, 5]]],
  ['Нет решений (параллельные)', [[1, 1, 1, 2], [1, 1, 1, -1], [1, -1, 0, 0]]],
];
const KIND_TEXT = { unique: 'плоскости пересекаются в одной точке — решение единственное', infinite: 'плоскости проходят через одну прямую — решений бесконечно много', none: 'общей точки нет — система несовместна' };
const PLANE_COLORS = [COLORS.accent, COLORS.violet, COLORS.green];

/**
 * Три уравнения с тремя неизвестными — три плоскости. Метод Гаусса шаг за шагом: плоскости поворачиваются,
 * а решение (жёлтая точка или прямая) остаётся на месте — преобразования равносильные.
 */
export function Planes3Sim() {
  const [preset, setPreset] = useState(0);
  const [step, setStep] = useState(0);
  const aug = PRESETS[preset][1];
  const frames = useMemo(() => [aug, ...rowReduce(aug, { ncols: 3, reduce: true }).steps.map((s) => s.matrix)], [aug]);
  const ops = useMemo(() => ['исходная система', ...rowReduce(aug, { ncols: 3, reduce: true }).steps.map((s) => s.tex)], [aug]);
  const A = aug.map((r) => r.slice(0, 3));
  const b = aug.map((r) => r[3]);
  const cls = classifySystem(A, b);
  const x0 = particularSolution(A, b);
  const dirs = cls.kind === 'infinite' ? nullspace(A) : [];
  const params = useLatest({ target: frames[step], x0, dirs });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.8));
    const planes = PLANE_COLORS.map((c) => makePlane(c, 6, 0.26));
    const point = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshBasicMaterial({ color: COLORS.yellow }));
    const line = new Rod(COLORS.yellow, 0.04);
    stage.scene.add(...planes, point, line);
    let shown: Mat | null = null;
    let from: Mat | null = null;
    let target: Mat | null = null;
    let t = 1;
    return {
      frame(dt) {
        const p = params.current;
        if (p.target !== target) {
          from = shown ?? p.target;
          target = p.target;
          t = reducedMotion() ? 1 : 0;
        }
        t = Math.min(1, t + dt / 0.7);
        const e = t * t * (3 - 2 * t);
        shown = lerpMat(from!, target!, e);
        shown.forEach((row, i) => setPlane(planes[i], row.slice(0, 3), row[3]));
        point.visible = Boolean(p.x0) && p.dirs.length === 0;
        if (p.x0) point.position.copy(v3(p.x0));
        line.visible = Boolean(p.x0) && p.dirs.length === 1;
        if (p.x0 && p.dirs.length === 1) {
          const d = p.dirs[0];
          const k = 3 / Math.hypot(...d);
          line.set(v3(p.x0.map((x, i) => x - k * d[i])), v3(p.x0.map((x, i) => x + k * d[i])));
        }
      },
    };
  };

  const zeroRow = frames[step].find((r) => r.slice(0, 3).every((x) => Math.abs(x) < 1e-9));

  return (
    <SimFrame
      title="Три плоскости и метод Гаусса: уравнения меняются, решение — нет"
      stage={{ cameraPosition: [5.5, 4, 6], grid: false }}
      setup={setup}
      animated
      height={400}
      readouts={
        <div className="readout-row">
          <Formula tex={augTex(frames[step], 3)} display={false} />
          <span>{ops[step] !== 'исходная система' ? <Formula tex={ops[step]} display={false} /> : 'исходная система'}</span>
          <span>rang A = {cls.rankA}, rang (A|b) = {cls.rankAb}: <strong className={cls.kind === 'none' ? 'bad-text' : 'ok-text'}>{KIND_TEXT[cls.kind]}</strong></span>
          {zeroRow && Math.abs(zeroRow[3]) > 1e-9 && <span className="bad-text">Строка «0 = {zeroRow[3]}» — плоскость исчезла: противоречие.</span>}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map(([n], i) => <button key={n} type="button" className={`btn small-btn ${preset === i ? 'primary' : ''}`} onClick={() => { setPreset(i); setStep(0); }}>{n}</button>)}
          </div>
          <Stepper step={step} count={frames.length} onStep={setStep} />
          <p className="muted small">Каждый шаг — элементарное преобразование строки. Плоскость поворачивается вокруг общей прямой/точки, поэтому жёлтое решение не двигается.</p>
        </div>
      }
    />
  );
}
