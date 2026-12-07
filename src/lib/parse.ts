/**
 * Разбор ввода: числа (точно, через рациональные дроби) и выражения (численно, через mathjs).
 * Принимает «3/2», «-1,5», «0.75», «√2», «2√3», «π», «sqrt(25+12sqrt(3))», «e^(1/2)».
 */
import { all, create, type Fraction } from 'mathjs';

/** mathjs, где числа — рациональные дроби: 0.1 + 0.2 = 3/10 ровно. */
export const mf = create(all, { number: 'Fraction' });
/** Обычный mathjs (числа с плавающей точкой) — для иррациональных выражений. */
export const mn = create(all, {});

export type Frac = Fraction;

export type Parsed =
  | { ok: true; exact: Frac; approx: number }
  | { ok: true; exact: null; approx: number }
  | { ok: false; error: string };

/** Приводит ввод к синтаксису mathjs. */
export function normalize(raw: string): string {
  let s = raw.trim();
  s = s.replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi');
  // десятичная запятая: 1,5 → 1.5 (запятая между цифрами)
  s = s.replace(/(\d),(\d)/g, '$1.$2');
  // √(…) → sqrt(…), √2 → sqrt(2), √pi → sqrt(pi)
  s = s.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([0-9.]+|[a-zA-Z]+)/g, 'sqrt($1)');
  // ∛
  s = s.replace(/∛\s*\(/g, 'cbrt(').replace(/∛\s*([0-9.]+|[a-zA-Z]+)/g, 'cbrt($1)');
  // кириллические «с»/«е», случайно набранные вместо латинских
  s = s.replace(/с/g, 'c').replace(/С/g, 'c').replace(/е/g, 'e');
  // c_1 → c1, C1 → c1
  s = s.replace(/[cC]_?\{?(\d)\}?/g, 'c$1');
  return s;
}

function isFraction(v: unknown): v is Frac {
  return typeof v === 'object' && v !== null && (v as { isFraction?: boolean }).isFraction === true;
}

/** Число (без переменных). */
export function parseNumber(raw: string, scope: Record<string, unknown> = {}): Parsed {
  const s = normalize(raw);
  if (s === '') return { ok: false, error: 'пусто' };
  try {
    const v = mf.evaluate(s, scope);
    if (isFraction(v)) return { ok: true, exact: v, approx: v.valueOf() };
    if (typeof v === 'number' && Number.isFinite(v)) return { ok: true, exact: null, approx: v };
  } catch {
    /* попробуем численно */
  }
  try {
    const numScope: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(scope)) numScope[k] = isFraction(v) ? v.valueOf() : v;
    const v = mn.evaluate(s, numScope);
    if (typeof v === 'number' && Number.isFinite(v)) return { ok: true, exact: null, approx: v };
    return { ok: false, error: 'не число' };
  } catch {
    return { ok: false, error: 'не понял запись' };
  }
}

/** Точная дробь из строки ответа банка ('3/2', '-1'). */
export function frac(s: string): Frac {
  return mf.fraction(s) as Frac;
}

export function fracEq(a: Frac, b: Frac): boolean {
  return a.equals(b);
}

/** Совпадает ли введённое число с эталонной строкой (рациональной или иррациональной). */
export function numberMatches(input: Parsed, value: string, exact: boolean, approx?: number): boolean {
  if (!input.ok) return false;
  if (exact) {
    const v = frac(value);
    if (input.exact) return input.exact.equals(v);
    // иррациональная запись рационального числа (sqrt(4)) — численно, строго
    return Math.abs(input.approx - v.valueOf()) <= 1e-9 * Math.max(1, Math.abs(v.valueOf()));
  }
  const target = approx ?? (mn.evaluate(normalize(value)) as number);
  return Math.abs(input.approx - target) <= 1e-6 * Math.max(1, Math.abs(target));
}

/** Список номеров: «1,2,3», «1 2 3», «1; 3». */
export function parseIndexList(raw: string): number[] | null {
  const parts = raw.trim().split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) return null;
  // «123» без разделителей — номера из одной цифры подряд
  const tokens = parts.length === 1 && /^\d{2,}$/.test(parts[0]) ? parts[0].split('') : parts;
  const nums = tokens.map((t) => (/^\d+$/.test(t) ? Number(t) : NaN));
  return nums.some((n) => Number.isNaN(n)) ? null : nums;
}

/** Строка вставки матрицы «1 2; 3 4» (или построчно) → таблица. */
export function parseMatrixText(raw: string): string[][] | null {
  const rows = raw.trim().replace(/^[[(]|[\])]$/g, '').split(/\s*[;\n]\s*/).filter((r) => r.trim() !== '');
  if (rows.length === 0) return null;
  const cells = rows.map((r) => r.replace(/[[\]()]/g, '').trim().split(/\s*\t\s*|\s+|\s*,\s+/).filter(Boolean));
  const width = cells[0].length;
  return cells.every((r) => r.length === width) ? cells : null;
}
