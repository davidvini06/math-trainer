import { useMemo, useState } from 'react';
import { Formula } from '../../components/RichText';
import { matMul, matTex, rowReduce, type Mat } from '../math';
import { SimFigure, Stepper } from './common2d';

const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

/** Случайная матрица 4×3 с «хорошими» числами: A = L·E (L — унитреугольная, E — ступенчатая с единицами). */
export function niceMatrix(rankWanted: number): Mat {
  for (;;) {
    const E: Mat = Array.from({ length: 4 }, () => [0, 0, 0]);
    const pivots = rankWanted === 3 ? [0, 1, 2] : rankWanted === 2 ? [0, ri(1, 2)] : [0];
    pivots.forEach((c, r) => {
      E[r][c] = 1;
      for (let j = c + 1; j < 3; j++) E[r][j] = ri(-2, 2);
    });
    const L: Mat = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => (i === j ? 1 : j < i ? ri(-2, 2) : 0)));
    const A = matMul(L, E);
    if (A.flat().every((x) => Math.abs(x) <= 6) && A.every((row) => row.some((x) => x !== 0))) return A;
  }
}

/** Ступенчатый вид по шагам: после каждой операции видно, какие строки «умирают». Ранг = число ненулевых строк. */
export function EchelonSim() {
  const [A, setA] = useState<Mat>([[1, 2, -1], [2, 3, 1], [-1, 0, -5], [3, 4, 3]]);
  const [step, setStep] = useState(0);
  const { steps, pivots } = useMemo(() => rowReduce(A), [A]);
  const frames = [{ tex: '\\text{исходная матрица}', matrix: A }, ...steps];
  const cur = frames[step];
  const last = step === frames.length - 1;
  const nonzero = cur.matrix.filter((row) => row.some((x) => Math.abs(x) > 1e-9)).length;

  return (
    <SimFigure
      title="Метод Гаусса для ранга: обнуляем под ведущими элементами"
      badge="шаги"
      readouts={
        last ? (
          <span>Ступенчатый вид: ненулевых строк <strong>{nonzero}</strong> ⇒ <strong>rang A = {pivots.length}</strong>. Ведущие элементы — в столбцах {pivots.map((p) => p + 1).join(', ')}.</span>
        ) : <span className="muted">Цель: под каждым ведущим элементом — нули.</span>
      }
      controls={
        <div className="sim-controls-col">
          <Stepper step={step} count={frames.length} onStep={setStep} />
          <div className="preset-row">
            {[3, 2, 1].map((r) => <button key={r} type="button" className="btn small-btn" onClick={() => { setA(niceMatrix(r)); setStep(0); }}>новая, ранг {r}</button>)}
          </div>
        </div>
      }
    >
      <div className="echelon-frame">
        <Formula tex={matTex(cur.matrix)} />
        <div className="echelon-op"><Formula tex={cur.tex} display={false} /></div>
      </div>
    </SimFigure>
  );
}
