/** An exact fraction n/d of arbitrary-size integers, always in lowest terms with d > 0. */
export class Fraction {
  readonly n: bigint;
  readonly d: bigint;

  private constructor(n: bigint, d: bigint) {
    this.n = n;
    this.d = d;
  }

  static of(n: bigint | number, d: bigint | number = 1n): Fraction {
    let a = BigInt(n);
    let b = BigInt(d);
    if (b === 0n) throw new RangeError('Division by zero');
    if (b < 0n) {
      a = -a;
      b = -b;
    }
    const g = gcd(a < 0n ? -a : a, b);
    return new Fraction(a / g, b / g);
  }

  static readonly ZERO = Fraction.of(0);
  static readonly ONE = Fraction.of(1);

  /** Parses "3", "-3/4", "0.125", "1.5/2", "2e-3" exactly. Returns null for anything else. */
  static parse(text: string): Fraction | null {
    const s = text.trim().replace(/\u2212/g, '-');
    if (s === '') return null;
    const parts = s.split('/');
    if (parts.length > 2) return null;
    const num = parseDecimal(parts[0]);
    if (!num) return null;
    if (parts.length === 1) return num;
    const den = parseDecimal(parts[1]);
    if (!den || den.isZero()) return null;
    return num.div(den);
  }

  add(o: Fraction) {
    return Fraction.of(this.n * o.d + o.n * this.d, this.d * o.d);
  }
  sub(o: Fraction) {
    return Fraction.of(this.n * o.d - o.n * this.d, this.d * o.d);
  }
  mul(o: Fraction) {
    return Fraction.of(this.n * o.n, this.d * o.d);
  }
  div(o: Fraction) {
    if (o.n === 0n) throw new RangeError('Division by zero');
    return Fraction.of(this.n * o.d, this.d * o.n);
  }
  neg() {
    return new Fraction(-this.n, this.d);
  }
  abs() {
    return this.n < 0n ? this.neg() : this;
  }
  isZero() {
    return this.n === 0n;
  }
  sign() {
    return this.n === 0n ? 0 : this.n > 0n ? 1 : -1;
  }
  eq(o: Fraction) {
    return this.n === o.n && this.d === o.d;
  }
  cmp(o: Fraction) {
    const diff = this.n * o.d - o.n * this.d;
    return diff === 0n ? 0 : diff > 0n ? 1 : -1;
  }
  isInteger() {
    return this.d === 1n;
  }
  toNumber() {
    const q = this.n / this.d;
    const r = this.n % this.d;
    return Number(q) + bigDivide(r, this.d);
  }
  toString() {
    return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`;
  }
  toTeX() {
    if (this.d === 1n) return this.n.toString();
    const sign = this.n < 0n ? '-' : '';
    return `${sign}\\frac{${(this.n < 0n ? -this.n : this.n).toString()}}{${this.d.toString()}}`;
  }
}

export function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a === 0n ? 1n : a;
}

/** r/d for |r| < d as a float, accurate even when both exceed 2^53. */
function bigDivide(r: bigint, d: bigint): number {
  if (r === 0n) return 0;
  const shift = BigInt(Math.max(0, d.toString(2).length - 60));
  return Number(r >> shift) / Number(d >> shift);
}

function parseDecimal(text: string): Fraction | null {
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text.trim());
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) return null;
  const digits = BigInt(`${m[2] || '0'}${m[3] ?? ''}`);
  let n = m[1] === '-' ? -digits : digits;
  let d = 10n ** BigInt((m[3] ?? '').length);
  const exp = Number(m[4] ?? 0);
  if (Math.abs(exp) > 300) return null;
  if (exp > 0) n *= 10n ** BigInt(exp);
  else if (exp < 0) d *= 10n ** BigInt(-exp);
  return Fraction.of(n, d);
}
