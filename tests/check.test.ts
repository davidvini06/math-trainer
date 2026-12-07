import { describe, expect, it } from 'vitest';
import { checkAnswer, checkProblem, parseEquation, parseInfinity, parseIntervals, parseLinear, parseNumberList } from '../src/lib/check';
import { normalize, parseIndexList, parseMatrixText, parseNumber } from '../src/lib/parse';
import type { AnswerSpec, ChoiceSpec, FsrSpec, GeneralSpec, MatrixSpec, MinorSpec, Mistake, NumberSpec, PlaneSpec, VectorSpec } from '../src/lib/types';

const num = (value: string, exact = true, approx = Number(value)): NumberSpec => ({ kind: 'number', label: 'x', value, exact, approx, tex: value });

describe('разбор чисел', () => {
  it('нормализует ввод', () => {
    expect(normalize('−1,5')).toBe('-1.5');
    expect(normalize('√2')).toBe('sqrt(2)');
    expect(normalize('2√3')).toBe('2sqrt(3)');
    expect(normalize('√(25+12√3)')).toBe('sqrt(25+12sqrt(3))');
    expect(normalize('π/2')).toBe('pi/2');
    expect(normalize('c_1 + C2')).toBe('c1 + c2');
  });

  it('рациональные числа — точно', () => {
    const a = parseNumber('3/2');
    const b = parseNumber('1.5');
    expect(a.ok && b.ok && a.exact !== null && b.exact !== null && a.exact.equals(b.exact)).toBe(true);
    for (const s of ['0.75', '0,75', '3/4', '6/8', ' 3 / 4 ']) {
      const q = parseNumber(s);
      expect(q.ok && q.exact !== null && q.exact.valueOf() === 0.75, s).toBe(true);
    }
    expect(parseNumber('abc').ok).toBe(false);
    expect(parseNumber('').ok).toBe(false);
    expect(parseNumber('1/0').ok).toBe(false);
  });

  it('иррациональные — численно', () => {
    const p = parseNumber('sqrt(2)');
    expect(p.ok && p.exact === null && Math.abs(p.approx - Math.SQRT2) < 1e-12).toBe(true);
    const e = parseNumber('e^(1/2)');
    expect(e.ok && Math.abs(e.approx - Math.sqrt(Math.E)) < 1e-12).toBe(true);
  });

  it('списки номеров и вставка матрицы', () => {
    expect(parseIndexList('1, 2, 3')).toEqual([1, 2, 3]);
    expect(parseIndexList('1 3')).toEqual([1, 3]);
    expect(parseIndexList('13')).toEqual([1, 3]);
    expect(parseIndexList('1, a')).toBeNull();
    expect(parseMatrixText('1 2; 3 4')).toEqual([['1', '2'], ['3', '4']]);
    expect(parseMatrixText('1\t-2\n3/2\t4')).toEqual([['1', '-2'], ['3/2', '4']]);
    expect(parseMatrixText('[1 2; 3 4]')).toEqual([['1', '2'], ['3', '4']]);
    expect(parseMatrixText('1 2; 3')).toBeNull();
  });
});

describe('ответ-число', () => {
  it('принимает эквивалентные формы рационального', () => {
    const spec = num('3/2');
    for (const s of ['3/2', '1,5', '1.5', '6/4', '1 + 1/2', 'sqrt(9)/2']) expect(checkAnswer(spec, [s]).status, s).toBe('correct');
    for (const s of ['1.49', '-3/2', '2/3']) expect(checkAnswer(spec, [s]).status, s).toBe('wrong');
    expect(checkAnswer(spec, ['']).status).toBe('empty');
    expect(checkAnswer(spec, ['полтора']).status).toBe('invalid');
  });

  it('отрицательные: −1,5 и -3/2', () => {
    const spec = num('-3/2');
    expect(checkAnswer(spec, ['−1,5']).status).toBe('correct');
    expect(checkAnswer(spec, ['-3/2']).status).toBe('correct');
  });

  it('иррациональный ответ сравнивается с допуском 1e-6', () => {
    const v = Math.sqrt(25 + 12 * Math.sqrt(3));
    const spec = num('sqrt(25+12*sqrt(3))', false, v);
    for (const s of ['√(25+12√3)', 'sqrt(25 + 12sqrt(3))', String(v)]) expect(checkAnswer(spec, [s]).status, s).toBe('correct');
    expect(checkAnswer(spec, ['6.7']).status).toBe('wrong');
    const pi = num('pi', false, Math.PI);
    expect(checkAnswer(pi, ['π']).status).toBe('correct');
  });

  it('распознаёт типичную ошибку', () => {
    const m: Mistake = { answer: 0, id: 'dim-rank', title: 't', explanation: 'e', value: '3' };
    const r = checkAnswer(num('2'), ['3'], [m], 0);
    expect(r.status).toBe('wrong');
    expect(r.mistake?.id).toBe('dim-rank');
    expect(checkAnswer(num('2'), ['4'], [m], 0).mistake).toBeUndefined();
  });
});

describe('матрица и вектор', () => {
  const spec: MatrixSpec = { kind: 'matrix', label: 'X', rows: 2, cols: 2, value: [['1', '-1/2'], ['0', '3']], tex: '' };
  it('поячеечная проверка', () => {
    expect(checkAnswer(spec, ['1', '-0,5', '0', '3']).status).toBe('correct');
    const r = checkAnswer(spec, ['1', '0.5', '0', '3']);
    expect(r.status).toBe('wrong');
    expect(r.cells).toEqual([true, false, true, true]);
    expect(checkAnswer(spec, ['1', '', '0', '3']).status).toBe('empty');
    expect(checkAnswer(spec, ['1', 'x?', '0', '3']).status).toBe('invalid');
  });
  it('ошибка «не транспонировал» распознаётся', () => {
    const m: Mistake = { answer: 0, id: 'no-transpose', title: 't', explanation: 'e', value: [['1', '0'], ['-1/2', '3']] };
    expect(checkAnswer(spec, ['1', '0', '-1/2', '3'], [m]).mistake?.id).toBe('no-transpose');
  });
  it('вектор', () => {
    const v: VectorSpec = { kind: 'vector', label: 'x', names: ['x_1', 'x_2'], value: ['2', '-1'], tex: '' };
    expect(checkAnswer(v, ['2', '−1']).status).toBe('correct');
    expect(checkAnswer(v, ['-1', '2']).status).toBe('wrong');
  });
});

describe('выбор', () => {
  const spec: ChoiceSpec = { kind: 'choice', label: 's', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], value: 'b', tex: '' };
  it('сравнение id', () => {
    expect(checkAnswer(spec, ['b']).status).toBe('correct');
    expect(checkAnswer(spec, ['a']).status).toBe('wrong');
    expect(checkAnswer(spec, ['']).status).toBe('empty');
  });
});

describe('общее решение СЛАУ', () => {
  // x1 + x2 - x3 = 2 (n = 3, r = 1): X = (2,0,0) + c1(-1,1,0) + c2(1,0,1)
  const spec: GeneralSpec = { kind: 'general', label: 'X', n: 3, A: [['1', '1', '-1']], b: ['2'], rank: 1, tex: '', example: { x0: ['2', '0', '0'], vecs: [['-1', '1', '0'], ['1', '0', '1']] } };
  it('принимает любую верную параметризацию', () => {
    expect(checkAnswer(spec, ['2 - c1 + c2', 'c1', 'c2']).status).toBe('correct');
    // другие параметры и частное решение
    expect(checkAnswer(spec, ['c1', 'c2', 'c1 + c2 - 2']).status).toBe('correct');
    expect(checkAnswer(spec, ['1 - 2c1 + 3c2', '1 + 2c1 - c2', '2c2']).status).toBe('correct');
    expect(checkAnswer(spec, ['2 - c_1 + c_2', 'c_1', 'c_2']).status).toBe('correct');
  });
  it('отвергает неверные', () => {
    expect(checkAnswer(spec, ['3 - c1 + c2', 'c1', 'c2']).status).toBe('wrong');
    expect(checkAnswer(spec, ['2 - c1', 'c1', '0']).status).toBe('wrong'); // один параметр вместо двух
    expect(checkAnswer(spec, ['2 - 2c1', 'c1', 'c1 - c1 + 0']).status).toBe('wrong');
    expect(checkAnswer(spec, ['2 - c1 + c2', 'c1', 'c2 + c3 - c3']).status).toBe('correct'); // c3 сокращается
    expect(checkAnswer(spec, ['2 - c1 - c2', 'c1 + c2', '0']).status).toBe('wrong'); // зависимые направления: оба вдоль (-1,1,0)
  });
  it('нелинейное и неизвестные обозначения — invalid', () => {
    expect(checkAnswer(spec, ['2 - c1^2', 'c1^2', '0']).status).toBe('invalid');
    expect(checkAnswer(spec, ['2 - x3', 'x2', 'x3']).status).toBe('invalid');
    expect(parseLinear('1/2 c1 + 3').ok).toBe(true);
  });
});

describe('базисный минор', () => {
  const spec: MinorSpec = { kind: 'minor', label: 'M', matrix: [['1', '2', '3'], ['2', '4', '6'], ['1', '0', '1']], rank: 2, example: { rows: [1, 3], cols: [1, 2] }, tex: '' };
  it('любой ненулевой минор порядка r', () => {
    expect(checkAnswer(spec, ['1, 3', '1, 2']).status).toBe('correct');
    expect(checkAnswer(spec, ['2 3', '2 3']).status).toBe('correct');
    expect(checkAnswer(spec, ['1, 2', '1, 2']).status).toBe('wrong'); // det = 0
    expect(checkAnswer(spec, ['1, 2, 3', '1, 2, 3']).status).toBe('wrong'); // порядок ≠ рангу
    expect(checkAnswer(spec, ['1, 4', '1, 2']).status).toBe('invalid');
    expect(checkAnswer(spec, ['1, 1', '1, 2']).status).toBe('invalid');
  });
});

describe('ФСР', () => {
  const spec: FsrSpec = { kind: 'fsr', label: 'ФСР', n: 3, A: [['1', '1', '-1']], dim: 2, example: [['-1', '1', '0'], ['1', '0', '1']], tex: '' };
  it('любой базис пространства решений', () => {
    expect(checkAnswer(spec, ['-1', '1', '0', '1', '0', '1']).status).toBe('correct');
    expect(checkAnswer(spec, ['0', '1', '1', '1', '-1', '0']).status).toBe('correct');
    expect(checkAnswer(spec, ['-2', '2', '0', '3', '0', '3']).status).toBe('correct');
  });
  it('отвергает не решения, зависимые и неполные', () => {
    expect(checkAnswer(spec, ['1', '1', '0', '1', '0', '1']).status).toBe('wrong');
    expect(checkAnswer(spec, ['-1', '1', '0', '-2', '2', '0']).status).toBe('wrong');
    expect(checkAnswer(spec, ['-1', '1', '0']).status).toBe('wrong');
    expect(checkAnswer(spec, ['-1', '1', '0', '1', '0', '1', '0', '1', '1']).status).toBe('wrong');
  });
});

describe('уравнение плоскости и прямой', () => {
  const plane: PlaneSpec = { kind: 'plane', label: 'P', vars: ['x', 'y', 'z'], value: ['2', '-1', '3', '-5'], tex: '2x - y + 3z - 5 = 0' };
  const line: PlaneSpec = { kind: 'plane', label: 'l', vars: ['x', 'y'], value: ['2', '-1', '1'], tex: '2x - y + 1 = 0' };

  it('разбирает линейные уравнения в любой форме', () => {
    const p = parseEquation('2(x - 1) + 3z = y + 3', ['x', 'y', 'z']);
    expect(p.ok && p.coeffs.map(String).concat(String(p.constant))).toEqual(['2', '-1', '3', '-5']);
    expect(parseEquation('xy + z = 1', ['x', 'y', 'z']).ok).toBe(false);
    expect(parseEquation('x^2 + y = 0', ['x', 'y', 'z']).ok).toBe(false);
    expect(parseEquation('x = y = z', ['x', 'y', 'z']).ok).toBe(false);
    expect(parseEquation('5 = 0', ['x', 'y', 'z']).ok).toBe(false);
    expect(parseEquation('2x + t = 0', ['x', 'y', 'z']).ok).toBe(false);
  });

  it('принимает любое пропорциональное уравнение, отвергает другие', () => {
    for (const s of ['2x - y + 3z - 5 = 0', '2x-y+3z=5', '-4x + 2y - 6z + 10 = 0', '2(x - 1) - (y + 0) + 3(z - 1) = 0', 'x - y/2 + 1,5z - 2,5 = 0', '2х - у + 3z - 5']) {
      expect(checkAnswer(plane, [s]).status, s).toBe('correct');
    }
    const shifted = checkAnswer(plane, ['2x - y + 3z + 5 = 0']);
    expect(shifted.status).toBe('wrong');
    expect(shifted.message).toContain('нормальный вектор верный');
    expect(checkAnswer(plane, ['2x + y + 3z - 5 = 0']).status).toBe('wrong');
    expect(checkAnswer(plane, ['0 = 0']).status).toBe('invalid');
    expect(checkAnswer(plane, ['']).status).toBe('empty');
  });

  it('прямая на плоскости: y = 2x + 1', () => {
    for (const s of ['2x - y + 1 = 0', 'y = 2x + 1', '4x = 2y - 2']) expect(checkAnswer(line, [s]).status, s).toBe('correct');
    expect(checkAnswer(line, ['y = 2x - 1']).status).toBe('wrong');
  });

  it('ошибочный эталон-плоскость распознаётся с точностью до множителя', () => {
    const m: Mistake = { answer: 0, id: 'cross-j', title: 't', explanation: 'e', value: ['2', '1', '3', '-7'] };
    expect(checkAnswer(plane, ['-4x - 2y - 6z + 14 = 0'], [m]).mistake?.id).toBe('cross-j');
  });
});

describe('условные поля', () => {
  const choice: ChoiceSpec = { kind: 'choice', label: 'c', tex: '', value: 'parallel', options: [{ id: 'intersect', label: 'a' }, { id: 'parallel', label: 'b' }] };
  const na: AnswerSpec = { kind: 'number', label: 'sin', value: '0', approx: 0, exact: true, tex: '', showIf: { answer: 0, value: 'intersect' }, na: true };

  it('скрытое поле засчитывается, открытое неверным выбором — нет', () => {
    expect(checkProblem([choice, na], [['parallel'], ['']]).map((r) => r.status)).toEqual(['correct', 'correct']);
    expect(checkProblem([choice, na], [['intersect'], ['1/3']]).map((r) => r.status)).toEqual(['wrong', 'wrong']);
  });

  it('ошибочный эталон с корнем сравнивается численно', () => {
    const spec = num('2', true, 2);
    const m: Mistake = { answer: 0, id: 'no-sqrt', title: 't', explanation: 'e', value: 'sqrt(13)' };
    expect(checkAnswer(spec, ['√13'], [m]).mistake?.id).toBe('no-sqrt');
  });
});

describe('бесконечный предел', () => {
  const inf: NumberSpec = { kind: 'number', label: 'f', value: 'inf', approx: Infinity, exact: false, allowInf: true, tex: '+\\infty' };
  const minf: NumberSpec = { ...inf, value: '-inf', approx: -Infinity, tex: '-\\infty' };
  const four: NumberSpec = { kind: 'number', label: 'f', value: '4', approx: 4, exact: true, allowInf: true, tex: '4' };
  it('разбирает записи бесконечности', () => {
    for (const s of ['∞', '+∞', 'inf', 'Infinity', ' + inf ', 'бесконечность']) expect(parseInfinity(s), s).toBe(1);
    for (const s of ['-∞', '−∞', '-inf', '- infinity']) expect(parseInfinity(s), s).toBe(-1);
    for (const s of ['4', 'e', 'in', '']) expect(parseInfinity(s), s).toBeNull();
  });
  it('проверяет знак бесконечности', () => {
    expect(checkAnswer(inf, ['∞']).status).toBe('correct');
    expect(checkAnswer(inf, ['-inf']).status).toBe('wrong');
    expect(checkAnswer(minf, ['−∞']).status).toBe('correct');
    expect(checkAnswer(inf, ['1000']).status).toBe('wrong');
    expect(checkAnswer(inf, ['абв']).status).toBe('invalid');
  });
  it('конечный ответ с бесконечным вводом — неверно', () => {
    expect(checkAnswer(four, ['∞']).status).toBe('wrong');
    expect(checkAnswer(four, ['4']).status).toBe('correct');
  });
});

describe('множество точек, интервалы, самопроверка', () => {
  const set: AnswerSpec = { kind: 'set', label: 'точки', value: ['-sqrt(3)', '0', 'sqrt(3)'], tex: '' };
  const none: AnswerSpec = { kind: 'set', label: 'точки', value: [], tex: '' };
  it('список чисел: «;», «, » и десятичная запятая', () => {
    expect(parseNumberList('1; 2,5; -3')).toEqual({ ok: true, nums: [1, 2.5, -3] });
    expect(parseNumberList('1, 2')).toEqual({ ok: true, nums: [1, 2] });
    expect(parseNumberList('нет')).toEqual({ ok: true, nums: [] });
  });
  it('множество: порядок не важен, корни и «нет»', () => {
    expect(checkAnswer(set, ['sqrt(3); -sqrt(3); 0']).status).toBe('correct');
    expect(checkAnswer(set, ['0; 1.7320508']).status).toBe('wrong');
    expect(checkAnswer(none, ['нет']).status).toBe('correct');
    expect(checkAnswer(none, ['0']).status).toBe('wrong');
  });
  it('интервалы: ∪, U, бесконечности', () => {
    const iv = parseIntervals('(-inf; -3) U (-3; 0)');
    expect(iv.ok && iv.list.length).toBe(2);
    const spec: AnswerSpec = { kind: 'intervals', label: 'вниз', value: '(0; +inf)', probes: [-4, -3.001, -2.999, -1, -0.001, 0.001, 1], inside: [false, false, false, false, false, true, true], tex: '' };
    expect(checkAnswer(spec, ['(0; +∞)']).status).toBe('correct');
    expect(checkAnswer(spec, ['(-3; 0) ∪ (0; +inf)']).status).toBe('wrong');
  });
  it('самопроверка: всё отмечено — верно, частично — нет', () => {
    const sc: AnswerSpec = { kind: 'selfcheck', label: 'граф', items: ['a', 'b'], tex: '' };
    expect(checkAnswer(sc, ['1', '1']).status).toBe('correct');
    expect(checkAnswer(sc, ['1', '']).status).toBe('wrong');
    expect(checkAnswer(sc, ['', '']).status).toBe('empty');
  });
});
