import { qr } from './factor';
import { decimal, exact } from './field';
import { lu } from './lu';
import { multiply } from './matrix';
import { substitute } from './ops';
import { Fraction } from './rational';
import { decimalRoots } from './roots';

export const hilbert = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Fraction.of(1, i + j + 1)));

const normInf = (A: number[][]) => Math.max(...A.map((r) => r.reduce((s, x) => s + Math.abs(x), 0)));

export interface HilbertRow {
  n: number;
  /** ‖H‖∞·‖H⁻¹‖∞, computed from the exact inverse. */
  condition: number;
  /**
   * Largest error in x when solving Hx = H·1 in double precision with partial pivoting; exact arithmetic gives 0.
   * null when a pivot falls below rounding level and the matrix is treated as singular.
   */
  decimalError: number | null;
  exactError: number;
}

export function hilbertTable(sizes: number[]): HilbertRow[] {
  return sizes.map((n) => {
    const H = hilbert(n);
    const ones = H.map(() => [Fraction.ONE]);
    const b = multiply(exact, H, ones).map((r) => r[0]);
    const exactX = substitute(exact, lu(exact, H, 'needed', false), b)!;
    const Hd = H.map((r) => r.map((x) => x.toNumber()));
    const x = substitute(decimal, lu(decimal, Hd, 'partial', false), b.map((v) => v.toNumber()));
    const inv = inverseExact(H);
    return {
      n,
      condition: normInf(Hd) * normInf(inv),
      decimalError: x && Math.max(...x.map((v) => Math.abs(v - 1))),
      exactError: Math.max(...exactX.map((v) => Math.abs(v.toNumber() - 1))),
    };
  });
}

function inverseExact(H: Fraction[][]): number[][] {
  const n = H.length;
  const r = lu(exact, H, 'needed', false);
  const cols = Array.from({ length: n }, (_, j) => substitute(exact, r, H.map((_, i) => (i === j ? Fraction.ONE : Fraction.ZERO)))!);
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i].toNumber()));
}

export interface GramRow {
  n: number;
  classical: number;
  modified: number;
}

/** ‖QᵀQ − I‖_F / ‖I‖_F for the Hilbert matrix, from this site's own QR, classical against modified Gram–Schmidt. */
export function gramSchmidtTable(sizes: number[]): GramRow[] {
  return sizes.map((n) => {
    const H = hilbert(n).map((r) => r.map((x) => x.toNumber()));
    const loss = (gs: 'classical' | 'modified') => qr(decimalRoots, H, gs).checks[1]?.residual ?? NaN;
    return { n, classical: loss('classical'), modified: loss('modified') };
  });
}

export interface PivotDemo {
  eps: number;
  withoutSwap: [number, number];
  withSwap: [number, number];
  exact: [string, string];
}

/** Solves [[ε, 1], [1, 1]] x = [1, 2] in double precision without and with the row swap. */
export function tinyPivotDemo(eps = 1e-20): PivotDemo {
  const l = 1 / eps;
  const u22 = 1 - l * 1;
  const y2 = 2 - l * 1;
  const x2 = y2 / u22;
  const x1 = (1 - x2) / eps;
  const sx2 = (1 - eps * 2) / (1 - eps);
  const sx1 = 2 - sx2;
  const e = Fraction.parse(String(eps))!;
  const A = [
    [e, Fraction.ONE],
    [Fraction.ONE, Fraction.ONE],
  ];
  const x = substitute(exact, lu(exact, A, 'needed', false), [Fraction.ONE, Fraction.of(2)])!;
  return { eps, withoutSwap: [x1, x2], withSwap: [sx1, sx2], exact: [x[0].toString(), x[1].toString()] };
}
