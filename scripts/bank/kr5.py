"""КР5: полное исследование дробно-рациональной функции (+ экзамен, задача 5: выпуклость и точки перегиба).

Общий анализ analyze(): область определения, чётность, асимптоты, критические точки и знаки y′, кандидаты в перегибы
и знаки y″. Знаки считаются численно в серединах промежутков, а каждая найденная точка дополнительно проверяется:
экстремум — по смене знака y′ (и разнице значений рядом), перегиб — по смене знака y″, асимптота — пределом sympy
и численно на больших x.
"""
from __future__ import annotations

import random

import sympy as sp

from .common import check, mistake

TYPES = {
    "func-study": {"kr": 5, "topic": "Исследование функции", "title": "Полное исследование функции", "variation": False},
    "convexity": {"kr": "exam", "topic": "Исследование функции", "title": "Выпуклость и точки перегиба (экзамен)", "variation": False},
}

X = sp.Symbol("x", real=True)


class Retry(Exception):
    """Вариант некрасивый — пробуем следующий seed."""


def rint(rng: random.Random, lo: int, hi: int, nonzero: bool = False) -> int:
    while True:
        v = rng.randint(lo, hi)
        if v != 0 or not nonzero:
            return v


def ffl(e) -> float:
    """Как fl, но ±∞ → ±inf."""
    return float("inf") if e == sp.oo else float("-inf") if e == -sp.oo else fl(e)


def lt(e) -> str:
    return sp.latex(e)


def ftex(f) -> str:
    """Дробь как в билете: числитель раскрыт, знаменатель разложен на множители."""
    num, den = sp.fraction(sp.cancel(f))
    if den == 1:
        return lt(sp.expand(num))
    fac = sp.factor(den)
    # (x + 3)² — разложенным; x² − 4 — как есть
    has_power = fac.is_Pow or (fac.is_Mul and any(arg.is_Pow for arg in fac.args))
    return f"\\frac{{{lt(sp.expand(num))}}}{{{lt(fac if has_power else sp.expand(den))}}}"


def mj(e) -> str:
    return sp.sstr(e).replace("**", "^")


def fl(e) -> float:
    return float(sp.N(e, 20))


def nice(r) -> bool:
    """Точка «красивая»: вещественная, записывается коротко (целое, дробь или корень)."""
    return bool(r.is_real) and not r.has(sp.CRootOf) and sp.count_ops(r) <= 6


def real_roots(poly) -> list:
    poly = sp.Poly(sp.expand(poly), X)
    if poly.degree() <= 0:
        return []
    roots = sp.roots(poly, X)
    if sum(roots.values()) != poly.degree():
        # sympy не нашёл все корни в радикалах — проверим, что оставшиеся комплексные
        reals = sp.real_roots(poly)
        if any(not any(sp.simplify(r - q) == 0 for q in roots) for r in reals):
            raise Retry()
    out = sorted({sp.nsimplify(sp.radsimp(r)) for r in roots if r.is_real}, key=fl)
    if not all(nice(r) for r in out):
        raise Retry()
    return out


def sign_at(e, x: float) -> int:
    v = float(e.subs(X, sp.Float(x, 30)).evalf(30))
    return 0 if abs(v) < 1e-12 else (1 if v > 0 else -1)


def mids(points: list[float]) -> list[float]:
    """Пробные точки: левее всех, между соседними, правее всех."""
    if not points:
        return [0.0]
    out = [points[0] - 1]
    out += [(a + b) / 2 for a, b in zip(points, points[1:])]
    out.append(points[-1] + 1)
    return out


def analyze(f) -> dict:
    f = sp.cancel(sp.together(f))
    num, den = sp.fraction(f)
    excl = real_roots(den)
    d1 = sp.cancel(sp.diff(f, X))
    d2 = sp.cancel(sp.diff(f, X, 2))
    n1, _ = sp.fraction(sp.together(d1))
    n2, _ = sp.fraction(sp.together(d2))
    crit = [r for r in real_roots(n1) if all(sp.simplify(r - e) != 0 for e in excl)]
    cand = [r for r in real_roots(n2) if all(sp.simplify(r - e) != 0 for e in excl)]
    if len(crit) + len(cand) + len(excl) > 7:
        raise Retry()

    # экстремумы: смена знака y′
    bp1 = sorted({fl(r) for r in crit + excl})
    maxima, minima = [], []
    for c in crit:
        cf = fl(c)
        i = bp1.index(cf)
        left = (bp1[i - 1] + cf) / 2 if i > 0 else cf - 1
        right = (bp1[i + 1] + cf) / 2 if i + 1 < len(bp1) else cf + 1
        sl, sr = sign_at(d1, left), sign_at(d1, right)
        if sl > 0 > sr:
            maxima.append(c)
        elif sl < 0 < sr:
            minima.append(c)
        # независимо: значение в точке больше (меньше) соседних
        fc = fl(f.subs(X, c))
        eps = 1e-4
        fa, fb = fl(f.subs(X, cf - eps)), fl(f.subs(X, cf + eps))
        if c in maxima:
            check(fc > fa and fc > fb, "максимум не подтверждён значениями")
        if c in minima:
            check(fc < fa and fc < fb, "минимум не подтверждён значениями")

    # выпуклость: знаки y″ на промежутках между перегибами-кандидатами и точками разрыва
    bp2 = sorted({fl(r) for r in cand + excl})
    probe = mids(bp2)
    signs = [sign_at(d2, x) for x in probe]
    if any(s == 0 for s in signs):  # вырожденный вариант (например, после сокращения осталась линейная функция)
        raise Retry()
    inflections = []
    for r in cand:
        i = bp2.index(fl(r))
        if signs[i] != signs[i + 1]:
            inflections.append(r)
    # интервалы выпуклости: концы — точки из bp2; соседние интервалы с одним знаком сливаем, если между ними нет разрыва
    ends = [-sp.oo] + sorted(cand + excl, key=fl) + [sp.oo]
    excl_f = {fl(e) for e in excl}
    pieces = []  # (a, b, sign)
    for k, s in enumerate(signs):
        a, b = ends[k], ends[k + 1]
        # через ноль y'' без смены знака выпуклость продолжается; через точку разрыва — нет
        if pieces and pieces[-1][2] == s and fl(a) not in excl_f:
            pieces[-1] = (pieces[-1][0], b, s)
        else:
            pieces.append((a, b, s))
    down = [(a, b) for a, b, s in pieces if s > 0]
    up = [(a, b) for a, b, s in pieces if s < 0]

    # асимптота y = kx + b при x → ±∞
    k = sp.limit(f / X, X, sp.oo)
    b = sp.limit(f - k * X, X, sp.oo) if k.is_finite else sp.oo
    check(k == sp.limit(f / X, X, -sp.oo), "асимптоты при +∞ и −∞ различаются")
    oblique = (k, b) if k.is_finite and b.is_finite else None
    if oblique:
        big = 10**6
        check(abs(fl((f - (k * X + b)).subs(X, big))) < 1e-3, "асимптота не подтверждена численно")
    # вертикальные асимптоты: предел бесконечен
    for e in excl:
        check(abs(fl(f.subs(X, e + sp.Rational(1, 10**8)))) > 10**3, "вертикальная асимптота не подтверждена")

    fm = f.subs(X, -X)
    parity = "even" if sp.simplify(fm - f) == 0 else "odd" if sp.simplify(fm + f) == 0 else "none"
    table = ", ".join(f"на $\\left({end_tex(ends[k])};\\ {end_tex(ends[k + 1])}\\right)$: $y'' {'>' if sg > 0 else '<'} 0$" for k, sg in enumerate(signs))
    return {"table": table, "f": f, "d1": d1, "d2": d2, "excl": excl, "crit": crit, "cand": cand, "maxima": maxima, "minima": minima,
            "inflections": inflections, "down": down, "up": up, "oblique": oblique, "parity": parity}


# ───────────── форматирование ответов ─────────────

def set_tex(vals, prefix: str = "x = ") -> str:
    return ",\\ ".join(f"{prefix}{lt(v)}" for v in vals) if vals else "\\text{нет}"


def set_spec(label: str, vals, prefix: str = "x = ") -> dict:
    return {"kind": "set", "label": label, "value": [mj(v) for v in vals], "tex": set_tex(vals, prefix)}


def end_str(v) -> str:
    return "+inf" if v == sp.oo else "-inf" if v == -sp.oo else mj(v)


def end_tex(v) -> str:
    return "+\\infty" if v == sp.oo else "-\\infty" if v == -sp.oo else lt(v)


def intervals_value(lst) -> str:
    return " U ".join(f"({end_str(a)}; {end_str(b)})" for a, b in lst) if lst else "нет"


def intervals_tex(lst) -> str:
    return "\\cup".join(f"\\left({end_tex(a)};\\ {end_tex(b)}\\right)" for a, b in lst) if lst else "\\text{нет}"


def intervals_spec(label: str, lst, a: dict) -> dict:
    bps = sorted({fl(r) for r in a["cand"] + a["excl"]})
    probes = mids(bps) + [p + d for p in bps for d in (-1e-3, 1e-3)]
    probes = sorted(probes)
    inside = [any(ffl(lo) < x < ffl(hi) for lo, hi in lst) for x in probes]
    return {"kind": "intervals", "label": label, "value": intervals_value(lst), "probes": probes, "inside": inside, "tex": intervals_tex(lst)}


PARITY_CHOICE = [
    {"id": "even", "label": "чётная"},
    {"id": "odd", "label": "нечётная"},
    {"id": "none", "label": "общего вида (ни чётная, ни нечётная)"},
]
PARITY_TEX = {"even": "\\text{чётная}", "odd": "\\text{нечётная}", "none": "\\text{общего вида}"}


# ───────────── семейства функций ─────────────

PDF_STUDY = (X**3 - 3 * X) / (X**2 - 1)
PDF_CONV = X**3 / (X - 1) ** 2


def family(rng: random.Random):
    a, b, c = rint(rng, -3, 3, True), rint(rng, -3, 3), rng.choice([1, 2, 3])
    s = rng.choice([1, 2, 3])
    q = rng.choice([1, 2, 3])
    return rng.choice([
        (X**2 + s**2 - b**2) / (X - b),
        X**3 / (X - a) ** 2,
        (X**3 + rint(rng, -8, 8, True)) / X**2,
        (X**3 + a * X) / (X**2 - q**2),
        (X**2 + a) / (X**2 - q**2),
        c * X / (X**2 + q**2),
        (X - a) ** 2 / (X - b),
        X**2 / (X - a) ** 2 * c,
        (X**2 - q**2) / (X**2 + c),
        (X - a) ** 3 / X**2,
        c * X**2 / (X**2 + q**2),
        (2 * X**2 + a * X) / (X + q) ** 2,
    ])


def gen_func_study(rng: random.Random) -> dict:
    f = family(rng)
    if sp.simplify(f - PDF_STUDY) == 0:
        raise Retry()
    a = analyze(f)
    f = a["f"]
    if a["oblique"] is None or not (a["maxima"] or a["minima"] or a["inflections"]) or not a["excl"] and not a["inflections"]:
        raise Retry()
    k, b = a["oblique"]
    asym = k * X + b
    num, den = sp.fraction(f)
    pts_all = a["crit"] + a["cand"] + a["excl"]
    xs = [fl(p) for p in pts_all] or [0.0]
    xmin, xmax = min(xs) - 3.5, max(xs) + 3.5
    yvals = [fl(f.subs(X, p)) for p in a["maxima"] + a["minima"] + a["inflections"]]
    yvals += [fl(asym.subs(X, xmin)), fl(asym.subs(X, xmax))]
    ymin, ymax = min(yvals + [0]) - 3, max(yvals + [0]) + 3
    if ymax - ymin > 60 or any(abs(v) > 40 for v in yvals):
        raise Retry()
    plot = {
        "f": mj(f), "view": {"xmin": xmin, "xmax": xmax, "ymin": ymin, "ymax": ymax},
        "vertical": [fl(e) for e in a["excl"]], "oblique": [fl(k), fl(b)],
        "points": [{"x": fl(p), "y": fl(f.subs(X, p)), "label": lab} for lab, lst in (("максимум", a["maxima"]), ("минимум", a["minima"]), ("перегиб", a["inflections"])) for p in lst],
    }
    answers = [
        set_spec("точки, не входящие в область определения", a["excl"], "x \\ne "),
        {"kind": "choice", "label": "чётность", "options": PARITY_CHOICE, "value": a["parity"], "tex": PARITY_TEX[a["parity"]]},
        set_spec("вертикальные асимптоты", a["excl"]),
        {"kind": "expr", "label": "наклонная (горизонтальная) асимптота", "vars": ["x"], "value": mj(asym),
         "points": [[-7.0], [-1.3], [2.6], [9.0]], "prefix": "y =", "tex": f"y = {lt(asym)}"},
        set_spec("точки максимума", a["maxima"]),
        set_spec("точки минимума", a["minima"]),
        set_spec("точки перегиба (абсциссы)", a["inflections"]),
        {"kind": "selfcheck", "label": "график", "items": [
            "график проходит через найденные экстремумы и точки перегиба",
            "у вертикальных асимптот ветви уходят в нужную сторону ($+\\infty$ или $-\\infty$)",
            "на $\\pm\\infty$ график приближается к наклонной (горизонтальной) асимптоте",
            "выпуклость на каждом интервале совпадает со знаком $y''$",
        ], "tex": "\\text{сравните с эталонным графиком}"},
    ]
    mistakes = []
    if a["maxima"] and a["minima"]:
        mistakes.append(mistake(4, "max-min-swap", "Перепутаны максимум и минимум",
                                "Максимум — там, где $y'$ меняет знак с $+$ на $-$ (функция росла, потом убывает); минимум — с $-$ на $+$.",
                                [mj(v) for v in a["minima"]]))
    pole_infl = [e for e in a["excl"] if sign_at(a["d2"], fl(e) - 1e-3) != sign_at(a["d2"], fl(e) + 1e-3)]
    if pole_infl:
        mistakes.append(mistake(6, "infl-at-pole", "Точка разрыва записана в перегибы",
                                "Перегиб — точка **графика**: функция в ней должна быть определена и непрерывна. Смена выпуклости через вертикальную асимптоту перегибом не является.",
                                [mj(v) for v in sorted(a["inflections"] + pole_infl, key=fl)]))
    par_word = {"even": "$f(-x) = f(x)$ — функция чётная, график симметричен относительно оси $Oy$.",
                "odd": "$f(-x) = -f(x)$ — функция нечётная, график симметричен относительно начала координат.",
                "none": "$f(-x)$ не равно ни $f(x)$, ни $-f(x)$ — функция общего вида."}[a["parity"]]
    asym_kind = "горизонтальная" if k == 0 else "наклонная"
    d1n, d1d = sp.fraction(sp.factor(a["d1"]))
    d2n, d2d = sp.fraction(sp.factor(a["d2"]))
    ext_lines = [f"$x = {lt(p)}$ — максимум, $y_{{\\max}} = {lt(sp.simplify(f.subs(X, p)))}$" for p in a["maxima"]]
    ext_lines += [f"$x = {lt(p)}$ — минимум, $y_{{\\min}} = {lt(sp.simplify(f.subs(X, p)))}$" for p in a["minima"]]
    steps = [
        f"**Область определения.** Знаменатель ${lt(sp.factor(den))}$ " + (f"обращается в ноль при ${set_tex(a['excl'])}$" if a["excl"] else "не обращается в ноль ни при каком вещественном $x$") +
        f". Точки, не входящие в область определения: ${answers[0]['tex']}$.",
        f"**Чётность.** {par_word} Ответ: ${PARITY_TEX[a['parity']]}$.",
        "**Асимптоты.** Вертикальные — в точках разрыва, где предел бесконечен: $" + answers[2]["tex"] + "$. "
        f"{asym_kind.capitalize()}: $k = \\lim\\limits_{{x\\to\\infty}}\\frac{{f(x)}}{{x}} = {lt(k)}$, $b = \\lim\\limits_{{x\\to\\infty}}(f(x) - kx) = {lt(b)}$, то есть $$y = {lt(asym)}$$",
        f"**Экстремумы.** $$y' = {lt(sp.factor(a['d1']))}.$$ Критические точки (где $y' = 0$): " + (f"${set_tex(a['crit'])}$" if a["crit"] else "нет") +
        ". Смотрим, меняет ли $y'$ знак (и не забываем про точки разрыва, где знак тоже может смениться). " +
        ("; ".join(ext_lines) + "." if ext_lines else "Экстремумов нет.") +
        f" Точки максимума: ${answers[4]['tex']}$; точки минимума: ${answers[5]['tex']}$.",
        f"**Выпуклость и перегибы.** $$y'' = {lt(sp.factor(a['d2']))}.$$ Выпукла вниз ($y'' > 0$) на ${intervals_tex(a['down'])}$, выпукла вверх ($y'' < 0$) на ${intervals_tex(a['up'])}$. "
        f"Точки перегиба (абсциссы): ${answers[6]['tex']}$" + (" — точки разрыва в перегибы не входят, даже если выпуклость там меняется." if pole_infl else "."),
        "**График.** Наносим асимптоты (пунктиром), экстремумы и перегибы, затем проводим ветви с учётом знаков $y'$ и $y''$. Эталон — ниже.",
    ]
    return {
        "statement": f"Дана функция $$y = {ftex(f)}.$$ Проведите её полное исследование и постройте график. Ответьте на пункты исследования.",
        "answers": answers,
        "plot": plot,
        "hint": "План: область определения → чётность → асимптоты (вертикальные: нули знаменателя; наклонная: $k = \\lim\\frac{f}{x}$, $b = \\lim(f - kx)$) → "
                "$y'$, критические точки, знаки $y'$ → $y''$, знаки $y''$, перегибы → график. Несколько точек пишите через «;», если таких нет — «нет».",
        "steps": steps,
        "mistakes": mistakes,
    }


CONVEXITY_ITEMS = [
    "определение графика, выпуклого вниз (вверх) на интервале",
    "определение точки перегиба",
    "достаточное условие выпуклости: знак $f''$ на интервале",
    "необходимое условие перегиба ($f'' = 0$ или не существует) и достаточное (смена знака $f''$ в точке непрерывности)",
]


def gen_convexity(rng: random.Random) -> dict:
    f = family(rng)
    if sp.simplify(f - PDF_CONV) == 0:
        raise Retry()
    a = analyze(f)
    f = a["f"]
    if not a["down"] or not a["up"]:
        raise Retry()
    down = intervals_spec("выпукла вниз ($y'' > 0$) на", a["down"], a)
    up = intervals_spec("выпукла вверх ($y'' < 0$) на", a["up"], a)
    infl = set_spec("точки перегиба (абсциссы)", a["inflections"])
    theory = {"kind": "selfcheck", "label": "теория", "items": CONVEXITY_ITEMS, "tex": "\\text{см. эталон в решении}"}
    mistakes = [
        mistake(0, "convex-swap", "Перепутаны «вниз» и «вверх»",
                "$f'' > 0$ — график выпуклый **вниз** (как чашка, лежит над касательными); $f'' < 0$ — выпуклый вверх.", up["value"]),
    ]
    pole_infl = [e for e in a["excl"] if sign_at(a["d2"], fl(e) - 1e-3) != sign_at(a["d2"], fl(e) + 1e-3)]
    if pole_infl:
        mistakes.append(mistake(2, "infl-at-pole", "Точка разрыва записана в перегибы",
                                "Точка перегиба лежит на графике, функция в ней непрерывна. В точке разрыва перегиба нет.",
                                [mj(v) for v in sorted(a["inflections"] + pole_infl, key=fl)]))
    num, den = sp.fraction(f)
    steps = [
        "**Определения.** График дифференцируемой функции называется выпуклым вниз (вверх) на интервале, если он лежит не ниже (не выше) любой своей касательной на этом интервале. "
        "Точка перегиба — точка графика непрерывной функции, при переходе через которую направление выпуклости меняется.",
        "**Утверждения.** Достаточное условие выпуклости: если $f''(x) > 0$ на интервале, график выпуклый вниз; если $f''(x) < 0$ — вверх. "
        "Необходимое условие перегиба: $f''(x_0) = 0$ или $f''(x_0)$ не существует. Достаточное: $f$ непрерывна в $x_0$ и $f''$ меняет знак при переходе через $x_0$.",
        f"Область определения: " + (f"${set_tex(a['excl'], 'x \\ne ')}$" if a["excl"] else "все $x$") + f". $$y' = {lt(sp.factor(a['d1']))},\\qquad y'' = {lt(sp.factor(a['d2']))}.$$",
        "Кандидаты: $y'' = 0$ при " + (f"${set_tex(a['cand'])}$" if a["cand"] else "никаких $x$") +
        (f"; $y''$ не существует при ${set_tex(a['excl'])}$ (точки разрыва)." if a["excl"] else ".") + " Знак $y''$ на промежутках между ними: " + a["table"] + ".",
        f"Выпукла вниз на ${down['tex']}$, выпукла вверх на ${up['tex']}$.",
        f"Точки перегиба: ${infl['tex']}$" + (" — точка разрыва перегибом не является." if pole_infl else "."),
    ]
    return {
        "statement": f"Найти интервалы выпуклости и точки перегиба графика функции $$y = {ftex(f)}$$ (дать определения интервалов выпуклости, точек перегиба и сформулировать использованные утверждения).",
        "answers": [down, up, infl, theory],
        "hint": "Найдите $y''$, его нули и точки, где он не существует. Они делят ось на промежутки; знак $y''$ на каждом — направление выпуклости. "
                "Интервалы пишите как (a; b) ∪ (c; +inf).",
        "steps": steps,
        "mistakes": mistakes,
    }


GENERATORS = {"func-study": gen_func_study, "convexity": gen_convexity}
