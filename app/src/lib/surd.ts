import { Fraction } from './rational';

/**
 * c·√r with rational c and a positive integer radicand r. Cholesky and QR only ever multiply entries that share a
 * radicand, and those products are rational, so their verification stays exact.
 */
export class Surd {
  readonly c: Fraction;
  readonly r: bigint;

  constructor(c: Fraction, r: bigint) {
    this.c = c;
    this.r = r;
  }

  static rational(c: Fraction) {
    return new Surd(c, 1n);
  }

  /** √q for a rational q > 0, as (k/d)·√m with m having no small square factors. */
  static sqrt(q: Fraction): Surd {
    if (q.sign() <= 0) throw new RangeError('sqrt of a non-positive number');
    const [k, m] = squareParts(q.n * q.d);
    return new Surd(Fraction.of(k, q.d), m);
  }

  /** This times another entry with the same radicand: c₁c₂r, always rational. */
  mulSame(o: Surd): Fraction {
    if (this.c.isZero() || o.c.isZero()) return Fraction.ZERO;
    if (o.r !== this.r) throw new Error('different radicands');
    return this.c.mul(o.c).mul(Fraction.of(this.r));
  }

  scale(f: Fraction) {
    return new Surd(this.c.mul(f), this.r);
  }

  /** t / this, which shares this entry's radicand: t/(c√r) = (t/(c·r))·√r. */
  divideInto(t: Fraction): Surd {
    return new Surd(t.div(this.c.mul(Fraction.of(this.r))), this.r);
  }

  isZero() {
    return this.c.isZero();
  }

  toNumber() {
    return this.c.toNumber() * Math.sqrt(Number(this.r));
  }

  toTeX() {
    if (this.r === 1n || this.c.isZero()) return this.c.toTeX();
    const root = `\\sqrt{${this.r}}`;
    const { n, d } = this.c;
    const sign = n < 0n ? '-' : '';
    const a = n < 0n ? -n : n;
    const num = a === 1n ? root : `${a}${root}`;
    return d === 1n ? `${sign}${num}` : `${sign}\\frac{${num}}{${d}}`;
  }

  toString() {
    if (this.r === 1n) return this.c.toString();
    return `${this.c.eq(Fraction.ONE) ? '' : `${this.c}·`}√${this.r}`;
  }
}

const PRIMES = (() => {
  const out: bigint[] = [];
  for (let p = 2; p < 2000; p++) if (out.every((q) => p % Number(q) !== 0)) out.push(BigInt(p));
  return out;
})();

/** Splits x = k²·m, pulling out square factors of primes below 2000 (enough to simplify any classroom example). */
export function squareParts(x: bigint): [bigint, bigint] {
  let k = 1n;
  let m = x;
  for (const p of PRIMES) {
    const pp = p * p;
    if (pp > m) break;
    while (m % pp === 0n) {
      m /= pp;
      k *= p;
    }
  }
  const s = isqrt(m);
  if (s * s === m) return [k * s, 1n];
  return [k, m];
}

function isqrt(x: bigint): bigint {
  if (x < 2n) return x;
  let r = x;
  let next = (r + 1n) / 2n;
  while (next < r) {
    r = next;
    next = (r + x / r) / 2n;
  }
  return r;
}
