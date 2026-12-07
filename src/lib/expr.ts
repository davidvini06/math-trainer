/**
 * Ответ-выражение (производная, уравнение касательной): разбор записи «как в тетради» и численное сравнение.
 * Принимает tg, ctg, arctg, arcctg, arcsin, arccos, ln, lg, √, sin²x / sin^2(x), «sin 3x» без скобок,
 * неявное умножение (2x, xy, x(x + 1)), «y' = …» перед ответом.
 * Два выражения равны, если совпадают в точках spec.points (относительная точность 1e-6).
 */
import type { MathNode } from 'mathjs';
import { mn } from './parse';

const RU: [RegExp, string][] = [
  [/(?<![a-z])arcctg/g, 'acot'],
  [/(?<![a-z])arctg/g, 'atan'],
  [/(?<![a-z])arcsin/g, 'asin'],
  [/(?<![a-z])arccos/g, 'acos'],
  [/(?<![a-z])ctg/g, 'cot'],
  [/(?<![a-z])tg/g, 'tan'],
  [/(?<![a-z])ln/g, 'log'],
  [/(?<![a-z])lg/g, 'log10'],
];

/** Функции, которые можно писать без скобок; длинные имена раньше коротких (asin раньше sin). */
const FUNCS = ['asin', 'acos', 'atan', 'acot', 'sqrt', 'cbrt', 'log10', 'log', 'exp', 'tan', 'cot', 'sin', 'cos', 'abs'];
const FUNC_SET = new Set(FUNCS);
const CONSTS = new Set(['e', 'pi']);

/** Закрывающая скобка для открывающей в позиции i; -1, если не нашлась. */
function closing(s: string, i: number): number {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '(') depth++;
    else if (s[j] === ')' && --depth === 0) return j;
  }
  return -1;
}

/** Аргумент функции после имени: скобка целиком или «токен» вида 3x, x, 2. Возвращает [аргумент без скобок, конец]. */
function readArg(s: string, i: number): [string, number] | null {
  while (s[i] === ' ') i++;
  if (s[i] === '(') {
    const j = closing(s, i);
    return j < 0 ? null : [s.slice(i + 1, j), j + 1];
  }
  const m = /^[0-9.]*(pi|[a-z])?/.exec(s.slice(i));
  if (!m || m[0] === '') return null;
  return [m[0], i + m[0].length];
}

/** sin^2 x → (sin(x))^2, sin 3x → sin(3x), cos(x) не трогаем. Рекурсивно внутри скобок. */
export function wrapFunctions(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const prev = i > 0 ? s[i - 1] : '';
    const name = /[a-z]/.test(prev) ? undefined : FUNCS.find((f) => s.startsWith(f, i));
    if (!name) {
      out += s[i++];
      continue;
    }
    let j = i + name.length;
    let power = '';
    if (s[j] === '^') {
      const pm = /^\^(\d+|\(-?\d+\))/.exec(s.slice(j));
      if (pm) { power = pm[1]; j += pm[0].length; }
    }
    const arg = readArg(s, j);
    if (!arg) { out += s.slice(i, j); i = j; continue; }
    const inner = `${name}(${wrapFunctions(arg[0])})`;
    out += power ? `(${inner})^${power}` : inner;
    i = arg[1];
  }
  return out;
}

/** Приводит ввод к синтаксису mathjs. Перед ответом можно писать «y' =» — берём часть после последнего «=». */
export function normalizeExpr(raw: string): string {
  let s = raw.includes('=') ? raw.slice(raw.lastIndexOf('=') + 1) : raw;
  s = s.trim().toLowerCase()
    .replace(/[−–—]/g, '-').replace(/[·×∙⋅]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt')
    .replace(/²/g, '^2').replace(/³/g, '^3')
    // кириллица, похожая на латиницу
    .replace(/х/g, 'x').replace(/у/g, 'y').replace(/е/g, 'e').replace(/с/g, 'c').replace(/о/g, 'o').replace(/а/g, 'a').replace(/р/g, 'p');
  for (const [re, to] of RU) s = s.replace(re, to);
  return wrapFunctions(s);
}

export type Compiled = { ok: true; node: MathNode; at: (point: number[]) => number } | { ok: false; error: string };

/** Разбор и компиляция. vars — имена переменных в порядке координат точки. */
export function compileExpr(raw: string, vars: string[]): Compiled {
  if (raw.trim() === '') return { ok: false, error: 'пусто' };
  let node: MathNode;
  try {
    node = mn.parse(normalizeExpr(raw));
  } catch {
    return { ok: false, error: 'не понял запись — проверьте скобки' };
  }
  const varSet = new Set(vars);
  const splitName = (name: string): string[] | null => {
    const parts: string[] = [];
    for (let k = 0; k < name.length;) {
      if (name.startsWith('pi', k)) { parts.push('pi'); k += 2; continue; }
      const c = name[k];
      if (!varSet.has(c) && c !== 'e') return null;
      parts.push(c);
      k++;
    }
    return parts;
  };
  const product = (names: string[], tail?: MathNode): MathNode => {
    let res: MathNode = new mn.SymbolNode(names[0]);
    for (const n of names.slice(1)) res = new mn.OperatorNode('*', 'multiply', [res, new mn.SymbolNode(n)]);
    if (tail) res = new mn.OperatorNode('*', 'multiply', [res, new mn.ParenthesisNode(tail)]);
    return res;
  };
  let bad = '';
  try {
    node = node.transform((n) => {
      if (n.type === 'FunctionNode') {
        const fn = n as unknown as { fn: MathNode & { name?: string }; args: MathNode[] };
        const name = fn.fn.name ?? '';
        if (FUNC_SET.has(name)) return n;
        // x(x + 1) — это умножение, а не вызов функции x
        const parts = splitName(name);
        if (parts && fn.args.length === 1) return product(parts, fn.args[0]);
        bad = name;
        return n;
      }
      if (n.type === 'SymbolNode') {
        const name = (n as unknown as { name: string }).name;
        if (varSet.has(name) || CONSTS.has(name) || FUNC_SET.has(name)) return n;
        const parts = splitName(name);
        if (parts) return product(parts);
        bad = name;
      }
      return n;
    });
  } catch {
    return { ok: false, error: 'не понял запись' };
  }
  if (bad) return { ok: false, error: `не знаю, что такое «${bad}»; переменные: ${vars.join(', ')}` };
  let code: { evaluate: (scope: Record<string, number>) => unknown };
  try {
    code = node.compile();
  } catch {
    return { ok: false, error: 'не понял запись' };
  }
  const at = (point: number[]) => {
    const scope: Record<string, number> = {};
    vars.forEach((v, k) => { scope[v] = point[k]; });
    try {
      return toReal(code.evaluate(scope));
    } catch {
      return NaN;
    }
  };
  // проверочный прогон: ловим «sin» без аргумента и подобное
  const probe = at(vars.map(() => 0.37));
  if (typeof probe !== 'number') return { ok: false, error: 'не понял запись' };
  return { ok: true, node, at };
}

function toReal(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object' && 're' in v && 'im' in v) {
    const { re, im } = v as { re: number; im: number };
    return Math.abs(im) <= 1e-9 * Math.max(1, Math.abs(re)) ? re : NaN;
  }
  return NaN;
}

/** Совпадают ли выражения во всех точках (эталон в точках конечен). */
export function sameAt(a: (p: number[]) => number, b: (p: number[]) => number, points: number[][]): boolean {
  return points.every((p) => {
    const x = a(p);
    const y = b(p);
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y));
  });
}

/** LaTeX введённого выражения — предпросмотр под полем; null, если не разобралось. */
export function previewTex(raw: string, vars: string[]): string | null {
  const c = compileExpr(raw, vars);
  if (!c.ok) return null;
  try {
    return c.node.toTex({ parenthesis: 'auto', implicit: 'hide' })
      .replace(/\\tan/g, '\\operatorname{tg}').replace(/\\cot/g, '\\operatorname{ctg}')
      .replace(/\\arctan/g, '\\operatorname{arctg}').replace(/\\mathrm{acot}/g, '\\operatorname{arcctg}')
      .replace(/\\log/g, '\\ln');
  } catch {
    return null;
  }
}
