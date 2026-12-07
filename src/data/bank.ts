/** Загрузка банка задач: сжатый JSON распаковывается при первом обращении и кэшируется. */
import { useEffect, useState } from 'react';
import type { BankProblem } from '../lib/types';
import { TASK_TYPES } from './taskTypes';
import { THEORY_PROBLEMS } from './theoryProblems';

const LOADERS: Record<string, () => Promise<{ default: string }>> = {
  kr1: () => import('virtual:bank/kr1'),
  kr2: () => import('virtual:bank/kr2'),
  kr3: () => import('virtual:bank/kr3'),
  kr4: () => import('virtual:bank/kr4'),
  kr5: () => import('virtual:bank/kr5'),
};

const cache = new Map<string, Promise<BankProblem[]>>();

async function gunzipBase64(b64: string): Promise<string> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

export function loadBankFile(file: string): Promise<BankProblem[]> {
  let p = cache.get(file);
  if (!p) {
    const loader = LOADERS[file];
    if (!loader) return Promise.resolve([]);
    p = loader().then((m) => gunzipBase64(m.default)).then((text) => JSON.parse(text) as BankProblem[]);
    cache.set(file, p);
  }
  return p;
}

export interface Bank {
  byType: Map<string, BankProblem[]>;
  byId: Map<string, BankProblem>;
}

export function indexBank(problems: BankProblem[]): Bank {
  const byType = new Map<string, BankProblem[]>();
  const byId = new Map<string, BankProblem>();
  for (const p of problems) {
    byId.set(p.id, p);
    const list = byType.get(p.type) ?? [];
    list.push(p);
    byType.set(p.type, list);
  }
  return { byType, byId };
}

export async function loadAllBanks(): Promise<Bank> {
  const files = Object.keys(LOADERS);
  const parts = await Promise.all(files.map(loadBankFile));
  return indexBank([...parts.flat(), ...THEORY_PROBLEMS]);
}

let bankPromise: Promise<Bank> | null = null;

/** Весь банк (все работы). null — ещё грузится. */
export function useBank(): Bank | null {
  const [bank, setBank] = useState<Bank | null>(null);
  useEffect(() => {
    let alive = true;
    bankPromise ??= loadAllBanks();
    bankPromise.then((b) => alive && setBank(b));
    return () => { alive = false; };
  }, []);
  return bank;
}

export function typeHasBank(typeId: string): boolean {
  const t = TASK_TYPES[typeId];
  return Boolean(t && (t.theory || LOADERS[t.file]));
}
