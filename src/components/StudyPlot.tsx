/** Эталонный график для самопроверки исследования функции: кривая, асимптоты пунктиром, экстремумы и перегибы. */
import { compileExpr } from '../lib/expr';
import type { PlotSpec } from '../lib/types';
import { LineABC, Plot2D } from '../learn/sims/common2d';
import { Curve, Guide, Pt } from '../learn/sims/fnplot';

export function StudyPlot({ plot }: { plot: PlotSpec }) {
  const c = compileExpr(plot.f, ['x']);
  if (!c.ok) return null;
  const f = (x: number) => c.at([x]);
  return (
    <div className="study-plot">
      <Plot2D view={plot.view} label="Эталонный график функции">
        {plot.vertical.map((x) => <Guide key={x} x={x} color="red" />)}
        {plot.oblique && <LineABC a={plot.oblique[0]} b={-1} c={-plot.oblique[1]} color="violet" dashed width={1.6} />}
        <Curve f={f} color="accent" samples={900} />
        {plot.points.map((p) => <Pt key={`${p.x}-${p.label}`} p={[p.x, p.y]} color={p.label === 'перегиб' ? 'yellow' : 'green'} />)}
      </Plot2D>
      <div className="muted small">Пунктир: красный — вертикальные асимптоты, фиолетовый — наклонная (горизонтальная). Зелёные точки — экстремумы, жёлтые — перегибы.</div>
    </div>
  );
}
