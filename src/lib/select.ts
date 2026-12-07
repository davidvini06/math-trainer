/** Выбор задач: без недавних повторов, слабые места — чаще; сборка варианта пробной работы. */
import type { Bank } from '../data/bank';
import type { Work } from '../data/taskTypes';
import type { MockTask, TypeStat } from '../state/appState';
import type { Rng } from './random';
import type { BankProblem } from './types';

/** Случайная задача из пула, кроме недавно показанных (если есть из чего выбрать). */
export function pickProblem(pool: BankProblem[], recent: string[], rng: Rng): BankProblem | undefined {
  if (pool.length === 0) return undefined;
  const avoid = new Set(recent.slice(-Math.max(0, pool.length - 1)));
  const fresh = pool.filter((p) => !avoid.has(p.id));
  return rng.pick(fresh.length ? fresh : pool);
}

/** Вес типа: не решённые ни разу и с ошибками выпадают чаще, уверенно решаемые — реже. */
export function weaknessWeight(stat: TypeStat | undefined): number {
  if (!stat || stat.attempts === 0) return 3;
  const errorRate = 1 - stat.correct / stat.attempts;
  const confident = stat.streak >= 3 ? 0.5 : 1;
  return (1 + 4 * errorRate + (stat.streak === 0 ? 1 : 0)) * confident;
}

export function pickWeighted<T>(items: T[], weight: (t: T) => number, rng: Rng): T | undefined {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  if (items.length === 0 || total <= 0) return items[0];
  let r = rng.next() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/** Вариант пробной работы по структуре настоящей. */
export function makeMock(work: Work, bank: Bank, withVariations: boolean, rng: Rng, recent: Record<string, string[]> = {}): MockTask[] {
  const tasks: MockTask[] = [];
  for (const slot of work.slots) {
    if (slot.linkedTo) {
      const base = tasks.find((t) => t.slot === slot.linkedTo);
      const baseProblem = base && bank.byId.get(base.problemId);
      const paired = baseProblem?.pair ? bank.byId.get(baseProblem.pair) : undefined;
      if (paired && slot.types.includes(paired.type)) {
        tasks.push({ slot: slot.n, points: slot.points, problemId: paired.id, linked: true });
        continue;
      }
    }
    const types = (withVariations ? [...slot.types, ...slot.variations] : slot.types).filter((t) => (bank.byType.get(t) ?? []).length > 0);
    const type = rng.pick(types);
    const p = pickProblem(bank.byType.get(type) ?? [], recent[type] ?? [], rng);
    if (p) tasks.push({ slot: slot.n, points: slot.points, problemId: p.id, linked: false });
  }
  return tasks;
}
