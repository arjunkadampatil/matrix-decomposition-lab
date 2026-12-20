import type { Field } from './field';

export type Matrix<T> = T[][];

export const shape = <T,>(A: Matrix<T>) => [A.length, A[0]?.length ?? 0] as const;

export const clone = <T,>(A: Matrix<T>): Matrix<T> => A.map((r) => [...r]);

export function identity<T>(F: Field<T>, n: number): Matrix<T> {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? F.one : F.zero)));
}

export function zeros<T>(F: Field<T>, m: number, n: number): Matrix<T> {
  return Array.from({ length: m }, () => Array.from({ length: n }, () => F.zero));
}

export function transpose<T>(A: Matrix<T>): Matrix<T> {
  const [m, n] = shape(A);
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => A[i][j]));
}

export function multiply<T>(F: Field<T>, A: Matrix<T>, B: Matrix<T>): Matrix<T> {
  const [m, k] = shape(A);
  const n = B[0]?.length ?? 0;
  return Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let s = F.zero;
      for (let t = 0; t < k; t++) s = F.add(s, F.mul(A[i][t], B[t][j]));
      return s;
    }),
  );
}

export function permute<T>(A: Matrix<T>, perm: number[]): Matrix<T> {
  return perm.map((p) => [...A[p]]);
}

export function permutationMatrix<T>(F: Field<T>, perm: number[]): Matrix<T> {
  return perm.map((p) => perm.map((_, j) => (j === p ? F.one : F.zero)));
}

export function equal<T>(F: Field<T>, A: Matrix<T>, B: Matrix<T>): boolean {
  return A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((x, j) => F.eq(x, B[i][j])));
}

/** ‖A − B‖_F / ‖A‖_F, the relative size of the error when the factors are multiplied back. */
export function relativeResidual<T>(F: Field<T>, A: Matrix<T>, B: Matrix<T>): number {
  let num = 0;
  let den = 0;
  A.forEach((r, i) =>
    r.forEach((x, j) => {
      const a = F.toNumber(x);
      const d = a - F.toNumber(B[i][j]);
      num += d * d;
      den += a * a;
    }),
  );
  return den === 0 ? Math.sqrt(num) : Math.sqrt(num / den);
}

export function maxAbs<T>(F: Field<T>, A: Matrix<T>): number {
  let m = 0;
  for (const r of A) for (const x of r) m = Math.max(m, F.size(x));
  return m;
}

export interface TexOptions {
  rows?: number[];
  cells?: [number, number][];
  /** A vertical bar before this column, for augmented matrices. */
  bar?: number;
}

/** A matrix as KaTeX, optionally highlighting rows or cells (styled by the .hl class). */
export function texMatrix<T>(F: Field<T>, A: Matrix<T>, opts: TexOptions = {}): string {
  return texGrid(A.map((r) => r.map((x) => F.tex(x))), opts);
}

export function texGrid(cells: string[][], opts: TexOptions = {}): string {
  if (cells.length === 0) return '\\begin{bmatrix}\\end{bmatrix}';
  const rows = new Set(opts.rows ?? []);
  const hot = new Set((opts.cells ?? []).map(([i, j]) => `${i},${j}`));
  const body = cells
    .map((r, i) =>
      r
        .map((c, j) => {
          const s = rows.has(i) || hot.has(`${i},${j}`) ? `\\htmlClass{hl}{${c}}` : c;
          return opts.bar !== undefined && j === opts.bar ? `\\,\\vert\\, ${s}` : s;
        })
        .join(' & '),
    )
    .join(' \\\\ ');
  return `\\begin{bmatrix} ${body} \\end{bmatrix}`;
}

export function texVector<T>(F: Field<T>, v: T[]): string {
  return texGrid(v.map((x) => [F.tex(x)]));
}
