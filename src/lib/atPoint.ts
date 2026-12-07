/**
 * Режим «значение в точке x₀»: задача на производную, где ответ — выражение от одной переменной,
 * превращается в задачу «найдите y′(x₀)», ответ — число. Проверка — сравнением с эталоном в точке (ExprSpec.at).
 */
import { compileExpr } from './expr';
import type { BankProblem, ExprSpec } from './types';

const CANDIDATES = [1, 2, -1, 0.5, -2, 3, 0, -0.5, 1.5, 4];

/** Задачу можно решать «в точке»: единственный ответ — производная (префикс y′…) от одной переменной. */
export function atPointEligible(p: BankProblem): boolean {
  const a = p.answers;
  return a.length === 1 && a[0].kind === 'expr' && a[0].vars.length === 1 && /^y'/.test(a[0].prefix);
}

function valueAt(src: string, vars: string[], x: number): number | null {
  const c = compileExpr(src, vars);
  if (!c.ok) return null;
  try {
    const v = c.at([x]);
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * Все промежуточные значения вещественны. Иначе точка вне области определения, даже если итог вещественный:
 * √x·√x при x = −1 даёт −1 через мнимые числа.
 */
function realEverywhere(src: string, vars: string[], x: number): boolean {
  const c = compileExpr(src, vars);
  if (!c.ok) return false;
  const scope = { [vars[0]]: x };
  let ok = true;
  c.node.traverse((n) => {
    if (!ok || n.type === 'SymbolNode' || n.type === 'ConstantNode') return;
    try {
      const v: unknown = n.compile().evaluate(scope);
      if (typeof v !== 'number' || !Number.isFinite(v)) ok = false;
    } catch {
      ok = false;
    }
  });
  return ok;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Подходящая точка: эталон определён в ней и рядом (не на границе области), значение не огромное. */
export function pickPoint(spec: ExprSpec, id: string): number | null {
  const ok = CANDIDATES.filter((x) => {
    const v = valueAt(spec.value, spec.vars, x);
    const l = valueAt(spec.value, spec.vars, x - 1e-3);
    const r = valueAt(spec.value, spec.vars, x + 1e-3);
    return v !== null && l !== null && r !== null && Math.abs(v) < 1e4
      && [spec.value, ...(spec.domain ?? [])].every((src) => realEverywhere(src, spec.vars, x));
  });
  if (!ok.length) return null;
  return ok[hash(id) % Math.min(3, ok.length)];
}

const numTex = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'));
const approxTex = (v: number) => String(Number(v.toPrecision(6))).replace('.', '{,}');

/** Вариант задачи «в точке». Если подходящей точки нет — null. */
export function atPointProblem(p: BankProblem): BankProblem | null {
  if (!atPointEligible(p)) return null;
  const spec = p.answers[0] as ExprSpec;
  const x0 = pickPoint(spec, p.id);
  if (x0 === null) return null;
  const v = valueAt(spec.value, spec.vars, x0)!;
  const name = spec.vars[0];
  const base = spec.prefix.replace(/\s*=\s*$/, '');
  const at = `${base}\\big|_{${name} = ${numTex(x0)}}`;
  // ошибку можно узнать по числу, только если в этой точке она конечна и отличается от эталона
  const distinct = (src: string) => {
    const w = valueAt(src, spec.vars, x0);
    return w !== null && Math.abs(w - v) > 1e-6 * Math.max(1, Math.abs(v));
  };
  return {
    ...p,
    statement: `${p.statement}\n\nОтвет дайте числом: значение $${base}$ при $${name}_0 = ${numTex(x0)}$.`,
    answers: [{ ...spec, label: `значение при ${name} = ${x0}`, prefix: `${at} =`, at: [x0], tex: `${at} = ${spec.tex.replace(/^.*?=\s*/, '')}\\big|_{${name} = ${numTex(x0)}} \\approx ${approxTex(v)}` }],
    steps: [...p.steps, `Подставляем $${name} = ${numTex(x0)}$: $$${at} \\approx ${approxTex(v)}.$$`],
    mistakes: p.mistakes.filter((m) => typeof m.value === 'string' && distinct(m.value)),
  };
}
