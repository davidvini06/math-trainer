import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../src/lib/check';
import { compileExpr, normalizeExpr, previewTex } from '../src/lib/expr';
import type { ExprSpec } from '../src/lib/types';

const val = (raw: string, vars: string[], p: number[]) => {
  const c = compileExpr(raw, vars);
  if (!c.ok) throw new Error(`${raw}: ${c.error}`);
  return c.at(p);
};

describe('запись выражений', () => {
  it('русские названия функций и запись без скобок', () => {
    expect(normalizeExpr('tg x + ctg 2x')).toBe('tan(x) + cot(2x)');
    expect(normalizeExpr('arctg x · arcctg(x)')).toBe('atan(x) * acot(x)');
    expect(normalizeExpr('sin^2 x')).toBe('(sin(x))^2');
    expect(normalizeExpr('cos^2(sin(x/3))')).toBe('(cos(sin(x/3)))^2');
    expect(normalizeExpr("y' = ln x")).toBe('log(x)');
    expect(normalizeExpr('3tg x')).toBe('3tan(x)');
  });
  it('значения', () => {
    const x = 0.7;
    expect(val('sin^2 x + cos²x', ['x'], [x])).toBeCloseTo(1, 12);
    expect(val('2x(x + 1)', ['x'], [x])).toBeCloseTo(2 * x * (x + 1), 12);
    expect(val('xy + e^(x)', ['x', 'y'], [x, 2])).toBeCloseTo(x * 2 + Math.exp(x), 12);
    expect(val('arcctg x', ['x'], [x])).toBeCloseTo(Math.atan(1 / x), 12);
    expect(val('√(x) + ln 2', ['x'], [x])).toBeCloseTo(Math.sqrt(x) + Math.log(2), 12);
    expect(val('3^x·ln3', ['x'], [x])).toBeCloseTo(3 ** x * Math.log(3), 12);
    expect(val('lg 100', ['x'], [x])).toBeCloseTo(2, 12);
    expect(val('2 pi x', ['x'], [x])).toBeCloseTo(2 * Math.PI * x, 12);
    expect(val('sin pi', ['x'], [x])).toBeCloseTo(0, 12);
    expect(val('х·у', ['x', 'y'], [2, 3])).toBe(6);
  });
  it('ошибки ввода', () => {
    expect(compileExpr('z + 1', ['x']).ok).toBe(false);
    expect(compileExpr('sin(x', ['x']).ok).toBe(false);
    expect(compileExpr('y', ['x']).ok).toBe(false);
    expect(compileExpr('', ['x']).ok).toBe(false);
  });
  it('предпросмотр', () => {
    expect(previewTex('tg x', ['x'])).toContain('tg');
    expect(previewTex('sin(', ['x'])).toBeNull();
  });
});

describe('ответ-выражение', () => {
  const spec: ExprSpec = { kind: 'expr', label: "y'", vars: ['x'], value: '2*sin(x)*cos(x)', points: [[0.3], [1.1], [-0.8], [2.5]], prefix: "y' =", tex: '' };
  it('любая равносильная запись верна', () => {
    for (const s of ['sin(2x)', '2 sin x cos x', "y' = sin 2x", '2*sin(x)*cos(x)']) expect(checkAnswer(spec, [s]).status, s).toBe('correct');
  });
  it('неверное и нераспознанное', () => {
    expect(checkAnswer(spec, ['cos(2x)']).status).toBe('wrong');
    expect(checkAnswer(spec, ['sin(x)^2']).status).toBe('wrong');
    expect(checkAnswer(spec, ['sin(2x']).status).toBe('invalid');
    expect(checkAnswer(spec, ['']).status).toBe('empty');
  });
  it('типичная ошибка распознаётся', () => {
    const r = checkAnswer(spec, ['2 cos x'], [{ answer: 0, id: 'no-inner', title: '', explanation: '', value: '2*cos(x)' }]);
    expect(r.mistake?.id).toBe('no-inner');
  });
});
