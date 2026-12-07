import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { cross, dot, norm } from '../math';
import { Arrow, COLORS, makeAxes, makeLabel, makePlane, setPlane, type Stage, v3 } from '../three/stage';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';
import { Stepper } from './common2d';
import { eqTex, vtx } from './geomText';

interface Preset { name: string; n1: number[]; d1: number; n2: number[]; d2: number; M: number[] }

/** Плоскости n·x + d = 0 и точка M. */
const PRESETS: Preset[] = [
  { name: 'Наклонные', n1: [1, 1, 1], d1: -1, n2: [1, -1, 0], d2: 0, M: [1, 1, 1] },
  { name: 'Ещё пример', n1: [2, -1, 1], d1: -2, n2: [1, 1, -1], d2: 0, M: [0, 1, -1] },
  { name: 'Координатные', n1: [0, 0, 1], d1: -1, n2: [1, 0, 0], d2: 0, M: [1, 1, 0] },
];
const XYZ = ['x', 'y', 'z'];
const STEPS = ['две данные плоскости и их нормали', 'нормаль искомой: n = n₁ × n₂', 'плоскость через M с нормалью n'];

/**
 * Плоскость через точку перпендикулярно двум плоскостям. Перпендикулярные плоскости — это перпендикулярные нормали,
 * поэтому искомая нормаль перпендикулярна n₁ и n₂ одновременно — это их векторное произведение.
 */
export function PlanePerpSim() {
  const [preset, setPreset] = useState(0);
  const [step, setStep] = useState(0);
  const p = PRESETS[preset];
  const n = cross(p.n1, p.n2);
  const D = -dot(n, p.M);
  const params = useLatest({ p, n, D, step });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.8));
    const planes = [makePlane(COLORS.accent, 5, 0.18), makePlane(COLORS.violet, 5, 0.18), makePlane(COLORS.green, 5, 0.3)];
    const arrows = [new Arrow(COLORS.accent, 0.035), new Arrow(COLORS.violet, 0.035), new Arrow(COLORS.green, 0.045)];
    const labels = ['n₁', 'n₂', 'n'].map((t, i) => makeLabel(t, ['#6ea8fe', '#b3a8ff', '#3ecf8e'][i], 0.34));
    const point = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 12), new THREE.MeshBasicMaterial({ color: COLORS.yellow }));
    const mLabel = makeLabel('M', '#f5b942', 0.34);
    stage.scene.add(...planes, ...arrows, ...labels, point, mLabel);
    return {
      frame() {
        const q = params.current;
        setPlane(planes[0], q.p.n1, -q.p.d1);
        setPlane(planes[1], q.p.n2, -q.p.d2);
        setPlane(planes[2], q.n, -q.D);
        planes[2].visible = q.step >= 2;
        point.position.copy(v3(q.p.M));
        mLabel.position.copy(v3(q.p.M).add(v3([0.2, 0, 0.25])));
        [q.p.n1, q.p.n2, q.n].forEach((v, i) => {
          const unit = v.map((x) => (1.3 * x) / norm(v));
          arrows[i].position.copy(v3(q.p.M));
          arrows[i].setVector(v3(unit));
          labels[i].position.copy(v3(q.p.M.map((x, k) => x + unit[k] * 1.15)));
          const show = i < 2 || q.step >= 1;
          arrows[i].visible = show && arrows[i].visible;
          labels[i].visible = show;
        });
      },
    };
  };

  return (
    <SimFrame
      title="Плоскость ⟂ двум плоскостям: нормаль — векторное произведение нормалей"
      stage={{ cameraPosition: [5.5, 4.2, 6.2], target: [0.5, 0.4, -0.5], grid: false }}
      setup={setup}
      height={400}
      readouts={
        <div className="readout-row">
          <Formula tex={`P_1:\\ ${eqTex(p.n1, XYZ, p.d1)},\\ \\vec n_1 = ${vtx(p.n1)};\\qquad P_2:\\ ${eqTex(p.n2, XYZ, p.d2)},\\ \\vec n_2 = ${vtx(p.n2)}`} display={false} />
          {step >= 1 && <Formula tex={`\\vec n = \\vec n_1\\times\\vec n_2 = ${vtx(n)},\\quad \\vec n\\cdot\\vec n_1 = ${dot(n, p.n1)},\\ \\vec n\\cdot\\vec n_2 = ${dot(n, p.n2)}`} display={false} />}
          {step >= 2 && <Formula tex={`M${vtx(p.M)}:\\quad ${eqTex(n, XYZ, D)}`} display={false} />}
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, i) => <button key={q.name} type="button" className={`btn small-btn ${preset === i ? 'primary' : ''}`} onClick={() => { setPreset(i); setStep(0); }}>{q.name}</button>)}
          </div>
          <Stepper step={step} count={STEPS.length} onStep={setStep} labels={STEPS} />
          <p className="muted small">Покрути вид: зелёная плоскость встаёт «поперёк» обеих данных, а её нормаль n перпендикулярна и n₁, и n₂ (скалярные произведения — нули).</p>
        </div>
      }
    />
  );
}
