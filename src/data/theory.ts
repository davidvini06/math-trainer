/**
 * Теория: формулировки, определения, теоремы и таблицы для карточек Лейтнера.
 * Список расширяемый: новая карточка = новый объект в THEORY (id уникален).
 * kind: 'know' — знать наизусть; 'derive' — уметь вывести/доказать.
 */
export type TheoryKind = 'know' | 'derive';

export interface TheoryCard {
  id: string;
  block: 'matrices' | 'vectors' | 'limits' | 'derivatives' | 'study';
  kind: TheoryKind;
  question: string;
  answer: string;
  /** Пункт экзаменационного билета, где это спрашивают. */
  exam?: string;
  /**
   * Если задано — карточка становится и задачей-самопроверкой (практика «Экзамен», билет):
   * task — формулировка задания, checklist — что должно быть в ответе.
   */
  task?: string;
  title?: string;
  checklist?: string[];
}

export const BLOCK_LABELS: Record<TheoryCard['block'], string> = {
  matrices: 'Матрицы и СЛАУ',
  vectors: 'Векторы и геометрия',
  limits: 'Пределы и непрерывность',
  derivatives: 'Производные',
  study: 'Исследование функции',
};

const r = String.raw;

export const THEORY: TheoryCard[] = [
  // ───────────── матрицы и СЛАУ ─────────────
  {
    id: 'minor-cofactor', block: 'matrices', kind: 'know',
    question: 'Минор $M_{ij}$, алгебраическое дополнение $A_{ij}$, разложение определителя по строке',
    answer: r`**Минор** $M_{ij}$ — определитель матрицы, полученной вычёркиванием $i$-й строки и $j$-го столбца. **Алгебраическое дополнение**: $$\boxed{A_{ij} = (-1)^{i+j}M_{ij}}$$ Разложение по $i$-й строке: $\det A = \sum_{j=1}^{n} a_{ij}A_{ij}$ (аналогично по столбцу).`,
  },
  {
    id: 'det-props', block: 'matrices', kind: 'know',
    question: 'Основные свойства определителя',
    answer: r`1) $\det A^T = \det A$. 2) Перестановка двух строк меняет знак. 3) Общий множитель строки выносится за знак определителя. 4) Если к строке прибавить другую строку, умноженную на число, определитель не изменится. 5) Определитель с двумя пропорциональными строками (или нулевой строкой) равен нулю. 6) $\det(AB) = \det A\cdot\det B$.`,
  },
  {
    id: 'inverse', block: 'matrices', kind: 'know',
    question: 'Обратная матрица: определение, условие существования, формула',
    answer: r`$A^{-1}$ — матрица, для которой $AA^{-1} = A^{-1}A = E$. Существует тогда и только тогда, когда $\det A \ne 0$ (матрица невырожденная). $$\boxed{A^{-1} = \frac{1}{\det A}\begin{pmatrix} A_{11} & A_{21} & \dots & A_{n1}\\ A_{12} & A_{22} & \dots & A_{n2}\\ \dots \\ A_{1n} & A_{2n} & \dots & A_{nn}\end{pmatrix}}$$ — матрица алгебраических дополнений **транспонирована**.`,
  },
  {
    id: 'matrix-eq', block: 'matrices', kind: 'know',
    question: 'Решение матричных уравнений $AX=C$, $XB=C$, $AXB=C$',
    answer: r`$AX = C \Rightarrow X = A^{-1}C$; $\quad XB = C \Rightarrow X = CB^{-1}$; $\quad AXB = C \Rightarrow X = A^{-1}CB^{-1}$. Умножение некоммутативно: обратная матрица ставится с той же стороны, с которой стояла исходная.`,
  },
  {
    id: 'transpose-product', block: 'matrices', kind: 'derive',
    question: 'Транспонирование и обращение произведения',
    answer: r`$(AB)^T = B^TA^T$, $\quad (AB)^{-1} = B^{-1}A^{-1}$. Проверка второго: $(AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = AA^{-1} = E$.`,
  },
  {
    id: 'rank-def', block: 'matrices', kind: 'know',
    question: 'Ранг матрицы и базисный минор: определения',
    answer: r`**Ранг** $\operatorname{rang} A$ — наибольший порядок отличного от нуля минора матрицы. **Базисный минор** — любой ненулевой минор порядка $r = \operatorname{rang} A$. Строки и столбцы, на которых он стоит, называются базисными. Элементарные преобразования ранг не меняют; ранг ступенчатой матрицы равен числу ненулевых строк.`,
  },
  {
    id: 'basis-minor-thm', block: 'matrices', kind: 'know',
    question: 'Теорема о базисном миноре',
    answer: r`Базисные строки (столбцы) линейно независимы, а любая строка (столбец) матрицы является линейной комбинацией базисных строк (столбцов). Следствие: ранг матрицы равен максимальному числу линейно независимых строк (столбцов).`,
  },
  {
    id: 'kronecker-capelli', block: 'matrices', kind: 'know', exam: 'теория',
    question: 'Теорема Кронекера–Капелли',
    answer: r`Система линейных уравнений $AX = b$ совместна тогда и только тогда, когда ранг матрицы системы равен рангу расширенной матрицы: $$\boxed{\operatorname{rang} A = \operatorname{rang}(A\,|\,b)}$$ Если при этом $r = n$ (числу неизвестных) — решение единственное, если $r < n$ — решений бесконечно много, свободных неизвестных $n - r$.`,
  },
  {
    id: 'cramer', block: 'matrices', kind: 'know',
    question: 'Формулы Крамера',
    answer: r`Если $A$ — квадратная матрица системы $AX = b$ и $\Delta = \det A \ne 0$, то решение единственно и $$\boxed{x_i = \frac{\Delta_i}{\Delta}}$$ где $\Delta_i$ — определитель матрицы, полученной из $A$ заменой $i$-го столбца столбцом свободных членов.`,
  },
  {
    id: 'fsr', block: 'matrices', kind: 'know',
    question: 'Фундаментальная система решений однородной системы',
    answer: r`Решения однородной системы $AX = 0$ с $n$ неизвестными образуют линейное пространство размерности $\boxed{n - r}$, $r = \operatorname{rang} A$. **ФСР** — любой базис этого пространства: $n - r$ линейно независимых решений $E_1, \dots, E_{n-r}$. Общее решение: $X_{oo} = c_1E_1 + \dots + c_{n-r}E_{n-r}$.`,
  },
  {
    id: 'general-structure', block: 'matrices', kind: 'derive', exam: 'теория',
    question: 'Структура общего решения неоднородной СЛАУ',
    answer: r`Общее решение неоднородной системы $AX = b$ равно сумме её частного решения и общего решения соответствующей однородной системы: $$\boxed{X_{\text{он}} = X_{\text{чн}} + X_{\text{оо}} = X_{\text{чн}} + c_1E_1 + \dots + c_{n-r}E_{n-r}}$$ Доказательство: $A(X_{\text{чн}} + X_{\text{оо}}) = b + 0 = b$; обратно, если $X$ — любое решение, то $A(X - X_{\text{чн}}) = 0$, то есть $X - X_{\text{чн}}$ — решение однородной системы.`,
  },
  // ───────────── векторы ─────────────
  {
    id: 'dot', block: 'vectors', kind: 'know',
    question: 'Скалярное произведение: определение, координаты, применения',
    answer: r`$$\boxed{\vec a\cdot\vec b = |\vec a||\vec b|\cos\varphi = x_1x_2 + y_1y_2 + z_1z_2}$$ $\vec a\cdot\vec a = |\vec a|^2$; $\vec a \perp \vec b \iff \vec a\cdot\vec b = 0$; $\cos\varphi = \dfrac{\vec a\cdot\vec b}{|\vec a||\vec b|}$; проекция $\text{пр}_{\vec b}\vec a = \dfrac{\vec a\cdot\vec b}{|\vec b|}$.`,
  },
  {
    id: 'length-combo', block: 'vectors', kind: 'derive',
    question: 'Длина вектора $\\alpha\\vec a + \\beta\\vec b$ по длинам и углу',
    answer: r`$$|\alpha\vec a + \beta\vec b|^2 = (\alpha\vec a + \beta\vec b)^2 = \alpha^2|\vec a|^2 + 2\alpha\beta|\vec a||\vec b|\cos\varphi + \beta^2|\vec b|^2$$ Это теорема косинусов: скалярный квадрат вектора равен квадрату его длины.`,
  },
  {
    id: 'cross', block: 'vectors', kind: 'know',
    question: 'Векторное произведение: определение и координатная формула',
    answer: r`$\vec c = \vec a\times\vec b$: 1) $|\vec c| = |\vec a||\vec b|\sin\varphi$ (площадь параллелограмма); 2) $\vec c \perp \vec a$, $\vec c\perp\vec b$; 3) $\vec a, \vec b, \vec c$ — правая тройка. $$\vec a\times\vec b = \begin{vmatrix}\vec i & \vec j & \vec k\\ x_1 & y_1 & z_1\\ x_2 & y_2 & z_2\end{vmatrix}$$ Площадь треугольника $S = \frac12|\vec a\times\vec b|$.`,
  },
  {
    id: 'triple', block: 'vectors', kind: 'know',
    question: 'Смешанное произведение: формула, объёмы, компланарность',
    answer: r`$$(\vec a,\vec b,\vec c) = (\vec a\times\vec b)\cdot\vec c = \begin{vmatrix}x_1 & y_1 & z_1\\ x_2 & y_2 & z_2\\ x_3 & y_3 & z_3\end{vmatrix}$$ $V_{\text{пар}} = |(\vec a,\vec b,\vec c)|$, $\boxed{V_{\text{тетр}} = \tfrac16|(\vec a,\vec b,\vec c)|}$. Векторы компланарны $\iff (\vec a,\vec b,\vec c) = 0$.`,
  },
  {
    id: 'dist-point', block: 'vectors', kind: 'know',
    question: 'Расстояние от точки до прямой на плоскости и до плоскости',
    answer: r`До прямой $Ax + By + C = 0$: $d = \dfrac{|Ax_0 + By_0 + C|}{\sqrt{A^2 + B^2}}$. До плоскости $Ax + By + Cz + D = 0$: $d = \dfrac{|Ax_0 + By_0 + Cz_0 + D|}{\sqrt{A^2 + B^2 + C^2}}$.`,
  },
  {
    id: 'line-plane-angle', block: 'vectors', kind: 'know',
    question: 'Взаимное расположение прямой и плоскости; угол между ними',
    answer: r`Прямая с направляющим $\vec s$ через точку $M_0$, плоскость с нормалью $\vec n$. Если $\vec n\cdot\vec s \ne 0$ — пересекает, $\sin\varphi = \dfrac{|\vec n\cdot\vec s|}{|\vec n||\vec s|}$. Если $\vec n\cdot\vec s = 0$: $M_0$ лежит в плоскости — прямая лежит в плоскости, иначе — параллельна.`,
  },
  {
    id: 'plane-eq', block: 'vectors', kind: 'know',
    question: 'Уравнения плоскости: через точку и нормаль, общее, через три точки',
    answer: r`$$\boxed{A(x - x_0) + B(y - y_0) + C(z - z_0) = 0}$$ $\vec n = (A; B; C)$ — нормаль. Общее: $Ax + By + Cz + D = 0$. Через три точки: $\begin{vmatrix} x - x_1 & y - y_1 & z - z_1\\ x_2 - x_1 & y_2 - y_1 & z_2 - z_1\\ x_3 - x_1 & y_3 - y_1 & z_3 - z_1\end{vmatrix} = 0$. Плоскости $\perp \iff \vec n_1\cdot\vec n_2 = 0$, $\parallel \iff \vec n_1\parallel\vec n_2$.`,
  },
  {
    id: 'line-space', block: 'vectors', kind: 'know',
    question: 'Уравнения прямой в пространстве: каноническое, параметрическое, через две точки',
    answer: r`$$\frac{x - x_0}{l} = \frac{y - y_0}{m} = \frac{z - z_0}{p},\qquad x = x_0 + lt,\ y = y_0 + mt,\ z = z_0 + pt$$ $\vec s = (l; m; p)$ — направляющий вектор. Через две точки: $\vec s = \overrightarrow{M_1M_2}$, $\frac{x - x_1}{x_2 - x_1} = \frac{y - y_1}{y_2 - y_1} = \frac{z - z_1}{z_2 - z_1}$.`,
  },
  {
    id: 'projection', block: 'vectors', kind: 'derive', exam: 'задача 3',
    question: 'Как найти ортогональную проекцию точки на плоскость (и симметричную точку)?',
    answer: r`1) Прямая через $M(x_0; y_0; z_0)$ по нормали: $x = x_0 + At$, $y = y_0 + Bt$, $z = z_0 + Ct$. 2) Подставить в $Ax + By + Cz + D = 0$: $t = -\dfrac{Ax_0 + By_0 + Cz_0 + D}{A^2 + B^2 + C^2}$. 3) Точка при этом $t$ — проекция $P$. Симметричная точка: $M' = 2P - M$. Проверка: $P$ удовлетворяет уравнению плоскости.`,
  },
  // ───────────── пределы ─────────────
  {
    id: 'remarkable-1', block: 'limits', kind: 'know',
    question: 'Первый замечательный предел',
    answer: r`$$\boxed{\lim_{x\to0}\frac{\sin x}{x} = 1}$$`,
  },
  {
    id: 'remarkable-2', block: 'limits', kind: 'know',
    question: 'Второй замечательный предел',
    answer: r`$$\boxed{\lim_{x\to\infty}\Bigl(1 + \frac1x\Bigr)^x = e,\qquad \lim_{t\to0}(1 + t)^{1/t} = e}$$`,
  },
  {
    id: 'equivalents', block: 'limits', kind: 'know',
    question: 'Таблица эквивалентных бесконечно малых при $x\\to0$',
    answer: r`$\sin x \sim x$, $\operatorname{tg} x\sim x$, $\arcsin x\sim x$, $\operatorname{arctg} x\sim x$, $1 - \cos x\sim \dfrac{x^2}{2}$, $\ln(1 + x)\sim x$, $e^x - 1\sim x$, $a^x - 1\sim x\ln a$, $(1 + x)^\alpha - 1\sim \alpha x$, $\log_a(1 + x)\sim\dfrac{x}{\ln a}$. Заменять можно только **множители** в произведении и частном, не слагаемые.`,
  },
  {
    id: 'one-inf', block: 'limits', kind: 'derive',
    question: 'Неопределённость $1^\\infty$',
    answer: r`Если $u(x)\to1$, $v(x)\to\infty$, то $$\boxed{\lim u^v = e^{\lim v\,(u - 1)}}$$ Вывод: $u^v = e^{v\ln u}$, а $\ln u = \ln(1 + (u - 1))\sim u - 1$.`,
  },
  {
    id: 'little-o', block: 'limits', kind: 'know',
    question: 'Символ $o$-малое; эквивалентные бесконечно малые',
    answer: r`$\alpha(x) = o(\beta(x))$ при $x\to a$, если $\lim\limits_{x\to a}\dfrac{\alpha(x)}{\beta(x)} = 0$. $\alpha\sim\beta$, если $\lim\dfrac{\alpha}{\beta} = 1$; это равносильно $\alpha = \beta + o(\beta)$.`,
  },
  {
    id: 'continuity', block: 'limits', kind: 'know',
    question: 'Непрерывность в точке и классификация точек разрыва',
    answer: r`$f$ непрерывна в $x_0$, если $\lim\limits_{x\to x_0} f(x) = f(x_0)$ (то есть $f(x_0 - 0) = f(x_0 + 0) = f(x_0)$). **Устранимый разрыв**: односторонние пределы конечны и равны, но не равны $f(x_0)$ (или $f(x_0)$ не определена). **Разрыв I рода (скачок)**: односторонние пределы конечны, но различны. **Разрыв II рода**: хотя бы один односторонний предел бесконечен или не существует.`,
  },
  // ───────────── производные ─────────────
  {
    id: 'deriv-table', block: 'derivatives', kind: 'know',
    question: 'Таблица производных',
    answer: r`$(x^\alpha)' = \alpha x^{\alpha - 1}$, $(a^x)' = a^x\ln a$, $(e^x)' = e^x$, $(\log_a x)' = \dfrac{1}{x\ln a}$, $(\ln x)' = \dfrac1x$, $(\sin x)' = \cos x$, $(\cos x)' = -\sin x$, $(\operatorname{tg} x)' = \dfrac{1}{\cos^2x}$, $(\operatorname{ctg} x)' = -\dfrac{1}{\sin^2x}$, $(\arcsin x)' = \dfrac{1}{\sqrt{1 - x^2}}$, $(\arccos x)' = -\dfrac{1}{\sqrt{1 - x^2}}$, $(\operatorname{arctg} x)' = \dfrac{1}{1 + x^2}$, $(\operatorname{arcctg} x)' = -\dfrac{1}{1 + x^2}$.`,
  },
  {
    id: 'deriv-rules', block: 'derivatives', kind: 'know',
    question: 'Правила дифференцирования',
    answer: r`$(u \pm v)' = u' \pm v'$, $(uv)' = u'v + uv'$, $\Bigl(\dfrac uv\Bigr)' = \dfrac{u'v - uv'}{v^2}$, сложная функция: $\boxed{\bigl(f(g(x))\bigr)' = f'(g(x))\cdot g'(x)}$.`,
  },
  {
    id: 'log-diff', block: 'derivatives', kind: 'derive',
    question: 'Логарифмическое дифференцирование',
    answer: r`Логарифмируем: $\ln y = \ln f(x)$, раскладываем логарифм произведения/степени в сумму, дифференцируем обе части: $\dfrac{y'}{y} = (\ln f(x))'$, откуда $\boxed{y' = y\cdot(\ln y)'}$. Для $y = u^v$: $y' = u^v\bigl(v'\ln u + v\dfrac{u'}{u}\bigr)$.`,
  },
  {
    id: 'implicit', block: 'derivatives', kind: 'derive',
    question: 'Производная неявной функции',
    answer: r`Если $y(x)$ задана уравнением $F(x, y) = 0$, дифференцируем обе части по $x$, считая $y = y(x)$ (например, $(y^2)' = 2yy'$), и выражаем $y'$. Эквивалентно: $y' = -\dfrac{F'_x}{F'_y}$.`,
  },
  {
    id: 'param', block: 'derivatives', kind: 'know',
    question: 'Производная параметрически заданной функции',
    answer: r`$x = x(t)$, $y = y(t)$: $$\boxed{y'_x = \frac{y'_t}{x'_t}},\qquad y''_{xx} = \frac{(y'_x)'_t}{x'_t}.$$`,
  },
  {
    id: 'tangent', block: 'derivatives', kind: 'know',
    question: 'Уравнения касательной и нормали',
    answer: r`В точке $x_0$: касательная $\boxed{y = f(x_0) + f'(x_0)(x - x_0)}$; нормаль $y = f(x_0) - \dfrac{1}{f'(x_0)}(x - x_0)$ (при $f'(x_0) = 0$ нормаль $x = x_0$).`,
  },
  // ───────────── исследование функции ─────────────
  {
    id: 'fermat', block: 'study', kind: 'derive', exam: 'задача 6',
    question: 'Теорема Ферма: формулировка и доказательство',
    title: 'Теорема Ферма: доказательство (экзамен)',
    task: 'Сформулируйте теорему Ферма о производной в точке экстремума и докажите её.',
    checklist: [
      'условия: $f$ определена в окрестности $x_0$, $x_0$ — точка локального экстремума, $f$ дифференцируема в $x_0$; вывод: $f\'(x_0) = 0$',
      'для максимума: $f(x_0 + \\Delta x) - f(x_0) \\le 0$ при всех достаточно малых $\\Delta x$',
      'при $\\Delta x > 0$ разностное отношение $\\le 0$ ⇒ правый предел $f\'(x_0) \\le 0$; при $\\Delta x < 0$ отношение $\\ge 0$ ⇒ $f\'(x_0) \\ge 0$',
      'дифференцируемость ⇒ односторонние пределы равны $f\'(x_0)$, значит, $f\'(x_0) = 0$; для минимума — аналогично',
    ],
    answer: r`**Теорема.** Пусть функция $f$ определена в окрестности точки $x_0$, имеет в $x_0$ локальный экстремум и дифференцируема в $x_0$. Тогда $\boxed{f'(x_0) = 0}$.

**Доказательство** (для максимума). Для всех достаточно малых $\Delta x$: $f(x_0 + \Delta x) - f(x_0) \le 0$. При $\Delta x > 0$: $\dfrac{f(x_0 + \Delta x) - f(x_0)}{\Delta x} \le 0$, переходя к пределу при $\Delta x\to+0$, получаем $f'(x_0) \le 0$. При $\Delta x < 0$ дробь $\ge 0$, при $\Delta x\to-0$ получаем $f'(x_0)\ge0$. Так как $f$ дифференцируема в $x_0$, оба односторонних предела равны $f'(x_0)$, значит, $f'(x_0) = 0$. Для минимума — аналогично. Геометрически: касательная в точке экстремума горизонтальна.`,
  },
  {
    id: 'extremum-conditions', block: 'study', kind: 'know',
    question: 'Необходимое и достаточные условия экстремума',
    answer: r`**Необходимое:** если $x_0$ — точка экстремума, то $f'(x_0) = 0$ или $f'(x_0)$ не существует (критическая точка). **Достаточное (I):** если $f$ непрерывна в $x_0$ и $f'$ при переходе через $x_0$ меняет знак с $+$ на $-$ — максимум, с $-$ на $+$ — минимум. **Достаточное (II):** $f'(x_0) = 0$, $f''(x_0) < 0$ — максимум, $f''(x_0) > 0$ — минимум.`,
  },
  {
    id: 'convexity-def', block: 'study', kind: 'know', exam: 'задача 5',
    question: 'Выпуклость графика: определение и достаточное условие',
    answer: r`График дифференцируемой функции называется **выпуклым вниз** (вверх) на интервале $(a, b)$, если на этом интервале он лежит не ниже (не выше) любой своей касательной. **Достаточное условие:** если $f''(x) > 0$ на $(a, b)$, график выпуклый вниз; если $f''(x) < 0$ — выпуклый вверх.`,
  },
  {
    id: 'inflection', block: 'study', kind: 'know', exam: 'задача 5',
    question: 'Точка перегиба: определение, необходимое и достаточное условия',
    answer: r`**Точка перегиба** — точка $(x_0, f(x_0))$ графика непрерывной в $x_0$ функции, при переходе через которую направление выпуклости меняется на противоположное. **Необходимое условие:** $f''(x_0) = 0$ или $f''(x_0)$ не существует. **Достаточное:** если $f$ непрерывна в $x_0$ и $f''$ при переходе через $x_0$ меняет знак, то $(x_0, f(x_0))$ — точка перегиба.`,
  },
  {
    id: 'asymptotes', block: 'study', kind: 'know',
    question: 'Асимптоты графика функции',
    answer: r`**Вертикальная** $x = a$: хотя бы один из пределов $\lim\limits_{x\to a\pm0}f(x)$ бесконечен. **Наклонная** $y = kx + b$ при $x\to\pm\infty$: $$\boxed{k = \lim\frac{f(x)}{x},\quad b = \lim\bigl(f(x) - kx\bigr)}$$ (оба предела конечны). При $k = 0$ — горизонтальная асимптота.`,
  },
  {
    id: 'lhopital', block: 'study', kind: 'know',
    question: 'Правило Лопиталя',
    answer: r`Если $f, g$ дифференцируемы в проколотой окрестности $a$, $g'(x)\ne0$, $\lim f = \lim g = 0$ (или $\infty$) и существует $\lim\dfrac{f'}{g'}$, то $$\lim_{x\to a}\frac{f(x)}{g(x)} = \lim_{x\to a}\frac{f'(x)}{g'(x)}.$$`,
  },
  {
    id: 'taylor', block: 'study', kind: 'know',
    question: 'Формула Маклорена для основных функций',
    answer: r`$e^x = 1 + x + \frac{x^2}{2!} + \dots + \frac{x^n}{n!} + o(x^n)$; $\sin x = x - \frac{x^3}{3!} + \dots + (-1)^n\frac{x^{2n+1}}{(2n+1)!} + o(x^{2n+2})$; $\cos x = 1 - \frac{x^2}{2!} + \dots + (-1)^n\frac{x^{2n}}{(2n)!} + o(x^{2n+1})$; $\ln(1 + x) = x - \frac{x^2}{2} + \dots + (-1)^{n-1}\frac{x^n}{n} + o(x^n)$; $(1 + x)^\alpha = 1 + \alpha x + \frac{\alpha(\alpha - 1)}{2}x^2 + \dots + o(x^n)$.`,
  },
  {
    id: 'rolle-lagrange', block: 'study', kind: 'know',
    question: 'Теоремы Ролля и Лагранжа',
    answer: r`**Ролль:** $f$ непрерывна на $[a, b]$, дифференцируема на $(a, b)$, $f(a) = f(b)$ $\Rightarrow$ $\exists\,c\in(a, b)$: $f'(c) = 0$. **Лагранж:** $f$ непрерывна на $[a, b]$, дифференцируема на $(a, b)$ $\Rightarrow$ $\exists\,c\in(a, b)$: $f(b) - f(a) = f'(c)(b - a)$.`,
  },
];
