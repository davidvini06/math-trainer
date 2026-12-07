import { useState } from 'react';
import { Formula } from '../../components/RichText';
import { cofactor, cofactorMatrix, det, inverse, matTex, minorMatrix, transpose, type Mat } from '../math';
import { SimFigure, Stepper } from './common2d';

const A: Mat = [[2, -3, 0], [1, -1, 1], [-3, 2, -2]];

/**
 * Обратная матрица по шагам: вычёркиваем строку и столбец → минор → шахматный знак → дополнение;
 * затем транспонируем и делим на определитель.
 */
export function CofactorSim() {
  const [step, setStep] = useState(0);
  const d = det(A);
  const C = cofactorMatrix(A);
  // шаги: 0 — det, 1..9 — дополнения, 10 — транспонирование, 11 — деление на det
  const count = 12;
  const k = step - 1;
  const ci = k >= 0 && k < 9 ? Math.floor(k / 3) : -1;
  const cj = k >= 0 && k < 9 ? k % 3 : -1;

  const cell = (i: number, j: number, x: number) => {
    const crossed = i === ci || j === cj;
    const cls = i === ci && j === cj ? 'hl' : crossed ? 'crossed' : ci >= 0 ? 'keep' : '';
    return <span key={`${i}${j}`} className={`mm-cell ${cls}`}>{String(x).replace('-', '−')}</span>;
  };

  let explain = '';
  if (step === 0) explain = `\\det A = ${d} \\ne 0 \\Rightarrow A^{-1}\\text{ существует}`;
  else if (ci >= 0) {
    const sign = (ci + cj) % 2 === 0 ? '+' : '-';
    explain = `A_{${ci + 1}${cj + 1}} = (-1)^{${ci + 1}+${cj + 1}}${matTex(minorMatrix(A, ci, cj), 'vmatrix')} = ${sign}(${det(minorMatrix(A, ci, cj))}) = ${cofactor(A, ci, cj)}`;
  } else if (step === 10) explain = `(A_{ij})^T = ${matTex(transpose(C))}\\quad\\text{(строки дополнений → столбцы)}`;
  else explain = `A^{-1} = \\frac{1}{${d}}${matTex(transpose(C))} = ${matTex(inverse(A)!)}`;

  const filled = (i: number, j: number) => i * 3 + j < k || step >= 10;

  return (
    <SimFigure
      title="Алгебраические дополнения по шагам"
      badge="шаги"
      hint="Кнопки или стрелки ← → (когда фокус внутри модели)."
      readouts={<Formula tex={explain} />}
      controls={
        <div className="sim-controls-col">
          <Stepper step={step} count={count} onStep={setStep} />
          <div className="muted small">Шахматные знаки (−1)<sup>i+j</sup>:</div>
          <div className="mm-matrix sign" style={{ gridTemplateColumns: 'repeat(3, 2em)' }}>
            {[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => <span key={`${i}${j}`} className={`mm-cell ${i === ci && j === cj ? 'hl' : ''}`}>{(i + j) % 2 === 0 ? '+' : '−'}</span>))}
          </div>
        </div>
      }
    >
      <div className="mm-row">
        <div className="mm-block">
          <div className="mm-name">A</div>
          <div className="mm-matrix" style={{ gridTemplateColumns: 'repeat(3, 2.6em)' }}>{A.flatMap((row, i) => row.map((x, j) => cell(i, j, x)))}</div>
        </div>
        <span className="mm-op">→</span>
        <div className="mm-block">
          <div className="mm-name">{step >= 10 ? '(Aᵢⱼ)ᵀ' : 'Aᵢⱼ'}</div>
          <div className="mm-matrix c" style={{ gridTemplateColumns: 'repeat(3, 2.6em)' }}>
            {(step >= 10 ? transpose(C) : C).flatMap((row, i) => row.map((x, j) => (
              <span key={`${i}${j}`} className={`mm-cell ${i === ci && j === cj ? 'hl' : ''}`}>{filled(i, j) || (i === ci && j === cj) ? String(x).replace('-', '−') : '·'}</span>
            )))}
          </div>
        </div>
      </div>
    </SimFigure>
  );
}
