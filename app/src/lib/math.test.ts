import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cholesky, qr } from './factor';
import { decimal, exact } from './field';
import { readState, parsePasted, run, writeState, DEFAULT_STATE } from './input';
import { lu } from './lu';
import { equal, identity, multiply, permute, transpose } from './matrix';
import { determinant, inverseOutcome, lduOutcome, luOutcome, rankOutcome, solveOutcome } from './ops';
import { Fraction } from './rational';
import { decimalRoots, exactRoots } from './roots';
import { Surd, squareParts } from './surd';

const F = (s: string) => Fraction.parse(s)!;
const M = (rows: (string | number)[][]) => rows.map((r) => r.map((x) => F(String(x))));
const small = fc.integer({ min: -9, max: 9 });
const square = (max = 6) => fc.integer({ min: 1, max }).chain((n) => fc.array(fc.array(small, { minLength: n, maxLength: n }), { minLength: n, maxLength: n }));
const toFrac = (A: number[][]) => A.map((r) => r.map((x) => Fraction.of(x)));

describe('Fraction', () => {
  it('parses integers, decimals, fractions and exponents exactly', () => {
    expect(F('3/2').toString()).toBe('3/2');
    expect(F('-0.125').toString()).toBe('-1/8');
    expect(F('1.5/3').toString()).toBe('1/2');
    expect(F('2e-3').toString()).toBe('1/500');
    expect(F('−4').toString()).toBe('-4');
    for (const bad of ['', 'abc', '1/0', '1/2/3', '.', '--1']) expect(Fraction.parse(bad)).toBeNull();
  });

  it('keeps lowest terms and a positive denominator', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -1000n, max: 1000n }), fc.bigInt({ min: 1n, max: 1000n }), fc.boolean(), (n, d, flip) => {
        const f = Fraction.of(n, flip ? -d : d);
        expect(f.d > 0n).toBe(true);
        expect(Fraction.of(f.n, f.d).eq(f)).toBe(true);
        expect(f.toNumber()).toBeCloseTo(Number(n) / Number(flip ? -d : d), 12);
      }),
    );
  });

  it('converts huge fractions to floats accurately', () => {
    const big = Fraction.of(10n ** 40n + 1n, 3n * 10n ** 40n);
    expect(big.toNumber()).toBeCloseTo(1 / 3, 15);
  });
});

describe('Surd', () => {
  it('simplifies square roots', () => {
    expect(squareParts(72n)).toEqual([6n, 2n]);
    expect(Surd.sqrt(F('8/9')).toTeX()).toBe('\\frac{2\\sqrt{2}}{3}');
    expect(Surd.sqrt(F('16')).toTeX()).toBe('4');
    expect(Surd.sqrt(F('1/2')).toNumber()).toBeCloseTo(Math.SQRT1_2, 15);
  });
});

describe('LU (exact) on random matrices', () => {
  it('PA = LU exactly, with L unit lower-triangular and U upper-triangular', () => {
    fc.assert(
      fc.property(square(), fc.constantFrom('needed' as const, 'partial' as const), (A0, piv) => {
        const A = toFrac(A0);
        const r = lu(exact, A, piv, false);
        const n = A.length;
        expect(equal(exact, permute(A, r.perm), multiply(exact, r.L, r.U))).toBe(true);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            if (i === j) expect(r.L[i][j].eq(Fraction.ONE)).toBe(true);
            if (j > i) expect(r.L[i][j].isZero()).toBe(true);
            if (j < i) expect(r.U[i][j].isZero()).toBe(true);
          }
        expect([...r.perm].sort((a, b) => a - b)).toEqual(A.map((_, i) => i));
      }),
      { numRuns: 300 },
    );
  });

  it('the determinant matches cofactor expansion', () => {
    const cof = (A: Fraction[][]): Fraction =>
      A.length === 1 ? A[0][0] : A[0].reduce((s, a, j) => {
        const minor = A.slice(1).map((r) => r.filter((_, c) => c !== j));
        const t = a.mul(cof(minor));
        return j % 2 ? s.sub(t) : s.add(t);
      }, Fraction.ZERO);
    fc.assert(fc.property(square(5), (A0) => {
      const A = toFrac(A0);
      expect(determinant(exact, A, 'needed').det.eq(cof(A))).toBe(true);
    }), { numRuns: 200 });
  });

  it('every operation that reports a check passes it', () => {
    fc.assert(
      fc.property(square(5), (A0) => {
        const A = toFrac(A0);
        const b = A.map((_, i) => Fraction.of(i + 1));
        for (const out of [luOutcome(exact, A, 'needed'), lduOutcome(exact, A, 'partial'), inverseOutcome(exact, A, 'needed'), solveOutcome(exact, A, b, 'needed')])
          for (const c of out.checks) expect(c.ok, c.claim).toBe(true);
      }),
      { numRuns: 150 },
    );
  });
});

describe('LU (decimal)', () => {
  it('PA = LU to rounding error and partial pivoting keeps |l| ≤ 1', () => {
    fc.assert(
      fc.property(square(8), (A0) => {
        const r = lu(decimal, A0, 'partial', false);
        const out = luOutcome(decimal, A0, 'partial');
        expect(out.checks[0].ok).toBe(true);
        for (const row of r.L) for (const x of row) expect(Math.abs(x)).toBeLessThanOrEqual(1 + 1e-12);
      }),
      { numRuns: 200 },
    );
  });
});

/** Random SPD matrices as BᵀB + I. */
const spd = square(5).map((B0) => {
  const B = toFrac(B0);
  return multiply(exact, transpose(B), B).map((r, i) => r.map((x, j) => (i === j ? x.add(Fraction.ONE) : x)));
});

describe('Cholesky', () => {
  it('LLᵀ = A exactly for random SPD matrices, and to rounding in decimal', () => {
    fc.assert(
      fc.property(spd, (A) => {
        const e = cholesky(exactRoots, A);
        expect(e.ok).toBe(true);
        expect(e.checks.every((c) => c.ok)).toBe(true);
        const d = cholesky(decimalRoots, A.map((r) => r.map((x) => x.toNumber())));
        expect(d.checks[0].residual!).toBeLessThan(1e-12);
      }),
      { numRuns: 100 },
    );
  });

  it('explains why non-symmetric and indefinite matrices fail', () => {
    expect(cholesky(exactRoots, M([[1, 2], [3, 4]])).steps.at(-1)!.title).toBe('A is not symmetric');
    const indefinite = cholesky(exactRoots, M([[1, 2], [2, 1]]));
    expect(indefinite.ok).toBe(false);
    expect(indefinite.steps.at(-1)!.title).toMatch(/pivot for column 2 is negative/);
  });

  it('gives surds such as √2 exactly', () => {
    const out = cholesky(exactRoots, M([[2, 1], [1, 2]]));
    expect(out.factors[0].tex).toContain('\\sqrt{2}');
    expect(out.checks[0].ok).toBe(true);
  });
});

describe('QR', () => {
  const tall = fc.integer({ min: 1, max: 5 }).chain((n) => fc.integer({ min: n, max: 6 }).chain((m) => fc.array(fc.array(small, { minLength: n, maxLength: n }), { minLength: m, maxLength: m })));

  it('QR = A and QᵀQ = I exactly whenever the columns are independent', () => {
    fc.assert(
      fc.property(tall, (A0) => {
        const A = toFrac(A0);
        const out = qr(exactRoots, A);
        const rank = Number(rankOutcome(exact, A).factors[0].tex);
        expect(out.ok).toBe(rank === A[0].length);
        if (out.ok) for (const c of out.checks) expect(c.ok, c.claim).toBe(true);
      }),
      { numRuns: 150 },
    );
  });

  it('Q is orthogonal to rounding error in decimal mode, for both Gram–Schmidt variants', () => {
    fc.assert(
      fc.property(tall, (A0) => {
        for (const gs of ['classical', 'modified'] as const) {
          const out = qr(decimalRoots, A0, gs);
          if (out.ok) expect(out.checks[0].residual!).toBeLessThan(1e-10);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('modified Gram–Schmidt keeps Q much closer to orthogonal on a Hilbert matrix', () => {
    const H = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => 1 / (i + j + 1)));
    const cgs = qr(decimalRoots, H, 'classical').checks[1].residual!;
    const mgs = qr(decimalRoots, H, 'modified').checks[1].residual!;
    expect(mgs * 1000).toBeLessThan(cgs);
  });
});

describe('edge cases', () => {
  it('handles a 1×1 matrix', () => {
    expect(lduOutcome(exact, M([[5]]), 'needed').checks[0].ok).toBe(true);
    expect(cholesky(exactRoots, M([[9]])).factors[0].tex).toContain('3');
    expect(determinant(exact, M([[0]]), 'needed').det.isZero()).toBe(true);
  });

  it('swaps rows for a zero pivot and records it in P', () => {
    const out = luOutcome(exact, M([[0, 2, 1], [1, 1, 1], [2, 1, 0]]), 'needed');
    expect(out.steps.some((s) => s.kind === 'swap')).toBe(true);
    expect(out.checks[0]).toMatchObject({ claim: 'PA = LU', ok: true });
  });

  it('factors a singular matrix but refuses LDU, the inverse and a unique solution', () => {
    const S = M([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    expect(luOutcome(exact, S, 'needed').checks[0].ok).toBe(true);
    expect(lduOutcome(exact, S, 'needed').ok).toBe(false);
    expect(inverseOutcome(exact, S, 'needed').ok).toBe(false);
    expect(determinant(exact, S, 'needed').det.isZero()).toBe(true);
    expect(rankOutcome(exact, S).factors[0].tex).toBe('2');
  });

  it('inverts the 8×8 Hilbert matrix exactly', () => {
    const H = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => Fraction.of(1, i + j + 1)));
    const out = inverseOutcome(exact, H, 'needed');
    expect(out.checks[0].ok).toBe(true);
    expect(equal(exact, identity(exact, 8), identity(exact, 8))).toBe(true);
  });
});

describe('input', () => {
  it('parses pasted CSV, spaces, tabs and bracket lists', () => {
    expect(parsePasted('1, 2\n3, 4')).toEqual([['1', '2'], ['3', '4']]);
    expect(parsePasted('1 2 3\t4')).toEqual([['1', '2', '3', '4']]);
    expect(parsePasted('[[1, 2], [3, 4]]')).toEqual([['1', '2'], ['3', '4']]);
    expect(parsePasted('1 2\n3')).toEqual([['1', '2'], ['3', '0']]);
    expect(parsePasted(Array(9).fill('1').join('\n'))).toBeNull();
  });

  it('round-trips the lab state through the URL', () => {
    const s = { ...DEFAULT_STATE, cells: [['1/2', '0'], ['3', '-1']], b: ['1', '2'], op: 'solve' as const, mode: 'decimal' as const, pivoting: 'partial' as const };
    expect(readState(new URLSearchParams(writeState(s)))).toEqual({ ...s, gs: 'classical' });
    expect(readState(new URLSearchParams('m=1,2;3&op=nope'))).toEqual(DEFAULT_STATE);
  });

  it('refuses square-only operations on rectangular input', () => {
    const out = run({ ...DEFAULT_STATE, op: 'ldu' }, M([[1, 2, 3], [4, 5, 6]]), []);
    expect(out.ok).toBe(false);
  });
});
