import { useState } from 'react';
import * as THREE from 'three';
import { Formula } from '../../components/RichText';
import { matMul, productTerms, type Mat } from '../math';
import { COLORS, makeLabel, mat, type Stage } from '../three/stage';
import { SimFrame, useLatest, type SimLoop } from '../three/SimFrame';

const rnd = () => Math.floor(Math.random() * 7) - 3;

/**
 * «Куб умножения»: A — на левой стенке, B — на крыше, произведения a_is·b_sj — кубики вдоль глубины (ось s),
 * сумма кубиков вдоль оси даёт c_ij на передней грани.
 */
export function MatMulCubeSim() {
  const [A, setA] = useState<Mat>([[2, -1, 3], [1, 0, -2]]);
  const [B, setB] = useState<Mat>([[1, 2], [-3, 1], [2, -1]]);
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const params = useLatest({ A, B, sel });
  const C = matMul(A, B);
  const [i, j] = sel;
  const terms = productTerms(A, B, i, j);

  const setup = (stage: Stage): SimLoop => {
    const root = new THREE.Group();
    stage.scene.add(root);
    let key = '';
    const cubes: { mesh: THREE.Mesh; i: number; j: number }[] = [];
    const tilesA: { mesh: THREE.Mesh; i: number }[] = [];
    const tilesB: { mesh: THREE.Mesh; j: number }[] = [];
    const tilesC: { mesh: THREE.Mesh; i: number; j: number }[] = [];

    const tile = (color: number, w = 0.82) => new THREE.Mesh(new THREE.BoxGeometry(w, w, 0.05), mat(color, { transparent: true, opacity: 0.85 }));
    const label = (v: number, color = '#e6eaf2') => makeLabel(String(v).replace('-', '−'), color, 0.34);

    const rebuild = (Am: Mat, Bm: Mat) => {
      root.clear();
      cubes.length = tilesA.length = tilesB.length = tilesC.length = 0;
      const m = Am.length;
      const k = Bm.length;
      const n = Bm[0].length;
      const Cm = matMul(Am, Bm);
      // начало: результат (i, j) в точке (j, −i); глубина s уходит назад (−z)
      for (let r = 0; r < m; r++) {
        for (let s = 0; s < k; s++) {
          const t = tile(COLORS.accent);
          t.rotation.y = Math.PI / 2;
          t.position.set(-1.1, -r, -s - 0.6);
          const l = label(Am[r][s], '#6ea8fe');
          l.position.set(-1.2, -r, -s - 0.6);
          root.add(t, l);
          tilesA.push({ mesh: t, i: r });
        }
      }
      for (let s = 0; s < k; s++) {
        for (let c = 0; c < n; c++) {
          const t = tile(COLORS.violet);
          t.rotation.x = Math.PI / 2;
          t.position.set(c, 1.1, -s - 0.6);
          const l = label(Bm[s][c], '#b3a8ff');
          l.position.set(c, 1.25, -s - 0.6);
          root.add(t, l);
          tilesB.push({ mesh: t, j: c });
        }
      }
      const maxP = Math.max(1, ...Am.flatMap((_, r) => Bm[0].flatMap((_, c) => productTerms(Am, Bm, r, c).map(Math.abs))));
      for (let r = 0; r < m; r++) {
        for (let c = 0; c < n; c++) {
          productTerms(Am, Bm, r, c).forEach((p, s) => {
            const size = p === 0 ? 0.06 : 0.25 + 0.55 * (Math.abs(p) / maxP);
            const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat(p >= 0 ? COLORS.green : COLORS.red, { transparent: true, opacity: 0.9 }));
            cube.position.set(c, -r, -s - 0.6);
            root.add(cube);
            cubes.push({ mesh: cube, i: r, j: c });
          });
          const t = tile(COLORS.yellow);
          t.position.set(c, -r, 0.4);
          const l = label(Cm[r][c], '#1a1205');
          l.position.set(c, -r, 0.45);
          root.add(t, l);
          tilesC.push({ mesh: t, i: r, j: c });
        }
      }
      root.position.set(-(n - 1) / 2 + 0.3, (m - 1) / 2, 0.5);
    };

    return {
      frame() {
        const p = params.current;
        const k = JSON.stringify([p.A, p.B]);
        if (k !== key) {
          key = k;
          rebuild(p.A, p.B);
        }
        const [si, sj] = p.sel;
        const dim = (o: THREE.Mesh, on: boolean) => {
          const m = o.material as THREE.MeshStandardMaterial;
          m.opacity = on ? 0.95 : 0.18;
          m.emissiveIntensity = on ? 0.6 : 0.05;
        };
        cubes.forEach((c) => dim(c.mesh, c.i === si && c.j === sj));
        tilesA.forEach((t) => dim(t.mesh, t.i === si));
        tilesB.forEach((t) => dim(t.mesh, t.j === sj));
        tilesC.forEach((t) => dim(t.mesh, t.i === si && t.j === sj));
      },
    };
  };

  return (
    <SimFrame
      title="Куб умножения: произведения стоят вдоль третьей оси, их сумма — клетка результата"
      stage={{ cameraPosition: [4.5, 3, 6], target: [0, 0, -0.8], grid: false }}
      setup={setup}
      readouts={<Formula tex={`c_{${i + 1}${j + 1}} = ${terms.map((t) => (t < 0 ? `(${t})` : t)).join(' + ')} = ${C[i][j]}`} display={false} />}
      controls={
        <div className="sim-controls-col">
          <div className="muted small">Клетка результата:</div>
          <div className="cell-picker" style={{ gridTemplateColumns: `repeat(${C[0].length}, 1fr)` }}>
            {C.flatMap((row, r) => row.map((_, c) => (
              <button key={`${r}${c}`} type="button" className={`btn small-btn ${r === i && c === j ? 'primary' : ''}`} onClick={() => setSel([r, c])}>c{r + 1}{c + 1}</button>
            )))}
          </div>
          <button type="button" className="btn small-btn" onClick={() => { setA(A.map((row) => row.map(rnd))); setB(B.map((row) => row.map(rnd))); }}>Другие числа</button>
          <p className="muted small">Синие плитки — A (слева), фиолетовые — B (сверху). Зелёный кубик — положительное произведение, красный — отрицательное; размер — модуль.</p>
        </div>
      }
    />
  );
}
