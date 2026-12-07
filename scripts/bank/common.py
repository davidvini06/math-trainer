"""Общие помощники генератора банка: LaTeX-форматирование, рациональная арифметика, исключение Гаусса с записью шагов."""
from __future__ import annotations

import random
import zlib
from fractions import Fraction

import sympy as sp


class GenerationError(AssertionError):
    """Независимая проверка ответа не сошлась — вариант в банк не попадает, генерация падает."""


def check(cond: bool, msg: str) -> None:
    if not cond:
        raise GenerationError(msg)


def rng_for(type_id: str, index: int, attempt: int = 0) -> random.Random:
    """Детерминированный генератор для варианта: seed зависит только от типа, номера и попытки."""
    return random.Random(zlib.crc32(f"{type_id}:{index}:{attempt}".encode()))


# ───────────── числа ─────────────

def Q(x) -> sp.Rational:
    return sp.Rational(x)


def frac(x) -> Fraction:
    x = sp.Rational(x)
    return Fraction(int(x.p), int(x.q))


def exact(x):
    """Точное значение: десятичные дроби → рациональные, а радикалы не трогаем (nsimplify превращает √(153 − 36√2) в степени)."""
    x = sp.sympify(x)
    return sp.nsimplify(x) if x.has(sp.Float) else x


def sstr(x) -> str:
    """Число для JSON-ответа: '3/2', '-1', 'sqrt(3)'. Понимает mathjs."""
    x = exact(x) if not isinstance(x, (int, Fraction)) else x
    if isinstance(x, Fraction):
        return str(x.numerator) if x.denominator == 1 else f"{x.numerator}/{x.denominator}"
    if isinstance(x, int):
        return str(x)
    return sp.sstr(x).replace("**", "^")


def tnum(x) -> str:
    """Число в LaTeX: дроби — \\frac, без лишних скобок."""
    if isinstance(x, Fraction):
        x = sp.Rational(x.numerator, x.denominator)
    return sp.latex(sp.sympify(x))


def tpar(x) -> str:
    """Число в LaTeX, отрицательное — в скобках (для подстановок вида 2·(−3))."""
    t = tnum(x)
    return f"({t})" if t.startswith("-") else t


def is_rational(x) -> bool:
    return sp.sympify(x).is_rational is True


def number_spec(label: str, value, **extra) -> dict:
    v = exact(value) if not isinstance(value, Fraction) else sp.Rational(value.numerator, value.denominator)
    spec = {"kind": "number", "label": label, "value": sstr(v), "approx": float(sp.N(v, 30)), "exact": bool(v.is_rational), "tex": tnum(v)}
    spec.update(extra)
    return spec


# ───────────── матрицы ─────────────

def tmat(M, env: str = "pmatrix") -> str:
    rows = [" & ".join(tnum(x) for x in row) for row in M]
    return f"\\begin{{{env}}} " + r" \\ ".join(rows) + f" \\end{{{env}}}"


def taug(A, b) -> str:
    """Расширенная матрица (A | b)."""
    n = len(A[0])
    rows = [" & ".join(tnum(x) for x in row) + " & " + tnum(bb) for row, bb in zip(A, b)]
    return r"\left(\begin{array}{" + "r" * n + "|r}" + r" \\ ".join(rows) + r"\end{array}\right)"


def tdet(M) -> str:
    return tmat(M, "vmatrix")


def to_lists(M: sp.Matrix) -> list[list]:
    return [[M[i, j] for j in range(M.cols)] for i in range(M.rows)]


def str_matrix(M) -> list[list[str]]:
    return [[sstr(x) for x in row] for row in (to_lists(M) if isinstance(M, sp.MatrixBase) else M)]


def matrix_spec(label: str, M: sp.Matrix) -> dict:
    return {"kind": "matrix", "label": label, "rows": M.rows, "cols": M.cols, "value": str_matrix(M), "tex": tmat(to_lists(M))}


def lin_tex(coeffs, names, const=None, zero="0") -> str:
    """2x_1 - x_2 + 3 — линейная комбинация в LaTeX."""
    parts: list[str] = []
    for c, name in zip(coeffs, names):
        c = sp.Rational(c)
        if c == 0:
            continue
        sign = "-" if c < 0 else "+"
        a = abs(c)
        body = name if a == 1 else f"{tnum(a)}{name}"
        parts.append((sign, body))
    if const is not None and sp.Rational(const) != 0:
        c = sp.Rational(const)
        parts.append(("-" if c < 0 else "+", tnum(abs(c))))
    if not parts:
        return zero
    out = ("-" if parts[0][0] == "-" else "") + parts[0][1]
    for sign, body in parts[1:]:
        out += f" {sign} {body}"
    return out


def xnames(n: int) -> list[str]:
    return [f"x_{i + 1}" for i in range(n)]


def system_tex(A, b) -> str:
    n = len(A[0])
    rows = [lin_tex(row, xnames(n)) + " = " + tnum(bb) for row, bb in zip(A, b)]
    return r"\begin{cases} " + r" \\ ".join(rows) + r" \end{cases}"


# ───────────── исключение Гаусса (Fraction), с записью шагов ─────────────

def _row_op_tex(kind: str, i: int, j: int = 0, k: Fraction = Fraction(1)) -> str:
    if kind == "swap":
        return f"R_{{{i + 1}}} \\leftrightarrow R_{{{j + 1}}}"
    if kind == "scale":
        return f"R_{{{i + 1}}} \\to {tnum(k)}\\,R_{{{i + 1}}}" if k != -1 else f"R_{{{i + 1}}} \\to -R_{{{i + 1}}}"
    # add: R_i -> R_i + k R_j
    if k == 1:
        return f"R_{{{i + 1}}} \\to R_{{{i + 1}}} + R_{{{j + 1}}}"
    if k == -1:
        return f"R_{{{i + 1}}} \\to R_{{{i + 1}}} - R_{{{j + 1}}}"
    sign = "+" if k > 0 else "-"
    return f"R_{{{i + 1}}} \\to R_{{{i + 1}}} {sign} {tnum(abs(k))}R_{{{j + 1}}}"


def eliminate(M, ncols: int | None = None, reduce: bool = True):
    """
    Приводит матрицу к ступенчатому (reduce=False) или к приведённому ступенчатому виду.
    Ведущий элемент выбирается «как на бумаге»: сначала ±1, иначе наименьший по модулю.
    ncols — сколько первых столбцов участвуют в выборе ведущих (для расширенной матрицы — без столбца b).
    Возвращает (итоговая матрица, ведущие столбцы, шаги [(операции TeX, снимок матрицы)]).
    """
    A = [[Fraction(x) if not isinstance(x, Fraction) else x for x in row] for row in (frac_rows(M))]
    m, n = len(A), len(A[0])
    ncols = n if ncols is None else ncols
    steps: list[tuple[list[str], list[list[Fraction]]]] = []
    pivots: list[int] = []
    r = 0
    for c in range(ncols):
        if r >= m:
            break
        cand = [i for i in range(r, m) if A[i][c] != 0]
        if not cand:
            continue
        best = min(cand, key=lambda i: (abs(A[i][c]) != 1, abs(A[i][c]), i))
        ops: list[str] = []
        if best != r:
            A[r], A[best] = A[best], A[r]
            ops.append(_row_op_tex("swap", r, best))
        p = A[r][c]
        for i in range(r + 1, m):
            if A[i][c] != 0:
                k = -A[i][c] / p
                A[i] = [a + k * b for a, b in zip(A[i], A[r])]
                ops.append(_row_op_tex("add", i, r, k))
        if ops:
            steps.append((ops, [row[:] for row in A]))
        pivots.append(c)
        r += 1
    if reduce:
        for idx in range(len(pivots) - 1, -1, -1):
            c = pivots[idx]
            ops = []
            p = A[idx][c]
            if p != 1:
                A[idx] = [a / p for a in A[idx]]
                ops.append(_row_op_tex("scale", idx, k=1 / p))
            for i in range(idx):
                if A[i][c] != 0:
                    k = -A[i][c]
                    A[i] = [a + k * b for a, b in zip(A[i], A[idx])]
                    ops.append(_row_op_tex("add", i, idx, k))
            if ops:
                steps.append((ops, [row[:] for row in A]))
    return A, pivots, steps


def frac_rows(M) -> list[list[Fraction]]:
    if isinstance(M, sp.MatrixBase):
        M = to_lists(M)
    return [[frac(x) if not isinstance(x, Fraction) else x for x in row] for row in M]


def rank_fraction(M) -> int:
    """Ранг через собственное исключение — независимая от sympy проверка."""
    _, piv, _ = eliminate(M, reduce=False)
    return len(piv)


def steps_tex(steps, aug_cols: int | None = None) -> list[str]:
    """Шаги исключения → строки решения: «$\\sim M$ ($R_2 \\to R_2 - 2R_1$)»."""
    out = []
    for ops, snap in steps:
        if aug_cols is not None:
            mt = taug([row[:aug_cols] for row in snap], [row[aug_cols] for row in snap])
        else:
            mt = tmat(snap)
        out.append(f"$\\sim {mt}$  $\\quad {',\\; '.join(ops)}$")
    return out


def unitriangular(rng: random.Random, n: int, lo: int = -2, hi: int = 2) -> sp.Matrix:
    """Нижняя унитреугольная матрица (det = 1) — «перемешивает» строки, сохраняя целые ведущие элементы."""
    L = sp.eye(n)
    for i in range(n):
        for j in range(i):
            L[i, j] = rng.randint(lo, hi)
    return L


def max_abs(M) -> int:
    return max(abs(int(x)) for x in M) if all(sp.sympify(x).is_integer for x in M) else 10**9


def mistake(answer: int, mid: str, title: str, explanation: str, value) -> dict:
    return {"answer": answer, "id": mid, "title": title, "explanation": explanation, "value": value}
