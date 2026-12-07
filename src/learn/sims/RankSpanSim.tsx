import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { cross, matTex, norm, rank, transpose, type Mat, type Vec } from '../math';
import { Arrow, COLORS, makeAxes, makeLabel, makePlane, Rod, setPlane, type Stage, v3 } from '../three/stage';
import { NumSlider } from './common2d';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';

type Preset = 'r3' | 'r2' | 'r1' | 'r0';
const C1: Vec = [1.5, 0.5, 0.3];
const C2: Vec = [-0.4, 1.4, 0.6];

function columns(p: Preset, wiggle: number): Vec[] {
  const n = cross(C1, C2);
  const nn = n.map((x) => x / norm(n));
  switch (p) {
    case 'r3': return [C1, C2, [0.3, -0.2, 1.6]];
    case 'r2': return [C1, C2, C1.map((x, i) => x + C2[i] + wiggle * nn[i])];
    case 'r1': return [C1, C1.map((x) => -0.8 * x), C1.map((x, i) => 1.4 * x + wiggle * C2[i])];
    case 'r0': return [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  }
}

const SPAN_TEXT = ['точка (только 0)', 'прямая через начало координат', 'плоскость через начало координат', 'всё пространство'];

/** Столбцы матрицы как векторы: их линейная оболочка — точка, прямая, плоскость или всё пространство. Размерность = ранг. */
export function RankSpanSim() {
  const [preset, setPreset] = useState<Preset>('r2');
  const [wiggle, setWiggle] = useState(0);
  const cols = columns(preset, wiggle);
  const A: Mat = transpose(cols);
  const r = rank(A.map((row) => row.map((x) => Math.round(x * 1e6) / 1e6)));
  const params = useLatest({ cols, r });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.6));
    const arrows = [new Arrow(COLORS.accent, 0.035), new Arrow(COLORS.violet, 0.035), new Arrow(COLORS.green, 0.035)];
    const labels = ['a₁', 'a₂', 'a₃'].map((t, i) => makeLabel(t, ['#6ea8fe', '#b3a8ff', '#3ecf8e'][i], 0.32));
    const plane = makePlane(COLORS.yellow, 6, 0.22);
    const line = new Rod(COLORS.yellow, 0.03);
    const space = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.MeshBasicMaterial({ color: COLORS.yellow, transparent: true, opacity: 0.05, depthWrite: false }));
    space.add(new THREE.LineSegments(new THREE.EdgesGeometry(space.geometry), new THREE.LineBasicMaterial({ color: COLORS.yellow, transparent: true, opacity: 0.35 })));
    const origin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.yellow }));
    stage.scene.add(...arrows, ...labels, plane, line, space, origin);
    return {
      frame() {
        const { cols: cs, r: rk } = params.current;
        cs.forEach((c, i) => {
          arrows[i].setVector(v3(c));
          labels[i].position.copy(v3(c).multiplyScalar(1.12));
          labels[i].visible = norm(c) > 1e-6;
        });
        plane.visible = rk === 2;
        line.visible = rk === 1;
        space.visible = rk === 3;
        if (rk === 2) {
          const nz = cs.flatMap((a, i) => cs.slice(i + 1).map((b) => cross(a, b))).find((n) => norm(n) > 1e-6)!;
          setPlane(plane, nz, 0);
        }
        if (rk === 1) {
          const dir = cs.find((c) => norm(c) > 1e-6)!;
          const u = dir.map((x) => (x / norm(dir)) * 3);
          line.set(v3(u.map((x) => -x)), v3(u));
        }
      },
    };
  };

  return (
    <SimFrame
      title="Ранг = размерность того, что натягивают столбцы"
      stage={{ cameraPosition: [4.5, 3.2, 5], grid: false }}
      setup={setup}
      readouts={
        <div className="readout-row">
          <Formula tex={`A = ${matTex(A.map((row) => row.map((x) => Math.round(x * 100) / 100)))}`} display={false} />
          <span><strong>rang A = {r}</strong> — столбцы натягивают {SPAN_TEXT[r]}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {([['r3', 'ранг 3'], ['r2', 'ранг 2'], ['r1', 'ранг 1'], ['r0', 'ранг 0']] as [Preset, string][]).map(([p, l]) => (
              <button key={p} type="button" className={`btn small-btn ${preset === p ? 'primary' : ''}`} onClick={() => { setPreset(p); setWiggle(0); }}>{l}</button>
            ))}
          </div>
          {(preset === 'r2' || preset === 'r1') && (
            <NumSlider label="«пошевелить» a₃ из плоскости" value={wiggle} min={-1} max={1} step={0.25} onChange={setWiggle} />
          )}
          <p className="muted small">При ранге 2 третий столбец — сумма первых двух: он лежит в их плоскости и ничего нового не добавляет. Сдвинь его ползунком — и ранг станет 3.</p>
        </div>
      }
    />
  );
}
