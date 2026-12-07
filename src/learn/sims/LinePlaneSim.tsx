import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { cross, norm } from '../math';
import { Arrow, COLORS, makeAxes, makeLabel, makePlane, Rod, setPlane, type Stage, v3 } from '../three/stage';
import { SimFrame, Slider, useLatest, type SimLoop } from '../three/SimFrame';
import { tx } from './geomText';

const unit = (v: number[]) => v.map((x) => x / norm(v));
const N = unit([1, 1, 3]);
const U = unit(cross(N, [0, 0, 1]));
const W = cross(N, U);
const B0 = W.map((x) => 0.8 * x);
const at = (p: number[], k: number, d: number[]) => p.map((x, i) => x + k * d[i]);

/**
 * Прямая и плоскость. Угол прямой с плоскостью φ, угол прямой с нормалью ψ = 90° − φ, поэтому
 * |n·s| / (|n||s|) = cos ψ = sin φ. При φ = 0 всё решает одна точка прямой: в плоскости она или нет.
 */
export function LinePlaneSim() {
  const [deg, setDeg] = useState(40);
  const [h, setH] = useState(1);
  const th = (deg * Math.PI) / 180;
  const s = U.map((u, i) => Math.cos(th) * u + Math.sin(th) * N[i]);
  const M1 = at(B0, h, N);
  const sin = Math.sin(th);
  const kind = Math.abs(sin) > 1e-9 ? 'intersect' : Math.abs(h) < 1e-9 ? 'lies' : 'parallel';
  const X = kind === 'intersect' ? at(M1, -h / sin, s) : null;
  const params = useLatest({ s, M1, X });

  const setup = (stage: Stage): SimLoop => {
    stage.scene.add(makeAxes(2.6));
    const plane = makePlane(COLORS.accent, 6, 0.22);
    setPlane(plane, N, 0);
    const line = new Rod(COLORS.yellow, 0.03);
    const sArrow = new Arrow(COLORS.yellow, 0.04);
    const nArrow = new Arrow(COLORS.green, 0.04);
    const nLabel = makeLabel('n', '#3ecf8e', 0.34);
    const sLabel = makeLabel('s', '#f5b942', 0.34);
    const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.yellow }));
    const xPoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), new THREE.MeshBasicMaterial({ color: COLORS.red }));
    stage.scene.add(plane, line, sArrow, nArrow, nLabel, sLabel, m1, xPoint);
    return {
      frame() {
        const p = params.current;
        line.set(v3(at(p.M1, -4, p.s)), v3(at(p.M1, 4, p.s)));
        m1.position.copy(v3(p.M1));
        sArrow.position.copy(v3(p.M1));
        sArrow.setVector(v3(p.s.map((x) => 1.3 * x)));
        sLabel.position.copy(v3(at(p.M1, 1.5, p.s)));
        const base = p.X ?? B0;
        nArrow.position.copy(v3(base));
        nArrow.setVector(v3(N.map((x) => 1.3 * x)));
        nLabel.position.copy(v3(at(base, 1.5, N)));
        xPoint.visible = Boolean(p.X) && norm(p.X!) < 6;
        if (p.X) xPoint.position.copy(v3(p.X));
      },
    };
  };

  const preset = (d: number, hh: number) => { setDeg(d); setH(hh); };

  return (
    <SimFrame
      title="Прямая и плоскость: пересекает, параллельна или лежит; угол — через синус"
      stage={{ cameraPosition: [5.2, 3.2, 5.8], grid: false }}
      setup={setup}
      height={400}
      readouts={
        <div className="readout-row">
          <Formula tex={`\\varphi = ${deg}^\\circ,\\quad \\psi = \\angle(\\vec s, \\vec n) = 90^\\circ - \\varphi = ${90 - deg}^\\circ,\\quad \\frac{|\\vec n\\cdot\\vec s|}{|\\vec n||\\vec s|} = \\cos\\psi = \\sin\\varphi \\approx ${tx(sin)}`} display={false} />
          <span className={kind === 'intersect' ? 'green-text' : kind === 'lies' ? 'yellow-text' : 'red-text'}>
            {kind === 'intersect' ? 'n·s ≠ 0 — прямая пересекает плоскость (красная точка)'
              : kind === 'lies' ? 'n·s = 0 и точка M₁ в плоскости — прямая лежит в плоскости'
                : 'n·s = 0, но M₁ не в плоскости — прямая параллельна плоскости'}
          </span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            <button type="button" className="btn small-btn" onClick={() => preset(40, 1)}>Пересекает</button>
            <button type="button" className="btn small-btn" onClick={() => preset(0, 1)}>Параллельна</button>
            <button type="button" className="btn small-btn" onClick={() => preset(0, 0)}>Лежит</button>
          </div>
          <Slider label="угол φ прямой с плоскостью" value={deg} min={0} max={90} step={5} onChange={setDeg} unit="°" />
          <Slider label="высота точки M₁ над плоскостью" value={h} min={-1.5} max={1.5} step={0.25} onChange={setH} />
          <p className="muted small">При φ = 90° прямая идёт по нормали: sin φ = 1. При φ → 0 точка пересечения убегает всё дальше, а при φ = 0 её нет (или прямая целиком в плоскости).</p>
        </div>
      }
    />
  );
}
