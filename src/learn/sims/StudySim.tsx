import { useState } from 'react';
import { RichText } from '../../components/RichText';
import { LineABC, Plot2D, SimFigure, Stepper } from './common2d';
import { Curve, Guide, Pt } from './fnplot';

const f = (x: number) => (x * x + 3) / (x - 1);
const VIEW = { xmin: -5, xmax: 7, ymin: -9, ymax: 13 };

const STEPS = [
  { label: 'область определения', text: 'Знаменатель $x - 1 = 0$ при $x = 1$: точка $x = 1$ выколота, $D(y) = (-\\infty; 1)\\cup(1; +\\infty)$.' },
  { label: 'асимптоты', text: 'Вертикальная $x = 1$ ($y\\to\\pm\\infty$). Наклонная: $k = \\lim\\frac{x^2 + 3}{x(x - 1)} = 1$, $b = \\lim\\bigl(\\frac{x^2 + 3}{x - 1} - x\\bigr) = 1$, то есть $y = x + 1$.' },
  { label: 'экстремумы', text: "$y' = \\frac{x^2 - 2x - 3}{(x - 1)^2} = \\frac{(x - 3)(x + 1)}{(x - 1)^2}$. Знаки: $+$ до $-1$, $-$ на $(-1; 1)$ и $(1; 3)$, $+$ после $3$. Максимум $x = -1$, $y = -2$; минимум $x = 3$, $y = 6$." },
  { label: 'выпуклость', text: "$y'' = \\frac{8}{(x - 1)^3}$: при $x < 1$ — выпукла вверх, при $x > 1$ — вниз. Нулей нет, а в $x = 1$ разрыв — перегибов нет." },
  { label: 'график', text: 'Ведём ветви от асимптот через экстремумы, соблюдая выпуклость. Готово — сверяем с чертежом.' },
];

/**
 * Полное исследование по шагам для y = (x² + 3)/(x − 1): на каждом шаге на чертёж добавляется то, что найдено.
 */
export function StudySim() {
  const [step, setStep] = useState(0);
  return (
    <SimFigure
      title="Полное исследование по шагам: y = (x² + 3)/(x − 1)"
      readouts={<div className="readout-row"><RichText text={STEPS[step].text} /></div>}
      controls={
        <div className="sim-controls-col">
          <Stepper step={step} count={STEPS.length} onStep={setStep} labels={STEPS.map((s) => s.label)} />
          <p className="muted small">Порядок как на КР5: сначала «скелет» (асимптоты, экстремумы, перегибы), потом сам график.</p>
        </div>
      }
    >
      <Plot2D view={VIEW} label="Построение графика по шагам">
        {step >= 0 && <Guide x={1} color={step >= 1 ? 'red' : 'muted'} />}
        {step >= 1 && <LineABC a={1} b={-1} c={-1} color="violet" dashed width={1.8} />}
        {step >= 2 && <><Pt p={[-1, -2]} color="green" /><Pt p={[3, 6]} color="green" /></>}
        {step >= 3 && <>
          <Curve f={f} from={-5} to={-1} color="yellow" width={1.2} dashed />
          <Curve f={f} from={3} to={7} color="green" width={1.2} dashed />
        </>}
        {step >= 4 && <Curve f={f} color="accent" samples={900} />}
      </Plot2D>
    </SimFigure>
  );
}
