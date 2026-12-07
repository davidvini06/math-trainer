import { useState } from 'react';
import { RichText } from '../../components/RichText';
import { reducedMotion } from '../math';
import { SimFigure } from './common2d';

const A = [[1, 2, 3], [4, 5, 6]];
const CELL = 54;

/** Транспонирование: каждый элемент a_ij перелетает на место (j, i) — отражение по главной диагонали. */
export function TransposeSim() {
  const [t, setT] = useState(false);
  const rows = t ? 3 : 2;
  const cols = t ? 2 : 3;
  const motion = reducedMotion() ? 'none' : 'left 0.7s ease, top 0.7s ease';
  return (
    <SimFigure
      title="Транспонирование — отражение по главной диагонали"
      hint="Элементы главной диагонали (a₁₁, a₂₂) остаются на месте, остальные меняются местами с «зеркальными»."
      controls={
        <div className="sim-controls-col">
          <button type="button" className="btn primary" onClick={() => setT((v) => !v)}>{t ? 'Вернуть A' : 'Транспонировать'}</button>
          <RichText className="muted small" block text={r`Размер $2\times3$ превращается в $3\times2$: $(A^T)_{ij} = a_{ji}$.`} />
          <div className="panel">
            <div className="panel-title"><RichText text="Почему $(AB)^T = B^TA^T$" /></div>
            <RichText block text={r`Пусть $A$ — $2\times3$, $B$ — $3\times4$. Тогда $AB$ — $2\times4$, а $(AB)^T$ — $4\times2$. Проверим размеры: $B^TA^T = (4\times\mathbf3)(\mathbf3\times2) = 4\times2$ ✓, а $A^TB^T = (3\times\mathbf2)(\mathbf4\times3)$ — даже не определено. Порядок обязан развернуться.`} />
          </div>
        </div>
      }
    >
      <div className="transpose-stage" style={{ width: 3 * CELL + 30, height: 3 * CELL + 30 }}>
        <svg className="transpose-diag" width={3 * CELL + 30} height={3 * CELL + 30} aria-hidden>
          <line x1={15} y1={15} x2={3 * CELL + 15} y2={3 * CELL + 15} />
        </svg>
        <div className="transpose-bracket" style={{ width: cols * CELL + 10, height: rows * CELL + 10, transition: motion }} />
        {A.flatMap((row, i) => row.map((x, j) => {
          const [r, c] = t ? [j, i] : [i, j];
          return (
            <span key={`${i}${j}`} className={`transpose-cell ${i === j ? 'diag' : ''}`} style={{ left: 15 + c * CELL, top: 15 + r * CELL, transition: motion }}>
              {x}<sub>{t ? `${r + 1}${c + 1}` : `${i + 1}${j + 1}`}</sub>
            </span>
          );
        }))}
      </div>
    </SimFigure>
  );
}

const r = String.raw;
