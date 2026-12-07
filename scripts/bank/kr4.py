"""КР4: производные (сложная функция, дробь, логарифмическое дифференцирование, неявная функция, касательная и нормаль)
+ вариации: параметрическая функция и вторая производная.

Ответ — выражение (kind 'expr'): эталон в синтаксисе mathjs и точки, где он определён; приложение сравнивает ввод
с эталоном численно. Генератор считает производную «по правилам» (как на бумаге) и сверяет её
с численной производной исходной функции (mpmath.diff, 30 знаков) во всех точках проверки.
"""
from __future__ import annotations

import random

import mpmath as mp
import sympy as sp

from .common import check, mistake

TYPES = {
    "deriv-chain": {"kr": 4, "topic": "Производные", "title": "Производная сложной функции", "variation": False},
    "deriv-quotient": {"kr": 4, "topic": "Производные", "title": "Производная дроби", "variation": False},
    "deriv-log": {"kr": 4, "topic": "Производные", "title": "Логарифмическое дифференцирование", "variation": False},
    "deriv-implicit": {"kr": 4, "topic": "Производные", "title": "Производная неявной функции", "variation": False},
    "tangent-normal": {"kr": 4, "topic": "Касательная и нормаль", "title": "Касательная и нормаль к графику", "variation": False},
    "deriv-param": {"kr": 4, "topic": "Производные", "title": "Производная параметрической функции", "variation": True},
    "deriv-higher": {"kr": 4, "topic": "Производные", "title": "Вторая производная", "variation": True},
}

X = sp.Symbol("x", real=True)
Y = sp.Symbol("y", real=True)
T = sp.Symbol("t", real=True)
U = sp.Symbol("u")
YP = sp.Symbol("y'")

mp.mp.dps = 30


class Retry(Exception):
    """Вариант некрасивый — пробуем следующий seed."""


def rint(rng: random.Random, lo: int, hi: int, nonzero: bool = False) -> int:
    while True:
        v = rng.randint(lo, hi)
        if v != 0 or not nonzero:
            return v


# ───────────── запись ─────────────

def rtex(e) -> str:
    """LaTeX в русской записи: tg, ctg, arctg, arcctg, ln."""
    s = sp.latex(e, inv_trig_style="full", ln_notation=True)
    return (s.replace("\\tan", "\\operatorname{tg}").replace("\\cot", "\\operatorname{ctg}")
             .replace("\\arctan", "\\operatorname{arctg}").replace("\\operatorname{arccot}", "\\operatorname{arcctg}"))


def ptex(e) -> str:
    """LaTeX в скобках, если это сумма или отрицательное."""
    t = rtex(e)
    return f"\\left({t}\\right)" if isinstance(e, sp.Add) or t.startswith("-") else t


def mj(e) -> str:
    """Выражение в синтаксисе mathjs."""
    return sp.sstr(e).replace("**", "^")


def lin(c: int) -> str:
    """x − c в LaTeX: x - 3, x + 2, x."""
    return "x" if c == 0 else (f"x - {c}" if c > 0 else f"x + {-c}")


# ───────────── числа и точки ─────────────

def realval(f, *args):
    """Значение функции mpmath: вещественное конечное и не огромное, иначе None."""
    try:
        v = mp.mpmathify(f(*args))
    except (ZeroDivisionError, ValueError, OverflowError, TypeError):
        return None
    if isinstance(v, mp.mpc):
        if abs(v.imag) > mp.mpf(10) ** -20 * max(1, abs(v.real)):
            return None
        v = v.real
    if not mp.isfinite(v) or abs(v) > 10**6:
        return None
    return v


def pick_points(rng: random.Random, exprs, var, lo: float, hi: float, n: int = 5) -> list[list[float]]:
    """n точек на [lo, hi], где все выражения определены, вещественны и не огромны."""
    fs = [sp.lambdify(var, e, "mpmath") for e in exprs]
    pts: list[float] = []
    for _ in range(300):
        if len(pts) == n:
            break
        x = round(rng.uniform(lo, hi), 2)
        if any(abs(x - p) < 0.04 for p in pts):
            continue
        if all(realval(f, mp.mpf(str(x))) is not None for f in fs):
            pts.append(x)
    if len(pts) < n:
        raise Retry()
    return [[p] for p in sorted(pts)]


def values_at(e, vars_, points):
    f = sp.lambdify(vars_, e, "mpmath")
    return [realval(f, *[mp.mpf(repr(c)) for c in p]) for p in points]


def differs(a, b, vars_, points) -> bool:
    """Выражения заметно различаются хотя бы в одной точке — иначе ошибку не отличить от ответа."""
    va, vb = values_at(a, vars_, points), values_at(b, vars_, points)
    return any(x is None or y is None or abs(x - y) > 1e-4 * max(1, abs(y)) for x, y in zip(va, vb))


def check_derivative(f, d, points, order: int = 1) -> None:
    """Независимая проверка: численная производная f совпадает с d во всех точках."""
    ff = sp.lambdify(X, f, "mpmath")
    fd = sp.lambdify(X, d, "mpmath")
    for (x,) in points:
        x = mp.mpf(str(x))
        num = mp.diff(ff, x, order)
        val = realval(fd, x)
        check(val is not None, "производная не определена в точке проверки")
        check(abs(num - val) <= mp.mpf(10) ** -12 * max(1, abs(val)), f"производная не сошлась с численной: {num} ≠ {val}")


def expr_spec(label: str, prefix: str, value, tex: str, vars_: list[str], points, domain=None) -> dict:
    """domain — исходные функции: режим «значение в точке» берёт x₀ только там, где они определены (вещественны)."""
    # |x| и sign(x) получаются из √(u²) — такие варианты некрасивы
    if not isinstance(value, str) and value.has(sp.Abs, sp.sign, sp.Piecewise):
        raise Retry()
    return {"kind": "expr", "label": label, "vars": vars_, "value": value if isinstance(value, str) else mj(value),
            "points": points, "prefix": prefix, "tex": tex, **({"domain": [mj(d) for d in domain]} if domain else {})}


def add_mistake(mistakes: list, answer: int, ans, wrong, vars_, points, mid: str, title: str, explanation: str) -> None:
    """Ошибка попадает в банк, только если отличима от ответа и определена во всех точках."""
    if not differs(wrong, ans, vars_, points) or any(v is None for v in values_at(wrong, vars_, points)):
        return
    if any(m["answer"] == answer and m["value"] == mj(wrong) for m in mistakes):
        return
    mistakes.append(mistake(answer, mid, title, explanation, mj(wrong)))


def same(a, b) -> bool:
    return sp.simplify(a - b) == 0


# ───────────── 1. сложная функция ─────────────

def inner_pool(rng: random.Random):
    """Внутренняя функция с производной ≠ 1 (иначе «забыл производную внутренней» не отличить)."""
    a = rng.choice([2, 3, 4, 5])
    c = rint(rng, 1, 5)
    return rng.choice([X / a, a * X, a * X + rint(rng, -4, 4, True), X**2 + c, X**3, sp.sqrt(X), a * X**2, 1 / X])


OUTER = {
    "sin": sp.sin, "cos": sp.cos, "tg": sp.tan, "ctg": sp.cot, "arctg": sp.atan, "exp": sp.exp, "ln": sp.log, "sqrt": sp.sqrt,
}
# «верхний этаж»: степень, корень или логарифм от всей середины
TOP = {
    "sq": lambda u: u**2, "cube": lambda u: u**3, "sqrt": sp.sqrt, "ln": sp.log, "exp": sp.exp, "arctg": sp.atan,
}

PDF_CHAIN = sp.cos(sp.sin(X / 3)) ** 2


def chain_factors(levels):
    """levels = [L0, L1, ..., Ln] (функции от U, последняя — от X); y = L0(L1(…Ln(x))). Возвращает y и множители цепочки."""
    inner = levels[-1]
    y = inner
    pieces = [inner]
    for L in reversed(levels[:-1]):
        y = L(y)
        pieces.append(y)
    pieces.reverse()  # pieces[i] — функция i-го этажа от x
    factors = []
    for i, L in enumerate(levels[:-1]):
        factors.append(sp.diff(L(U), U).subs(U, pieces[i + 1]))
    factors.append(sp.diff(inner, X))
    return y, factors


def gen_deriv_chain(rng: random.Random) -> dict:
    form = rng.choice(["nest", "nest", "product"])
    mistakes: list = []
    if form == "nest":
        top = rng.choice(list(TOP))
        mid = rng.choice([k for k in OUTER if k != top])
        g = inner_pool(rng)
        levels = [TOP[top], OUTER[mid], g]
        y, factors = chain_factors(levels)
        if same(y, PDF_CHAIN) or y.has(sp.Abs) or (top in ("sq", "cube") and mid == "sqrt") or (top == "exp" and mid == "ln") or (top == "ln" and mid == "exp"):
            raise Retry()
        ans = sp.Mul(*factors)
        pts = pick_points(rng, [y, ans, ans / factors[-1]], X, -2.5, 2.5)
        check_derivative(y, ans, pts)
        names = ["внешняя", "промежуточная", "внутренняя"]
        steps = [
            "Функция сложная, «этажи» снаружи внутрь: " + ", ".join(
                f"{names[i]} — ${rtex(levels[i](U)).replace('u', '\\square')}$" if i < len(levels) - 1 else f"{names[i]} — ${rtex(g)}$"
                for i in range(len(levels))) + ". Производная — произведение производных всех этажей, каждая берётся от того, что стоит внутри неё.",
            "$$y' = " + " \\cdot ".join(ptex(f) for f in factors) + ".$$",
            f"$$y' = {rtex(ans)}$$",
        ]
        add_mistake(mistakes, 0, ans, ans / factors[-1], [X], pts, "no-inner", "Забыта производная внутренней функции",
                    f"Цепочка не доведена до конца: последний множитель — производная самой внутренней функции $({rtex(g)})' = {rtex(factors[-1])}$. "
                    "Дифференцируем, пока не дойдём до $x$.")
        hint = "Разберите функцию на этажи снаружи внутрь и перемножьте производные всех этажей: $(f(g(h(x))))' = f'(g(h))\\cdot g'(h)\\cdot h'(x)$."
    else:
        g1, g2 = inner_pool(rng), inner_pool(rng)
        f1 = rng.choice(["exp", "sqrt", "ln", "arctg", "sin", "cos"])
        f2 = rng.choice([k for k in ["sin", "cos", "tg", "arctg", "exp", "ln"] if k != f1])
        A, B = OUTER[f1](g1), OUTER[f2](g2)
        p = rng.choice([1, 1, 2])
        if p == 2:
            B = B**2
        y = A * B
        dA, dB = sp.diff(A, X), sp.diff(B, X)
        ans = dA * B + A * dB
        pts = pick_points(rng, [y, ans, dA * dB], X, -2.5, 2.5)
        check_derivative(y, ans, pts)
        steps = [
            f"Произведение $u\\cdot v$, где $u = {rtex(A)}$, $v = {rtex(B)}$: $(uv)' = u'v + uv'$. Каждый множитель — сложная функция.",
            f"$u' = {rtex(dA)}$, $\\quad v' = {rtex(dB)}$.",
            f"$$y' = {rtex(ans)}$$",
        ]
        add_mistake(mistakes, 0, ans, dA * dB, [X], pts, "prod-rule", "Производная произведения — не произведение производных",
                    "$(uv)' = u'v + uv'$, а не $u'v'$.")
        hint = "Сначала правило произведения $(uv)' = u'v + uv'$, потом цепочка для каждого множителя."
    if not sp.simplify(ans).has(X):  # arctg(tg u) = u и т. п. — производная-константа, задача вырожденная
        raise Retry()
    return {
        "statement": f"Вычислить производную $y'$ функции $$y = {rtex(y)}.$$",
        "answers": [expr_spec("производная", "y' =", ans, rtex(ans), ["x"], pts, [y])],
        "hint": hint,
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 2. дробь ─────────────

PDF_QUOT = 3 ** sp.acot(X) / (sp.tan(3 * X) + X**2)


def gen_deriv_quotient(rng: random.Random) -> dict:
    a = rng.choice([2, 3, 5, 7])
    k = rng.choice([2, 3, 4])
    inv = rng.choice([sp.atan, sp.acot, sp.asin, sp.acos])
    uform = rng.choice(["pow", "pow", "inv", "exp"])
    if uform == "pow":
        u = a ** inv(X)
    elif uform == "inv":
        u = inv(X / k if inv in (sp.asin, sp.acos) else k * X)
    else:
        u = sp.exp(k * X) if rng.random() < 0.5 else a ** (k * X)
    b, m, c = rng.choice([2, 3, 4]), rng.choice([2, 3]), rint(rng, -4, 4, True)
    vform = rng.choice(["trig", "exp", "poly", "ln"] if uform != "exp" else ["trig", "invpoly"])
    if vform == "trig":
        v = rng.choice([sp.tan, sp.cot, sp.sin, sp.cos])(b * X) + X**m
    elif vform == "exp":
        v = sp.exp(b * X) + c if rng.random() < 0.5 else a ** X + X**m
    elif vform == "poly":
        v = X**m + abs(c)
    elif vform == "ln":
        v = sp.log(X**2 + abs(c)) + X
    else:
        v = rng.choice([sp.atan, sp.acot])(X) + abs(c)
    y = u / v
    if same(y, PDF_QUOT):
        raise Retry()
    du, dv = sp.diff(u, X), sp.diff(v, X)
    ans = (du * v - u * dv) / v**2
    lo, hi = (-0.95, 0.95) if inv in (sp.asin, sp.acos) and uform != "exp" else (-2.5, 2.5)
    wrong_sq = (du * v - u * dv) / v
    mistakes: list = []
    pts = pick_points(rng, [y, ans, 1 / v, 1 / dv if dv != 0 else v], X, lo, hi)
    if any(abs(r) < 0.05 for r in values_at(v, [X], pts)):
        raise Retry()
    check_derivative(y, ans, pts)
    tex = f"\\frac{{{ptex(du)}\\cdot {ptex(v)} - {ptex(u)}\\cdot {ptex(dv)}}}{{{ptex(v)}^2}}"
    steps = [
        f"Дробь $\\frac uv$: $u = {rtex(u)}$, $v = {rtex(v)}$. Формула $\\left(\\frac uv\\right)' = \\frac{{u'v - uv'}}{{v^2}}$.",
        f"$u' = {rtex(du)}$" + (f" (показательная функция: $(a^w)' = a^w\\ln a\\cdot w'$)" if uform == "pow" else "") + f", $\\quad v' = {rtex(dv)}$.",
        f"$$y' = {tex}$$",
    ]
    add_mistake(mistakes, 0, ans, (u * dv - du * v) / v**2, [X], pts, "quot-order", "Перепутан порядок в числителе",
                "В числителе $u'v - uv'$: сначала производная **числителя**. Перестановка меняет знак ответа.")
    add_mistake(mistakes, 0, ans, wrong_sq, [X], pts, "no-square", "Знаменатель не возведён в квадрат", "В знаменателе $v^2$, а не $v$.")
    if uform == "pow":
        du_bad = du / sp.log(a)
        add_mistake(mistakes, 0, ans, (du_bad * v - u * dv) / v**2, [X], pts, "no-ln-a", "Потерян множитель $\\ln a$",
                    f"$(a^w)' = a^w\\ln a\\cdot w'$: у ${rtex(u)}$ в производной есть множитель $\\ln {a}$.")
    return {
        "statement": f"Вычислить производную $y'$ функции $$y = {rtex(y)}.$$",
        "answers": [expr_spec("производная", "y' =", ans, tex, ["x"], pts, [y])],
        "hint": "Производная дроби: $\\left(\\frac uv\\right)' = \\frac{u'v - uv'}{v^2}$. Не забудьте: $(a^w)' = a^w\\ln a\\cdot w'$, "
                "$(\\operatorname{arctg} x)' = \\frac1{1 + x^2}$, $(\\operatorname{arcctg} x)' = -\\frac1{1 + x^2}$, $(\\arcsin x)' = \\frac1{\\sqrt{1 - x^2}}$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 3. логарифмическое дифференцирование ─────────────

PDF_LOG = X**3 * sp.sqrt((X - 1) / ((X + 2) * (X - 2) ** sp.Rational(1, 5)))


def root_tex(n: int, body: str) -> str:
    return f"\\sqrt{{{body}}}" if n == 2 else f"\\sqrt[{n}]{{{body}}}"


def gen_deriv_log(rng: random.Random) -> dict:
    form = rng.choice(["roots", "roots", "prod", "powexp"])
    if form == "roots":
        p, n, m = rng.choice([2, 3, 4]), rng.choice([2, 3]), rng.choice([3, 5])
        a, b, c = rint(rng, -3, 3, True), rint(rng, -3, 3, True), rint(rng, -3, 3, True)
        if a == c or a == -b or c == -b:
            raise Retry()
        y = X**p * ((X - a) / ((X + b) * (X - c) ** sp.Rational(1, m))) ** sp.Rational(1, n)
        if same(y, PDF_LOG):
            raise Retry()
        ytex = f"x^{{{p}}}{root_tex(n, f'\\frac{{{lin(a)}}}{{({lin(-b)})\\,{root_tex(m, lin(c))}}}')}"
        terms = [(sp.Integer(p), X), (sp.Rational(1, n), X - a), (sp.Rational(-1, n), X + b), (sp.Rational(-1, n * m), X - c)]
        lny = f"{p}\\ln x + \\frac1{{{n}}}\\Bigl(\\ln({lin(a)}) - \\ln({lin(-b)}) - \\frac1{{{m}}}\\ln({lin(c)})\\Bigr)"
        lo = max(a, c, -b, 0) + 0.3
        bounds = (lo, lo + 3)
    elif form == "prod":
        a, b, c = rint(rng, -3, 3, True), rint(rng, -3, 3, True), rint(rng, -3, 3, True)
        p, q, n = rng.choice([2, 3, 4]), rng.choice([2, 3]), rng.choice([2, 3, 5])
        if len({-a, b, -c}) < 3:
            raise Retry()
        y = (X + a) ** p * (X - b) ** sp.Rational(1, n) / (X + c) ** q
        ytex = f"\\frac{{({lin(-a)})^{{{p}}}\\,{root_tex(n, lin(b))}}}{{({lin(-c)})^{{{q}}}}}"
        terms = [(sp.Integer(p), X + a), (sp.Rational(1, n), X - b), (sp.Integer(-q), X + c)]
        lny = f"{p}\\ln({lin(-a)}) + \\frac1{{{n}}}\\ln({lin(b)}) - {q}\\ln({lin(-c)})"
        lo = max(-a, b, -c) + 0.3
        bounds = (lo, lo + 3)
    else:
        base = rng.choice([("sin", sp.sin(X), (0.1, 3.0)), ("x", X, (0.1, 4.0)), ("x2", X**2 + 1, (-2.5, 2.5)),
                           ("ln", sp.log(X), (1.1, 5.0)), ("arctg", sp.atan(X), (0.1, 4.0)), ("cos", sp.cos(X), (-1.4, 1.4))])
        expo = rng.choice([X, sp.sin(X), X**2, sp.log(X), 1 / X, sp.sqrt(X), sp.tan(X), sp.cos(X)])
        _, u, bounds = base
        if expo == u or (base[0] == "x" and expo in (X, 1 / X)):
            raise Retry()
        y = u**expo
        ytex = f"{ptex(u)}^{{{rtex(expo)}}}"
        du, dv = sp.diff(u, X), sp.diff(expo, X)
        lny = f"{rtex(expo)}\\cdot\\ln {ptex(u)}"
        terms = None
        S = dv * sp.log(u) + expo * du / u
        stex = f"{ptex(dv)}\\ln {ptex(u)} + {ptex(expo)}\\cdot\\frac{{{rtex(du)}}}{{{rtex(u)}}}"
    if terms is not None:
        S = sum(k / e for k, e in terms)
        parts = []
        for k, e in terms:
            num, den = sp.fraction(sp.Rational(k))
            body = f"\\frac{{{abs(num)}}}{{{den if den != 1 else ''}{'' if den == 1 else '('}{rtex(e)}{'' if den == 1 else ')'}}}"
            parts.append(("- " if k < 0 else "+ ") + body)
        stex = " ".join(parts).lstrip("+ ").strip()
    ans = y * S
    pts = pick_points(rng, [y, ans, S], X, *bounds)
    check_derivative(y, ans, pts)
    tex = f"{ytex}\\left({stex}\\right)"
    mistakes: list = []
    add_mistake(mistakes, 0, ans, S, [X], pts, "log-forgot-y", "Забыли умножить на $y$",
                "Логарифмическое дифференцирование даёт $\\frac{y'}{y} = (\\ln y)'$. Чтобы получить $y'$, правую часть надо умножить на саму функцию $y$.")
    steps = [
        f"Логарифмируем: $$\\ln y = {lny}.$$" + (" Логарифм превратил произведение и корни в сумму." if form != "powexp" else " Степень с переменным показателем стала произведением."),
        f"Дифференцируем обе части (слева — сложная функция: $(\\ln y)' = \\frac{{y'}}{{y}}$): $$\\frac{{y'}}{{y}} = {stex}.$$",
        f"Умножаем на $y$: $$y' = {tex}$$",
    ]
    return {
        "statement": f"Вычислить производную $y'$ функции $$y = {ytex}$$ методом логарифмического дифференцирования.",
        "answers": [expr_spec("производная", "y' =", ans, tex, ["x"], pts, [y])],
        "hint": "Прологарифмируйте: $\\ln y$ — сумма логарифмов множителей (корень $\\sqrt[n]{\\;}$ даёт множитель $\\frac1n$). "
                "Продифференцируйте: $(\\ln y)' = \\frac{y'}{y}$, и умножьте результат на $y$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 4. неявная функция ─────────────

def implicit_templates(rng: random.Random):
    a, b, c = rint(rng, 1, 4), rint(rng, -3, 3, True), rng.choice([1, 2, 3])
    return rng.choice([
        (a * X * Y, sp.atan(X / (c * Y))),
        (a * X * Y, sp.acot(X / (c * Y))),
        (sp.exp(X * Y), a * X + b * Y),
        (X**3 + Y**3, (a + 1) * X * Y),
        (sp.sin(c * X + Y), a * X * Y),
        (sp.log(X**2 + Y**2), a * sp.atan(Y / X)),
        (X**2 + X * Y * b + Y**2, sp.Integer(a + 3)),
        (X * sp.exp(Y) + Y * sp.exp(X), sp.Integer(a)),
        (sp.cos(X * Y), b * X + a * Y),
        (Y**2, X + sp.log(Y / X) * a),
        (Y, b * X + a * sp.atan(Y)),
        (sp.exp(Y), X * Y + a),
        (X**2 * Y**2, X + b * Y),
        (sp.log(Y) + X / Y, sp.Integer(b)),
        (sp.sqrt(X * Y), a * X + c * Y**2 - b),
    ])


PDF_IMPL = (X * Y, sp.atan(X / Y))


def curve_points(rng: random.Random, F, Fy, ans, n: int = 5) -> list[list[float]]:
    """Точки (x, y) на кривой F = 0: x — «красивое» число, y — корень findroot; F_y ≠ 0, ответ определён."""
    f = sp.lambdify((X, Y), F, "mpmath")
    fy = sp.lambdify((X, Y), Fy, "mpmath")
    fa = sp.lambdify((X, Y), ans, "mpmath")
    xs = [round(v * 0.25, 2) for v in range(-10, 11) if v != 0]
    rng.shuffle(xs)
    pts: list[list[float]] = []
    for x0 in xs:
        if len(pts) == n:
            break
        for start in rng.sample([-3, -1.5, -0.6, 0.4, 1.1, 2.5], 6):
            try:
                y0 = mp.findroot(lambda yy: f(mp.mpf(str(x0)), yy), mp.mpf(start))
            except (ValueError, ZeroDivisionError, TypeError):
                continue
            if isinstance(y0, mp.mpc):
                if abs(y0.imag) > 1e-20:
                    continue
                y0 = y0.real
            if abs(y0) > 6 or abs(y0) < 0.05:
                continue
            xm = mp.mpf(str(x0))
            v = realval(f, xm, y0)
            if v is None or abs(v) > 1e-20 or realval(fa, xm, y0) is None:
                continue
            g = realval(fy, xm, y0)
            if g is None or abs(g) < 0.05:
                continue
            pts.append([x0, float(y0)])
            break
    if len(pts) < 4:
        raise Retry()
    return pts


def gen_deriv_implicit(rng: random.Random) -> dict:
    lhs, rhs = implicit_templates(rng)
    if same(lhs - PDF_IMPL[0], 0) and same(rhs - PDF_IMPL[1], 0):
        raise Retry()
    F = lhs - rhs
    Fx, Fy = sp.diff(F, X), sp.diff(F, Y)
    ans = sp.factor(sp.together(-Fx / Fy))
    pts = curve_points(rng, F, Fy, ans)
    # независимая проверка: численно дифференцируем y(x), найденный решением уравнения
    f = sp.lambdify((X, Y), F, "mpmath")
    fa = sp.lambdify((X, Y), ans, "mpmath")
    for x0, y0 in pts:
        y0m = mp.mpf(repr(y0))
        yfun = lambda xx: mp.findroot(lambda yy: f(xx, yy), y0m)  # noqa: E731
        num = mp.diff(yfun, mp.mpf(repr(x0)))
        val = realval(fa, mp.mpf(repr(x0)), y0m)
        check(val is not None and abs(num - val) <= 1e-9 * max(1, abs(val)), f"неявная: {num} ≠ {val}")
    dl = sp.diff(lhs, X) + sp.diff(lhs, Y) * YP
    dr = sp.diff(rhs, X) + sp.diff(rhs, Y) * YP
    coef = sp.together(sp.diff(lhs, Y) - sp.diff(rhs, Y))
    rest = sp.together(sp.diff(rhs, X) - sp.diff(lhs, X))
    mistakes: list = []
    add_mistake(mistakes, 0, ans, -ans, [X, Y], pts, "implicit-sign", "Потерян знак",
                "Если переносить всё в одну часть, $y' = -\\frac{F'_x}{F'_y}$ — с минусом. Надёжнее собирать слагаемые с $y'$ слева, остальные справа, следя за знаками.")
    tex = rtex(ans)
    steps = [
        f"Дифференцируем обе части по $x$, помня, что $y = y(x)$: производная любого выражения от $y$ получает множитель $y'$ (цепочка). $$\\left({rtex(lhs)}\\right)' = \\left({rtex(rhs)}\\right)' \\;\\Rightarrow\\; {rtex(dl)} = {rtex(dr)}.$$",
        f"Слагаемые с $y'$ — влево, остальные — вправо: $$y'\\cdot{ptex(coef)} = {rtex(rest)}.$$",
        f"$$y' = {tex}$$",
    ]
    return {
        "statement": f"Вычислить производную $y'_x$ функции $y = y(x)$, заданной неявно уравнением $${rtex(lhs)} = {rtex(rhs)}.$$",
        "answers": [expr_spec("производная", "y'_x =", ans, tex, ["x", "y"], pts)],
        "hint": "Продифференцируйте обе части по $x$, считая $y$ функцией: $(y^2)' = 2yy'$, $(xy)' = y + xy'$, $(e^y)' = e^yy'$. Затем выразите $y'$. Ответ — через $x$ и $y$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 5. касательная и нормаль ─────────────

def line_tex(y0, k, x0: int) -> str:
    """y0 + k(x − x0) без раскрытия скобок."""
    xpart = "x" if x0 == 0 else f"\\left({lin(x0)}\\right)"
    if k == 1:
        kpart = f"+ {xpart}"
    elif k == -1:
        kpart = f"- {xpart}"
    else:
        neg = sp.sympify(k).could_extract_minus_sign()
        kpart = f"{'-' if neg else '+'} {ptex(-k if neg else k) if isinstance(-k if neg else k, sp.Add) else rtex(-k if neg else k)}{xpart}"
    head = "" if y0 == 0 else rtex(y0) + " "
    out = f"{head}{kpart}".strip()
    return out[2:] if out.startswith("+ ") else out


PDF_TAN = (3 ** (X**2 - 4) * sp.cos(8 - X**3), 2)


def gen_tangent_normal(rng: random.Random) -> dict:
    x0 = rint(rng, -3, 3)
    form = rng.choice(["expcos", "rational", "sqrt", "lnexp", "xexp", "atan"])
    if form == "expcos":
        a = rng.choice([2, 3, 5])
        if x0 == 0:
            raise Retry()
        f = a ** (X**2 - x0**2) * rng.choice([sp.cos, sp.sin])(x0**3 - X**3) if rng.random() < 0.6 else a ** (X**2 - x0**2) + sp.sin(x0**3 - X**3)
    elif form == "rational":
        b, c = rint(rng, -4, 4), rint(rng, -3, 3, True)
        if x0 + c == 0:
            raise Retry()
        f = (X**2 + b) / (X + c)
    elif form == "sqrt":
        r = rng.choice([2, 3, 4, 5])
        if abs(x0) >= r:
            raise Retry()
        f = sp.sqrt(X**2 + r**2 - x0**2)
    elif form == "lnexp":
        m = rint(rng, 1, 3)
        f = sp.log(X**2 - x0**2 + 1) + m * sp.exp(X - x0)
    elif form == "xexp":
        a = rint(rng, -2, 2, True)
        f = X * sp.exp(a * (X - x0))
    else:
        c = rint(rng, 1, 3)
        f = sp.atan(X - x0) * (X**2 + c)
    if same(f, PDF_TAN[0]) and x0 == PDF_TAN[1]:
        raise Retry()
    # expand_log: 6·ln 3, а не ln 729
    y0 = sp.expand_log(sp.nsimplify(sp.simplify(f.subs(X, x0))), force=True)
    d = sp.diff(f, X)
    k = sp.expand_log(sp.simplify(d.subs(X, x0)), force=True)
    if k == 0 or not k.is_real or not y0.is_real or abs(float(k)) > 60 or abs(float(y0)) > 60:
        raise Retry()
    # независимо: численная производная в x0
    num = mp.diff(sp.lambdify(X, f, "mpmath"), mp.mpf(x0))
    check(abs(num - mp.mpf(sp.N(k, 30))) < 1e-15 * max(1, abs(num)), "касательная: k не сошёлся с численной производной")
    tangent = y0 + k * (X - x0)
    normal = y0 - (X - x0) / k
    pts = [[round(x0 + dx, 2)] for dx in (-1.3, 0.7, 2.1, -2.6)]
    ttex, ntex = line_tex(y0, k, x0), line_tex(y0, -1 / k, x0)
    mistakes: list = []
    add_mistake(mistakes, 1, normal, y0 + (X - x0) / k, [X], pts, "normal-slope", "Угловой коэффициент нормали без минуса",
                "Нормаль перпендикулярна касательной: $k_{\\text{норм}} = -\\frac{1}{k_{\\text{кас}}}$. Без минуса прямая не перпендикулярна.")
    add_mistake(mistakes, 1, normal, y0 - k * (X - x0), [X], pts, "normal-k", "У нормали взят коэффициент $-k$ вместо $-\\frac1k$",
                "Перпендикулярность: $k_1k_2 = -1$, поэтому $k_{\\text{норм}} = -\\frac1k$, а не $-k$.")
    steps = [
        f"Значение в точке: $y_0 = y({x0}) = {rtex(y0)}$.",
        f"Производная: $$y' = {rtex(d)},$$ $y'({x0}) = {rtex(k)}$ — угловой коэффициент касательной.",
        f"Касательная $y = y_0 + y'(x_0)(x - x_0)$: $$y = {ttex}$$",
        f"Нормаль $y = y_0 - \\frac{{1}}{{y'(x_0)}}(x - x_0)$: $$y = {ntex}$$",
    ]
    return {
        "statement": f"Написать уравнения касательной и нормали к графику функции $$y = {rtex(f)}$$ в точке с абсциссой $x_0 = {x0}$.",
        "answers": [
            expr_spec("касательная", "y =", tangent, ttex, ["x"], pts),
            expr_spec("нормаль", "y =", normal, ntex, ["x"], pts),
        ],
        "hint": "Найдите $y_0 = y(x_0)$ и $k = y'(x_0)$. Касательная: $y = y_0 + k(x - x_0)$, нормаль: $y = y_0 - \\frac1k(x - x_0)$. Скобки можно не раскрывать.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── вариации ─────────────

def gen_deriv_param(rng: random.Random) -> dict:
    a, b, k, m = rint(rng, 1, 4), rint(rng, 1, 4), rint(rng, -3, 3, True), rng.choice([1, 2, 3])
    xt, yt, bounds = rng.choice([
        (a * sp.cos(T) ** m, b * sp.sin(T) ** m, (0.1, 1.45)),
        (a * sp.log(1 + T**2), b * (T - sp.atan(T)), (0.1, 3.0)),
        (a * sp.exp(k * T) * sp.cos(T), a * sp.exp(k * T) * sp.sin(T), (-1.2, 1.2)),
        (m * T**2 + a * T, T**3 - abs(k) * T, (0.1, 3.0)),
        (a * (T - sp.sin(T)), b * (1 - sp.cos(T)), (0.2, 3.0)),
        (a * sp.asin(T), b * sp.sqrt(1 - T**2), (0.05, 0.95)),
        (sp.exp(k * T), T**m * sp.exp(-k * T), (-1.5, 1.5)),
        (a * sp.atan(T), b * T**2, (0.1, 3.0)),
        (T**3 + a, b * sp.log(T) + m * T, (0.2, 3.0)),
    ])
    dx, dy = sp.diff(xt, T), sp.diff(yt, T)
    ans = sp.simplify(dy / dx)
    num_, den_ = sp.fraction(ans)
    if den_.could_extract_minus_sign():  # −sin t/(cos t − 1) → sin t/(1 − cos t)
        ans = sp.Mul(-num_, sp.Pow(-den_, -1), evaluate=False)
    pts = pick_points(rng, [ans, dx / dy, 1 / dx], T, *bounds)
    fx, fy, fa = (sp.lambdify(T, e, "mpmath") for e in (xt, yt, ans))
    for (t,) in pts:
        tm, h = mp.mpf(str(t)), mp.mpf(10) ** -12
        num = (fy(tm + h) - fy(tm - h)) / (fx(tm + h) - fx(tm - h))
        check(abs(num - fa(tm)) < 1e-8 * max(1, abs(num)), "параметрическая: не сошлось")
    mistakes: list = []
    add_mistake(mistakes, 0, ans, dx / dy, [T], pts, "param-flip", "Перевёрнута дробь",
                "$y'_x = \\frac{y'_t}{x'_t}$: сверху производная **игрека**.")
    if not sp.simplify(ans).has(T):  # кривая — отрезок прямой, производная-константа: вырожденный вариант
        raise Retry()
    return {
        "statement": f"Найти производную $y'_x$ функции, заданной параметрически: $$x = {rtex(xt)},\\quad y = {rtex(yt)}.$$",
        "answers": [expr_spec("производная", "y'_x =", ans, rtex(ans), ["t"], pts, [xt, yt])],
        "hint": "$y'_x = \\dfrac{y'_t}{x'_t}$. Ответ — через $t$.",
        "steps": [
            f"$x'_t = {rtex(dx)}$, $\\quad y'_t = {rtex(dy)}$.",
            f"$$y'_x = \\frac{{y'_t}}{{x'_t}} = \\frac{{{rtex(dy)}}}{{{rtex(dx)}}} = {rtex(ans)}$$",
        ],
        "mistakes": mistakes,
    }


def gen_deriv_higher(rng: random.Random) -> dict:
    k, c, a, m = rng.choice([2, 3, -2, -1, 1]), rint(rng, 1, 4), rint(rng, 1, 3), rng.choice([1, 2, 3])
    trig = rng.choice([sp.sin, sp.cos])
    f = rng.choice([
        X**m * sp.exp(k * X), X**m * trig(k * X), sp.exp(k * X) * trig(c * X), sp.log(a * X**2 + c),
        X**m * sp.atan(k * X), X**m * sp.log(X), sp.log(X) / X**m, sp.sqrt(a * X**2 + c),
        (X + k) / (X**2 + c), sp.exp(-c * X**2) * a, sp.atan(k * X) + a * X**2,
    ])
    d1 = sp.diff(f, X)
    d2 = sp.simplify(sp.diff(d1, X))
    pts = pick_points(rng, [f, d1, d2], X, 0.1, 2.5)
    check_derivative(f, d2, pts, 2)
    mistakes: list = []
    add_mistake(mistakes, 0, d2, d1, [X], pts, "higher-first", "Найдена только первая производная", "$y'' = (y')'$: первую производную надо продифференцировать ещё раз.")
    return {
        "statement": f"Найти вторую производную $y''$ функции $$y = {rtex(f)}.$$",
        "answers": [expr_spec("вторая производная", "y'' =", d2, rtex(d2), ["x"], pts, [f])],
        "hint": "$y'' = (y')'$: найдите $y'$ и продифференцируйте ещё раз. Упрощать необязательно.",
        "steps": [
            f"$$y' = {rtex(d1)}.$$",
            f"Дифференцируем ещё раз и упрощаем: $$y'' = {rtex(d2)}$$",
        ],
        "mistakes": mistakes,
    }


GENERATORS = {
    "deriv-chain": gen_deriv_chain,
    "deriv-quotient": gen_deriv_quotient,
    "deriv-log": gen_deriv_log,
    "deriv-implicit": gen_deriv_implicit,
    "tangent-normal": gen_tangent_normal,
    "deriv-param": gen_deriv_param,
    "deriv-higher": gen_deriv_higher,
}
