import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { apply, cross, fracText, nullspace, particularSolution, reducedMotion, type Mat, type Vec } from '../math';
import { Arrow, COLORS, makeAxes, makeLabel, makePlane, Rod, setPlane, type Stage, v3 } from '../three/stage';
import { NumSlider } from './common2d';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';

const SYSTEMS: { name: string; A: Mat; b: Vec }[] = [
  { name: '1 уравнение (n − r = 2)', A: [[1, 1, -1]], b: [2] },
  { name: '2 уравнения (n − r = 1)', A: [[1, 1, -1], [1, -1, 1]], b: [2, 0] },
];

const vtex = (v: Vec) => `\\begin{pmatrix}${v.map((x) => fracText(x).replace('−', '-')).join('\\\\')}\\end{pmatrix}`;

/**
 * Решения однородной системы — плоскость/прямая через начало координат, натянутая на векторы ФСР.
 * Неоднородная система: то же множество, сдвинутое на частное решение X₀.
 */
export function SolutionSpaceSim() {
  const [sys, setSys] = useState(0);
  const [inhom, setInhom] = useState(false);
  const [c1, setC1] = useState(1);
  const [c2, setC2] = useState(0.5);
  const { A, b } = SYSTEMS[sys];
  const E = nullspace(A);
  const x0 = inhom ? particularSolution(A, b)! : [0, 0, 0];
  const X = x0.map((x, i) => x + c1 * E[0][i] + (E[1] ? c2 * E[1][i] : 0));
  const AX = apply(A, X);
  const params = useLatest({ E, x0, X });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.8));
    const plane = makePlane(COLORS.accent, 7, 0.22);
    const line = new Rod(COLORS.accent, 0.035);
    const ghost = makePlane(0x5b6884, 7, 0.08);
    const arrows = [new Arrow(COLORS.violet, 0.035), new Arrow(COLORS.green, 0.035)];
    const labels = ['E₁', 'E₂'].map((t, i) => makeLabel(t, ['#b3a8ff', '#3ecf8e'][i], 0.32));
    const x0Arrow = new Arrow(COLORS.red, 0.03);
    const pt = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 12), new THREE.MeshBasicMaterial({ color: COLORS.yellow }));
    const ptLabel = makeLabel('X', '#f5b942', 0.32);
    stage.scene.add(plane, line, ghost, ...arrows, ...labels, x0Arrow, pt, ptLabel);
    const shift = new THREE.Vector3();
    return {
      frame(dt) {
        const p = params.current;
        const target = v3(p.x0);
        if (reducedMotion()) shift.copy(target);
        else shift.lerp(target, Math.min(1, dt * 5));
        const dim = p.E.length;
        plane.visible = dim === 2;
        ghost.visible = dim === 2 && target.lengthSq() > 1e-9;
        line.visible = dim === 1;
        if (dim === 2) {
          const n = cross(p.E[0], p.E[1]);
          setPlane(ghost, n, 0);
          const base = v3(n).normalize();
          setPlane(plane, n, 0);
          plane.position.add(base.multiplyScalar(shift.dot(v3(n).normalize())));
        } else {
          const d = v3(p.E[0]).normalize().multiplyScalar(3.2);
          line.set(shift.clone().sub(d), shift.clone().add(d));
        }
        arrows.forEach((a, i) => {
          a.visible = i < dim;
          if (i < dim) {
            a.position.copy(shift);
            a.setVector(v3(p.E[i]));
            labels[i].position.copy(shift.clone().add(v3(p.E[i]).multiplyScalar(1.15)));
          }
          labels[i].visible = i < dim;
        });
        x0Arrow.setVector(shift.clone());
        pt.position.copy(v3(p.X));
        ptLabel.position.copy(v3(p.X).add(new THREE.Vector3(0.2, 0.25, 0)));
      },
    };
  };

  const eqs = A.map((row, i) => `${row.map((a, j) => `${a < 0 ? '-' : j ? '+' : ''}${Math.abs(a) === 1 ? '' : Math.abs(a)}x_${j + 1}`).join(' ')} = ${inhom ? b[i] : 0}`).join(' \\\\ ');

  return (
    <SimFrame
      title="Пространство решений: однородная — через начало координат, неоднородная — сдвинута на X₀"
      stage={{ cameraPosition: [5, 3.8, 5.5], grid: false }}
      setup={setup}
      animated
      readouts={
        <div className="readout-row">
          <Formula tex={`\\begin{cases} ${eqs} \\end{cases}`} display={false} />
          <Formula tex={`X = ${inhom ? `${vtex(x0)} + ` : ''}${fracText(c1).replace('−', '-')}${vtex(E[0])}${E[1] ? ` + ${fracText(c2).replace('−', '-')}${vtex(E[1])}` : ''} = ${vtex(X)}`} display={false} />
          <span className="ok-text">A·X = ({AX.map((x) => fracText(Math.round(x * 1e6) / 1e6)).join('; ')}) ✓</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {SYSTEMS.map((s, i) => <button key={s.name} type="button" className={`btn small-btn ${sys === i ? 'primary' : ''}`} onClick={() => setSys(i)}>{s.name}</button>)}
          </div>
          <label className="switch"><input type="checkbox" checked={inhom} onChange={(e) => setInhom(e.target.checked)} /> неоднородная (b ≠ 0): сдвиг на X₀</label>
          <NumSlider label="c₁" value={c1} min={-2} max={2} step={0.25} onChange={setC1} />
          {E[1] && <NumSlider label="c₂" value={c2} min={-2} max={2} step={0.25} onChange={setC2} />}
          <p className="muted small">Фиолетовый и зелёный — векторы ФСР. Двигай c₁, c₂: жёлтая точка X бегает по множеству решений, и A·X всё время равно b. Красная стрелка — частное решение X₀.</p>
        </div>
      }
    />
  );
}
