/**
 * Консистентность банка задач: количество, схема, эталонный ответ проходит проверку,
 * «ошибочные эталоны» проверку не проходят и распознаются, ответ совпадает с ответом в шагах решения, KaTeX компилируется.
 */
import katex from 'katex';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { indexBank } from '../src/data/bank';
import { TASK_TYPES, TYPE_CHAPTER, WORKS } from '../src/data/taskTypes';
import { MISTAKE_NAMES } from '../src/data/mistakes';
import { THEORY_PROBLEMS } from '../src/data/theoryProblems';
import { CHAPTERS } from '../src/learn/chapters';
import { checkAnswer, checkProblem, initialValues, referenceValues } from '../src/lib/check';
import { Rng } from '../src/lib/random';
import { makeMock } from '../src/lib/select';
import type { AnswerSpec, BankProblem } from '../src/lib/types';

const FILES = [...new Set(Object.values(TASK_TYPES).filter((t) => !t.theory).map((t) => t.file))];
const all: BankProblem[] = [
  ...FILES.flatMap((f) => JSON.parse(readFileSync(new URL(`../src/data/bank/${f}.json`, import.meta.url), 'utf8')) as BankProblem[]),
  ...THEORY_PROBLEMS,
];
const bank = indexBank(all);

function expectTex(text: string, where: string) {
  for (const m of text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    const src = m[1] ?? m[2];
    expect(() => katex.renderToString(src, { throwOnError: true, displayMode: Boolean(m[1]) }), `${where}: ${src}`).not.toThrow();
  }
  expect((text.replace(/\$\$/g, '').match(/\$/g) ?? []).length % 2, `${where}: непарный $`).toBe(0);
}

/** Неверный ответ того же вида: эталон с изменённой первой ячейкой. */
function corrupt(spec: AnswerSpec, values: string[]): string[] {
  if (spec.kind === 'choice') return [spec.options.find((o) => o.id !== spec.value)!.id];
  if (spec.kind === 'minor') return ['1', '1'];
  if (spec.kind === 'plane') return [`${values[0]} + 1`];
  const next = [...values];
  next[0] = `(${next[0]}) + 1`;
  return next;
}

describe('банк задач', () => {
  it('каждый тип: не меньше 150 вариантов, id уникальны, условия не повторяются', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    for (const t of Object.values(TASK_TYPES)) {
      const list = bank.byType.get(t.id) ?? [];
      expect(list.length, t.id).toBeGreaterThanOrEqual(t.theory ? 1 : 150);
      expect(new Set(list.map((p) => p.statement)).size, `${t.id}: повтор условий`).toBe(list.length);
      for (const p of list) {
        expect(p.kr).toBe(t.kr);
        expect(p.topic).toBe(t.topic);
      }
    }
  });

  it('у каждого типа есть глава учебника, а глава — существует', () => {
    for (const t of Object.keys(TASK_TYPES)) {
      expect(TYPE_CHAPTER[t], t).toBeDefined();
      expect(CHAPTERS.some((c) => c.id === TYPE_CHAPTER[t]), t).toBe(true);
    }
  });

  it('эталонный ответ проходит проверку, искажённый — нет', () => {
    for (const p of all) {
      p.answers.forEach((spec, i) => {
        if (spec.na) return;
        const ref = referenceValues(spec);
        expect(checkAnswer(spec, ref, p.mistakes, i).status, `${p.id} ответ ${i}`).toBe('correct');
        expect(checkAnswer(spec, corrupt(spec, ref), p.mistakes, i).status, `${p.id} ответ ${i} (искажённый)`).not.toBe('correct');
      });
    }
  });

  it('«ошибочные эталоны» не принимаются и распознаются как своя ошибка', () => {
    let count = 0;
    for (const p of all) {
      for (const m of p.mistakes) {
        const spec = p.answers[m.answer];
        const values = spec.kind === 'plane' || spec.kind === 'set' ? referenceValues({ ...spec, value: m.value as string[] })
          : Array.isArray(m.value) ? (m.value as (string | string[])[]).flat() : [m.value];
        const r = checkAnswer(spec, values, p.mistakes, m.answer);
        expect(r.status, `${p.id}: ${m.id}`).toBe('wrong');
        expect(r.mistake?.id, `${p.id}: ${m.id}`).toBe(m.id);
        expect(MISTAKE_NAMES[m.id], `нет названия для ошибки ${m.id}`).toBeDefined();
        count++;
      }
    }
    expect(count).toBeGreaterThan(500);
  });

  it('ответ в шагах решения совпадает с ответом в проверке', () => {
    for (const p of all) {
      const steps = p.steps.join('\n');
      for (const spec of p.answers) {
        if (spec.na) continue;
        if (spec.kind === 'matrix' || spec.kind === 'general' || spec.kind === 'plane' || spec.kind === 'expr' || spec.kind === 'set' || spec.kind === 'intervals') expect(steps, `${p.id}: ${spec.label}`).toContain(spec.tex);
        if (spec.kind === 'number') expect(steps, `${p.id}: ${spec.label}`).toMatch(new RegExp(`= ${spec.tex.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&')}(?![0-9])`));
        if (spec.kind === 'vector') spec.value.forEach((v) => expect(steps, `${p.id}: ${spec.label}`).toContain(`= ${v}`));
        if (spec.kind === 'fsr') spec.example.forEach((v) => expect(steps, p.id).toContain(`\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`));
        if (spec.kind === 'minor') expect(steps, p.id).toContain(`строки ${spec.example.rows.join(', ')}; столбцы ${spec.example.cols.join(', ')}`);
      }
    }
  });

  it('LaTeX условий, подсказок, шагов и ответов компилируется', () => {
    for (const p of all) {
      expectTex(p.statement, `${p.id}: условие`);
      if (p.statementLinked) expectTex(p.statementLinked, `${p.id}: связанное условие`);
      expectTex(p.hint, `${p.id}: подсказка`);
      p.steps.forEach((s, i) => expectTex(s, `${p.id}: шаг ${i + 1}`));
      p.answers.forEach((a) => expect(() => katex.renderToString(a.tex, { throwOnError: true }), `${p.id}: ответ`).not.toThrow());
      p.mistakes.forEach((m) => expectTex(m.explanation, `${p.id}: ${m.id}`));
    }
  });

  it('условные поля: эталон целиком верен; поле без ответа открывается только неверным выбором', () => {
    let conditional = 0;
    for (const p of all) {
      const ref = p.answers.map((a) => (a.na ? initialValues(a) : referenceValues(a)));
      expect(checkProblem(p.answers, ref, p.mistakes).every((r) => r.status === 'correct'), p.id).toBe(true);
      for (const spec of p.answers) {
        if (!spec.showIf) continue;
        conditional++;
        const choice = p.answers[spec.showIf.answer];
        expect(choice.kind, p.id).toBe('choice');
        if (spec.na) expect(choice.kind === 'choice' && choice.value !== spec.showIf.value, `${p.id}: na при верном выборе`).toBe(true);
        else expect(choice.kind === 'choice' && choice.value === spec.showIf.value, `${p.id}: ответ скрыт при верном выборе`).toBe(true);
      }
      // в вариантах без пересечения выбор «пересекает» открывает поля и даёт неверный ответ
      const choiceIdx = p.answers.findIndex((a) => a.kind === 'choice');
      if (p.answers.some((a) => a.na) && choiceIdx >= 0) {
        const wrong = ref.map((v, i) => (i === choiceIdx ? [p.answers.find((a) => a.showIf)!.showIf!.value] : v));
        expect(checkProblem(p.answers, wrong, p.mistakes).some((r) => r.status === 'wrong'), p.id).toBe(true);
      }
    }
    expect(conditional).toBeGreaterThan(0);
  });

  it('у варианта с выбором число полей не зависит от ответа', () => {
    for (const t of Object.keys(TASK_TYPES)) {
      const sizes = new Set((bank.byType.get(t) ?? []).map((p) => p.answers.map((a) => a.kind).join(',')));
      if ((bank.byType.get(t) ?? []).some((p) => p.answers.some((a) => a.showIf))) expect(sizes.size, t).toBe(1);
    }
  });

  it('пары Гаусс ↔ ФСР ссылаются друг на друга и имеют одну матрицу', () => {
    for (const p of bank.byType.get('gauss') ?? []) {
      const f = bank.byId.get(p.pair!)!;
      expect(f.type).toBe('fsr');
      expect(f.pair).toBe(p.id);
      const ga = p.answers.find((a) => a.kind === 'general')!;
      const fa = f.answers.find((a) => a.kind === 'fsr')!;
      expect(ga.kind === 'general' && fa.kind === 'fsr' && JSON.stringify(ga.A) === JSON.stringify(fa.A)).toBe(true);
    }
  });
});

describe('пробная КР', () => {
  it('вариант повторяет структуру работы; без вариаций — только основные типы; ФСР — к системе задачи 4', () => {
    for (const work of WORKS) {
      for (let seed = 1; seed <= 30; seed++) {
        const tasks = makeMock(work, bank, false, new Rng(seed));
        expect(tasks.map((t) => t.slot)).toEqual(work.slots.map((s) => s.n));
        expect(tasks.reduce((s, t) => s + t.points, 0)).toBe(work.total);
        tasks.forEach((t, i) => expect(work.slots[i].types).toContain(bank.byId.get(t.problemId)!.type));
        for (const slot of work.slots.filter((s) => s.linkedTo)) {
          const linked = tasks.find((t) => t.slot === slot.n)!;
          const base = tasks.find((t) => t.slot === slot.linkedTo)!;
          expect(linked.linked).toBe(true);
          expect(bank.byId.get(base.problemId)!.pair).toBe(linked.problemId);
        }
      }
    }
  });

  it('с вариациями встречаются и вариации', () => {
    const types = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) makeMock(WORKS[0], bank, true, new Rng(seed)).forEach((t) => types.add(bank.byId.get(t.problemId)!.type));
    expect([...types].some((t) => TASK_TYPES[t].variation)).toBe(true);
  });
});
