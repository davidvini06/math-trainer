import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { TASK_TYPES } from '../src/data/taskTypes';
import { THEORY } from '../src/data/theory';
import { MISTAKE_NAMES } from '../src/data/mistakes';
import { CHAPTERS } from '../src/learn/chapters';

function expectTex(text: string, where: string) {
  for (const m of text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    const src = m[1] ?? m[2];
    expect(() => katex.renderToString(src, { throwOnError: true, displayMode: Boolean(m[1]) }), `${where}: ${src}`).not.toThrow();
  }
  expect((text.replace(/\$\$/g, '').match(/\$/g) ?? []).length % 2, `${where}: непарный $`).toBe(0);
}

describe('главы учебника', () => {
  it('id уникальны; все обязательные секции на месте', () => {
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
    for (const c of CHAPTERS) {
      expect(c.why.length, `${c.id}: зачем`).toBeGreaterThan(60);
      expect(c.essence.length, `${c.id}: суть`).toBeGreaterThan(60);
      expect(c.sims.length, `${c.id}: модели`).toBeGreaterThan(0);
      expect(c.theory.some((b) => b.type === 'formula' && b.tex.includes('\\boxed')) || c.theory.some((b) => b.type === 'text' && b.text.includes('\\boxed')), `${c.id}: главная формула в \\boxed`).toBe(true);
      expect(c.howto.length, `${c.id}: как решать`).toBeGreaterThanOrEqual(3);
      expect(c.fails.length, `${c.id}: факапы`).toBeGreaterThanOrEqual(2);
      expect(c.quiz.length, `${c.id}: мини-проверка`).toBeGreaterThanOrEqual(2);
      expect(c.quiz.length).toBeLessThanOrEqual(3);
      expect(c.cheat.know.length + c.cheat.derive.length, `${c.id}: шпаргалка`).toBeGreaterThan(1);
      expect(c.practice.length, `${c.id}: «решить такое»`).toBeGreaterThan(0);
    }
  });

  it('ссылки на типы задач и типичные ошибки существуют', () => {
    for (const c of CHAPTERS) {
      for (const t of c.practice) expect(TASK_TYPES[t], `${c.id} → ${t}`).toBeDefined();
      for (const f of c.fails) if (f.mistake) expect(MISTAKE_NAMES[f.mistake], `${c.id} → ${f.mistake}`).toBeDefined();
    }
  });

  it('мини-проверка: правильный вариант существует', () => {
    for (const c of CHAPTERS) for (const q of c.quiz) expect(q.correct).toBeLessThan(q.options.length);
  });

  it('KaTeX во всех текстах глав компилируется', () => {
    for (const c of CHAPTERS) {
      [c.why, c.essence, ...c.howto, ...c.cheat.know, ...c.cheat.derive].forEach((t) => expectTex(t, c.id));
      c.fails.forEach((f) => { expectTex(f.title, c.id); expectTex(f.text, c.id); });
      c.quiz.forEach((q) => [q.q, q.explain, ...q.options].forEach((t) => expectTex(t, c.id)));
      for (const b of c.theory) {
        if (b.type === 'formula') {
          expect(() => katex.renderToString(b.tex, { throwOnError: true, displayMode: true }), `${c.id}: ${b.tex}`).not.toThrow();
          if (b.caption) expectTex(b.caption, c.id);
        } else expectTex(b.text, c.id);
      }
    }
  });
});

describe('теория', () => {
  it('карточки: id уникальны, есть обязательные темы, KaTeX компилируется', () => {
    expect(new Set(THEORY.map((c) => c.id)).size).toBe(THEORY.length);
    for (const id of ['fermat', 'convexity-def', 'inflection', 'kronecker-capelli', 'general-structure', 'deriv-table', 'equivalents', 'remarkable-1', 'remarkable-2', 'dot', 'cross', 'triple']) {
      expect(THEORY.some((c) => c.id === id), id).toBe(true);
    }
    for (const c of THEORY) {
      expectTex(c.question, c.id);
      expectTex(c.answer, c.id);
      expect(['know', 'derive']).toContain(c.kind);
    }
  });
});
