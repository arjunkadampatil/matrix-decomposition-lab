import { Fraction } from './rational';

export type Mode = 'exact' | 'decimal';

/** The arithmetic an algorithm needs, so one implementation runs on exact fractions or on floating-point numbers. */
export interface Field<T> {
  mode: Mode;
  zero: T;
  one: T;
  from(f: Fraction): T;
  add(a: T, b: T): T;
  sub(a: T, b: T): T;
  mul(a: T, b: T): T;
  div(a: T, b: T): T;
  neg(a: T): T;
  /** Exactly zero in exact mode; negligible next to `scale` in decimal mode. */
  isZero(a: T, scale?: number): boolean;
  isNegative(a: T): boolean;
  /** Magnitude for choosing pivots. */
  size(a: T): number;
  eq(a: T, b: T): boolean;
  tex(a: T): string;
  toNumber(a: T): number;
}

export const exact: Field<Fraction> = {
  mode: 'exact',
  zero: Fraction.ZERO,
  one: Fraction.ONE,
  from: (f) => f,
  add: (a, b) => a.add(b),
  sub: (a, b) => a.sub(b),
  mul: (a, b) => a.mul(b),
  div: (a, b) => a.div(b),
  neg: (a) => a.neg(),
  isZero: (a) => a.isZero(),
  isNegative: (a) => a.sign() < 0,
  size: (a) => Math.abs(a.toNumber()),
  eq: (a, b) => a.eq(b),
  tex: (a) => a.toTeX(),
  toNumber: (a) => a.toNumber(),
};

/** Relative size below which a decimal value counts as zero (a few hundred units in the last place). */
export const EPS = 1e-13;

export const decimal: Field<number> = {
  mode: 'decimal',
  zero: 0,
  one: 1,
  from: (f) => f.toNumber(),
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  div: (a, b) => a / b,
  neg: (a) => -a,
  isZero: (a, scale = 1) => Math.abs(a) <= EPS * Math.max(1, scale),
  isNegative: (a) => a < 0,
  size: (a) => Math.abs(a),
  eq: (a, b) => a === b,
  tex: (a) => decimalTeX(a),
  toNumber: (a) => a,
};

export function formatDecimal(x: number, digits = 6): string {
  if (Object.is(x, -0) || x === 0) return '0';
  const abs = Math.abs(x);
  if (abs >= 1e6 || abs < 1e-4) return x.toExponential(Math.max(0, digits - 3)).replace(/\.?0+e/, 'e');
  return String(Number(x.toPrecision(digits)));
}

export function decimalTeX(x: number, digits = 6): string {
  const s = formatDecimal(x, digits);
  const m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
  if (m) return `${m[1]}\\times 10^{${Number(m[2])}}`;
  return s;
}
