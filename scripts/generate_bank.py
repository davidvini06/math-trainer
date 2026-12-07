#!/usr/bin/env python3
"""
Генератор банка задач: src/data/bank/<kr>.json и src/data/bank/types.json.

    .venv/bin/python scripts/generate_bank.py            # все работы
    .venv/bin/python scripts/generate_bank.py kr1        # одна работа
    .venv/bin/python scripts/generate_bank.py --count 20 # быстро, для отладки

Каждый вариант детерминирован (seed = тип + номер + попытка). Любое расхождение независимой проверки
(GenerationError) останавливает генерацию: задача без двойной проверки в банк не попадает.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from bank import kr1, kr2, kr3, kr4, kr5  # noqa: E402
from bank.common import rng_for  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "bank"
MODULES = {"kr1": kr1, "kr2": kr2, "kr3": kr3, "kr4": kr4, "kr5": kr5}
MAX_ATTEMPTS = 400


def generate_type(type_id: str, gen, count: int, meta: dict) -> list[dict]:
    items: list[dict] = []
    seen: set[str] = set()
    index = 0
    while len(items) < count:
        for attempt in range(MAX_ATTEMPTS):
            try:
                p = gen(rng_for(type_id, index, attempt))
            except getattr(sys.modules[gen.__module__], "Retry"):
                continue
            if p["statement"] in seen:
                continue
            break
        else:
            raise RuntimeError(f"{type_id}: не удалось сгенерировать вариант {index}")
        seen.add(p["statement"])
        items.append({"id": f"{type_id}-{len(items):03d}", "type": type_id, "kr": meta["kr"], "topic": meta["topic"], **p})
        index += 1
    return items


def generate_paired(ids: tuple[str, str], gen, count: int, types: dict) -> tuple[list[dict], list[dict]]:
    a_id, b_id = ids
    first: list[dict] = []
    second: list[dict] = []
    seen: set[str] = set()
    index = 0
    while len(first) < count:
        for attempt in range(MAX_ATTEMPTS):
            try:
                a, b = gen(rng_for(a_id, index, attempt))
            except getattr(sys.modules[gen.__module__], "Retry"):
                continue
            if a["statement"] in seen:
                continue
            break
        else:
            raise RuntimeError(f"{a_id}: не удалось сгенерировать вариант {index}")
        seen.add(a["statement"])
        k = len(first)
        first.append({"id": f"{a_id}-{k:03d}", "type": a_id, "kr": types[a_id]["kr"], "topic": types[a_id]["topic"], "pair": f"{b_id}-{k:03d}", **a})
        second.append({"id": f"{b_id}-{k:03d}", "type": b_id, "kr": types[b_id]["kr"], "topic": types[b_id]["topic"], "pair": f"{a_id}-{k:03d}", **b})
        index += 1
    return first, second


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("works", nargs="*", default=list(MODULES))
    ap.add_argument("--count", type=int, default=150)
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    types_path = OUT / "types.json"
    all_types = json.loads(types_path.read_text()) if types_path.exists() else {}
    for work in args.works:
        mod = MODULES[work]
        bank: list[dict] = []
        for type_id, gen in mod.GENERATORS.items():
            bank += generate_type(type_id, gen, args.count, mod.TYPES[type_id])
            print(f"  {type_id}: {args.count}")
        for ids, gen in getattr(mod, "PAIRED", {}).items():
            a, b = generate_paired(ids, gen, args.count, mod.TYPES)
            bank += a + b
            print(f"  {ids[0]} + {ids[1]}: {args.count}")
        missing = set(mod.TYPES) - {p["type"] for p in bank}
        if missing:
            raise RuntimeError(f"{work}: нет генератора для {missing}")
        (OUT / f"{work}.json").write_text(json.dumps(bank, ensure_ascii=False, separators=(",", ":")))
        all_types.update({k: {**v, "file": work} for k, v in mod.TYPES.items()})
        print(f"{work}: {len(bank)} задач → {OUT / (work + '.json')}")
    types_path.write_text(json.dumps(all_types, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
