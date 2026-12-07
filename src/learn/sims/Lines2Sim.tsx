import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { classifyLines, classifySystem, fracTex, fracText, type Vec } from '../math';
import { Dot, LineABC, NumSlider, Plot2D, SimFigure } from './common2d';

const VIEW = { xmin: -5, xmax: 5, ymin: -3.4, ymax: 3.4 };
const PRESETS: [string, Vec, Vec][] = [
  ['Пересекаются', [1, -1, -1], [1, 2, 4]],
  ['Параллельны', [1, -2, -2], [-0.5, 1, -1]],
  ['Совпадают', [1, 2, 2], [2, 4, 4]],
];

function eqTex(l: Vec) {
  const b = l[1];
  return `${fracTex(l[0])}x ${b < 0 ? '-' : '+'} ${fracTex(Math.abs(b))}y = ${fracTex(l[2])}`;
}

/** Система 2×2 — это две прямые. Пересечение, параллельность или совпадение = единственное решение, нет решений, бесконечно много. */
export function Lines2Sim() {
  const [l1, setL1] = useState<Vec>(PRESETS[0][1]);
  const [l2, setL2] = useState<Vec>(PRESETS[0][2]);
  const res = classifyLines(l1, l2);
  const ranks = classifySystem([[l1[0], l1[1]], [l2[0], l2[1]]], [l1[2], l2[2]]);
  const text = res.kind === 'point'
    ? `одна точка пересечения (${res.point!.map(fracText).join('; ')}) — решение единственное`
    : res.kind === 'parallel' ? 'прямые параллельны — система несовместна' : 'прямые совпадают — решений бесконечно много';
  const upd = (which: 1 | 2, k: number, v: number) => (which === 1 ? setL1 : setL2)((l) => l.map((x, i) => (i === k ? v : x)));

  return (
    <SimFigure
      title="Система 2×2: две прямые на плоскости"
      readouts={
        <div className="readout-row">
          <Formula tex={`\\begin{cases} ${eqTex(l1)} \\\\ ${eqTex(l2)} \\end{cases}`} display={false} />
          <span>rang A = {ranks.rankA}, rang (A|b) = {ranks.rankAb}: <strong className={res.kind === 'parallel' ? 'bad-text' : 'ok-text'}>{text}</strong></span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map(([n, a, b]) => <button key={n} type="button" className="btn small-btn" onClick={() => { setL1(a); setL2(b); }}>{n}</button>)}
          </div>
          <div className="two-col-sliders">
            <div>
              <div className="accent-text small">1-я прямая</div>
              {['a₁', 'b₁', 'c₁'].map((name, k) => <NumSlider key={name} label={name} value={l1[k]} min={-3} max={3} step={0.5} onChange={(v) => upd(1, k, v)} />)}
            </div>
            <div>
              <div className="violet-text small">2-я прямая</div>
              {['a₂', 'b₂', 'c₂'].map((name, k) => <NumSlider key={name} label={name} value={l2[k]} min={-3} max={3} step={0.5} onChange={(v) => upd(2, k, v)} />)}
            </div>
          </div>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Две прямые системы">
        <LineABC a={l1[0]} b={l1[1]} c={l1[2]} color="accent" width={3} />
        <LineABC a={l2[0]} b={l2[1]} c={l2[2]} color="violet" width={3} dashed={res.kind === 'same'} />
        {res.point && <Dot p={res.point} color="yellow" label="решение" />}
      </Plot2D>
    </SimFigure>
  );
}
