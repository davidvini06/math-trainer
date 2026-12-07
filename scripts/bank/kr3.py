"""КР3: пределы и непрерывность (+ предел 1^∞ при x → a для экзамена).

Каждый предел генератор находит «как на бумаге» (сопряжённое, сокращение множителя, эквивалентности, Тейлор)
и сверяет ответ с sympy.limit / sympy.series и с численным значением функции очень близко к предельной точке
(вычисление с 60 знаками). Расхождение → GenerationError.
"""
from __future__ import annotations

import random
import re
import signal

import sympy as sp

from .common import check, mistake, number_spec, sstr, tnum, tpar

TYPES = {
    "lim-seq-roots": {"kr": 3, "topic": "Пределы", "title": "Предел последовательности: $\\infty - \\infty$ с корнями", "variation": False},
    "lim-rational": {"kr": 3, "topic": "Пределы", "title": "Предел дроби многочленов, $\\frac00$", "variation": False},
    "lim-1inf": {"kr": 3, "topic": "Пределы", "title": "Неопределённость $1^\\infty$", "variation": False},
    "little-o": {"kr": 3, "topic": "Бесконечно малые", "title": "$o$-малое и главная часть", "variation": False},
    "continuity": {"kr": 3, "topic": "Непрерывность", "title": "Непрерывность и точки разрыва", "variation": False},
    "lim-1inf-a": {"kr": "exam", "topic": "Пределы", "title": "Предел $1^\\infty$ при $x\\to a$ (экзамен)", "variation": False},
}

X = sp.Symbol("x", real=True)
N = sp.Symbol("n", positive=True, integer=True)

CONT_CHOICE = [
    {"id": "cont", "label": "непрерывна"},
    {"id": "removable", "label": "устранимый разрыв"},
    {"id": "jump", "label": "разрыв I рода (скачок)"},
    {"id": "second", "label": "разрыв II рода"},
]
CONT_TEX = {"cont": "\\text{непрерывна}", "removable": "\\text{устранимый разрыв}", "jump": "\\text{разрыв I рода}", "second": "\\text{разрыв II рода}"}


class Retry(Exception):
    """Вариант некрасивый — пробуем следующий seed."""


def rint(rng: random.Random, lo: int, hi: int, nonzero: bool = False) -> int:
    while True:
        v = rng.randint(lo, hi)
        if v != 0 or not nonzero:
            return v


def lt(e) -> str:
    return sp.latex(e)


def numeric_close(expr, var, point, value, tol=1e-8) -> bool:
    """Значение выражения в точке очень близко к предельной (60 знаков) отличается от value меньше чем на tol (относительно)."""
    # evalf(subs=…) считает сразу численно; expr.subs с точной дробью заставляет sympy разлагать огромные числа
    v = expr.evalf(60, subs={var: sp.Float(point, 80)})
    target = sp.N(value, 60)
    return bool(abs(v - target) <= tol * max(1, abs(target)))


class _Slow(Exception):
    pass


def _alarm(*_):
    raise _Slow()


def sym_limit(expr, var, point, direction="+-", seconds: int = 5):
    """sympy.limit с ограничением по времени: на tg/sin с π он иногда думает минутами. None — не успел или не смог."""
    old = signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(seconds)
    try:
        return sp.limit(expr, var, point, dir=direction)
    except (_Slow, NotImplementedError, ValueError):
        return None
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)


def tidy(text: str) -> str:
    r"""Косметика LaTeX: \frac{-4}{x} → -\frac{4}{x}, «+ -\frac» → «- \frac», 1x → x, (x)^2 → x^2, o(x^{1}) → o(x)."""
    text = re.sub(r"\\frac\{-(\d+)([a-z]?)\}", r"-\\frac{\1\2}", text)
    text = text.replace(r"+ -\frac", r"- \frac")
    text = re.sub(r"(?<![\d.^])1x", "x", text)
    return text.replace("(x)^2", "x^2").replace("x^{1})", "x)")


def tidy_problem(p: dict) -> dict:
    return {**p, "statement": tidy(p["statement"]), "hint": tidy(p["hint"]), "steps": [tidy(s) for s in p["steps"]]}


def exp_tex(k) -> str:
    return tnum(sp.exp(k))


# ───────────── 1. последовательность ∞ − ∞ с корнями ─────────────

def gen_lim_seq_roots(rng: random.Random) -> dict:
    form = rng.choice(["two", "two", "kn", "times-n"])
    if form == "two":
        a, b, c, d = rint(rng, -6, 6), rint(rng, -6, 6), rint(rng, -6, 6), rint(rng, -6, 6)
        # a == c — ответ 0; нулевой дискриминант — под корнем полный квадрат, корень извлекается
        if a == c or a * a == 4 * b or c * c == 4 * d:
            raise Retry()
        u, v = N**2 + a * N + b, N**2 + c * N + d
        expr = sp.sqrt(u) - sp.sqrt(v)
        ans = sp.Rational(a - c, 2)
        num = sp.expand(u - v)
        steps = [
            "Подстановка даёт $\\infty - \\infty$. Домножим и разделим на сопряжённое выражение — разность корней превратится в разность подкоренных выражений:",
            f"$$\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}} = \\frac{{({lt(u)}) - ({lt(v)})}}{{\\sqrt{{{lt(u)}}} + \\sqrt{{{lt(v)}}}}} = \\frac{{{lt(num)}}}{{\\sqrt{{{lt(u)}}} + \\sqrt{{{lt(v)}}}}}.$$",
            f"Делим числитель и знаменатель на $n$ (под корнем — на $n^2$): "
            f"$$\\frac{{{lt(sp.expand(num / N))}}}{{\\sqrt{{{lt(sp.expand(u / N**2))}}} + \\sqrt{{{lt(sp.expand(v / N**2))}}}}} \\to \\frac{{{a - c}}}{{1 + 1}}.$$",
            f"$$\\lim_{{n\\to\\infty}}\\left(\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}}\\right) = {tnum(ans)}$$",
        ]
        wrong = [("no-two", sp.Integer(a - c))]
    elif form == "kn":
        k = rng.choice([1, 2, 2, 3])
        a, b, m = rint(rng, -8, 8, True), rint(rng, -6, 6), rng.choice([0, 0, rint(rng, -3, 3, True)])
        if a * a == 4 * k * k * b:
            raise Retry()
        u = k**2 * N**2 + a * N + b
        tail = k * N + m
        expr = sp.sqrt(u) - tail
        ans = sp.Rational(a, 2 * k) - m
        num = sp.expand(u - tail**2)
        tail_tex = lt(tail)
        steps = [
            "Подстановка даёт $\\infty - \\infty$. Домножим и разделим на сопряжённое:",
            f"$$\\sqrt{{{lt(u)}}} - ({tail_tex}) = \\frac{{{lt(u)} - ({tail_tex})^2}}{{\\sqrt{{{lt(u)}}} + {tail_tex}}} = \\frac{{{lt(num)}}}{{\\sqrt{{{lt(u)}}} + {tail_tex}}}.$$",
            f"Делим на $n$: числитель $\\to {lt(sp.Poly(num, N).coeff_monomial(N))}$, знаменатель $\\sqrt{{{lt(sp.expand(u / N**2))}}} + {lt(sp.expand(tail / N))} \\to {k} + {k} = {2 * k}$.",
            f"$$\\lim_{{n\\to\\infty}}\\left(\\sqrt{{{lt(u)}}} - {'(' + tail_tex + ')' if m else tail_tex}\\right) = {tnum(ans)}$$",
        ]
        if sp.Poly(num, N).degree() != 1:
            raise Retry()
        wrong = [("no-two", sp.Rational(a, k) - m)]
        expr_tex = f"\\sqrt{{{lt(u)}}} - {'(' + tail_tex + ')' if m else tail_tex}"
    else:
        a, b = rint(rng, -9, 9), rint(rng, -9, 9)
        if a == b or a == 0 or b == 0:
            raise Retry()
        u, v = N**2 + a, N**2 + b
        expr = N * (sp.sqrt(u) - sp.sqrt(v))
        ans = sp.Rational(a - b, 2)
        steps = [
            "Скобка — это $\\infty - \\infty$, а перед ней ещё множитель $n$. Домножим скобку на сопряжённое:",
            f"$$n\\left(\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}}\\right) = \\frac{{n\\,\\bigl(({lt(u)}) - ({lt(v)})\\bigr)}}{{\\sqrt{{{lt(u)}}} + \\sqrt{{{lt(v)}}}}} = \\frac{{{a - b}n}}{{\\sqrt{{{lt(u)}}} + \\sqrt{{{lt(v)}}}}}.$$",
            f"Делим на $n$: знаменатель $\\sqrt{{1 + \\frac{{{a}}}{{n^2}}}} + \\sqrt{{1 + \\frac{{{b}}}{{n^2}}}} \\to 2$.",
            f"$$\\lim_{{n\\to\\infty}} n\\left(\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}}\\right) = {tnum(ans)}$$",
        ]
        wrong = [("no-two", sp.Integer(a - b))]
        expr_tex = f"n\\left(\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}}\\right)"
    if form == "two":
        expr_tex = f"\\sqrt{{{lt(u)}}} - \\sqrt{{{lt(v)}}}"
    check(sp.limit(expr, N, sp.oo) == ans, "последовательность: sympy.limit ≠ ответ")
    check(numeric_close(expr, N, sp.Integer(10) ** 14, ans, 1e-9), "последовательность: численно ≠ ответ")
    mistakes = []
    if ans != 0:
        mistakes.append(mistake(0, "inf-minus-inf", "Решил, что $\\infty - \\infty = 0$",
                                "$\\infty - \\infty$ — неопределённость, а не ноль: обе части растут, но разность может стремиться к любому числу. "
                                "Её раскрывают домножением на сопряжённое.", "0"))
    for mid, v in wrong:
        if v != ans:
            mistakes.append(mistake(0, mid, "Потерял двойку в знаменателе",
                                    "После деления на $n$ в знаменателе остаётся сумма двух слагаемых: $\\sqrt{1 + \\dots} + \\sqrt{1 + \\dots} \\to 1 + 1 = 2$ "
                                    "(или $k + k = 2k$). Делить надо на неё целиком.", sstr(v)))
    return {
        "statement": f"Вычислить предел последовательности $$\\lim_{{n\\to\\infty}}\\left({expr_tex}\\right).$$" if form != "times-n"
        else f"Вычислить предел последовательности $$\\lim_{{n\\to\\infty}} {expr_tex}.$$",
        "answers": [number_spec("предел", ans)],
        "hint": "Неопределённость $\\infty - \\infty$ с корнями раскрывают домножением на сопряжённое: $\\sqrt A - \\sqrt B = \\frac{A - B}{\\sqrt A + \\sqrt B}$. "
                "Затем разделите числитель и знаменатель на старшую степень $n$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 2. дробь многочленов 0/0 ─────────────

def rand_poly(rng: random.Random, deg: int, lo=-4, hi=4):
    while True:
        cs = [rint(rng, lo, hi) for _ in range(deg)] + [rng.choice([1, 1, 1, 2, -1])]
        p = sum(c * X**i for i, c in enumerate(cs))
        if sp.Poly(p, X).degree() == deg:
            return p


def gen_lim_rational(rng: random.Random) -> dict:
    a = rint(rng, -3, 3)
    mult = 2 if rng.random() < 0.2 else 1
    dp, dq = rng.choice([(1, 1), (1, 1), (2, 1), (1, 2), (2, 2)])
    if mult == 2:
        dp, dq = rng.choice([(0, 1), (1, 0), (1, 1)])
    p1 = rand_poly(rng, dp) if dp else sp.Integer(rint(rng, -4, 4, True))
    q1 = rand_poly(rng, dq) if dq else sp.Integer(rint(rng, -4, 4, True))
    if p1.subs(X, a) == 0 or q1.subs(X, a) == 0:
        raise Retry()
    P, Q = sp.expand((X - a) ** mult * p1), sp.expand((X - a) ** mult * q1)
    if max(abs(c) for c in sp.Poly(P, X).all_coeffs() + sp.Poly(Q, X).all_coeffs()) > 20 or sp.Poly(P, X).degree() > 3 or sp.Poly(Q, X).degree() > 3:
        raise Retry()
    if sp.gcd(p1, q1) != 1 and sp.Poly(sp.gcd(p1, q1), X).degree() > 0:
        raise Retry()
    ans = sp.Rational(p1.subs(X, a)) / q1.subs(X, a)
    expr = P / Q
    check(sp.limit(expr, X, a) == ans, "0/0: sympy.limit ≠ ответ")
    check(numeric_close(expr, X, a + sp.Rational(1, 10**15), ans, 1e-9), "0/0: численно ≠ ответ")
    check(sp.cancel(expr - p1 / q1) == 0, "0/0: сокращение неверно")
    fac = f"(x {'-' if a >= 0 else '+'} {abs(a)})" if a != 0 else "x"
    fac_m = fac + ("^2" if mult == 2 else "")
    p_tex = lt(p1) if not p1.is_Add else f"({lt(p1)})"
    q_tex = lt(q1) if not q1.is_Add else f"({lt(q1)})"
    steps = [
        f"Подставляем $x = {a}$: числитель ${lt(P)} = 0$ и знаменатель ${lt(Q)} = 0$ — неопределённость $\\frac00$. "
        f"Значит, оба многочлена делятся на ${fac}$" + (" (и даже на его квадрат)" if mult == 2 else "") + " — разложим их (делением уголком или по схеме Горнера):",
        f"$${lt(P)} = {fac_m}\\,{p_tex},\\qquad {lt(Q)} = {fac_m}\\,{q_tex}.$$",
        f"Сокращаем ${fac_m}$ (при $x \\ne {a}$ он не равен нулю) и подставляем $x = {a}$:"
        f" $$\\lim_{{x\\to {a}}}\\frac{{{lt(p1)}}}{{{lt(q1)}}} = \\frac{{{tnum(p1.subs(X, a))}}}{{{tnum(q1.subs(X, a))}}} = {tnum(ans)}$$",
    ]
    mistakes = []
    lp, lq = sp.Poly(P, X).LC(), sp.Poly(Q, X).LC()
    if sp.Poly(P, X).degree() == sp.Poly(Q, X).degree() and sp.Rational(lp, lq) != ans:
        mistakes.append(mistake(0, "lead-ratio", "Взял отношение старших коэффициентов",
                                "Отношение старших коэффициентов — это предел при $x\\to\\infty$. Здесь $x$ стремится к числу, "
                                "и неопределённость $\\frac00$ раскрывают сокращением общего множителя $(x - a)$.", sstr(sp.Rational(lp, lq))))
    if ans != 1:
        mistakes.append(mistake(0, "zero-over-zero", "Решил, что $\\frac00 = 1$",
                                "$\\frac00$ — неопределённость: числитель и знаменатель оба стремятся к нулю, но с разной скоростью. "
                                "Сократите общий множитель $(x - a)$ и подставьте снова.", "1"))
    return {
        "statement": f"Вычислить предел $$\\lim_{{x\\to {a}}}\\frac{{{lt(P)}}}{{{lt(Q)}}}.$$",
        "answers": [number_spec("предел", ans)],
        "hint": "Если подстановка даёт $\\frac00$, то $x = a$ — корень и числителя, и знаменателя. Разложите оба на множители, "
                "выделив $(x - a)$, сократите и подставьте ещё раз.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 3. неопределённость 1^∞ ─────────────

SMALL = {  # f(t) ~ t при t → 0
    "sin": (sp.sin, "\\sin"), "tg": (sp.tan, "\\operatorname{tg}"),
    "arcsin": (sp.asin, "\\arcsin"), "arctg": (sp.atan, "\\operatorname{arctg}"),
}


def coef_x(k: int) -> str:
    return "x" if k == 1 else "-x" if k == -1 else f"{k}x"


def one_inf_problem(expr, point, k, statement_tex: str, steps: list[str], point_tex: str) -> dict:
    if k == 0 or abs(k) > 8:
        raise Retry()
    ans = sp.exp(k)
    lim = sym_limit(expr, X, point)
    if lim is not None:
        check(sp.simplify(lim - ans) == 0, f"1^∞: sympy.limit {lim} ≠ {ans}")
    if point in (sp.oo, -sp.oo):
        near = [sp.Integer(10) ** 12 * (1 if point == sp.oo else -1)]
    else:
        near = [point + sp.Rational(1, 10**13), point - sp.Rational(1, 10**13)]
    base, expo = expr.as_base_exp()
    for q in near:
        check(numeric_close(expr, X, q, ans, 1e-7), "1^∞: численно ≠ ответ")
        # показатель отдельно: v·ln u → k
        check(numeric_close(expo * sp.log(base), X, q, k, 1e-7), "1^∞: v·ln u численно ≠ k")
    mistakes = [mistake(0, "one-pow-inf", "Решил, что $1^\\infty = 1$",
                        "$1^\\infty$ — неопределённость: основание лишь стремится к 1, а показатель растёт, и «чуть больше единицы» в огромной степени "
                        "может дать что угодно. Ответ — $e^{\\lim v(u - 1)}$.", "1")]
    if sstr(k) != sstr(ans):
        mistakes.append(mistake(0, "forgot-e", "Забыл экспоненту",
                                "$\\lim v\\,(u - 1)$ — это **показатель** ответа. Сам предел равен $e$ в этой степени.", sstr(k)))
    mistakes.append(mistake(0, "exp-sign", "Ошибка в знаке показателя",
                            "Проверьте знак $u - 1$: если основание меньше единицы (например, $\\cos x$ или $2 - \\frac xa$), разность $u - 1$ отрицательна.",
                            sstr(sp.exp(-k))))
    return {
        "statement": f"Вычислить предел $$\\lim_{{x\\to {point_tex}}} {statement_tex}.$$",
        "answers": [number_spec("предел", ans)],
        "hint": "Основание $u\\to1$, показатель $v\\to\\infty$: неопределённость $1^\\infty$. Пользуйтесь формулой $\\lim u^v = e^{\\lim v\\,(u - 1)}$, "
                "а $u - 1$ и $v$ замените эквивалентными бесконечно малыми.",
        "steps": steps + [f"$$\\lim_{{x\\to {point_tex}}} {statement_tex} = {exp_tex(k)}$$"],
        "mistakes": mistakes,
    }


INTRO_1INF = "Основание стремится к $1$, показатель — к бесконечности: неопределённость $1^\\infty$. Используем $\\lim u^v = e^{\\lim v\\,(u - 1)}$ (так как $\\ln u = \\ln(1 + (u - 1)) \\sim u - 1$)."


def gen_lim_1inf(rng: random.Random) -> dict:
    form = rng.choice(["func", "func", "cos", "ratio", "inf"])
    if form == "func":
        fname, gname = rng.choice(list(SMALL)), rng.choice(["x", "x"] + list(SMALL) + ["ln", "exp"])
        a, b, c = rint(rng, -4, 4, True), rint(rng, -4, 4, True), rint(rng, 1, 4)
        f, ftex = SMALL[fname]
        base = 1 + f(a * X)
        base_tex = f"1 + {ftex} {coef_x(a)}" if a > 0 else f"1 + {ftex}({coef_x(a)})"
        if gname == "x":
            g, gtex, g_eq = c * X, coef_x(c), f"{coef_x(c)}"
        elif gname == "ln":
            g, gtex, g_eq = sp.log(1 + c * X), f"\\ln(1 + {coef_x(c)})", coef_x(c)
        elif gname == "exp":
            g, gtex, g_eq = sp.exp(c * X) - 1, f"(e^{{{coef_x(c)}}} - 1)", coef_x(c)
        else:
            gf, gt = SMALL[gname]
            g, gtex, g_eq = gf(c * X), f"{gt} {coef_x(c)}", coef_x(c)
        expr = base ** (b / g)
        k = sp.Rational(a * b, c)
        st = f"\\left({base_tex}\\right)^{{\\frac{{{b}}}{{{gtex}}}}}"
        steps = [
            INTRO_1INF,
            f"Здесь $u - 1 = {ftex}({coef_x(a)}) \\sim {coef_x(a)}$" + (f", а ${gtex} \\sim {g_eq}$" if gname != "x" else "") + " при $x\\to0$.",
            f"$$\\lim_{{x\\to0}} \\frac{{{b}}}{{{gtex}}}\\cdot {ftex}({coef_x(a)}) = \\lim_{{x\\to0}}\\frac{{{b}\\cdot {a}x}}{{{c}x}} = {tnum(k)}.$$",
        ]
        return one_inf_problem(expr, 0, k, st, steps, "0")
    if form == "cos":
        a, b = rint(rng, 1, 4), rint(rng, -4, 4, True)
        den = rng.choice(["x2", "sin2", "x2"])
        c = rint(rng, 1, 3)
        if den == "x2":
            g, gtex, geq = X**2, "x^2", "x^2"
            k = sp.Rational(-a * a * b, 2)
        else:
            g, gtex, geq = sp.sin(c * X) ** 2, f"\\sin^2 {coef_x(c)}", f"{c * c}x^2" if c != 1 else "x^2"
            k = sp.Rational(-a * a * b, 2 * c * c)
        expr = sp.cos(a * X) ** (b / g)
        st = f"\\left(\\cos {coef_x(a)}\\right)^{{\\frac{{{b}}}{{{gtex}}}}}"
        steps = [
            INTRO_1INF,
            f"$u - 1 = \\cos {coef_x(a)} - 1 = -(1 - \\cos {coef_x(a)}) \\sim -\\frac{{({coef_x(a)})^2}}{{2}} = -\\frac{{{a * a}x^2}}{{2}}$"
            + (f", ${gtex} \\sim {geq}$." if den != "x2" else "."),
            f"$$\\lim_{{x\\to0}} \\frac{{{b}}}{{{gtex}}}\\cdot\\left(-\\frac{{{a * a}x^2}}{{2}}\\right) = {tnum(k)}.$$",
        ]
        return one_inf_problem(expr, 0, k, st, steps, "0")
    if form == "ratio":
        a, b, c = rint(rng, -4, 4, True), rint(rng, -4, 4, True), rint(rng, -3, 3, True)
        if a == b:
            raise Retry()
        expr = ((1 + a * X) / (1 + b * X)) ** (c / X)
        k = sp.Integer(c * (a - b))
        st = f"\\left(\\frac{{{lt(1 + a * X)}}}{{{lt(1 + b * X)}}}\\right)^{{\\frac{{{c}}}{{x}}}}"
        steps = [
            INTRO_1INF,
            f"$u - 1 = \\frac{{{lt(1 + a * X)}}}{{{lt(1 + b * X)}}} - 1 = \\frac{{{lt((a - b) * X)}}}{{{lt(1 + b * X)}}}$.",
            f"$$\\lim_{{x\\to0}} \\frac{{{c}}}{{x}}\\cdot\\frac{{{lt((a - b) * X)}}}{{{lt(1 + b * X)}}} = \\lim_{{x\\to0}}\\frac{{{c * (a - b)}}}{{{lt(1 + b * X)}}} = {tnum(k)}.$$",
        ]
        return one_inf_problem(expr, 0, k, st, steps, "0")
    # x → ∞
    a, b = rint(rng, -6, 6), rint(rng, -6, 6)
    p = rng.choice([1, 1, 2])
    c, d = rint(rng, -3, 3, True), rint(rng, -3, 3)
    if a == b:
        raise Retry()
    top, bot = X**p + a, X**p + b
    expo = c * X**p + d
    expr = (top / bot) ** expo
    k = sp.Integer(c * (a - b))
    st = f"\\left(\\frac{{{lt(top)}}}{{{lt(bot)}}}\\right)^{{{lt(expo)}}}"
    steps = [
        INTRO_1INF,
        f"$u - 1 = \\frac{{{lt(top)}}}{{{lt(bot)}}} - 1 = \\frac{{{a - b}}}{{{lt(bot)}}}$.",
        f"$$\\lim_{{x\\to\\infty}} ({lt(expo)})\\cdot\\frac{{{a - b}}}{{{lt(bot)}}} = {tnum(k)}$$ (делим числитель и знаменатель на $x^{{{p}}}$)." if p > 1 else
        f"$$\\lim_{{x\\to\\infty}} ({lt(expo)})\\cdot\\frac{{{a - b}}}{{{lt(bot)}}} = {tnum(k)}$$ (делим числитель и знаменатель на $x$).",
    ]
    return one_inf_problem(expr, sp.oo, k, st, steps, "\\infty")


def gen_lim_1inf_a(rng: random.Random) -> dict:
    form = rng.choice(["tg", "ratio", "ln", "sin"])
    # в формулах с x/a берём a > 0, чтобы не писать x/(−2); в дроби (x + c)/(a + c) знак a не мешает
    a = rint(rng, -3, 4, True) if form == "ratio" else rng.choice([1, 2, 2, 3, 4])
    xa = "x" if a == 1 else f"\\frac{{x}}{{{a}}}"
    # x/a = 1 + t, t = (x − a)/a → 0
    if form == "tg":
        m = rint(rng, 1, 3)
        expr = (2 - X / a) ** (m * sp.tan(sp.pi * X / (2 * a)))
        k = sp.Rational(2 * m) / sp.pi
        st = f"\\left(2 - {xa}\\right)^{{{'' if m == 1 else m}\\operatorname{{tg}}\\frac{{\\pi x}}{{{2 * a}}}}}"
        steps = [
            INTRO_1INF,
            f"Замена $t = x - {tpar(a)}\\to0$. Тогда $u - 1 = 1 - {xa} = -\\frac{{t}}{{{a}}}$, а "
            f"$\\operatorname{{tg}}\\frac{{\\pi x}}{{{2 * a}}} = \\operatorname{{tg}}\\left(\\frac\\pi2 + \\frac{{\\pi t}}{{{2 * a}}}\\right) = -\\operatorname{{ctg}}\\frac{{\\pi t}}{{{2 * a}}} \\sim -\\frac{{{2 * a}}}{{\\pi t}}$.",
            f"$$\\lim_{{t\\to0}} {m}\\cdot\\left(-\\frac{{{2 * a}}}{{\\pi t}}\\right)\\cdot\\left(-\\frac{{t}}{{{a}}}\\right) = {tnum(k)}.$$",
        ]
    elif form == "ratio":
        c = rint(rng, -4, 4)
        b = rint(rng, -4, 4, True)
        if a + c == 0:
            raise Retry()
        expr = ((X + c) / (a + c)) ** (b / (X - a))
        k = sp.Rational(b, a + c)
        top = lt(X + c)
        st = f"\\left(\\frac{{{top}}}{{{a + c}}}\\right)^{{\\frac{{{b}}}{{{lt(X - a)}}}}}"
        steps = [
            INTRO_1INF,
            f"$u - 1 = \\frac{{{top}}}{{{a + c}}} - 1 = \\frac{{{lt(X - a)}}}{{{a + c}}}$.",
            f"$$\\lim_{{x\\to {a}}} \\frac{{{b}}}{{{lt(X - a)}}}\\cdot\\frac{{{lt(X - a)}}}{{{a + c}}} = {tnum(k)}.$$",
        ]
    elif form == "ln":
        b = rint(rng, -4, 4, True)
        if a < 0:
            raise Retry()
        expr = (2 - X / a) ** (b / sp.log(X / a))
        k = sp.Integer(-b)
        st = f"\\left(2 - {xa}\\right)^{{\\frac{{{b}}}{{\\ln {xa}}}}}"
        steps = [
            INTRO_1INF,
            f"Замена $t = {xa} - 1 \\to 0$: $u - 1 = 1 - {xa} = -t$, $\\ln {xa} = \\ln(1 + t) \\sim t$.",
            f"$$\\lim_{{t\\to0}} \\frac{{{b}}}{{t}}\\cdot(-t) = {tnum(k)}.$$",
        ]
    else:
        b = rint(rng, -3, 3, True)
        expr = (3 - 2 * X / a) ** (b / sp.sin(sp.pi * X / a))
        k = sp.Rational(2 * b) / sp.pi
        st = f"\\left(3 - \\frac{{2x}}{{{a}}}\\right)^{{\\frac{{{b}}}{{\\sin\\frac{{\\pi x}}{{{a}}}}}}}"
        steps = [
            INTRO_1INF,
            f"Замена $t = x - {tpar(a)}\\to0$: $u - 1 = 2 - \\frac{{2x}}{{{a}}} = -\\frac{{2t}}{{{a}}}$, "
            f"$\\sin\\frac{{\\pi x}}{{{a}}} = \\sin\\left(\\pi + \\frac{{\\pi t}}{{{a}}}\\right) = -\\sin\\frac{{\\pi t}}{{{a}}} \\sim -\\frac{{\\pi t}}{{{a}}}$.",
            f"$$\\lim_{{t\\to0}} \\frac{{{b}}}{{-\\frac{{\\pi t}}{{{a}}}}}\\cdot\\left(-\\frac{{2t}}{{{a}}}\\right) = {tnum(k)}.$$",
        ]
    return one_inf_problem(expr, a, k, st, steps, str(a))


# ───────────── 4. o-малое и главная часть ─────────────

def little_o_templates(rng: random.Random):
    a, b = rint(rng, -4, 4, True), rint(rng, -3, 3, True)
    A = coef_x(a)
    B = coef_x(b)
    pa = f"({A})" if a < 0 else A
    return [
        # (f, tex, разложение-шаг, C, m, ошибка «без факториала» или None)
        (sp.sin(a * X) - a * X, f"\\sin {pa} - {pa}" if a > 0 else f"\\sin({A}) + {coef_x(-a)}",
         f"$\\sin u = u - \\frac{{u^3}}{{6}} + o(u^3)$, $u = {A}$", sp.Rational(-a**3, 6), 3, sp.Integer(-a**3)),
        (sp.tan(a * X) - a * X, f"\\operatorname{{tg}} {pa} - {pa}" if a > 0 else f"\\operatorname{{tg}}({A}) + {coef_x(-a)}",
         f"$\\operatorname{{tg}} u = u + \\frac{{u^3}}{{3}} + o(u^3)$, $u = {A}$", sp.Rational(a**3, 3), 3, None),
        (sp.log(1 + a * X) - a * X, f"\\ln(1 + {A}) - {pa}" if a > 0 else f"\\ln(1 {'-' if a < 0 else '+'} {coef_x(abs(a))}) + {coef_x(-a)}",
         f"$\\ln(1 + u) = u - \\frac{{u^2}}{{2}} + o(u^2)$, $u = {A}$", sp.Rational(-a**2, 2), 2, sp.Integer(-a**2)),
        (sp.exp(a * X) - 1 - a * X, f"e^{{{A}}} - 1 {'-' if a > 0 else '+'} {coef_x(abs(a))}",
         f"$e^u = 1 + u + \\frac{{u^2}}{{2}} + o(u^2)$, $u = {A}$", sp.Rational(a**2, 2), 2, sp.Integer(a**2)),
        (1 - sp.cos(a * X), f"1 - \\cos {coef_x(abs(a))}",
         f"$\\cos u = 1 - \\frac{{u^2}}{{2}} + o(u^2)$, $u = {coef_x(abs(a))}$", sp.Rational(a**2, 2), 2, sp.Integer(a**2)),
        (sp.atan(a * X) - a * X, f"\\operatorname{{arctg}} {pa} - {pa}" if a > 0 else f"\\operatorname{{arctg}}({A}) + {coef_x(-a)}",
         f"$\\operatorname{{arctg}} u = u - \\frac{{u^3}}{{3}} + o(u^3)$, $u = {A}$", sp.Rational(-a**3, 3), 3, None),
        (sp.tan(a * X) - sp.sin(a * X), f"\\operatorname{{tg}} {pa} - \\sin {pa}" if a > 0 else f"\\operatorname{{tg}}({A}) - \\sin({A})",
         f"$\\operatorname{{tg}} u - \\sin u = \\left(u + \\frac{{u^3}}{{3}}\\right) - \\left(u - \\frac{{u^3}}{{6}}\\right) + o(u^3) = \\frac{{u^3}}{{2}} + o(u^3)$, $u = {A}$",
         sp.Rational(a**3, 2), 3, None),
        ((sp.exp(a * X) - 1) * sp.sin(b * X), f"(e^{{{A}}} - 1)\\sin {B if b > 0 else '(' + B + ')'}",
         f"$e^{{{A}}} - 1 \\sim {A}$, $\\sin {B if b > 0 else '(' + B + ')'} \\sim {B}$ — произведение эквивалентно произведению", sp.Integer(a * b), 2, None),
        (sp.sin(a * X) * (1 - sp.cos(b * X)), f"\\sin {pa}\\,(1 - \\cos {coef_x(abs(b))})",
         f"$\\sin {pa} \\sim {A}$, $1 - \\cos {coef_x(abs(b))} \\sim \\frac{{{b * b}x^2}}{{2}}$", sp.Rational(a * b * b, 2), 3, None),
        (sp.cos(a * X) - sp.cos(2 * a * X), f"\\cos {coef_x(abs(a))} - \\cos {coef_x(2 * abs(a))}",
         f"$\\cos u = 1 - \\frac{{u^2}}{{2}} + o(u^2)$: $\\left(1 - \\frac{{{a * a}x^2}}{{2}}\\right) - \\left(1 - \\frac{{{4 * a * a}x^2}}{{2}}\\right) + o(x^2)$",
         sp.Rational(3 * a * a, 2), 2, None),
        (sp.log(1 + a * X) - sp.sin(a * X), f"\\ln(1 {'+' if a > 0 else '-'} {coef_x(abs(a))}) - \\sin {pa}",
         f"$\\ln(1 + u) = u - \\frac{{u^2}}{{2}} + o(u^2)$, $\\sin u = u + o(u^2)$, $u = {A}$", sp.Rational(-a**2, 2), 2, sp.Integer(-a**2)),
        (sp.exp(a * X) - 1 - sp.sin(a * X), f"e^{{{A}}} - 1 - \\sin {pa}",
         f"$e^u = 1 + u + \\frac{{u^2}}{{2}} + o(u^2)$, $\\sin u = u + o(u^2)$, $u = {A}$", sp.Rational(a**2, 2), 2, sp.Integer(a**2)),
        (sp.asin(a * X) - a * X, f"\\arcsin {pa} - {pa}" if a > 0 else f"\\arcsin({A}) + {coef_x(-a)}",
         f"$\\arcsin u = u + \\frac{{u^3}}{{6}} + o(u^3)$, $u = {A}$", sp.Rational(a**3, 6), 3, sp.Integer(a**3)),
        (sp.log(1 + a * X**2) * sp.sin(b * X), f"\\ln(1 {'+' if a > 0 else '-'} {coef_x(abs(a))}^2)\\,\\sin {B if b > 0 else '(' + B + ')'}",
         f"$\\ln(1 + {A}^2) \\sim {A}^2$, $\\sin {B if b > 0 else '(' + B + ')'} \\sim {B}$", sp.Integer(a * b), 3, None),
        (sp.sqrt(1 + 2 * a * X) - 1 - a * X, f"\\sqrt{{1 {'+' if a > 0 else '-'} {coef_x(2 * abs(a))}}} - 1 {'-' if a > 0 else '+'} {coef_x(abs(a))}",
         f"$\\sqrt{{1 + u}} = 1 + \\frac u2 - \\frac{{u^2}}{{8}} + o(u^2)$, $u = {coef_x(2 * a)}$", sp.Rational(-a**2, 2), 2, None),
    ]


def gen_little_o(rng: random.Random) -> dict:
    f, ftex, expand, C, m, nofact = rng.choice(little_o_templates(rng))
    k = m - 1 if rng.random() < 0.75 or m == 2 else m - 2
    ser = sp.series(f, X, 0, m + 1).removeO()
    check(sp.expand(ser - C * X**m) == 0, f"o-малое: ряд {ser} ≠ {C}x^{m}")
    check(numeric_close(f / X**m, X, sp.Rational(1, 10**9), C, 1e-6), "o-малое: численно f/x^m ≠ C")
    check(sp.limit(f / X**k, X, 0) == 0, "o-малое: f/x^k не → 0")
    xk = "x" if k == 1 else f"x^{k}"
    xm = f"x^{m}"
    Ct = tnum(C)
    lead = f"{Ct}{xm}" if C not in (1, -1) else (xm if C == 1 else f"-{xm}")
    ratio = f"{Ct}x" if m - k == 1 else f"{Ct}x^{{{m - k}}}"
    steps = [
        f"Ищем главную часть $f(x)$ при $x\\to0$. {expand}.",
        f"Отсюда $f(x) = {ftex} = {lead} + o({xm})$, то есть $f(x) \\sim {lead}$: главная часть $C x^m$ с $C = {Ct}$, $m = {m}$.",
        f"По определению $o$-малого: $$\\lim_{{x\\to0}}\\frac{{f(x)}}{{{xk}}} = \\lim_{{x\\to0}}\\frac{{{lead} + o({xm})}}{{{xk}}} = \\lim_{{x\\to0}}\\left({ratio} + o(x^{{{m - k}}})\\right) = 0,$$"
        f" значит, $f(x) = o({xk})$ при $x\\to0$ ✓ (степень главной части ${m} > {k}$).",
        f"Ответ: $C = {Ct}$, $m = {m}$.",
    ]
    mistakes = [mistake(0, "c-sign", "Ошибка в знаке главной части",
                        "Проверьте знаки в разложении: у синуса и арктангенса кубический член идёт с минусом, у тангенса — с плюсом; "
                        "$\\ln(1 + u) = u - \\frac{u^2}{2} + \\dots$", sstr(-C))]
    if nofact is not None and nofact != C and nofact != -C:
        mistakes.append(mistake(0, "no-factorial", "Забыл факториал в формуле Тейлора",
                                "В разложении $f(x) = \\sum \\frac{f^{(n)}(0)}{n!}x^n$ коэффициент делится на $n!$: $\\frac{u^2}{2!}$, $\\frac{u^3}{3!} = \\frac{u^3}{6}$.",
                                sstr(nofact)))
    return {
        "statement": f"Показать, что $f(x) = {ftex}$ есть $o({xk})$ при $x\\to0$. Для этого найдите главную часть $f(x)$ вида $Cx^m$.",
        "answers": [number_spec("$C$", C), number_spec("$m$", m)],
        "hint": "Разложите функцию по формуле Тейлора (или замените множители эквивалентными) до первого ненулевого члена: $f(x) = Cx^m + o(x^m)$. "
                "Если $m > k$, то $\\frac{f(x)}{x^k}\\to0$, то есть $f = o(x^k)$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 5. непрерывность кусочной функции ─────────────

def inf_spec(label: str, sign: int) -> dict:
    return {"kind": "number", "label": label, "value": "inf" if sign > 0 else "-inf", "approx": 0.0, "exact": False,
            "tex": "+\\infty" if sign > 0 else "-\\infty", "allowInf": True}


def lim_spec(label: str, v) -> dict:
    if v in (sp.oo, -sp.oo):
        return inf_spec(label, 1 if v == sp.oo else -1)
    return {**number_spec(label, v), "allowInf": True}


def vtex(v) -> str:
    return "+\\infty" if v == sp.oo else "-\\infty" if v == -sp.oo else tnum(v)


def rand_piece(rng: random.Random):
    kind = rng.choice(["lin", "lin", "quad", "const"])
    if kind == "lin":
        return rint(rng, -3, 3, True) * X + rint(rng, -4, 4)
    if kind == "quad":
        return rng.choice([1, -1]) * X**2 + rint(rng, -4, 4)
    return sp.Integer(rint(rng, -4, 4))


def classify(left, right, value) -> str:
    if left in (sp.oo, -sp.oo) or right in (sp.oo, -sp.oo):
        return "second"
    if left != right:
        return "jump"
    return "cont" if value == left else "removable"


def gen_continuity(rng: random.Random) -> dict:
    x1 = rint(rng, -3, 1)
    x2 = x1 + rng.choice([2, 3, 4])
    hyper = rng.choice([None, None, "left", "right"])  # гипербола в средней части: полюс в x1 («left») или x2 («right»)
    f1, f3 = rand_piece(rng), rand_piece(rng)
    f2_tex = None
    if hyper:
        pole = x1 if hyper == "left" else x2
        c = rint(rng, -4, 4, True) * (x2 - x1)
        d2 = rint(rng, -3, 3)
        f2 = c / (X - pole) + d2
        # своя запись: sympy сворачивает гиперболу в одну некрасивую дробь
        f2_tex = f"\\frac{{{c}}}{{{lt(X - pole)}}}" + (f" {'+' if d2 > 0 else '-'} {abs(d2)}" if d2 else "")
    else:
        f2 = rand_piece(rng)
    # куда относится точка: в левую или правую часть (у полюса — только в соседнюю часть)
    own1 = "left" if hyper == "left" else rng.choice(["left", "right"])
    own2 = "right" if hyper == "right" else rng.choice(["left", "right"])
    # подгоняем крайние части: с вероятностью 1/2 стык непрерывный
    if hyper != "left" and rng.random() < 0.5:
        f1 = f1 - f1.subs(X, x1) + f2.subs(X, x1)
    if hyper != "right" and rng.random() < 0.5:
        f3 = f3 - f3.subs(X, x2) + f2.subs(X, x2)
    f1, f2, f3 = sp.expand(f1), f2 if hyper else sp.expand(f2), sp.expand(f3)
    pieces = [f1, f2, f3]
    pts = [x1, x2]
    owns = [own1, own2]
    info = []
    for i, (p, own) in enumerate(zip(pts, owns)):
        lpiece, rpiece = pieces[i], pieces[i + 1]
        L = sp.limit(lpiece, X, p, dir="-")
        R = sp.limit(rpiece, X, p, dir="+")
        V = (lpiece if own == "left" else rpiece).subs(X, p)
        check(V.is_finite, "значение в точке бесконечно")
        # независимо: численно рядом с точкой
        for lim, piece, side in ((L, lpiece, -1), (R, rpiece, 1)):
            near = piece.evalf(30, subs={X: sp.Float(p + side * sp.Rational(1, 10**10), 40)})
            if lim in (sp.oo, -sp.oo):
                check(abs(near) > 10**8 and (near > 0) == (lim == sp.oo), "бесконечный предел не подтверждён численно")
            else:
                check(abs(near - lim) < 1e-8, "односторонний предел не подтверждён численно")
        info.append((p, L, R, V, classify(L, R, V), own))
    kinds = [t[4] for t in info]
    if kinds.count("cont") == 2 and rng.random() < 0.8:
        raise Retry()
    if any(abs(t[3]) > 30 for t in info) or any(t[1] not in (sp.oo, -sp.oo) and abs(t[1]) > 30 for t in info):
        raise Retry()

    LE, GE = "\\le", "\\ge"

    def cond(i: int) -> str:
        lo = f"x {LE if own1 == 'left' else '<'} {x1}"
        mid = f"{x1} {'<' if own1 == 'left' else LE} x {'<' if own2 == 'right' else LE} {x2}"
        hi = f"x {GE if own2 == 'right' else '>'} {x2}"
        return [lo, mid, hi][i]

    texs = [lt(f1), f2_tex or lt(f2), lt(f3)]
    cases = r" \\ ".join(f"{texs[i]}, & {cond(i)}" for i in range(3))
    statement = (f"Исследовать на непрерывность функцию $$f(x) = \\begin{{cases}} {cases} \\end{{cases}}$$ "
                 f"В точках $x_1 = {x1}$ и $x_2 = {x2}$ найдите односторонние пределы, значение функции и определите тип точки.")
    steps = [
        "На каждом из трёх промежутков функция задана элементарной формулой, определённой на всём промежутке, поэтому непрерывна там. "
        f"Подозрительные точки — стыки $x_1 = {x1}$ и $x_2 = {x2}$.",
    ]
    answers = []
    mistakes = []
    names = {"cont": "функция непрерывна", "removable": "устранимый разрыв", "jump": "разрыв I рода (скачок)", "second": "разрыв II рода"}
    for i, (p, L, R, V, kind, own) in enumerate(info):
        sub = f"x_{i + 1} = {p}"
        why = {
            "cont": f"$f({p} - 0) = f({p} + 0) = f({p})$",
            "removable": "пределы равны, но не равны значению",
            "jump": f"оба предела конечны, но различны (скачок ${tnum(R - L)}$)" if kind == "jump" else "",
            "second": "один из односторонних пределов бесконечен",
        }[kind]
        steps.append(
            f"Точка ${sub}$: $f({p} - 0) = \\lim\\limits_{{x\\to {p} - 0}}\\left({texs[i]}\\right) = {vtex(L)}$, "
            f"$f({p} + 0) = \\lim\\limits_{{x\\to {p} + 0}}\\left({texs[i + 1]}\\right) = {vtex(R)}$, "
            f"$f({p}) = {vtex(V)}$ (точка входит в {'левую' if own == 'left' else 'правую'} часть). Вывод: **{names[kind]}** — {why}."
        )
        base = len(answers)
        answers += [lim_spec(f"$f({p} - 0)$", L), lim_spec(f"$f({p} + 0)$", R), lim_spec(f"$f({p})$", V),
                    {"kind": "choice", "label": f"тип точки $x = {p}$", "options": CONT_CHOICE, "value": kind, "tex": CONT_TEX[kind]}]
        other = (pieces[i + 1] if own == "left" else pieces[i]).subs(X, p)
        if other.is_finite and other != V:
            mistakes.append(mistake(base + 2, "wrong-piece", "Значение взято не из той части",
                                    "Смотрите на знаки неравенств: точка, где стоит $\\le$ или $\\ge$, принадлежит именно этой части. "
                                    "Значение $f(x_0)$ считают по ней, даже если с другой стороны формула иная.", sstr(other)))
    return {
        "statement": statement,
        "answers": answers,
        "hint": "Внутри промежутков элементарные функции непрерывны — проверять нужно только стыки. В каждом стыке посчитайте "
                "$f(x_0 - 0)$ по левой формуле, $f(x_0 + 0)$ по правой, $f(x_0)$ — по той, где стоит нестрогое неравенство, и сравните. "
                "Бесконечность вводите как inf или ∞ (со знаком).",
        "steps": steps,
        "mistakes": mistakes,
    }


GENERATORS = {
    "lim-seq-roots": gen_lim_seq_roots,
    "lim-rational": gen_lim_rational,
    "lim-1inf": gen_lim_1inf,
    "little-o": gen_little_o,
    "continuity": gen_continuity,
    "lim-1inf-a": gen_lim_1inf_a,
}


def _tidied(gen):
    def run(rng: random.Random) -> dict:
        p = gen(rng)
        # ошибки к одному полю должны давать разные значения, отличные от ответа, — иначе их не различить
        seen = set()
        for m in p["mistakes"]:
            key = (m["answer"], str(m["value"]))
            if key in seen or str(m["value"]) == str(p["answers"][m["answer"]].get("value")):
                raise Retry()
            seen.add(key)
        return tidy_problem(p)
    run.__module__ = gen.__module__
    return run


GENERATORS = {k: _tidied(g) for k, g in GENERATORS.items()}
