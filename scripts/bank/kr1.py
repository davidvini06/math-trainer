"""КР1: матрицы и СЛАУ. Каждый генератор возвращает задачу; ответы проверяются вторым независимым способом."""
from __future__ import annotations

import itertools
import random

import sympy as sp

from .common import (
    GenerationError, check, eliminate, frac_rows, lin_tex, matrix_spec, max_abs, mistake, number_spec,
    rank_fraction, sstr, steps_tex, str_matrix, system_tex, taug, tdet, tmat, tnum, to_lists, tpar,
    unitriangular, xnames,
)

LAM = sp.Symbol("lambda")

TYPES = {
    "matrix-eq-AX": {"kr": 1, "topic": "Матричные уравнения", "title": "Матричное уравнение $AX=C$", "variation": False},
    "matrix-eq-XB": {"kr": 1, "topic": "Матричные уравнения", "title": "Матричное уравнение $XB=C$", "variation": True},
    "matrix-eq-AXB": {"kr": 1, "topic": "Матричные уравнения", "title": "Матричное уравнение $AXB=C$", "variation": True},
    "matrix-eq-AX-2": {"kr": "exam", "topic": "Матричные уравнения", "title": "Матричное уравнение $AX=C$, $A$ 2×2 (экзамен)", "variation": False},
    "rank": {"kr": 1, "topic": "Ранг матрицы", "title": "Ранг и базисный минор", "variation": False},
    "rank-param": {"kr": 1, "topic": "Ранг матрицы", "title": "Ранг матрицы с параметром", "variation": True},
    "cramer-3": {"kr": 1, "topic": "СЛАУ", "title": "Метод Крамера 3×3", "variation": False},
    "gauss": {"kr": 1, "topic": "СЛАУ", "title": "Метод Гаусса: бесконечно много решений", "variation": False},
    "gauss-unique": {"kr": 1, "topic": "СЛАУ", "title": "Метод Гаусса: единственное решение", "variation": True},
    "gauss-inconsistent": {"kr": 1, "topic": "СЛАУ", "title": "Метод Гаусса: несовместная система", "variation": True},
    "fsr": {"kr": 1, "topic": "СЛАУ", "title": "Размерность пространства решений и ФСР", "variation": False},
}

SYSTEM_CHOICE = [
    {"id": "inconsistent", "label": "несовместна"},
    {"id": "unique", "label": "единственное решение"},
    {"id": "infinite", "label": "бесконечно много решений"},
]


class Retry(Exception):
    """Вариант некрасивый — пробуем следующий seed."""


def rand_matrix(rng: random.Random, m: int, n: int, lo: int = -3, hi: int = 3) -> sp.Matrix:
    return sp.Matrix(m, n, lambda i, j: rng.randint(lo, hi))


def rand_invertible(rng: random.Random, n: int, dets=(1, -1, 2, -2, 3, -3), lo=-3, hi=3) -> sp.Matrix:
    for _ in range(2000):
        A = rand_matrix(rng, n, n, lo, hi)
        if A.det() in dets and sum(1 for x in A if x == 0) <= n:
            return A
    raise Retry()


# ───────────── обратная матрица по шагам ─────────────

def det_expansion_tex(A: sp.Matrix, name: str) -> str:
    """det по первой строке (3×3) или ad − bc (2×2), с подстановкой чисел."""
    d = A.det()
    if A.rows == 2:
        return (f"$\\det {name} = {tdet(to_lists(A))} = {tpar(A[0, 0])}\\cdot{tpar(A[1, 1])} - {tpar(A[0, 1])}\\cdot{tpar(A[1, 0])}"
                f" = {tnum(d)}$")
    terms = []
    for j in range(3):
        mij = A.minor_submatrix(0, j)
        sign = "+" if j % 2 == 0 else "-"
        terms.append(f"{sign} {tpar(A[0, j])}\\cdot{tdet(to_lists(mij))}")
    vals = " ".join(f"{'+' if j % 2 == 0 else '-'} {tpar(A[0, j])}\\cdot{tpar(A.minor(0, j))}" for j in range(3))
    first = " ".join(terms).lstrip("+ ")
    return f"Раскладываем по первой строке: $\\det {name} = {first} = {vals.lstrip('+ ')} = {tnum(d)}$"


def inverse_steps(A: sp.Matrix, name: str = "A") -> tuple[list[str], sp.Matrix]:
    """Шаги нахождения A⁻¹ через алгебраические дополнения. Возвращает (шаги, A⁻¹)."""
    n = A.rows
    d = A.det()
    steps = [det_expansion_tex(A, name) + f". Так как $\\det {name} = {tnum(d)} \\ne 0$, обратная матрица существует."]
    cof = A.cofactor_matrix()
    lower = name.lower() if name != "A" else "A"
    if n == 2:
        steps.append(
            f"Алгебраические дополнения ${name}_{{ij}} = (-1)^{{i+j}}M_{{ij}}$: "
            f"${name}_{{11}} = {tnum(cof[0, 0])},\\ {name}_{{12}} = {tnum(cof[0, 1])},\\ {name}_{{21}} = {tnum(cof[1, 0])},\\ {name}_{{22}} = {tnum(cof[1, 1])}$."
        )
    else:
        for i in range(3):
            items = []
            for j in range(3):
                sign = "+" if (i + j) % 2 == 0 else "-"
                items.append(f"{name}_{{{i + 1}{j + 1}}} = {sign}{tdet(to_lists(A.minor_submatrix(i, j)))} = {tnum(cof[i, j])}")
            prefix = f"Алгебраические дополнения ${name}_{{ij}} = (-1)^{{i+j}}M_{{ij}}$, строка 1: " if i == 0 else f"строка {i + 1}: "
            steps.append(prefix + "$" + ",\\quad ".join(items) + "$")
    _ = lower
    adj = cof.T
    inv = adj / d
    steps.append(
        f"Матрицу из дополнений **транспонируем** и делим на определитель: "
        f"$${name}^{{-1}} = \\frac{{1}}{{{tnum(d)}}}{tmat(to_lists(adj))} = {tmat(to_lists(inv))}$$"
    )
    check(inv * A == sp.eye(n) and A * inv == sp.eye(n), "A⁻¹·A ≠ E")
    check(inv == A.inv(method="LU"), "обратная через дополнения ≠ обратной через LU")
    return steps, inv


def inverse_mistakes(A: sp.Matrix):
    """Ошибочные «обратные»: без транспонирования, без деления на det, без знаков (−1)^{i+j}."""
    d = A.det()
    cof = A.cofactor_matrix()
    minors = sp.Matrix(A.rows, A.cols, lambda i, j: A.minor(i, j))
    return {
        "no-transpose": cof / d,
        "no-det": cof.T,
        "sign": minors.T / d,
    }


MISTAKE_TEXT = {
    "no-transpose": ("Не транспонировал матрицу дополнений",
                     "Обратная матрица — это $\\frac{1}{\\det A}(A_{ij})^T$: дополнение $A_{ij}$ встаёт на место $(j,i)$. "
                     "Без транспонирования получается другая матрица."),
    "no-det": ("Забыл разделить на определитель",
               "Присоединённая матрица $(A_{ij})^T$ — ещё не обратная. Её надо умножить на $\\frac{1}{\\det A}$."),
    "sign": ("Ошибка в знаке $(-1)^{i+j}$",
             "Алгебраическое дополнение $A_{ij} = (-1)^{i+j}M_{ij}$: на местах, где $i+j$ нечётно, знак минора меняется. "
             "Шахматная раскраска: $\\begin{smallmatrix}+&-&+\\\\-&+&-\\\\+&-&+\\end{smallmatrix}$."),
    "order": ("Перепутал порядок множителей",
              "Умножение матриц некоммутативно. Если $X$ стоит **справа** от $A$, то $A^{-1}$ ставится **слева**: "
              "$AX=C \\Rightarrow X = A^{-1}C$; если $XB=C$, то $X = CB^{-1}$."),
}


def _mistakes_from(wrongs: dict, correct: sp.Matrix) -> list[dict]:
    out = []
    seen: list[sp.Matrix] = []
    for mid, W in wrongs.items():
        # одинаковые неверные ответы от разных ошибок (симметричная матрица) не различить — оставляем первую
        if W is None or W.shape != correct.shape or W == correct or any(W == S for S in seen):
            continue
        seen.append(W)
        title, expl = MISTAKE_TEXT[mid]
        out.append(mistake(0, mid, title, expl, str_matrix(W)))
    return out


def _small(M: sp.Matrix, bound: int) -> bool:
    return all(abs(x) <= bound for x in M) and all(sp.Rational(x).q == 1 for x in M)


def gen_matrix_eq_AX(rng: random.Random, n: int = 3, ccols: int = 2) -> dict:
    A = rand_invertible(rng, n)
    X = rand_matrix(rng, n, ccols, -3, 3)
    C = A * X
    if not _small(C, 12) or X.is_zero_matrix:
        raise Retry()
    steps, inv = inverse_steps(A, "A")
    X1 = inv * C
    check(X1 == X and A.LUsolve(C) == X and A * X1 == C, "AX=C: проверка подстановкой не сошлась")
    steps = [
        "Матрица $X$ стоит справа от $A$, поэтому умножаем обе части на $A^{-1}$ **слева**: $A^{-1}AX = A^{-1}C$, то есть $X = A^{-1}C$.",
        *steps,
        f"$$X = A^{{-1}}C = {tmat(to_lists(inv))}{tmat(to_lists(C))} = {tmat(to_lists(X))}$$",
        f"Проверка: $AX = {tmat(to_lists(A))}{tmat(to_lists(X))} = {tmat(to_lists(A * X))} = C$ ✓",
    ]
    wrongs = {k: W * C for k, W in inverse_mistakes(A).items()}
    wrongs["order"] = C * inv if C.cols == n else None
    return {
        "statement": f"Решить матричное уравнение $$ {tmat(to_lists(A))}\\cdot X = {tmat(to_lists(C))}. $$",
        "answers": [matrix_spec("X", X)],
        "hint": "Из $AX = C$ следует $X = A^{-1}C$ (обратная — слева!). Найдите $\\det A$, все алгебраические дополнения, "
                "транспонируйте матрицу дополнений и разделите на $\\det A$.",
        "steps": steps,
        "mistakes": _mistakes_from(wrongs, X),
    }


def gen_matrix_eq_AX2(rng: random.Random) -> dict:
    return gen_matrix_eq_AX(rng, n=2, ccols=3)


def gen_matrix_eq_XB(rng: random.Random) -> dict:
    n = rng.choice([2, 3])
    B = rand_invertible(rng, n)
    rows = n if n == 2 else rng.choice([2, 3])
    X = rand_matrix(rng, rows, n, -3, 3)
    C = X * B
    if not _small(C, 12) or X.is_zero_matrix:
        raise Retry()
    steps, inv = inverse_steps(B, "B")
    X1 = C * inv
    check(X1 == X and (B.T.LUsolve(C.T)).T == X and X1 * B == C, "XB=C: проверка не сошлась")
    steps = [
        "Матрица $X$ стоит слева от $B$, поэтому умножаем обе части на $B^{-1}$ **справа**: $XBB^{-1} = CB^{-1}$, то есть $X = CB^{-1}$.",
        *steps,
        f"$$X = CB^{{-1}} = {tmat(to_lists(C))}{tmat(to_lists(inv))} = {tmat(to_lists(X))}$$",
        f"Проверка: $XB = {tmat(to_lists(X * B))} = C$ ✓",
    ]
    wrongs = {k: C * W for k, W in inverse_mistakes(B).items()}
    wrongs["order"] = inv * C if C.rows == n else None
    return {
        "statement": f"Решить матричное уравнение $$ X\\cdot {tmat(to_lists(B))} = {tmat(to_lists(C))}. $$",
        "answers": [matrix_spec("X", X)],
        "hint": "Из $XB = C$ следует $X = CB^{-1}$: обратная матрица ставится **справа**. Порядок множителей менять нельзя.",
        "steps": steps,
        "mistakes": _mistakes_from(wrongs, X),
    }


def gen_matrix_eq_AXB(rng: random.Random) -> dict:
    A = rand_invertible(rng, 2, dets=(1, -1, 2, -2))
    B = rand_invertible(rng, 2, dets=(1, -1))
    X = rand_matrix(rng, 2, 2, -3, 3)
    C = A * X * B
    if not _small(C, 20) or X.is_zero_matrix or A == B:
        raise Retry()
    sa, ia = inverse_steps(A, "A")
    sb, ib = inverse_steps(B, "B")
    X1 = ia * C * ib
    check(X1 == X and A * X1 * B == C, "AXB=C: проверка не сошлась")
    steps = [
        "Умножаем на $A^{-1}$ слева и на $B^{-1}$ справа: $X = A^{-1}CB^{-1}$.",
        *sa, *sb,
        f"$$A^{{-1}}C = {tmat(to_lists(ia))}{tmat(to_lists(C))} = {tmat(to_lists(ia * C))}$$",
        f"$$X = (A^{{-1}}C)B^{{-1}} = {tmat(to_lists(ia * C))}{tmat(to_lists(ib))} = {tmat(to_lists(X))}$$",
        f"Проверка: $AXB = {tmat(to_lists(A * X * B))} = C$ ✓",
    ]
    wrongs = {"order": ib * C * ia}
    for k, W in inverse_mistakes(A).items():
        wrongs[k] = W * C * ib
    return {
        "statement": f"Решить матричное уравнение $$ {tmat(to_lists(A))}\\cdot X\\cdot {tmat(to_lists(B))} = {tmat(to_lists(C))}. $$",
        "answers": [matrix_spec("X", X)],
        "hint": "$X = A^{-1}CB^{-1}$: $A^{-1}$ — слева, $B^{-1}$ — справа. Сначала найдите обе обратные матрицы.",
        "steps": steps,
        "mistakes": _mistakes_from(wrongs, X),
    }


# ───────────── ранг ─────────────

def echelon(rng: random.Random, m: int, n: int, pivot_cols: list[int]) -> sp.Matrix:
    E = sp.zeros(m, n)
    for r, c in enumerate(pivot_cols):
        E[r, c] = rng.choice([1, 1, -1, 2])
        for j in range(c + 1, n):
            E[r, j] = rng.randint(-3, 3)
    return E


def permute_rows(rng: random.Random, M: sp.Matrix) -> sp.Matrix:
    idx = list(range(M.rows))
    rng.shuffle(idx)
    return sp.Matrix([list(M.row(i)) for i in idx])


def find_basis_minor(A: sp.Matrix, r: int) -> tuple[list[int], list[int], sp.Expr]:
    for rows in itertools.combinations(range(A.rows), r):
        for cols in itertools.combinations(range(A.cols), r):
            d = A.extract(list(rows), list(cols)).det()
            if d != 0:
                return list(rows), list(cols), d
    raise GenerationError("базисный минор не найден")


def all_minors_zero(A: sp.Matrix, k: int) -> bool:
    if k > min(A.rows, A.cols):
        return True
    return all(A.extract(list(rs), list(cs)).det() == 0
               for rs in itertools.combinations(range(A.rows), k) for cs in itertools.combinations(range(A.cols), k))


def gen_rank(rng: random.Random) -> dict:
    m, n = 4, 3
    r = 3 if rng.random() < 0.7 else 2
    pivots = [0, 1, 2] if r == 3 else rng.choice([[0, 1], [0, 2]])
    E = echelon(rng, m, n, pivots)
    A = permute_rows(rng, unitriangular(rng, m) * E)
    if max_abs(A) > 5 or any(all(x == 0 for x in A.row(i)) for i in range(m)):
        raise Retry()
    check(A.rank() == r and rank_fraction(to_lists(A)) == r, "ранг: sympy и собственное исключение расходятся")
    rows, cols, d = find_basis_minor(A, r)
    check(all_minors_zero(A, r + 1), "есть ненулевой минор порядка r+1")
    _, _, el = eliminate(to_lists(A), reduce=False)
    sub = A.extract(rows, cols)
    steps = [
        "Приводим матрицу к ступенчатому виду элементарными преобразованиями строк (ранг при этом не меняется).",
        f"$A = {tmat(to_lists(A))}$",
        *steps_tex(el),
        f"В ступенчатом виде ненулевых строк: {r}. Значит, $\\operatorname{{rang}} A = {r}$.",
        f"Базисный минор (строки {', '.join(str(i + 1) for i in rows)}; столбцы {', '.join(str(j + 1) for j in cols)}): "
        f"$M = {tdet(to_lists(sub))} = {tnum(d)} \\ne 0$."
        + ("" if r == min(m, n) else f" Все миноры порядка {r + 1} равны нулю, так как ранг равен {r}."),
    ]
    mistakes = []
    if r < min(m, n):
        mistakes.append(mistake(0, "rank-max", "Решил, что ранг максимален",
                                "Строки могут выглядеть разными и всё равно быть линейно зависимыми: одна из них — комбинация других. "
                                "Доведите ступенчатый вид до конца: появится нулевая строка.", str(min(m, n))))
    return {
        "statement": f"Вычислить ранг матрицы $$A = {tmat(to_lists(A))}$$ и найти какой-нибудь её базисный минор.",
        "answers": [
            number_spec("ранг", r),
            {"kind": "minor", "label": "базисный минор", "matrix": str_matrix(A), "rank": r,
             "example": {"rows": [i + 1 for i in rows], "cols": [j + 1 for j in cols]},
             "tex": f"\\text{{строки }} {','.join(str(i + 1) for i in rows)};\\ \\text{{столбцы }} {','.join(str(j + 1) for j in cols)}"},
        ],
        "hint": "Приведите матрицу к ступенчатому виду: ранг = число ненулевых строк. Базисный минор — ненулевой минор порядка $r$; "
                "удобно взять строки и столбцы, где стоят ведущие элементы.",
        "steps": steps,
        "mistakes": mistakes,
    }


def lam_entry_tex(c) -> str:
    c = sp.Rational(c)
    if c == 0:
        return "\\lambda"
    return f"\\lambda {'+' if c > 0 else '-'} {tnum(abs(c))}"


def tmat_lam(rows: list[list], lam_pos: tuple[int, int] | None, lam_shift) -> str:
    """Матрица, в которой элемент lam_pos записан как λ + сдвиг."""
    out = []
    for i, row in enumerate(rows):
        cells = []
        for j, x in enumerate(row):
            cells.append(lam_entry_tex(lam_shift) if lam_pos == (i, j) else tnum(x))
        out.append(" & ".join(cells))
    return "\\begin{pmatrix} " + r" \\ ".join(out) + " \\end{pmatrix}"


def gen_rank_param(rng: random.Random) -> dict:
    n = 4
    r1 = [rng.randint(-3, 3) for _ in range(n)]
    r2 = [rng.randint(-3, 3) for _ in range(n)]
    if r1[0] == 0 or sp.Matrix([r1, r2]).rank() < 2:
        raise Retry()
    a, b = rng.choice([1, -1, 2]), rng.choice([1, -1, 2, -2])
    r3 = [a * x + b * y for x, y in zip(r1, r2)]
    _, piv, _ = eliminate([r1, r2], reduce=False)
    free = [j for j in range(n) if j not in piv]
    j = rng.choice(free)
    lam0 = rng.randint(-4, 4)
    shift = r3[j] - lam0  # элемент = λ + shift, при λ = λ0 строка r3 — комбинация r1, r2
    if max(abs(x) for x in r1 + r2 + r3) > 6:
        raise Retry()
    M = sp.Matrix([r1, r2, r3])
    M[2, j] = LAM + shift
    # Независимая проверка: все миноры 3-го порядка — многочлены от λ; общий корень ровно один, λ0.
    minors = [sp.expand(M.extract([0, 1, 2], list(cs)).det()) for cs in itertools.combinations(range(n), 3)]
    g = sp.gcd_list([p for p in minors if p != 0])
    check(sp.solve(g, LAM) == [lam0], "rank-param: общий корень миноров ≠ λ0")
    check(M.subs(LAM, lam0).rank() == 2, "rank-param: ранг при λ0 ≠ 2")
    for t in (lam0 + 1, lam0 - 3, lam0 + 7):
        check(rank_fraction(to_lists(M.subs(LAM, t))) == 3, "rank-param: ранг при λ≠λ0 ≠ 3")
    combo = sp.Matrix([r3]) - a * sp.Matrix([r1]) - b * sp.Matrix([r2])
    combo_row = [LAM - lam0 if k == j else 0 for k in range(n)]
    check(list(combo) == [0] * n, "rank-param: r3 ≠ a·r1 + b·r2")
    statement = f"Найти ранг матрицы в зависимости от значения параметра $\\lambda$: $$A = {tmat_lam([r1, r2, r3], (2, j), shift)}.$$"
    op = lin_tex([1, -a, -b], ["R_3", "R_1", "R_2"])
    row_tex = " & ".join("\\lambda " + (f"{'+' if -lam0 > 0 else '-'} {abs(lam0)}" if lam0 else "") if isinstance(x, sp.Expr) and x.has(LAM) else "0" for x in combo_row)
    steps = [
        "Первые две строки не пропорциональны, поэтому $\\operatorname{rang} A \\ge 2$. Проверим, не выражается ли третья строка через первые две.",
        f"Без $\\lambda$ третья строка равна ${lin_tex([a, b], ['R_1', 'R_2'])}$. "
        f"Вычтем: $R_3 \\to {op}$. Получаем строку $\\begin{{pmatrix}} {row_tex} \\end{{pmatrix}}$.",
        f"При $\\lambda = {lam0}$ третья строка становится нулевой: $\\operatorname{{rang}} A = 2$.",
        f"При $\\lambda \\ne {lam0}$ в третьей строке есть ненулевой элемент в столбце {j + 1}, где у первых двух строк ведущих элементов нет — "
        f"строки независимы: $\\operatorname{{rang}} A = 3$.",
    ]
    return {
        "statement": statement,
        "answers": [number_spec("λ, при котором ранг меньше", lam0), number_spec("ранг при этом λ", 2), number_spec("ранг при остальных λ", 3)],
        "hint": "Приведите к ступенчатому виду, не деля на выражения с $\\lambda$. Найдите значение $\\lambda$, при котором строка обнуляется.",
        "steps": steps,
        "mistakes": [],
    }


# ───────────── Крамер ─────────────

def det3_tex(M: sp.Matrix, name: str) -> str:
    return f"${name} = {tdet(to_lists(M))} = {tnum(M.det())}$"


def gen_cramer(rng: random.Random) -> dict:
    A = rand_matrix(rng, 3, 3, -3, 3)
    d = A.det()
    if d == 0 or abs(d) > 30 or sum(1 for x in A if x == 0) > 2:
        raise Retry()
    x = sp.Matrix([rng.randint(-4, 4) for _ in range(3)])
    if x.is_zero_matrix:
        raise Retry()
    b = A * x
    if max(abs(v) for v in b) > 20:
        raise Retry()
    dets = []
    for i in range(3):
        Ai = A.copy()
        Ai[:, i] = b
        dets.append(Ai.det())
    sol = [di / d for di in dets]
    (lin,) = sp.linsolve((A, b), *sp.symbols("x1:4"))
    check(list(lin) == list(x) == sol and A * sp.Matrix(sol) == b, "Крамер: Δᵢ/Δ ≠ решению linsolve")
    steps = [
        f"Главный определитель (из коэффициентов): {det3_tex(A, '\\Delta')}" + (" $\\ne 0$ — решение единственное." if d else ""),
    ]
    for i in range(3):
        Ai = A.copy()
        Ai[:, i] = b
        steps.append(f"Заменяем {i + 1}-й столбец столбцом свободных членов: {det3_tex(Ai, f'\\Delta_{i + 1}')}")
    steps.append("$" + ",\\quad ".join(f"x_{i + 1} = \\frac{{\\Delta_{i + 1}}}{{\\Delta}} = \\frac{{{tnum(dets[i])}}}{{{tnum(d)}}} = {tnum(sol[i])}" for i in range(3)) + "$")
    checks = []
    for k in range(3):
        terms = " + ".join(f"{tpar(A[k, j])}\\cdot{tpar(x[j])}" for j in range(3) if A[k, j] != 0)
        checks.append(f"${terms} = {tnum(b[k])}$")
    steps.append("Проверка подстановкой: " + "; ".join(checks) + " ✓")
    mistakes = []
    if all(di != 0 for di in dets):
        inv_sol = [d / di for di in dets]
        if inv_sol != sol:
            mistakes.append(mistake(4, "inverted", "Перевернул дробь", "Формула Крамера: $x_i = \\Delta_i/\\Delta$ — главный определитель в **знаменателе**.",
                                    [sstr(v) for v in inv_sol]))
    return {
        "statement": f"Решить методом Крамера систему линейных уравнений $$ {system_tex(to_lists(A), list(b))} $$",
        "answers": [
            number_spec("Δ", d), number_spec("Δ₁", dets[0]), number_spec("Δ₂", dets[1]), number_spec("Δ₃", dets[2]),
            {"kind": "vector", "label": "решение", "names": xnames(3), "value": [sstr(v) for v in sol],
             "tex": "(" + ";\\ ".join(tnum(v) for v in sol) + ")"},
        ],
        "hint": "$\\Delta$ — определитель матрицы коэффициентов, $\\Delta_i$ — тот же определитель, где $i$-й столбец заменён столбцом "
                "свободных членов. Тогда $x_i = \\Delta_i/\\Delta$.",
        "steps": steps,
        "mistakes": mistakes,
    }


# ───────────── Гаусс и ФСР ─────────────

def general_solution(Aaug_rref, pivots: list[int], n: int):
    """Из приведённого ступенчатого вида: частное решение (свободные = 0) и векторы при свободных переменных."""
    free = [j for j in range(n) if j not in pivots]
    x0 = [sp.Integer(0)] * n
    for r, c in enumerate(pivots):
        x0[c] = sp.Rational(Aaug_rref[r][n].numerator, Aaug_rref[r][n].denominator)
    vecs = []
    for f in free:
        v = [sp.Integer(0)] * n
        v[f] = sp.Integer(1)
        for r, c in enumerate(pivots):
            a = Aaug_rref[r][f]
            v[c] = -sp.Rational(a.numerator, a.denominator)
        vecs.append(v)
    return free, x0, vecs


def col_tex(v) -> str:
    return "\\begin{pmatrix} " + r" \\ ".join(tnum(x) for x in v) + " \\end{pmatrix}"


def general_tex(x0, vecs) -> str:
    s = "X = " + col_tex(x0)
    for k, v in enumerate(vecs):
        s += f" + c_{k + 1}{col_tex(v)}"
    return s


def express_tex(rref, pivots, free, n) -> str:
    names = xnames(n)
    lines = []
    for r, c in enumerate(pivots):
        coeffs = [-rref[r][f] for f in free]
        lines.append(f"{names[c]} = " + lin_tex(coeffs, [names[f] for f in free], const=rref[r][n]))
    return "$" + ",\\quad ".join(lines) + "$"


def build_system(rng: random.Random, m: int, n: int, pivots: list[int], rank_rows: int, bound: int = 5):
    E = echelon(rng, m, n, pivots)
    for c in pivots:
        r = pivots.index(c)
        E[r, c] = 1 if rng.random() < 0.85 else -1
    L = unitriangular(rng, m)
    A = L * E
    if rng.random() < 0.3:
        A = permute_rows(rng, A)
    if max_abs(A) > bound or any(all(x == 0 for x in A.row(i)) for i in range(m)) or any(all(x == 0 for x in A.col(j)) for j in range(n)):
        raise Retry()
    check(A.rank() == rank_rows, "build_system: неожиданный ранг")
    return A


def gen_gauss_pair(rng: random.Random) -> tuple[dict, dict]:
    m, n = 3, 5
    r = 3 if rng.random() < 0.8 else 2
    pivots = sorted([0] + rng.sample(range(1, n), r - 1))
    A = build_system(rng, m, n, pivots, r)
    x_part = sp.Matrix([rng.randint(-2, 3) for _ in range(n)])
    b = A * x_part
    if max(abs(v) for v in b) > 12:
        raise Retry()
    aug = [list(A.row(i)) + [b[i]] for i in range(m)]
    rref, piv, el = eliminate(aug, ncols=n)
    check(len(piv) == r, "Гаусс: ранг по исключению ≠ r")
    free, x0, vecs = general_solution(rref, piv, n)
    if any(sp.Rational(v).q != 1 for v in x0 + [x for vv in vecs for x in vv]) or max(abs(v) for v in x0) > 15:
        raise Retry()
    # независимая проверка: подстановка + сравнение с linsolve
    X0, V = sp.Matrix(x0), [sp.Matrix(v) for v in vecs]
    check(A * X0 == b and all(A * v == sp.zeros(m, 1) for v in V), "Гаусс: общее решение не удовлетворяет системе")
    check(sp.Matrix.hstack(*V).rank() == n - r, "Гаусс: векторы при параметрах зависимы")
    syms = sp.symbols(f"x1:{n + 1}")
    (ls,) = sp.linsolve((A, b), *syms)
    check(len(ls.free_symbols) == n - r, "Гаусс: linsolve даёт другое число свободных переменных")
    names = xnames(n)
    gen = general_tex(x0, vecs)
    steps = [
        f"Расширенная матрица системы: $${taug(to_lists(A), list(b))}$$",
        "Приводим к ступенчатому (а затем к приведённому ступенчатому) виду:",
        *steps_tex(el, aug_cols=n),
        f"$\\operatorname{{rang}} A = \\operatorname{{rang}}(A|b) = {r} < n = {n}$ — по теореме Кронекера–Капелли система совместна "
        f"и имеет бесконечно много решений; свободных неизвестных $n - r = {n - r}$.",
        f"Базисные неизвестные: ${', '.join(names[c] for c in piv)}$; свободные: ${', '.join(names[f] for f in free)}$. Выражаем: " + express_tex(rref, piv, free, n),
        f"Полагая ${', '.join(f'{names[f]} = c_{k + 1}' for k, f in enumerate(free))}$, получаем общее решение: $${gen}$$",
    ]
    statement = f"Решить методом Гаусса систему линейных уравнений $$ {system_tex(to_lists(A), list(b))} $$"
    gauss = {
        "statement": statement,
        "answers": [
            {"kind": "choice", "label": "система", "options": SYSTEM_CHOICE, "value": "infinite", "tex": "\\text{бесконечно много решений}"},
            {"kind": "general", "label": "общее решение", "n": n, "A": str_matrix(A), "b": [sstr(v) for v in b], "rank": r, "tex": gen,
             "example": {"x0": [sstr(v) for v in x0], "vecs": [[sstr(x) for x in v] for v in vecs]}},
        ],
        "hint": "Запишите расширенную матрицу $(A|b)$ и приведите её к ступенчатому виду. Если $\\operatorname{rang} A = \\operatorname{rang}(A|b) < n$, "
                "выразите базисные неизвестные через свободные и обозначьте свободные $c_1, c_2, \\dots$",
        "steps": steps,
        "mistakes": [],
    }
    zero = [0] * m
    fsr_steps = [
        f"Однородная система имеет ту же матрицу $A$, но нулевой столбец свободных членов: $${system_tex(to_lists(A), zero)}$$",
        "Элементарные преобразования те же, что для расширенной матрицы; столбец нулей не меняется. Ступенчатый вид $A$:",
        f"$${tmat([row[:n] for row in rref])}$$",
        f"$\\operatorname{{rang}} A = {r}$, неизвестных $n = {n}$, значит, размерность пространства решений $n - r = {n - r}$.",
        f"Выражаем базисные через свободные: " + express_tex([row[:n] + [0] for row in rref], piv, free, n),
        "Даём свободным неизвестным по очереди значения «одна единица, остальные нули»: "
        + ", ".join(f"$E_{k + 1} = {col_tex(v)}$" for k, v in enumerate(vecs)) + ". Это и есть ФСР.",
    ]
    fsr = {
        "statement": f"Найти размерность пространства решений однородной системы $$ {system_tex(to_lists(A), zero)} $$ и указать какую-нибудь фундаментальную систему её решений.",
        "statementLinked": "Найти размерность пространства решений однородной системы, соответствующей системе из задачи 4, и указать какую-нибудь фундаментальную систему её решений.",
        "answers": [
            number_spec("размерность", n - r),
            {"kind": "fsr", "label": "ФСР", "n": n, "A": str_matrix(A), "dim": n - r, "example": [[sstr(x) for x in v] for v in vecs],
             "tex": ",\\ ".join(col_tex(v) for v in vecs)},
        ],
        "hint": "Размерность пространства решений однородной системы равна $n - \\operatorname{rang} A$. Векторы ФСР получаются, если свободным "
                "неизвестным по очереди давать значения $(1,0,\\dots)$, $(0,1,\\dots)$, …",
        "steps": fsr_steps,
        "mistakes": [mistake(0, "dim-rank", "Перепутал размерность с рангом",
                             "Ранг — число **базисных** неизвестных. Размерность пространства решений — число **свободных**: $n - r$.", str(r))] if r != n - r else [],
    }
    return gauss, fsr


def gen_gauss_unique(rng: random.Random) -> dict:
    n = 3
    U = sp.zeros(n, n)
    for i in range(n):
        U[i, i] = rng.choice([1, 1, -1, 2])
        for j in range(i + 1, n):
            U[i, j] = rng.randint(-3, 3)
    A = unitriangular(rng, n) * U
    if rng.random() < 0.4:
        A = permute_rows(rng, A)
    x = sp.Matrix([rng.randint(-3, 3) for _ in range(n)])
    b = A * x
    if max_abs(A) > 5 or max(abs(v) for v in b) > 15 or x.is_zero_matrix:
        raise Retry()
    aug = [list(A.row(i)) + [b[i]] for i in range(n)]
    rref, piv, el = eliminate(aug, ncols=n)
    sol = [sp.Rational(rref[i][n].numerator, rref[i][n].denominator) for i in range(n)]
    check(sol == list(x) and A.LUsolve(b) == x and len(piv) == n, "Гаусс (единственное): не сошлось")
    return {
        "statement": f"Решить методом Гаусса систему линейных уравнений $$ {system_tex(to_lists(A), list(b))} $$",
        "answers": [
            {"kind": "choice", "label": "система", "options": SYSTEM_CHOICE, "value": "unique", "tex": "\\text{единственное решение}"},
            {"kind": "vector", "label": "решение", "names": xnames(n), "value": [sstr(v) for v in sol], "tex": "(" + ";\\ ".join(tnum(v) for v in sol) + ")"},
        ],
        "hint": "Приведите расширенную матрицу к ступенчатому виду. Если $\\operatorname{rang} A = \\operatorname{rang}(A|b) = n$, решение единственное — "
                "найдите его обратным ходом.",
        "steps": [
            f"Расширенная матрица: $${taug(to_lists(A), list(b))}$$",
            *steps_tex(el, aug_cols=n),
            f"$\\operatorname{{rang}} A = \\operatorname{{rang}}(A|b) = {n} = n$ — решение единственное: "
            + "$" + ",\\ ".join(f"x_{i + 1} = {tnum(v)}" for i, v in enumerate(sol)) + "$.",
        ],
        "mistakes": [],
    }


def gen_gauss_inconsistent(rng: random.Random) -> dict:
    m = 3
    n = rng.choice([3, 4])
    pivots = sorted([0] + rng.sample(range(1, n), 1))
    E = echelon(rng, m, n, pivots)
    for r, c in enumerate(pivots):
        E[r, c] = 1
    bE = sp.Matrix([rng.randint(-3, 3), rng.randint(-3, 3), rng.choice([1, -1, 2, -2, 3])])
    L = unitriangular(rng, m)
    A, b = L * E, L * bE
    if rng.random() < 0.3:
        P = permute_rows(rng, sp.Matrix.hstack(A, b))
        A, b = P[:, :n], P[:, n]
    if max_abs(A) > 5 or max(abs(v) for v in b) > 12 or any(all(x == 0 for x in A.row(i)) for i in range(m)):
        raise Retry()
    aug = [list(A.row(i)) + [b[i]] for i in range(m)]
    _, piv, el = eliminate(aug, ncols=n, reduce=False)
    syms = sp.symbols(f"x1:{n + 1}")
    check(A.rank() == 2 and sp.Matrix.hstack(A, b).rank() == 3, "несовместная: ранги не 2 и 3")
    check(sp.linsolve((A, b), *syms) == sp.EmptySet, "несовместная: linsolve нашёл решение")
    _, _, el_full = eliminate(aug, reduce=False)
    last = el_full[-1][1][-1] if el_full else None
    steps = [
        f"Расширенная матрица: $${taug(to_lists(A), list(b))}$$",
        *steps_tex(el_full, aug_cols=n),
        f"Последняя строка означает $0 = {tnum(last[-1])}$ — противоречие." if last and all(x == 0 for x in last[:-1]) else "Появилась строка вида $0 = c$, $c \\ne 0$.",
        "$\\operatorname{rang} A = 2 \\ne \\operatorname{rang}(A|b) = 3$ — по теореме Кронекера–Капелли система несовместна.",
    ]
    _ = piv, el
    return {
        "statement": f"Решить методом Гаусса систему линейных уравнений $$ {system_tex(to_lists(A), list(b))} $$",
        "answers": [
            {"kind": "choice", "label": "система", "options": SYSTEM_CHOICE, "value": "inconsistent", "tex": "\\text{несовместна}"},
            number_spec("rang A", 2),
            number_spec("rang (A|b)", 3),
        ],
        "hint": "Приводите расширенную матрицу к ступенчатому виду и следите за строками вида $(0\\ 0\\ \\dots\\ 0\\,|\\,c)$.",
        "steps": steps,
        "mistakes": [],
    }


GENERATORS = {
    "matrix-eq-AX": gen_matrix_eq_AX,
    "matrix-eq-XB": gen_matrix_eq_XB,
    "matrix-eq-AXB": gen_matrix_eq_AXB,
    "matrix-eq-AX-2": gen_matrix_eq_AX2,
    "rank": gen_rank,
    "rank-param": gen_rank_param,
    "cramer-3": gen_cramer,
    "gauss-unique": gen_gauss_unique,
    "gauss-inconsistent": gen_gauss_inconsistent,
}
PAIRED = {("gauss", "fsr"): gen_gauss_pair}
