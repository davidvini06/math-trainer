/** Работа: номер КР или экзамен. */
export type WorkId = 1 | 2 | 3 | 4 | 5 | 'exam';

interface SpecBase {
  label: string;
  /** Правильный ответ в LaTeX — для показа после проверки. */
  tex: string;
  /** Поле показывается, только если в ответе answer (выбор) выбран value: «если пересекаются — найти точку». */
  showIf?: { answer: number; value: string };
  /** Поле в этом варианте не имеет ответа (например, точки пересечения нет). Есть только затем, чтобы число полей не подсказывало ответ. */
  na?: boolean;
}

/**
 * Число. exact: рациональное — сравнение точное; иначе — численное с допуском 1e-6.
 * value 'inf' / '-inf' — бесконечный предел; allowInf — в поле можно ввести ∞ (у всех полей задачи, чтобы не подсказывать ответ).
 */
export interface NumberSpec extends SpecBase { kind: 'number'; value: string; approx: number; exact: boolean; allowInf?: boolean }
export interface MatrixSpec extends SpecBase { kind: 'matrix'; rows: number; cols: number; value: string[][] }
/** Вектор или точка: набор координат. */
export interface VectorSpec extends SpecBase { kind: 'vector'; names: string[]; value: string[] }
export interface ChoiceSpec extends SpecBase { kind: 'choice'; options: { id: string; label: string }[]; value: string }
/** Общее решение СЛАУ Ax = b с параметрами c1, c2, … (проверка подстановкой). */
export interface GeneralSpec extends SpecBase {
  kind: 'general'; n: number; A: string[][]; b: string[]; rank: number;
  /** Эталон: частное решение и векторы при c1, c2, … */
  example: { x0: string[]; vecs: string[][] };
}
/** Базисный минор: номера строк и столбцов. */
export interface MinorSpec extends SpecBase { kind: 'minor'; matrix: string[][]; rank: number; example: { rows: number[]; cols: number[] } }
/** Фундаментальная система решений Ax = 0. */
export interface FsrSpec extends SpecBase { kind: 'fsr'; n: number; A: string[][]; dim: number; example: string[][] }

/**
 * Линейное уравнение: плоскость Ax + By + Cz + D = 0 (vars = x, y, z) или прямая на плоскости (vars = x, y).
 * value — коэффициенты при vars и свободный член; верен любой пропорциональный ответ.
 */
export interface PlaneSpec extends SpecBase { kind: 'plane'; vars: string[]; value: string[] }

/**
 * Выражение от vars (производная, правая часть уравнения касательной). value — эталон в синтаксисе mathjs;
 * верен любой ответ, совпадающий с эталоном в точках points (там эталон определён и конечен).
 * prefix — LaTeX перед полем: «y' =».
 */
/**
 * at — режим «значение в точке»: вводится число, оно сравнивается с эталоном в этой точке.
 * domain — исходные функции (y, или x(t) и y(t)): x₀ выбирается только там, где они вещественны.
 */
export interface ExprSpec extends SpecBase { kind: 'expr'; vars: string[]; value: string; points: number[][]; prefix: string; at?: number[]; domain?: string[] }

/** Набор чисел без учёта порядка (точки экстремума, вертикальные асимптоты); пустой набор — «нет». value — числа в синтаксисе mathjs. */
export interface SetSpec extends SpecBase { kind: 'set'; value: string[] }
/**
 * Объединение интервалов «(-∞; 0) ∪ (1; +∞)». Проверка — принадлежностью: точка probes[i] должна входить в ответ ровно тогда, когда inside[i].
 * value — эталон в виде ввода.
 */
export interface IntervalsSpec extends SpecBase { kind: 'intervals'; value: string; probes: number[]; inside: boolean[] }
/** Самопроверка (определения, доказательство, график): ученик отмечает пункты, эталон — в решении. */
export interface SelfCheckSpec extends SpecBase { kind: 'selfcheck'; items: string[] }

export type AnswerSpec = NumberSpec | MatrixSpec | VectorSpec | ChoiceSpec | GeneralSpec | MinorSpec | FsrSpec | PlaneSpec | ExprSpec
  | SetSpec | IntervalsSpec | SelfCheckSpec;

/** Эталонный график (исследование функции): f в синтаксисе mathjs, асимптоты, отмеченные точки. */
export interface PlotSpec {
  f: string;
  view: { xmin: number; xmax: number; ymin: number; ymax: number };
  vertical: number[];
  /** Наклонная или горизонтальная асимптота y = kx + b. */
  oblique: [number, number] | null;
  points: { x: number; y: number; label: string }[];
}
export type AnswerKind = AnswerSpec['kind'];

/** Типичная ошибка: если неверный ответ совпал с value, показываем объяснение. */
export interface Mistake {
  answer: number;
  id: string;
  title: string;
  explanation: string;
  value: string | string[] | string[][];
}

export interface BankProblem {
  id: string;
  type: string;
  kr: WorkId;
  topic: string;
  statement: string;
  /** Формулировка для пробной КР, где задача ссылается на предыдущую («система из задачи 4»). */
  statementLinked?: string;
  /** id парной задачи (Гаусс ↔ ФСР к той же системе). */
  pair?: string;
  answers: AnswerSpec[];
  /** График для самопроверки (КР5). */
  plot?: PlotSpec;
  hint: string;
  steps: string[];
  mistakes: Mistake[];
}
