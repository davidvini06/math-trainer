"""КР2: векторы, прямая и плоскость (+ проекция точки на плоскость для экзамена).

Каждый генератор строит задачу «от ответа» (целые точки, удобные параметры), решает её так, как решают на бумаге,
и сверяет ответ со вторым независимым способом (sympy.geometry, формула Кэли — Менгера, Герон через матрицу Грама…).
"""
from __future__ import annotations

import math
import random
from functools import reduce

import sympy as sp
from sympy.geometry import Line2D, Line3D, Plane, Point2D, Point3D

from .common import check, lin_tex, mistake, number_spec, sstr, tnum, tpar

TYPES = {
    "vec-length": {"kr": 2, "topic": "Векторы", "title": "Длина вектора $\\alpha\\vec a + \\beta\\vec b$", "variation": False},
    "tetra-volume": {"kr": 2, "topic": "Векторы", "title": "Объём тетраэдра", "variation": False},
    "tetra-height": {"kr": 2, "topic": "Векторы", "title": "Высота тетраэдра", "variation": True},
    "tetra-face-area": {"kr": 2, "topic": "Векторы", "title": "Площадь грани тетраэдра", "variation": True},
    "sym-point-line": {"kr": 2, "topic": "Прямая на плоскости", "title": "Точка, симметричная относительно прямой", "variation": False},
    "dist-point-line": {"kr": 2, "topic": "Прямая на плоскости", "title": "Расстояние от точки до прямой", "variation": True},
    "line-plane": {"kr": 2, "topic": "Прямая и плоскость", "title": "Взаимное расположение прямой и плоскости", "variation": False},
    "plane-perp-two": {"kr": 2, "topic": "Плоскость", "title": "Плоскость через точку $\\perp$ двум плоскостям", "variation": False},
    "plane-three-points": {"kr": 2, "topic": "Плоскость", "title": "Плоскость через три точки", "variation": True},
    "plane-point-line": {"kr": 2, "topic": "Плоскость", "title": "Плоскость через точку и прямую", "variation": True},
    "plane-two-points-perp": {"kr": 2, "topic": "Плоскость", "title": "Плоскость через две точки $\\perp$ плоскости", "variation": True},
    "plane-parallel-vec-perp": {"kr": 2, "topic": "Плоскость", "title": "Плоскость $\\parallel$ вектору и $\\perp$ плоскости", "variation": True},
    "proj-point-plane": {"kr": "exam", "topic": "Плоскость", "title": "Проекция точки на плоскость (экзамен)", "variation": False},
}

XYZ = ["x", "y", "z"]
XY = ["x", "y"]

LINE_PLANE_CHOICE = [
    {"id": "intersect", "label": "пересекает плоскость"},
    {"id": "parallel", "label": "параллельна плоскости"},
    {"id": "lies", "label": "лежит в плоскости"},
]


class Retry(Exception):
    """Вариант некрасивый — пробуем следующий seed."""


# ───────────── помощники ─────────────

def rint(rng: random.Random, lo: int, hi: int, nonzero: bool = False) -> int:
    while True:
        v = rng.randint(lo, hi)
        if v != 0 or not nonzero:
            return v


def rvec(rng: random.Random, n: int = 3, lo: int = -3, hi: int = 3) -> list[int]:
    return [rng.randint(lo, hi) for _ in range(n)]


def sub(a, b):
    return [x - y for x, y in zip(a, b)]


def add(a, b):
    return [x + y for x, y in zip(a, b)]


def scale(k, a):
    return [k * x for x in a]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def is_zero(v) -> bool:
    return all(x == 0 for x in v)


def gcd_all(v) -> int:
    return reduce(math.gcd, [abs(int(x)) for x in v], 0)


def primitive(v) -> list[int]:
    """Сокращает целый вектор на НОД, первая ненулевая координата — положительная."""
    g = gcd_all(v) or 1
    w = [int(x) // g for x in v]
    first = next((x for x in w if x != 0), 1)
    return [-x for x in w] if first < 0 else w


def ctex(v) -> str:
    """Координаты: (1;\\ -2;\\ 3)."""
    return "(" + ";\\ ".join(tnum(x) for x in v) + ")"


def ptex(name: str, p) -> str:
    return f"{name}{ctex(p)}"


def eq_tex(coeffs, names, const) -> str:
    """Общее уравнение: 2x - y + 3z - 5 = 0."""
    return lin_tex(coeffs, names, const) + " = 0"


def plane_spec(label: str, n, d, names=XYZ) -> dict:
    v = primitive(list(n) + [d])
    return {"kind": "plane", "label": label, "vars": list(names), "value": [str(x) for x in v], "tex": eq_tex(v[:-1], names, v[-1])}


def vec_spec(label: str, p, names=XYZ) -> dict:
    return {"kind": "vector", "label": label, "names": list(names), "value": [sstr(x) for x in p], "tex": ctex(p)}


def coords_eq_tex(p, names=XYZ) -> str:
    return ",\\ ".join(f"{n} = {tnum(x)}" for n, x in zip(names, p))


def norm_tex(v) -> str:
    """√(a² + b² + c²) = √k (со значением)."""
    s = dot(v, v)
    inner = " + ".join(f"{tpar(x)}^2" for x in v)
    val = sp.sqrt(s)
    return f"\\sqrt{{{inner}}} = " + (f"\\sqrt{{{s}}}" if val.is_rational is False else tnum(val))


def cross_tex(a, b, name: str = "\\vec n", left: str = "") -> str:
    """Векторное произведение через определитель с подстановкой чисел."""
    c = cross(a, b)
    det = (r"\begin{vmatrix} \vec i & \vec j & \vec k \\ " + " & ".join(tnum(x) for x in a) + r" \\ "
           + " & ".join(tnum(x) for x in b) + r" \end{vmatrix}")
    i = f"{tpar(a[1])}\\cdot{tpar(b[2])} - {tpar(a[2])}\\cdot{tpar(b[1])}"
    j = f"{tpar(a[0])}\\cdot{tpar(b[2])} - {tpar(a[2])}\\cdot{tpar(b[0])}"
    k = f"{tpar(a[0])}\\cdot{tpar(b[1])} - {tpar(a[1])}\\cdot{tpar(b[0])}"
    lhs = f"{name} = {left} = " if left else f"{name} = "
    return (f"$${lhs}{det} = \\vec i\\,({i}) - \\vec j\\,({j}) + \\vec k\\,({k}) = {ctex(c)}$$")


def triple_tex(a, b, c, lhs: str) -> tuple[str, int]:
    """Смешанное произведение определителем 3×3 (разложение по первой строке)."""
    M = sp.Matrix([a, b, c])
    d = int(M.det())
    det = r"\begin{vmatrix} " + r" \\ ".join(" & ".join(tnum(x) for x in row) for row in (a, b, c)) + r" \end{vmatrix}"
    minors = [int(M.minor(0, j)) for j in range(3)]
    terms = " ".join(f"{'+' if j != 1 else '-'} {tpar(a[j])}\\cdot{tpar(minors[j])}" for j in range(3)).lstrip("+ ")
    return f"$${lhs} = {det} = {terms} = {d}$$", d


def vec_name(p: str, q: str) -> str:
    return f"\\overrightarrow{{{p}{q}}}"


def canon_tex(M0, s, names=XYZ) -> str:
    """Каноническое уравнение прямой: (x - 1)/2 = (y + 3)/(-1) = z/4."""
    parts = [f"\\frac{{{lin_tex([1], [nm], -x0)}}}{{{tnum(si)}}}" for nm, x0, si in zip(names, M0, s)]
    return " = ".join(parts)


def plane_through_point_steps(n, M, name: str = "M_0") -> list[str]:
    """A(x - x0) + B(y - y0) + C(z - z0) = 0 → раскрываем скобки."""
    d = -dot(n, M)
    terms = []
    for coef, nm, x0 in zip(n, XYZ, M):
        if coef == 0:
            continue
        inner = lin_tex([1], [nm], -x0)
        body = f"({inner})" if x0 != 0 else nm
        c = "" if coef == 1 else "-" if coef == -1 else tnum(coef)
        terms.append((c, body))
    expr = ""
    for k, (c, body) in enumerate(terms):
        if k == 0:
            expr = f"{c}{body}"
        elif c.startswith("-"):
            expr += f" - {c[1:]}{body}"
        else:
            expr += f" + {c}{body}"
    v = primitive(list(n) + [d])
    out = [f"Уравнение плоскости через точку ${ptex(name, M)}$ с нормалью $\\vec n = {ctex(n)}$: "
           f"$$A(x - x_0) + B(y - y_0) + C(z - z_0) = 0:\\quad {expr} = 0.$$"]
    out.append(f"Раскрываем скобки: $$\\boxed{{{eq_tex(v[:-1], XYZ, v[-1])}}}$$")
    return out


def plane_mistakes(n_raw, M, correct) -> list[dict]:
    """Ошибка в знаке j-компоненты векторного произведения: (c₁, +c₂', c₃) вместо (c₁, −c₂', c₃)."""
    out = []
    if n_raw[1] != 0:
        wrong = [n_raw[0], -n_raw[1], n_raw[2]]
        w = primitive(wrong + [-dot(wrong, M)])
        c = primitive(correct)
        if w != c:
            out.append(mistake(0, "cross-j", "Потерял минус у $\\vec j$",
                               "В разложении определителя по первой строке у $\\vec j$ стоит знак «минус»: "
                               "$\\vec a\\times\\vec b = \\vec i\\,(a_yb_z - a_zb_y) \\mathbin{\\color{#ff6b6b}{-}} \\vec j\\,(a_xb_z - a_zb_x) + \\vec k\\,(a_xb_y - a_yb_x)$. "
                               "Проверка за 10 секунд: нормаль должна быть перпендикулярна обоим исходным векторам (скалярное произведение — ноль).",
                               [str(x) for x in w]))
    return out


def plane_point(n, d) -> list:
    """Какая-нибудь точка на n·x + d = 0 (для независимой проверки через sympy.geometry)."""
    i = next(k for k, x in enumerate(n) if x != 0)
    p = [sp.Integer(0)] * len(n)
    p[i] = sp.Rational(-d, n[i])
    return p


# ───────────── 1. длина вектора αa + βb ─────────────

ANGLES = [
    (sp.pi / 3, "\\frac{\\pi}{3}"), (2 * sp.pi / 3, "\\frac{2\\pi}{3}"),
    (sp.pi / 4, "\\frac{\\pi}{4}"), (3 * sp.pi / 4, "\\frac{3\\pi}{4}"),
    (sp.pi / 6, "\\frac{\\pi}{6}"), (5 * sp.pi / 6, "\\frac{5\\pi}{6}"),
    (sp.pi / 2, "\\frac{\\pi}{2}"),
]


def combo_tex(al: int, be: int) -> str:
    return lin_tex([al, be], ["\\vec a", "\\vec b"])


def gen_vec_length(rng: random.Random) -> dict:
    phi, phi_tex = rng.choice(ANGLES[:4] * 3 + ANGLES[4:])
    p, q = rng.randint(1, 5), rng.randint(1, 5)
    al, be = rint(rng, -4, 4, True), rint(rng, -4, 4, True)
    if abs(al) == abs(be) == 1 and rng.random() < 0.7:
        raise Retry()
    cos = sp.cos(phi)
    ab = sp.radsimp(p * q * cos)
    sq = sp.expand(al**2 * p**2 + 2 * al * be * ab + be**2 * q**2)
    if not sq.is_positive:
        raise Retry()
    val = sp.sqrt(sq)
    # независимо: строим векторы в координатах и считаем длину напрямую
    a = sp.Matrix([p, 0])
    b = sp.Matrix([q * sp.cos(phi), q * sp.sin(phi)])
    c = al * a + be * b
    check(sp.simplify(sp.sqrt(c.dot(c)) - val) == 0, "длина αa+βb не совпала с координатной")
    check(abs(float(sp.N(sp.sqrt(c.dot(c)))) - float(sp.N(val))) < 1e-12, "численная проверка длины")

    c_tex = combo_tex(al, be)
    vtex = tnum(val)
    sq_tex = tnum(sq)
    mid = 2 * al * be
    expand = lin_tex([al**2, mid, be**2], ["|\\vec a|^2", "\\,(\\vec a\\cdot\\vec b)", "|\\vec b|^2"])
    if ab != 0:
        subst = f"{al**2}\\cdot{p**2} {'+' if mid > 0 else '-'} {abs(mid)}\\cdot{tpar(ab)} + {be**2}\\cdot{q**2}"
    else:
        subst = f"{al**2}\\cdot{p**2} + {be**2}\\cdot{q**2}"
    root = f"\\sqrt{{{sq_tex}}}"
    steps = [
        f"Длину ищем через скалярный квадрат: $|\\vec c|^2 = \\vec c\\cdot\\vec c$. Раскрываем скобки, как $(u+v)^2$: "
        f"$$|\\vec c|^2 = ({c_tex})\\cdot({c_tex}) = {expand}.$$",
        f"Скалярное произведение: $\\vec a\\cdot\\vec b = |\\vec a|\\,|\\vec b|\\cos\\varphi = {p}\\cdot{q}\\cdot\\cos {phi_tex} = {tnum(ab)}$.",
        f"Подставляем: $$|\\vec c|^2 = {subst} = {sq_tex}.$$",
        f"$|\\vec c| = {root}$" if vtex == root else f"$|\\vec c| = {root} = {vtex}$",
    ]
    mistakes = []
    seen = {sstr(val)}

    def add_m(mid_, title, expl, v):
        v = sp.radsimp(v)
        if v.is_positive is False or v.is_real is False:
            return
        s = sstr(v)
        if s in seen or abs(float(sp.N(v)) - float(sp.N(val))) < 1e-9:
            return
        seen.add(s)
        mistakes.append(mistake(0, mid_, title, expl, s))

    add_m("no-sqrt", "Забыл извлечь корень",
          "$\\vec c\\cdot\\vec c$ — это **квадрат** длины. Последний шаг: $|\\vec c| = \\sqrt{\\vec c\\cdot\\vec c}$.", sq)
    if ab != 0:
        add_m("no-double", "Потерял удвоение в среднем слагаемом",
              "$(\\alpha\\vec a + \\beta\\vec b)^2 = \\alpha^2|\\vec a|^2 + \\mathbf{2}\\alpha\\beta\\,\\vec a\\cdot\\vec b + \\beta^2|\\vec b|^2$ — "
              "как $(u+v)^2 = u^2 + 2uv + v^2$. Слагаемые $\\alpha\\beta\\,\\vec a\\cdot\\vec b$ и $\\beta\\alpha\\,\\vec b\\cdot\\vec a$ одинаковые, их два.",
              sp.sqrt(sp.expand(al**2 * p**2 + al * be * ab + be**2 * q**2)))
        add_m("mid-sign", "Ошибка в знаке среднего слагаемого",
              "Знак среднего слагаемого — это знак $\\alpha\\beta\\cos\\varphi$. Для тупого угла $\\cos\\varphi < 0$, "
              "и разность векторов меняет знак ещё раз. Выпишите $\\alpha$, $\\beta$ и $\\cos\\varphi$ со знаками до подстановки.",
              sp.sqrt(sp.expand(al**2 * p**2 - 2 * al * be * ab + be**2 * q**2)))
    return {
        "statement": f"Найти длину вектора $\\vec c = {c_tex}$, если $|\\vec a| = {p}$, $|\\vec b| = {q}$, "
                     f"а угол между векторами $\\vec a$ и $\\vec b$ равен ${phi_tex}$.",
        "answers": [number_spec("$|\\vec c|$", val)],
        "hint": "Квадрат длины — скалярный квадрат: $|\\vec c|^2 = \\vec c\\cdot\\vec c$. Раскройте скобки как $(u+v)^2$ и подставьте "
                "$\\vec a\\cdot\\vec a = |\\vec a|^2$, $\\vec a\\cdot\\vec b = |\\vec a||\\vec b|\\cos\\varphi$. Не забудьте корень.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 2. тетраэдр ─────────────

def tetra_points(rng: random.Random, max_det: int = 60):
    pts = [rvec(rng, 3, -3, 4) for _ in range(4)]
    A, B, C, D = pts
    if len({tuple(p) for p in pts}) < 4:
        raise Retry()
    ab, ac, ad = sub(B, A), sub(C, A), sub(D, A)
    d = int(sp.Matrix([ab, ac, ad]).det())
    if d == 0 or abs(d) > max_det or is_zero(cross(ab, ac)):
        raise Retry()
    return pts, (ab, ac, ad), d


def cayley_menger_volume(pts) -> sp.Expr:
    """Объём тетраэдра по длинам рёбер: 288·V² = det(матрица Кэли — Менгера). Независим от смешанного произведения."""
    d2 = lambda p, q: sum((x - y) ** 2 for x, y in zip(p, q))  # noqa: E731
    M = sp.zeros(5, 5)
    for i in range(5):
        for j in range(5):
            if i == j:
                M[i, j] = 0
            elif i == 0 or j == 0:
                M[i, j] = 1
            else:
                M[i, j] = d2(pts[i - 1], pts[j - 1])
    return sp.sqrt(sp.Rational(M.det(), 288))


def tetra_statement(pts, what: str, tail: str = "") -> str:
    names = "ABCD"
    return f"{what} с вершинами в точках " + ", ".join(f"${ptex(n, p)}$" for n, p in zip(names, pts)) + tail + "."


def tetra_vectors_step(vecs) -> str:
    names = ["AB", "AC", "AD"]
    return "Векторы, выходящие из вершины $A$: $" + ",\\ ".join(f"{vec_name(n[0], n[1])} = {ctex(v)}" for n, v in zip(names, vecs)) + "$."


def gen_tetra_volume(rng: random.Random) -> dict:
    pts, vecs, d = tetra_points(rng)
    V = sp.Rational(abs(d), 6)
    check(cayley_menger_volume(pts) == V, "объём: смешанное произведение ≠ Кэли — Менгер")
    check(dot(cross(vecs[0], vecs[1]), vecs[2]) == d, "смешанное произведение ≠ (a×b)·c")
    trip, _ = triple_tex(*vecs, f"({vec_name('A', 'B')},{vec_name('A', 'C')},{vec_name('A', 'D')})")
    steps = [
        "Тетраэдр — это $\\tfrac16$ параллелепипеда, построенного на трёх его рёбрах, выходящих из одной вершины. "
        "Объём параллелепипеда — модуль смешанного произведения.",
        tetra_vectors_step(vecs),
        f"Смешанное произведение — определитель из координат: {trip}",
        f"$$V = \\frac16\\left|({vec_name('A', 'B')},{vec_name('A', 'C')},{vec_name('A', 'D')})\\right| = \\frac16\\cdot{abs(d)} = {tnum(V)}$$",
    ]
    mistakes = []
    for mid, title, expl, v in [
        ("no-sixth", "Забыл множитель $\\frac16$", "$|(\\vec a,\\vec b,\\vec c)|$ — объём **параллелепипеда**. Тетраэдр на тех же рёбрах в 6 раз меньше.", sp.Integer(abs(d))),
        ("half-not-sixth", "Взял $\\frac12$ вместо $\\frac16$", "$\\frac12$ — это для площади треугольника через векторное произведение. Объём тетраэдра: $V = \\frac16|(\\vec a,\\vec b,\\vec c)|$.", sp.Rational(abs(d), 2)),
        ("no-abs", "Объём получился отрицательным", "Знак смешанного произведения говорит только об ориентации тройки (правая/левая). Объём — модуль: $V = \\frac16|(\\vec a,\\vec b,\\vec c)|$.", sp.Rational(d, 6) if d < 0 else None),
    ]:
        if v is not None and v != V:
            mistakes.append(mistake(0, mid, title, expl, sstr(v)))
    return {
        "statement": tetra_statement(pts, "Вычислить объём тетраэдра"),
        "answers": [number_spec("$V$", V)],
        "hint": "Возьмите три ребра из одной вершины: $\\overrightarrow{AB}$, $\\overrightarrow{AC}$, $\\overrightarrow{AD}$. "
                "$V = \\frac16|(\\overrightarrow{AB},\\overrightarrow{AC},\\overrightarrow{AD})|$, смешанное произведение — определитель $3\\times3$ из координат.",
        "steps": steps,
        "mistakes": mistakes,
    }


def area_steps(ab, ac) -> tuple[list[str], sp.Expr, int]:
    c = cross(ab, ac)
    s2 = dot(c, c)
    steps = [
        f"Векторное произведение: {cross_tex(ab, ac, vec_name('A', 'B') + '\\times' + vec_name('A', 'C'))}",
        f"Его длина: $|{vec_name('A', 'B')}\\times{vec_name('A', 'C')}| = {norm_tex(c)}$.",
    ]
    return steps, sp.sqrt(s2), s2


def gen_tetra_face_area(rng: random.Random) -> dict:
    pts, vecs, _ = tetra_points(rng)
    ab, ac = vecs[0], vecs[1]
    st, length, s2 = area_steps(ab, ac)
    S = length / 2
    # независимо: через матрицу Грама S² = (|a|²|b|² − (a·b)²)/4
    check(sp.simplify(sp.sqrt(sp.Rational(dot(ab, ab) * dot(ac, ac) - dot(ab, ac) ** 2, 4)) - S) == 0, "площадь: Грам ≠ векторное произведение")
    steps = [
        "Площадь треугольника — половина площади параллелограмма на двух его сторонах, а она равна длине векторного произведения.",
        f"Стороны грани $ABC$ из вершины $A$: ${vec_name('A', 'B')} = {ctex(ab)}$, ${vec_name('A', 'C')} = {ctex(ac)}$.",
        *st,
        f"$$S_{{ABC}} = \\frac12\\,|{vec_name('A', 'B')}\\times{vec_name('A', 'C')}| = {tnum(S)}$$",
    ]
    mistakes = []
    if sstr(length) != sstr(S):
        mistakes.append(mistake(0, "no-half", "Забыл $\\frac12$",
                                "$|\\vec a\\times\\vec b|$ — площадь **параллелограмма**. Треугольник — его половина: $S = \\frac12|\\vec a\\times\\vec b|$.", sstr(length)))
    return {
        "statement": tetra_statement(pts, "Найти площадь грани $ABC$ тетраэдра $ABCD$"),
        "answers": [number_spec("$S_{ABC}$", S)],
        "hint": "$S_{ABC} = \\frac12|\\overrightarrow{AB}\\times\\overrightarrow{AC}|$. Векторное произведение — определитель с $\\vec i,\\vec j,\\vec k$ в первой строке.",
        "steps": steps,
        "mistakes": mistakes,
    }


def gen_tetra_height(rng: random.Random) -> dict:
    pts, vecs, d = tetra_points(rng)
    ab, ac, ad = vecs
    st, length, s2 = area_steps(ab, ac)
    h = sp.radsimp(sp.Integer(abs(d)) / length)
    plane = Plane(Point3D(*pts[0]), Point3D(*pts[1]), Point3D(*pts[2]))
    check(sp.simplify(plane.distance(Point3D(*pts[3])) - h) == 0, "высота: ≠ расстоянию от D до плоскости ABC")
    trip, _ = triple_tex(ab, ac, ad, f"({vec_name('A', 'B')},{vec_name('A', 'C')},{vec_name('A', 'D')})")
    V = sp.Rational(abs(d), 6)
    S = length / 2
    steps = [
        "Объём тетраэдра двумя способами: $V = \\frac16|(\\vec a,\\vec b,\\vec c)|$ и $V = \\frac13 S_{ABC}\\cdot h$. Отсюда $h = \\dfrac{3V}{S_{ABC}}$.",
        tetra_vectors_step(vecs),
        f"Смешанное произведение: {trip} $V = \\frac16\\cdot{abs(d)} = {tnum(V)}$.",
        *st,
        f"$S_{{ABC}} = \\frac12|{vec_name('A', 'B')}\\times{vec_name('A', 'C')}| = {tnum(S)}$.",
        f"$$h = \\frac{{3V}}{{S_{{ABC}}}} = \\frac{{|(\\overrightarrow{{AB}},\\overrightarrow{{AC}},\\overrightarrow{{AD}})|}}{{|\\overrightarrow{{AB}}\\times\\overrightarrow{{AC}}|}} = "
        + (f"\\frac{{{abs(d)}}}{{{tnum(length)}}} = " if f"\\frac{{{abs(d)}}}{{{tnum(length)}}}" != tnum(h) else "") + f"{tnum(h)}$$",
    ]
    mistakes = []
    wrong = sp.radsimp(V / S)
    if sstr(wrong) != sstr(h):
        mistakes.append(mistake(0, "no-three", "Забыл тройку в $V = \\frac13 Sh$",
                                "Объём пирамиды (и тетраэдра) — **треть** произведения площади основания на высоту: $V = \\frac13 S h$, поэтому $h = \\frac{3V}{S}$, а не $\\frac VS$.",
                                sstr(wrong)))
    return {
        "statement": tetra_statement(pts, "Найти длину высоты тетраэдра $ABCD$", ", опущенной из вершины $D$ на грань $ABC$"),
        "answers": [number_spec("$h$", h)],
        "hint": "Посчитайте объём через смешанное произведение и площадь грани $ABC$ через векторное. Затем $h = \\dfrac{3V}{S_{ABC}}$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 3. прямая на плоскости ─────────────

def line2_tex(n, c) -> str:
    """Прямая на плоскости: общее уравнение или y = kx + b (если B = ±1)."""
    return eq_tex(n, XY, c)


def rand_line2(rng: random.Random):
    """Нормаль (примитивная) и множитель k: уравнение k·(A x + B y) + k·C = 0."""
    while True:
        n0 = [rint(rng, -4, 4), rint(rng, -4, 4)]
        if not is_zero(n0) and gcd_all(n0) == 1:
            return n0


def gen_sym_point_line(rng: random.Random) -> dict:
    n0 = rand_line2(rng)
    k = rng.choice([1, 1, 1, 2, -1])
    P = rvec(rng, 2, -4, 4)
    t0 = rint(rng, -2, 2, True)
    M = add(P, scale(t0, n0))
    Ms = sub(P, scale(t0, n0))
    if max(abs(x) for x in M + Ms) > 9:
        raise Retry()
    n = scale(k, n0)
    c = -dot(n, P)
    # независимо: отражение средствами sympy.geometry
    line = Line2D(Point2D(*P), Point2D(*add(P, [-n0[1], n0[0]])))
    check(Point2D(*M).reflect(line) == Point2D(*Ms), "симметричная точка ≠ sympy reflect")
    check(dot(n, [(a + b) / sp.Integer(2) for a, b in zip(M, Ms)]) + c == 0, "середина MM' не на прямой")

    nn = dot(n, n)
    val = dot(n, M) + c
    t = sp.Rational(-val, nn)
    check(add(M, [t * x for x in n]) == P, "основание перпендикуляра")
    form = rng.random()
    if n[1] in (1, -1) and form < 0.35:
        kk, bb = -n[0] * n[1], -c * n[1]
        line_tex = f"y = {lin_tex([kk], ['x'], bb)}"
        gen_form = f"Перепишем прямую в общем виде: ${eq_tex(n, XY, c)}$. "
    else:
        line_tex = line2_tex(n, c)
        gen_form = ""
    sign = "+" if val >= 0 else "-"
    steps = [
        gen_form + f"Нормальный вектор прямой $\\vec n = {ctex(n)}$ перпендикулярен ей, поэтому он — направляющий вектор перпендикуляра из точки $M$: "
        f"$$x = {lin_tex([n[0]], ['t'], M[0])},\\quad y = {lin_tex([n[1]], ['t'], M[1])}.$$",
        f"Подставляем $x$ и $y$ в уравнение ${eq_tex(n, XY, c)}$: $${nn}t {sign} {abs(val)} = 0 \\;\\Rightarrow\\; t = {tnum(t)}.$$",
        f"Основание перпендикуляра (проекция $M$ на прямую): $P{ctex(P)}$.",
        f"$P$ — середина отрезка $MM'$, поэтому $M' = 2P - M$: "
        f"$$x' = 2\\cdot{tpar(P[0])} - {tpar(M[0])} = {Ms[0]},\\quad y' = 2\\cdot{tpar(P[1])} - {tpar(M[1])} = {Ms[1]}.$$",
    ]
    mistakes = [mistake(0, "foot-not-sym", "Ответил проекцией, а не симметричной точкой",
                        "Точка $P$, где перпендикуляр пересекает прямую, — **середина** отрезка $MM'$. Симметричная точка в два раза дальше: $M' = 2P - M$.",
                        [str(x) for x in P])]
    wrong = add(M, scale(2 * t0, n0))
    if wrong != Ms:
        mistakes.append(mistake(0, "t-sign", "Ошибка в знаке параметра $t$",
                                "После подстановки получается уравнение $at + b = 0$, откуда $t = -\\frac ba$. Потерянный минус уводит точку в другую сторону — "
                                "проверьте, что середина $MM'$ лежит на прямой.",
                                [str(x) for x in wrong]))
    return {
        "statement": f"Найти точку $M'$, симметричную точке ${ptex('M', M)}$ относительно прямой ${line_tex}$.",
        "answers": [vec_spec("$M'$", Ms, XY)],
        "hint": "Проведите через $M$ перпендикуляр к прямой (его направляющий вектор — нормаль прямой $\\vec n = (A; B)$), найдите точку пересечения $P$. "
                "$P$ — середина $MM'$, значит $M' = 2P - M$.",
        "steps": steps,
        "mistakes": mistakes,
    }


PYTH = [(3, 4), (4, 3), (5, 12), (12, 5), (6, 8), (8, 6), (1, 0), (0, 1)]


def gen_dist_point_line(rng: random.Random) -> dict:
    if rng.random() < 0.5:
        a, b = rng.choice(PYTH)
        n = [a * rng.choice([1, -1]), b * rng.choice([1, -1])]
        if max(abs(x) for x in n) > 8:
            raise Retry()
    else:
        n = rand_line2(rng)
    c = rint(rng, -9, 9)
    M = rvec(rng, 2, -5, 5)
    val = dot(n, M) + c
    if val == 0:
        raise Retry()
    nn = dot(n, n)
    d = sp.radsimp(sp.Integer(abs(val)) / sp.sqrt(nn))
    q0 = plane_point(n, c)
    line = Line2D(Point2D(*q0), Point2D(*add(q0, [-n[1], n[0]])))
    check(sp.simplify(line.distance(Point2D(*M)) - d) == 0, "расстояние ≠ sympy distance")
    root = sp.sqrt(nn)
    steps = [
        f"Прямая ${eq_tex(n, XY, c)}$: $A = {tnum(n[0])}$, $B = {tnum(n[1])}$, $C = {tnum(c)}$; точка ${ptex('M', M)}$.",
        f"$$d = \\frac{{|Ax_0 + By_0 + C|}}{{\\sqrt{{A^2 + B^2}}}} = \\frac{{|{tnum(n[0])}\\cdot{tpar(M[0])} + {tpar(n[1])}\\cdot{tpar(M[1])} + {tpar(c)}|}}{{\\sqrt{{{tpar(n[0])}^2 + {tpar(n[1])}^2}}}}"
        f" = \\frac{{{abs(val)}}}{{{tnum(root)}}} = {tnum(d)}$$",
    ]
    mistakes = []
    if val < 0:
        mistakes.append(mistake(0, "no-abs", "Расстояние получилось отрицательным",
                                "В числителе формулы — модуль: $d = \\frac{|Ax_0 + By_0 + C|}{\\sqrt{A^2+B^2}}$. Знак лишь показывает, с какой стороны от прямой точка.",
                                sstr(sp.radsimp(sp.Integer(val) / root))))
    w = sp.Rational(abs(val), nn)
    if sstr(w) != sstr(d):
        mistakes.append(mistake(0, "no-root", "Забыл корень в знаменателе",
                                "В знаменателе — **длина** нормали $\\sqrt{A^2 + B^2}$, а не её квадрат.", sstr(w)))
    return {
        "statement": f"Найти расстояние от точки ${ptex('M', M)}$ до прямой ${eq_tex(n, XY, c)}$.",
        "answers": [number_spec("$d$", d)],
        "hint": "$d = \\dfrac{|Ax_0 + By_0 + C|}{\\sqrt{A^2 + B^2}}$: подставьте точку в левую часть уравнения прямой и разделите модуль на длину нормали.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 4. прямая и плоскость ─────────────

def rand_normal(rng: random.Random, lo: int = -3, hi: int = 3) -> list[int]:
    while True:
        n = rvec(rng, 3, lo, hi)
        if not is_zero(n) and gcd_all(n) == 1 and sum(1 for x in n if x == 0) <= 1:
            return n


def gen_line_plane(rng: random.Random) -> dict:
    n = rand_normal(rng)
    case = rng.choices(["intersect", "parallel", "lies"], [6, 2, 2])[0]
    if case == "intersect":
        P = rvec(rng, 3, -3, 3)
        s = rvec(rng, 3, -3, 3)
        if is_zero(s) or dot(n, s) == 0 or gcd_all(s) != 1:
            raise Retry()
        k1 = rng.choice([-2, -1, 2, 3])  # k1 = 1 или 0 — точка пересечения совпала бы с M₂ или M₁
        M1 = sub(P, scale(k1, s))
        M2 = add(M1, s)
        d = -dot(n, P)
    else:
        r = rvec(rng, 3)
        s = primitive(cross(n, r))
        if is_zero(s) or max(abs(x) for x in s) > 4:
            raise Retry()
        M1 = rvec(rng, 3, -3, 3)
        M2 = add(M1, s)
        d = -dot(n, M1) if case == "lies" else -dot(n, M1) + rint(rng, -5, 5, True)
        P = None
    if max(abs(x) for x in M1 + M2) > 7 or abs(d) > 15:
        raise Retry()
    s = sub(M2, M1)
    ns = dot(n, s)
    nm = dot(n, M1) + d
    # независимо — sympy.geometry
    plane = Plane(Point3D(*plane_point(n, d)), normal_vector=n)
    line = Line3D(Point3D(*M1), Point3D(*M2))
    inter = plane.intersection(line)
    pl_tex = eq_tex(n, XYZ, d)
    s_tex = f"\\vec s = {vec_name('M_1', 'M_2')} = {ctex(s)}"
    choice = {"kind": "choice", "label": "прямая $M_1M_2$", "options": LINE_PLANE_CHOICE, "value": case,
              "tex": {"intersect": "\\text{пересекает плоскость}", "parallel": "\\text{параллельна плоскости}", "lies": "\\text{лежит в плоскости}"}[case]}
    show = {"answer": 0, "value": "intersect"}
    steps = [
        f"Нормаль плоскости $\\vec n = {ctex(n)}$, направляющий вектор прямой ${s_tex}$.",
        f"$\\vec n\\cdot\\vec s = {tnum(n[0])}\\cdot{tpar(s[0])} + {tpar(n[1])}\\cdot{tpar(s[1])} + {tpar(n[2])}\\cdot{tpar(s[2])} = {ns}$.",
    ]
    if case == "intersect":
        check(len(inter) == 1 and inter[0] == Point3D(*P), "пересечение ≠ sympy")
        t = sp.Rational(-nm, ns)
        check(add(M1, [t * x for x in s]) == P, "t не даёт точку пересечения")
        sin = sp.radsimp(sp.Integer(abs(ns)) / (sp.sqrt(dot(n, n)) * sp.sqrt(dot(s, s))))
        ang = plane.angle_between(line)
        check(abs(abs(float(sp.N(sp.sin(ang)))) - float(sp.N(sin))) < 1e-12, "угол ≠ sympy angle_between")
        param = ",\\ ".join(f"{nm_} = {lin_tex([si], ['t'], mi) if si != 0 else tnum(mi)}" for nm_, mi, si in zip(XYZ, M1, s))
        steps += [
            f"$\\vec n\\cdot\\vec s \\ne 0$ — нормаль не перпендикулярна прямой, значит прямая **пересекает** плоскость.",
            f"Параметрические уравнения прямой (через $M_1$): $${param}.$$ Подставляем в ${pl_tex}$: "
            f"$${ns}t {'+' if nm >= 0 else '-'} {abs(nm)} = 0 \\;\\Rightarrow\\; t = {tnum(t)}.$$",
            f"Точка пересечения: ${coords_eq_tex(P)}$.",
            f"Угол между прямой и плоскостью дополняет угол между $\\vec s$ и нормалью до $90^\\circ$, поэтому синус, а не косинус: "
            f"$$\\sin\\varphi = \\frac{{|\\vec n\\cdot\\vec s|}}{{|\\vec n|\\,|\\vec s|}} = \\frac{{{abs(ns)}}}{{\\sqrt{{{dot(n, n)}}}\\cdot\\sqrt{{{dot(s, s)}}}}} = {tnum(sin)}$$"
            f" $\\varphi = \\arcsin {tpar(sin)}$.",
        ]
        answers = [choice, {**vec_spec("точка пересечения", P), "showIf": show}, {**number_spec("$\\sin\\varphi$", sin), "showIf": show}]
        mistakes = []
        wrong_p = sub(M1, [t * x for x in s])
        if wrong_p != P and all(sp.Rational(x).q == 1 for x in wrong_p):
            mistakes.append(mistake(1, "t-sign", "Ошибка в знаке параметра $t$",
                                    "Из $at + b = 0$ следует $t = -\\frac ba$. Подставьте найденную точку в уравнение плоскости — должно получиться $0$.",
                                    [str(x) for x in wrong_p]))
        cos = sp.radsimp(sp.sqrt(1 - sin**2))
        if sstr(cos) != sstr(sin):
            mistakes.append(mistake(2, "cos-not-sin", "Нашёл косинус, а не синус",
                                    "Формула $\\frac{|\\vec n\\cdot\\vec s|}{|\\vec n||\\vec s|}$ — косинус угла между **нормалью** и прямой. "
                                    "Угол с самой плоскостью — дополнительный, $90^\\circ - \\psi$, поэтому эта дробь равна $\\sin\\varphi$.",
                                    sstr(cos)))
        if ns < 0:
            mistakes.append(mistake(2, "no-abs", "Синус получился отрицательным",
                                    "Угол между прямой и плоскостью — от $0$ до $\\frac\\pi2$, его синус неотрицателен. В числителе — модуль $|\\vec n\\cdot\\vec s|$.",
                                    sstr(-sin)))
    else:
        check(ns == 0, "параллельность: n·s ≠ 0")
        if case == "lies":
            check(isinstance(inter[0], Line3D) if inter else False, "лежит: sympy не вернул прямую")
            steps += [
                "$\\vec n\\cdot\\vec s = 0$ — прямая параллельна плоскости или лежит в ней. Проверим точку $M_1$:",
                f"${tnum(n[0])}\\cdot{tpar(M1[0])} + {tpar(n[1])}\\cdot{tpar(M1[1])} + {tpar(n[2])}\\cdot{tpar(M1[2])} + {tpar(d)} = 0$ — "
                "точка $M_1$ лежит в плоскости, значит, и вся прямая **лежит в плоскости**.",
            ]
        else:
            check(inter == [], "параллельна: sympy нашёл пересечение")
            steps += [
                "$\\vec n\\cdot\\vec s = 0$ — прямая параллельна плоскости или лежит в ней. Проверим точку $M_1$:",
                f"${tnum(n[0])}\\cdot{tpar(M1[0])} + {tpar(n[1])}\\cdot{tpar(M1[1])} + {tpar(n[2])}\\cdot{tpar(M1[2])} + {tpar(d)} = {nm} \\ne 0$ — "
                "точка $M_1$ не в плоскости, значит, прямая **параллельна** плоскости (общих точек нет).",
            ]
        # поля точки и угла есть и здесь — иначе число полей выдавало бы ответ; показываются только при выборе «пересекает»
        answers = [choice,
                   {"kind": "vector", "label": "точка пересечения", "names": XYZ, "value": ["0", "0", "0"], "tex": "\\text{—}", "showIf": show, "na": True},
                   {"kind": "number", "label": "$\\sin\\varphi$", "value": "0", "approx": 0.0, "exact": True, "tex": "\\text{—}", "showIf": show, "na": True}]
        mistakes = []
    return {
        "statement": f"Установить взаимное расположение плоскости ${pl_tex}$ и прямой, проходящей через точки "
                     f"${ptex('M_1', M1)}$ и ${ptex('M_2', M2)}$. Если они пересекаются, найти точку пересечения и угол между прямой и плоскостью.",
        "answers": answers,
        "hint": "Сравните нормаль плоскости $\\vec n$ и направляющий вектор $\\vec s = \\overrightarrow{M_1M_2}$: если $\\vec n\\cdot\\vec s \\ne 0$ — пересекаются "
                "(точка — через параметрические уравнения прямой, $\\sin\\varphi = \\frac{|\\vec n\\cdot\\vec s|}{|\\vec n||\\vec s|}$); "
                "если $\\vec n\\cdot\\vec s = 0$ — подставьте $M_1$ в уравнение плоскости.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── 5. плоскости ─────────────

def plane_answer(n_raw, M, extra_check) -> tuple[list[int], int, dict]:
    n = primitive(n_raw)
    d = -dot(n, M)
    extra_check(n, d)
    spec = plane_spec("уравнение плоскости", n, d)
    return n, d, spec


def reduce_step(n_raw) -> str:
    n = primitive(n_raw)
    if n == list(n_raw):
        return ""
    g = gcd_all(n_raw)
    k = g if next(x for x in n_raw if x != 0) > 0 else -g
    return f" Нормаль можно сократить на ${tnum(k)}$: $\\vec n = {ctex(n)}$."


def plane_problem(statement: str, hint: str, intro: list[str], n_raw, M, checks, name: str = "M_0") -> dict:
    n, d, spec = plane_answer(n_raw, M, checks)
    steps = [*intro]
    steps[-1] += reduce_step(n_raw)
    steps += plane_through_point_steps(n, M, name)
    return {"statement": statement, "answers": [spec], "hint": hint, "steps": steps,
            "mistakes": plane_mistakes(list(n_raw), M, list(n) + [d])}


def small(*vs, bound: int = 12) -> bool:
    return all(abs(x) <= bound for v in vs for x in v)


def gen_plane_perp_two(rng: random.Random) -> dict:
    M = rvec(rng, 3, -4, 4)
    n1, n2 = rand_normal(rng), rand_normal(rng)
    nr = cross(n1, n2)
    if is_zero(nr) or not small(nr, bound=10):
        raise Retry()
    d1, d2 = rint(rng, -6, 6), rint(rng, -6, 6)

    def checks(n, d):
        check(dot(n, n1) == 0 and dot(n, n2) == 0 and dot(n, M) + d == 0, "плоскость ⟂ двум: проверка")
        ns = sp.Matrix([n1, n2]).nullspace()
        check(len(ns) == 1 and sp.Matrix([list(ns[0].T), n]).rank() == 1, "нормаль ≠ ядру матрицы нормалей")

    return plane_problem(
        f"Составить уравнение плоскости, проходящей через точку ${ptex('M_0', M)}$ перпендикулярно плоскостям "
        f"${eq_tex(n1, XYZ, d1)}$ и ${eq_tex(n2, XYZ, d2)}$.",
        "Плоскость перпендикулярна данной ⟺ её нормаль перпендикулярна нормали данной. Вектор, перпендикулярный двум нормалям, — "
        "их векторное произведение: $\\vec n = \\vec n_1\\times\\vec n_2$. Дальше — уравнение через точку и нормаль.",
        [f"Нормали данных плоскостей: $\\vec n_1 = {ctex(n1)}$, $\\vec n_2 = {ctex(n2)}$. Искомая плоскость перпендикулярна обеим, "
         "значит её нормаль перпендикулярна и $\\vec n_1$, и $\\vec n_2$ — это их векторное произведение:",
         cross_tex(n1, n2, "\\vec n", "\\vec n_1\\times\\vec n_2")],
        nr, M, checks)


def gen_plane_three_points(rng: random.Random) -> dict:
    A, B, C = rvec(rng, 3, -3, 4), rvec(rng, 3, -3, 4), rvec(rng, 3, -3, 4)
    ab, ac = sub(B, A), sub(C, A)
    nr = cross(ab, ac)
    if is_zero(nr) or not small(nr, bound=14):
        raise Retry()

    def checks(n, d):
        check(all(dot(n, P) + d == 0 for P in (A, B, C)), "три точки: не все в плоскости")
        pl = Plane(Point3D(*A), Point3D(*B), Point3D(*C))
        check(sp.Matrix([list(pl.normal_vector), n]).rank() == 1, "нормаль ≠ sympy Plane")

    return plane_problem(
        f"Составить уравнение плоскости, проходящей через точки ${ptex('A', A)}$, ${ptex('B', B)}$, ${ptex('C', C)}$.",
        "Векторы $\\overrightarrow{AB}$ и $\\overrightarrow{AC}$ лежат в плоскости, их векторное произведение — нормаль. "
        "Другой способ: определитель $\\begin{vmatrix} x - x_A & y - y_A & z - z_A\\\\ \\dots\\end{vmatrix} = 0$.",
        [f"Векторы в плоскости: ${vec_name('A', 'B')} = {ctex(ab)}$, ${vec_name('A', 'C')} = {ctex(ac)}$. Нормаль перпендикулярна обоим:",
         cross_tex(ab, ac, "\\vec n", vec_name('A', 'B') + "\\times" + vec_name('A', 'C'))],
        nr, A, checks, "A")


def gen_plane_point_line(rng: random.Random) -> dict:
    M = rvec(rng, 3, -4, 4)
    M0 = rvec(rng, 3, -4, 4)
    s = rand_normal(rng)
    mm = sub(M, M0)
    nr = cross(s, mm)
    if is_zero(nr) or not small(nr, bound=14):
        raise Retry()

    def checks(n, d):
        check(all(dot(n, P) + d == 0 for P in (M, M0, add(M0, s))), "точка и прямая: не в плоскости")
        pl = Plane(Point3D(*M), Point3D(*M0), Point3D(*add(M0, s)))
        check(sp.Matrix([list(pl.normal_vector), n]).rank() == 1, "нормаль ≠ sympy Plane")

    return plane_problem(
        f"Составить уравнение плоскости, проходящей через точку ${ptex('M', M)}$ и прямую ${canon_tex(M0, s)}$.",
        "Из канонического уравнения возьмите точку прямой $M_0$ и направляющий вектор $\\vec s$. В плоскости лежат $\\vec s$ и $\\overrightarrow{M_0M}$, "
        "нормаль — их векторное произведение.",
        [f"Прямая проходит через ${ptex('M_0', M0)}$ с направляющим $\\vec s = {ctex(s)}$ (знаменатели канонического уравнения). "
         f"В плоскости лежат $\\vec s$ и ${vec_name('M_0', 'M')} = {ctex(mm)}$, поэтому",
         cross_tex(s, mm, "\\vec n", "\\vec s\\times" + vec_name('M_0', 'M'))],
        nr, M, checks, "M")


def gen_plane_two_points_perp(rng: random.Random) -> dict:
    A, B = rvec(rng, 3, -4, 4), rvec(rng, 3, -4, 4)
    n1 = rand_normal(rng)
    d1 = rint(rng, -6, 6)
    ab = sub(B, A)
    nr = cross(ab, n1)
    if is_zero(nr) or not small(nr, bound=14):
        raise Retry()

    def checks(n, d):
        check(dot(n, A) + d == 0 and dot(n, B) + d == 0 and dot(n, n1) == 0, "две точки ⟂ плоскости: проверка")
        pl = Plane(Point3D(*A), Point3D(*B), Point3D(*add(A, n1)))
        check(sp.Matrix([list(pl.normal_vector), n]).rank() == 1, "нормаль ≠ sympy Plane")

    return plane_problem(
        f"Составить уравнение плоскости, проходящей через точки ${ptex('A', A)}$ и ${ptex('B', B)}$ перпендикулярно плоскости ${eq_tex(n1, XYZ, d1)}$.",
        "В искомой плоскости лежат $\\overrightarrow{AB}$ и нормаль $\\vec n_1$ данной плоскости (раз плоскости перпендикулярны). "
        "Нормаль искомой: $\\vec n = \\overrightarrow{AB}\\times\\vec n_1$.",
        [f"${vec_name('A', 'B')} = {ctex(ab)}$ лежит в плоскости. Плоскость перпендикулярна данной, поэтому нормаль данной $\\vec n_1 = {ctex(n1)}$ ей параллельна. "
         "Нормаль искомой перпендикулярна обоим векторам:",
         cross_tex(ab, n1, "\\vec n", vec_name('A', 'B') + "\\times\\vec n_1")],
        nr, A, checks, "A")


def gen_plane_parallel_vec_perp(rng: random.Random) -> dict:
    M = rvec(rng, 3, -4, 4)
    a = rand_normal(rng)
    n1 = rand_normal(rng)
    d1 = rint(rng, -6, 6)
    nr = cross(a, n1)
    if is_zero(nr) or not small(nr, bound=12):
        raise Retry()

    def checks(n, d):
        check(dot(n, a) == 0 and dot(n, n1) == 0 and dot(n, M) + d == 0, "∥ вектору ⟂ плоскости: проверка")
        ns = sp.Matrix([a, n1]).nullspace()
        check(len(ns) == 1 and sp.Matrix([list(ns[0].T), n]).rank() == 1, "нормаль ≠ ядру")

    return plane_problem(
        f"Составить уравнение плоскости, проходящей через точку ${ptex('M_0', M)}$ параллельно вектору $\\vec a = {ctex(a)}$ "
        f"и перпендикулярно плоскости ${eq_tex(n1, XYZ, d1)}$.",
        "Плоскость параллельна $\\vec a$ и нормали $\\vec n_1$ данной плоскости, поэтому её нормаль $\\vec n = \\vec a\\times\\vec n_1$.",
        [f"Плоскости параллельны оба вектора: $\\vec a = {ctex(a)}$ и нормаль данной плоскости $\\vec n_1 = {ctex(n1)}$. Её нормаль:",
         cross_tex(a, n1, "\\vec n", "\\vec a\\times\\vec n_1")],
        nr, M, checks)


# ───────────── экзамен: проекция точки на плоскость ─────────────

def gen_proj_point_plane(rng: random.Random) -> dict:
    n = rand_normal(rng)
    P = rvec(rng, 3, -4, 4)
    k = rint(rng, -2, 2, True)
    M = add(P, scale(k, n))
    d = -dot(n, P)
    if not small(M, bound=8) or abs(d) > 15:
        raise Retry()
    nn = dot(n, n)
    val = dot(n, M) + d
    t = sp.Rational(-val, nn)
    check(add(M, [t * x for x in n]) == P, "проекция: t")
    plane = Plane(Point3D(*P), normal_vector=n)
    check(plane.projection(Point3D(*M)) == Point3D(*P), "проекция ≠ sympy projection")
    pl_tex = eq_tex(n, XYZ, d)
    param = ",\\ ".join(f"{nm_} = {lin_tex([si], ['t'], mi) if si != 0 else tnum(mi)}" for nm_, mi, si in zip(XYZ, M, n))
    steps = [
        f"Проекция — основание перпендикуляра из $M$ на плоскость. Направляющий вектор перпендикуляра — нормаль $\\vec n = {ctex(n)}$:"
        f" $${param}.$$",
        f"Подставляем в уравнение плоскости ${pl_tex}$: $${nn}t {'+' if val >= 0 else '-'} {abs(val)} = 0 \\;\\Rightarrow\\; t = {tnum(t)}.$$",
        f"Проекция: ${coords_eq_tex(P)}$. Проверка: ${tnum(n[0])}\\cdot{tpar(P[0])} + {tpar(n[1])}\\cdot{tpar(P[1])} + {tpar(n[2])}\\cdot{tpar(P[2])} + {tpar(d)} = 0$ ✓",
    ]
    mistakes = [mistake(0, "sym-not-proj", "Нашёл симметричную точку, а не проекцию",
                        "Проекция — сама точка пересечения перпендикуляра с плоскостью ($t$ из уравнения). Точка $2P - M$ — это уже симметричная точка.",
                        [str(x) for x in sub(scale(2, P), M)])]
    wrong = sub(M, [t * x for x in n])
    if wrong != P:
        mistakes.append(mistake(0, "t-sign", "Ошибка в знаке параметра $t$",
                                "Из $at + b = 0$ следует $t = -\\frac ba$. Подставьте ответ в уравнение плоскости — должен получиться ноль.",
                                [str(x) for x in wrong]))
    return {
        "statement": f"Найти ортогональную проекцию точки ${ptex('M', M)}$ на плоскость ${pl_tex}$.",
        "answers": [vec_spec("проекция $P$", P)],
        "hint": "Проведите через $M$ прямую по нормали плоскости: $x = x_0 + At$, $y = y_0 + Bt$, $z = z_0 + Ct$. Подставьте в уравнение плоскости и найдите $t$.",
        "steps": steps,
        "mistakes": mistakes,
    }


GENERATORS = {
    "vec-length": gen_vec_length,
    "tetra-volume": gen_tetra_volume,
    "tetra-height": gen_tetra_height,
    "tetra-face-area": gen_tetra_face_area,
    "sym-point-line": gen_sym_point_line,
    "dist-point-line": gen_dist_point_line,
    "line-plane": gen_line_plane,
    "plane-perp-two": gen_plane_perp_two,
    "plane-three-points": gen_plane_three_points,
    "plane-point-line": gen_plane_point_line,
    "plane-two-points-perp": gen_plane_two_points_perp,
    "plane-parallel-vec-perp": gen_plane_parallel_vec_perp,
    "proj-point-plane": gen_proj_point_plane,
}
