/** Задачи-самопроверки из карточек теории (поле checklist): теорема Ферма в билете и в практике «Экзамен». */
import type { BankProblem } from '../lib/types';
import { THEORY } from './theory';

export const THEORY_PROBLEMS: BankProblem[] = THEORY.filter((c) => c.checklist).map((c) => ({
  id: `theory-${c.id}`,
  type: `theory-${c.id}`,
  kr: 'exam',
  topic: 'Теория',
  statement: c.task ?? c.question,
  answers: [{ kind: 'selfcheck', label: 'самопроверка', items: c.checklist!, tex: '\\text{сравните с эталоном}' }],
  hint: 'Напишите ответ на листе целиком, затем откройте решение и отметьте пункты, которые у вас есть.',
  steps: [c.answer],
  mistakes: [],
}));
