import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { NumSlider, Plot2D, SimFigure } from './common2d';
import { Curve, Guide } from './fnplot';
import { Toggle } from '../three/SimFrame';

interface Preset { name: string; tex: string; f: (x: number) => number; C: number; m: number; mainTex: string }

const PRESETS: Preset[] = [
  { name: 'sin x − x', tex: '\\sin x - x', f: (x) => Math.sin(x) - x, C: -1 / 6, m: 3, mainTex: '-\\tfrac16x^3' },
  { name: 'eˣ − 1 − x', tex: 'e^x - 1 - x', f: (x) => Math.expm1(x) - x, C: 0.5, m: 2, mainTex: '\\tfrac12x^2' },
  { name: '1 − cos x', tex: '1 - \\cos x', f: (x) => 1 - Math.cos(x), C: 0.5, m: 2, mainTex: '\\tfrac12x^2' },
  { name: 'tg x − sin x', tex: '\\operatorname{tg} x - \\sin x', f: (x) => Math.tan(x) - Math.sin(x), C: 0.5, m: 3, mainTex: '\\tfrac12x^3' },
  { name: 'ln(1 + x) − x', tex: '\\ln(1 + x) - x', f: (x) => Math.log1p(x) - x, C: -0.5, m: 2, mainTex: '-\\tfrac12x^2' },
];

/**
 * Главная часть: вблизи нуля функция почти совпадает с Cx^m (пунктир), а f(x)/x^k → 0 при k < m.
 * Режим «отношение» показывает саму дробь f(x)/x^k.
 */
export function LittleOSim() {
  const [i, setI] = useState(0);
  const [k, setK] = useState(2);
  const [mode, setMode] = useState('graph');
  const p = PRESETS[i];
  const main = (x: number) => p.C * x ** p.m;
  const ratio = (x: number) => p.f(x) / x ** k;
  const w = 1.5;
  const viewG = { xmin: -w, xmax: w, ymin: -1, ymax: 1 };
  const r0 = ratio(0.01);
  const viewR = { xmin: -w, xmax: w, ymin: -1.5, ymax: 1.5 };
  const verdict = k < p.m ? `f(x)/x^${k} → 0: f = o(x^${k})` : k === p.m ? `f(x)/x^${k} → C = ${String(p.C.toFixed(3)).replace('.', ',')} ≠ 0: f ~ Cx^${k}, но не o(x^${k})` : `f(x)/x^${k} → ∞: f — НЕ o(x^${k})`;

  return (
    <SimFigure
      title="o-малое: у нуля функция ведёт себя как главная часть Cx^m"
      readouts={
        <div className="readout-row">
          <Formula tex={`f(x) = ${p.tex} = ${p.mainTex} + o(x^${p.m})`} display={false} />
          <span className={k < p.m ? 'green-text' : k === p.m ? 'yellow-text' : 'red-text'}>{verdict}</span>
          <span className="muted">f(0,01)/0,01^{k} ≈ {Number.isFinite(r0) ? r0.toPrecision(4).replace('.', ',') : '—'}</span>
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <div className="preset-row">
            {PRESETS.map((q, j) => <button key={q.name} type="button" className={`btn small-btn ${i === j ? 'primary' : ''}`} onClick={() => setI(j)}>{q.name}</button>)}
          </div>
          <Toggle options={[{ value: 'graph', label: 'f и Cx^m' }, { value: 'ratio', label: 'f(x) / x^k' }]} value={mode} onChange={setMode} />
          <NumSlider label="k в o(x^k)" value={k} min={1} max={4} step={1} onChange={setK} />
          <p className="muted small">f = o(x^k) ровно тогда, когда k меньше степени главной части. Сравни режим «отношение» при k = m − 1, k = m и k = m + 1.</p>
        </div>
      }
    >
      {mode === 'graph' ? (
        <Plot2D view={viewG} label="График функции и её главной части">
          <Curve f={p.f} color="accent" />
          <Curve f={main} color="yellow" dashed />
        </Plot2D>
      ) : (
        <Plot2D view={viewR} label="График отношения f(x)/x^k">
          <Guide y={0} color="green" />
          <Curve f={(x) => (Math.abs(x) < 1e-6 ? NaN : ratio(x))} color="violet" />
        </Plot2D>
      )}
    </SimFigure>
  );
}
