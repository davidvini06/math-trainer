/** Режим «значение в точке x₀»: для всех подходящих задач банка эталон-число принимается, неверное — нет, выражение от x — не число. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atPointEligible, atPointProblem } from '../src/lib/atPoint';
import { compileExpr } from '../src/lib/expr';
import { checkAnswer, checkProblem, referenceValues } from '../src/lib/check';
import type { BankProblem } from '../src/lib/types';

const kr4: BankProblem[] = JSON.parse(readFileSync(new URL('../src/data/bank/kr4.json', import.meta.url), 'utf8'));

describe('значение в точке x₀', () => {
  const eligible = kr4.filter(atPointEligible);
  it('подходят производные от одной переменной, но не касательная и не неявная функция', () => {
    const types = new Set(eligible.map((p) => p.type));
    expect([...types].sort()).toEqual(['deriv-chain', 'deriv-higher', 'deriv-log', 'deriv-param', 'deriv-quotient']);
  });
  it('точка находится почти всегда; эталон принимается, сдвинутый — нет; выражение от x отвергается', () => {
    let converted = 0;
    for (const p of eligible) {
      const q = atPointProblem(p);
      if (!q) continue;
      converted++;
      const spec = q.answers[0];
      const ref = referenceValues(spec);
      expect(Number.isFinite(Number(ref[0])), p.id).toBe(true);
      expect(checkAnswer(spec, ref).status, p.id).toBe('correct');
      expect(checkAnswer(spec, [`${ref[0]} + 0.01`]).status, p.id).toBe('wrong');
      expect(checkAnswer(spec, [p.answers[0].kind === 'expr' ? p.answers[0].value : '']).status, p.id).toBe('invalid');
      for (const m of q.mistakes) {
        const c = compileExpr(String(m.value), spec.kind === 'expr' ? spec.vars : []);
        const r = checkProblem(q.answers, [[String(c.ok && spec.kind === 'expr' ? c.at(spec.at!) : '')]], q.mistakes);
        expect(r[0].mistake?.id, `${p.id} ${m.id}`).toBe(m.id);
        expect(r[0].status, `${p.id} ${m.id}`).toBe('wrong');
      }
    }
    expect(converted / eligible.length).toBeGreaterThan(0.97);
  });
});
