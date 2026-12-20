import { decimal, decimalTeX, exact, type Field } from './field';
import { Fraction } from './rational';
import { Surd } from './surd';

/**
 * Square roots on top of a field. In exact mode an entry is a Surd; in decimal mode it is a plain number.
 * Every operation here combines entries that share a radicand (one column of L or Q, one row of R), which keeps
 * exact results rational wherever the maths says they should be.
 */
export interface Roots<T, S> {
  F: Field<T>;
  zero: S;
  sqrt(x: T): S;
  /** a·b for two entries with the same radicand. */
  mulSame(a: S, b: S): T;
  /** t / s, sharing s's radicand. */
  divideInto(t: T, s: S): S;
  /** Σ qᵢ·aᵢ for entries qᵢ that share a radicand. */
  dot(q: S[], a: T[]): S;
  /** Σ aᵢ·bᵢ where all aᵢ share one radicand and all bᵢ another; null if the result is irrational. */
  gram(a: S[], b: S[]): T | null;
  isZero(s: S): boolean;
  tex(s: S): string;
  toNumber(s: S): number;
}

export const exactRoots: Roots<Fraction, Surd> = {
  F: exact,
  zero: Surd.rational(Fraction.ZERO),
  sqrt: (x) => Surd.sqrt(x),
  mulSame: (a, b) => a.mulSame(b),
  divideInto: (t, s) => s.divideInto(t),
  dot: (q, a) => {
    const r = q.find((s) => !s.isZero())?.r ?? 1n;
    let c = Fraction.ZERO;
    q.forEach((s, i) => {
      if (!s.isZero()) c = c.add(s.c.mul(a[i]));
    });
    return new Surd(c, r);
  },
  gram: (a, b) => {
    let c = Fraction.ZERO;
    let ra = 1n;
    let rb = 1n;
    a.forEach((s, i) => {
      if (s.isZero() || b[i].isZero()) return;
      c = c.add(s.c.mul(b[i].c));
      ra = s.r;
      rb = b[i].r;
    });
    if (c.isZero()) return Fraction.ZERO;
    if (ra === rb) return c.mul(Fraction.of(ra));
    const prod = Surd.sqrt(Fraction.of(ra * rb));
    return prod.r === 1n ? c.mul(prod.c) : null;
  },
  isZero: (s) => s.isZero(),
  tex: (s) => s.toTeX(),
  toNumber: (s) => s.toNumber(),
};

export const decimalRoots: Roots<number, number> = {
  F: decimal,
  zero: 0,
  sqrt: Math.sqrt,
  mulSame: (a, b) => a * b,
  divideInto: (t, s) => t / s,
  dot: (q, a) => q.reduce((acc, x, i) => acc + x * a[i], 0),
  gram: (a, b) => a.reduce((acc, x, i) => acc + x * b[i], 0),
  isZero: (s) => s === 0,
  tex: (s) => decimalTeX(s),
  toNumber: (s) => s,
};

export function texRootMatrix<T, S>(R: Roots<T, S>, M: S[][], hl?: (i: number, j: number) => boolean): string {
  const body = M.map((row, i) => row.map((x, j) => (hl?.(i, j) ? `\\htmlClass{hl}{${R.tex(x)}}` : R.tex(x))).join(' & ')).join(' \\\\ ');
  return `\\begin{bmatrix} ${body} \\end{bmatrix}`;
}
