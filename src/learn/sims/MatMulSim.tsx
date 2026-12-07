import { useState, type KeyboardEvent } from 'react';
import { Formula, RichText } from '../../components/RichText';
import { matMul, productTerms, type Mat } from '../math';
import { SimFigure } from './common2d';

const rnd = () => Math.floor(Math.random() * 7) - 3;
const randomMat = (m: number, n: number): Mat => Array.from({ length: m }, () => Array.from({ length: n }, rnd));

function Cells({ M, hl, kind }: { M: Mat; hl: (i: number, j: number) => boolean; kind: string }) {
  return (
    <div className={`mm-matrix ${kind}`} style={{ gridTemplateColumns: `repeat(${M[0].length}, 2.6em)` }}>
      {M.flatMap((row, i) => row.map((x, j) => (
        <span key={`${i}-${j}`} className={`mm-cell ${hl(i, j) ? 'hl' : ''}`}>{String(x).replace('-', '−')}</span>
      )))}
    </div>
  );
}

/** Наведи (или выбери стрелками) клетку результата: подсветятся строка A и столбец B, а произведения сложатся. */
export function MatMulSim() {
  const [A, setA] = useState<Mat>([[2, -1, 3], [0, 4, -2]]);
  const [B, setB] = useState<Mat>([[1, 2], [-3, 0], [2, -1]]);
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const C = matMul(A, B);
  const [i, j] = sel;
  const terms = productTerms(A, B, i, j);

  const onKey = (e: KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const ni = Math.min(C.length - 1, Math.max(0, i + v[0]));
    const nj = Math.min(C[0].length - 1, Math.max(0, j + v[1]));
    setSel([ni, nj]);
    (e.currentTarget.parentElement?.children[ni * C[0].length + nj] as HTMLElement | undefined)?.focus();
  };

  const sumTex = terms.map((t, s) => `\\underbrace{${A[i][s]}\\cdot${B[s][j] < 0 ? `(${B[s][j]})` : B[s][j]}}_{${t}}`).join(' + ');

  return (
    <SimFigure
      title="Строка × столбец: откуда берётся каждая клетка"
      badge="2D"
      hint="Наведи курсор на клетку результата или выбери её стрелками ←↑↓→ (Tab, чтобы попасть в таблицу)."
      readouts={
        <div key={`${i}-${j}-${A.flat().join()}-${B.flat().join()}`} className="mm-terms">
          <Formula tex={`c_{${i + 1}${j + 1}} = ${sumTex} = ${C[i][j]}`} />
        </div>
      }
      controls={
        <div className="sim-controls-col">
          <button type="button" className="btn small-btn" onClick={() => { setA(randomMat(2, 3)); setB(randomMat(3, 2)); }}>Другие числа</button>
          <RichText className="muted small" block text="$A$ — $2\times3$, $B$ — $3\times2$, значит $C = AB$ — $2\times2$. Строка $A$ длиной 3 встречается со столбцом $B$ высотой 3: три произведения, одна сумма." />
        </div>
      }
    >
      <div className="mm-row">
        <div className="mm-block"><div className="mm-name">A</div><Cells M={A} kind="a" hl={(r) => r === i} /></div>
        <span className="mm-op">×</span>
        <div className="mm-block"><div className="mm-name">B</div><Cells M={B} kind="b" hl={(_, c) => c === j} /></div>
        <span className="mm-op">=</span>
        <div className="mm-block">
          <div className="mm-name">C</div>
          <div className="mm-matrix c" style={{ gridTemplateColumns: `repeat(${C[0].length}, 2.6em)` }}>
            {C.flatMap((row, r) => row.map((x, c) => (
              <button key={`${r}-${c}`} type="button" className={`mm-cell btn-cell ${r === i && c === j ? 'hl' : ''}`}
                onMouseEnter={() => setSel([r, c])} onFocus={() => setSel([r, c])} onKeyDown={onKey}
                aria-label={`c ${r + 1} ${c + 1} = ${x}`}>
                {String(x).replace('-', '−')}
              </button>
            )))}
          </div>
        </div>
      </div>
    </SimFigure>
  );
}
