import type { Deck } from '../lib/leitner';
import type { WorkId } from '../lib/types';

export interface TypeStat {
  attempts: number;
  correct: number;
  /** Подряд верных в последних попытках (для «слабых мест»). */
  streak: number;
  lastAt: number;
}

export interface MockTask {
  slot: number;
  points: number;
  problemId: string;
  /** Показывать «связанную» формулировку (ФСР к системе из задачи 4). */
  linked: boolean;
}

export interface MockState {
  work: WorkId;
  startedAt: number;
  minutes: number;
  tasks: MockTask[];
  /** Ввод: id задачи → по каждому ответу массив строк. */
  inputs: Record<string, string[][]>;
  /** Самооценка для заданий «самопроверка». */
  selfMarks: Record<string, boolean>;
  finishedAt: number | null;
}

export interface MockResult {
  work: WorkId;
  finishedAt: number;
  score: number;
  total: number;
}

export interface Settings {
  /** Включать вариации в пробную КР. */
  variationsInMock: boolean;
  /** Практика: задачи на производную — ответ числом в точке x₀. */
  atPoint: boolean;
}

export interface AppState {
  version: 1;
  stats: Record<string, TypeStat>;
  /** Недавно показанные задачи по типам — чтобы не повторялись. */
  recent: Record<string, string[]>;
  /** Сколько раз срабатывала каждая типичная ошибка (id ошибки). */
  mistakes: Record<string, number>;
  theoryDeck: Deck;
  mock: MockState | null;
  mockHistory: MockResult[];
  learnDone: string[];
  settings: Settings;
}

export const STORAGE_KEY = 'math-trainer:v1';
export const RECENT_LIMIT = 60;

export function emptyState(): AppState {
  return {
    version: 1,
    stats: {},
    recent: {},
    mistakes: {},
    theoryDeck: {},
    mock: null,
    mockHistory: [],
    learnDone: [],
    settings: { variationsInMock: false, atPoint: false },
  };
}

const obj = <T,>(v: unknown, fallback: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : fallback);

/** Объединяет сохранённое состояние с пустым — на случай старых или повреждённых данных. */
export function restoreState(saved: unknown): AppState {
  const base = emptyState();
  if (!saved || typeof saved !== 'object' || (saved as AppState).version !== 1) return base;
  const s = saved as Partial<AppState>;
  return {
    version: 1,
    stats: obj(s.stats, base.stats),
    recent: obj(s.recent, base.recent),
    mistakes: obj(s.mistakes, base.mistakes),
    theoryDeck: obj(s.theoryDeck, base.theoryDeck),
    mock: s.mock && typeof s.mock === 'object' ? s.mock : null,
    mockHistory: Array.isArray(s.mockHistory) ? s.mockHistory : [],
    learnDone: Array.isArray(s.learnDone) ? s.learnDone.filter((x) => typeof x === 'string') : [],
    settings: { ...base.settings, ...obj(s.settings, {}) },
  };
}

export function recordAttempt(s: AppState, typeId: string, correct: boolean, mistakeId?: string, at = Date.now()): AppState {
  const prev = s.stats[typeId] ?? { attempts: 0, correct: 0, streak: 0, lastAt: 0 };
  return {
    ...s,
    stats: {
      ...s.stats,
      [typeId]: { attempts: prev.attempts + 1, correct: prev.correct + (correct ? 1 : 0), streak: correct ? prev.streak + 1 : 0, lastAt: at },
    },
    mistakes: mistakeId ? { ...s.mistakes, [mistakeId]: (s.mistakes[mistakeId] ?? 0) + 1 } : s.mistakes,
  };
}

export function rememberSeen(s: AppState, typeId: string, problemId: string): AppState {
  const list = (s.recent[typeId] ?? []).filter((x) => x !== problemId);
  return { ...s, recent: { ...s.recent, [typeId]: [...list, problemId].slice(-RECENT_LIMIT) } };
}
