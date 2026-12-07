/**
 * Типы задач и структура работ. Метаданные типов (КР, тема, название, вариация) генерирует scripts/generate_bank.py
 * в bank/types.json; здесь — то, что нужно только интерфейсу: глава учебника и структура пробных работ.
 */
import TYPES_JSON from './bank/types.json';
import type { WorkId } from '../lib/types';
import { THEORY } from './theory';

export interface TaskType {
  id: string;
  kr: WorkId;
  topic: string;
  title: string;
  /** Вариация: в примере варианта не встречается. */
  variation: boolean;
  /** Файл банка (kr1, kr2, …); 'theory' — задача-самопроверка из карточки теории. */
  file: string;
  theory?: boolean;
}

export const TASK_TYPES: Record<string, TaskType> = Object.fromEntries([
  ...Object.entries(TYPES_JSON as Record<string, Omit<TaskType, 'id'>>).map(([id, t]) => [id, { id, ...t }]),
  ...THEORY.filter((c) => c.checklist).map((c) => [`theory-${c.id}`, {
    id: `theory-${c.id}`, kr: 'exam' as const, topic: 'Теория', title: c.title ?? c.question, variation: false, file: 'theory', theory: true,
  }]),
]);

export function taskType(id: string): TaskType | undefined {
  return TASK_TYPES[id];
}

/** Глава «Учебника», где объясняется тип задачи. */
export const TYPE_CHAPTER: Record<string, string> = {
  'matrix-eq-AX': 'inverse',
  'matrix-eq-XB': 'inverse',
  'matrix-eq-AXB': 'inverse',
  'matrix-eq-AX-2': 'inverse',
  rank: 'rank',
  'rank-param': 'rank',
  'cramer-3': 'slae',
  gauss: 'slae',
  'gauss-unique': 'slae',
  'gauss-inconsistent': 'slae',
  fsr: 'fsr',
  'vec-length': 'dot',
  'tetra-volume': 'cross-triple',
  'tetra-height': 'cross-triple',
  'tetra-face-area': 'cross-triple',
  'sym-point-line': 'line2d',
  'dist-point-line': 'line2d',
  'line-plane': 'line-plane',
  'plane-perp-two': 'planes',
  'plane-three-points': 'planes',
  'plane-point-line': 'planes',
  'plane-two-points-perp': 'planes',
  'plane-parallel-vec-perp': 'planes',
  'proj-point-plane': 'line-plane',
  'lim-seq-roots': 'lim-seq',
  'lim-rational': 'lim-func',
  'lim-1inf': 'lim-e',
  'lim-1inf-a': 'lim-e',
  'little-o': 'little-o',
  continuity: 'continuity',
  'tangent-normal': 'deriv-def',
  'deriv-chain': 'deriv-rules',
  'deriv-quotient': 'deriv-rules',
  'deriv-log': 'deriv-log',
  'deriv-implicit': 'deriv-implicit',
  'deriv-param': 'deriv-implicit',
  'deriv-higher': 'deriv-higher',
  'func-study': 'func-study',
  convexity: 'convexity',
  'theory-fermat': 'extrema',
};

export interface WorkSlot {
  /** Номер задачи в работе. */
  n: number;
  points: number;
  /** Основные типы (как в примере варианта). */
  types: string[];
  /** Вариации — только при включённой настройке. */
  variations: string[];
  /** Задача ссылается на предыдущую (ФСР к системе из задачи 4). */
  linkedTo?: number;
}

export interface Work {
  id: WorkId;
  title: string;
  short: string;
  total: number;
  /** Длительность пробной работы по умолчанию, мин. */
  minutes: number;
  slots: WorkSlot[];
  note?: string;
}

export const WORKS: Work[] = [
  {
    id: 1,
    title: 'КР1. Матрицы и системы линейных уравнений',
    short: 'КР1',
    total: 15,
    minutes: 90,
    slots: [
      { n: 1, points: 3, types: ['matrix-eq-AX'], variations: ['matrix-eq-XB', 'matrix-eq-AXB'] },
      { n: 2, points: 3, types: ['rank'], variations: ['rank-param'] },
      { n: 3, points: 3, types: ['cramer-3'], variations: [] },
      { n: 4, points: 3, types: ['gauss'], variations: ['gauss-unique', 'gauss-inconsistent'] },
      { n: 5, points: 3, types: ['fsr'], variations: [], linkedTo: 4 },
    ],
  },
  {
    id: 2,
    title: 'КР2. Векторы, прямая и плоскость',
    short: 'КР2',
    total: 15,
    minutes: 90,
    note: 'В примере варианта баллы не указаны; по календарному плану КР2 — 15 баллов, считаем по 3 за задачу.',
    slots: [
      { n: 1, points: 3, types: ['vec-length'], variations: [] },
      { n: 2, points: 3, types: ['tetra-volume'], variations: ['tetra-height', 'tetra-face-area'] },
      { n: 3, points: 3, types: ['sym-point-line'], variations: ['dist-point-line'] },
      { n: 4, points: 3, types: ['line-plane'], variations: [] },
      { n: 5, points: 3, types: ['plane-perp-two'], variations: ['plane-three-points', 'plane-point-line', 'plane-two-points-perp', 'plane-parallel-vec-perp'] },
    ],
  },
  {
    id: 3,
    title: 'КР3. Пределы и непрерывность',
    short: 'КР3',
    total: 10,
    minutes: 80,
    slots: [
      { n: 1, points: 2, types: ['lim-seq-roots'], variations: [] },
      { n: 2, points: 2, types: ['lim-rational'], variations: [] },
      { n: 3, points: 2, types: ['lim-1inf'], variations: [] },
      { n: 4, points: 2, types: ['little-o'], variations: [] },
      { n: 5, points: 2, types: ['continuity'], variations: [] },
    ],
  },
  {
    id: 4,
    title: 'КР4. Вычисление производных',
    short: 'КР4',
    total: 10,
    minutes: 80,
    note: 'Ещё 5 баллов к этому мероприятию дают за исследование функции в КР5.',
    slots: [
      { n: 1, points: 2, types: ['deriv-chain'], variations: ['deriv-higher'] },
      { n: 2, points: 2, types: ['deriv-quotient'], variations: [] },
      { n: 3, points: 2, types: ['deriv-log'], variations: [] },
      { n: 4, points: 2, types: ['deriv-implicit'], variations: ['deriv-param'] },
      { n: 5, points: 2, types: ['tangent-normal'], variations: [] },
    ],
  },
  {
    id: 5,
    title: 'КР5. Исследование функции и построение графика',
    short: 'КР5',
    total: 10,
    minutes: 90,
    note: '5 баллов за исследование с помощью производных идут в КР4, 5 — за геометрически точный график (оценка за КР5). Здесь баллы — доля верных пунктов.',
    slots: [{ n: 1, points: 10, types: ['func-study'], variations: [] }],
  },
  {
    id: 'exam',
    title: 'Экзамен. Билет',
    short: 'Экзамен',
    total: 40,
    minutes: 120,
    note: 'Структура — как в билете № 0: 6 + 7 + 7 + 7 + 7 + 6 баллов. Время в билете не указано, по умолчанию 120 минут. Теорию (задачи 5 и 6) оцените сами по пунктам.',
    slots: [
      { n: 1, points: 6, types: ['deriv-chain'], variations: [] },
      { n: 2, points: 7, types: ['matrix-eq-AX-2'], variations: [] },
      { n: 3, points: 7, types: ['proj-point-plane'], variations: [] },
      { n: 4, points: 7, types: ['lim-1inf-a'], variations: [] },
      { n: 5, points: 7, types: ['convexity'], variations: [] },
      { n: 6, points: 6, types: ['theory-fermat'], variations: [] },
    ],
  },
];

export function workById(id: WorkId): Work | undefined {
  return WORKS.find((w) => w.id === id);
}

export const WORK_LABELS: Record<string, string> = { 1: 'КР1', 2: 'КР2', 3: 'КР3', 4: 'КР4', 5: 'КР5', exam: 'Экзамен' };

/** Типы для практики по работе: сначала основные, потом вариации. */
export function typesOfWork(kr: WorkId): TaskType[] {
  const list = Object.values(TASK_TYPES).filter((t) => t.kr === kr);
  return [...list.filter((t) => !t.variation), ...list.filter((t) => t.variation)];
}
