import type { Field } from './field';
import { lu, plain, type LU, type Pivoting } from './lu';
import {
  clone,
  equal,
  identity,
  maxAbs,
  multiply,
  permutationMatrix,
  permute,
  relativeResidual,
  texMatrix,
  texVector,
  type Matrix,
} from './matrix';
import type { Check, Factor, Outcome, Step } from './steps';

/** Exact mode must match exactly; decimal mode passes when the relative residual is at rounding-error level. */
export const RESIDUAL_OK = 1e-10;

export function check<T>(F: Field<T>, claim: string, lhs: Matrix<T>, rhs: Matrix<T>): Check {
  const product = `${texMatrix(F, rhs)}`;
  if (F.mode === 'exact') return { claim, ok: equal(F, lhs, rhs), product };
  const residual = relativeResidual(F, lhs, rhs);
  return { claim, ok: residual <= RESIDUAL_OK, residual, product };
}

function factorsLU<T>(F: Field<T>, r: LU<T>): Factor[] {
  const out: Factor[] = [];
  if (r.swaps) out.push({ name: 'P', tex: texMatrix(F, permutationMatrix(F, r.perm)) });
  out.push({ name: 'L', tex: texMatrix(F, r.L) }, { name: 'U', tex: texMatrix(F, r.U) });
  return out;
}

const lhsName = (swaps: number) => (swaps ? 'PA' : 'A');

export function luOutcome<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting): Outcome {
  const r = lu(F, A, pivoting);
  const PA = permute(A, r.perm);
  const summary = r.swaps
    ? `PA = LU with ${r.swaps} row swap${r.swaps > 1 ? 's' : ''}.`
    : 'A = LU with no row swaps.';
  return {
    ok: true,
    summary: r.zeroPivots.length ? `${summary} A is singular: U has ${r.zeroPivots.length} zero pivot${r.zeroPivots.length > 1 ? 's' : ''}.` : summary,
    steps: r.steps,
    factors: factorsLU(F, r),
    checks: [check(F, `${lhsName(r.swaps)} = LU`, PA, multiply(F, r.L, r.U))],
  };
}

export function lduOutcome<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting): Outcome {
  const r = lu(F, A, pivoting);
  const n = A.length;
  const steps = [...r.steps];
  if (r.zeroPivots.length) {
    steps.push({
      kind: 'warn',
      title: 'LDU needs every pivot to be nonzero',
      note: `$U$ has a zero pivot in column ${r.zeroPivots.map((k) => k + 1).join(', ')}. Its row cannot be divided by that pivot to give a 1 on the diagonal, so $A$ (which is singular) has no LDU factorisation with a unit upper-triangular $U$. The LU factors above still hold.`,
    });
    return { ok: false, summary: 'A is singular, so it has no LDU factorisation (a pivot is zero).', steps, factors: factorsLU(F, r), checks: [check(F, `${lhsName(r.swaps)} = LU`, permute(A, r.perm), multiply(F, r.L, r.U))] };
  }
  const D = r.U.map((row, i) => row.map((_, j) => (i === j ? r.U[i][i] : F.zero)));
  const U1 = r.U.map((row, i) => row.map((x) => F.div(x, r.U[i][i])));
  steps.push({
    kind: 'result',
    title: 'Split U into D·U′: divide each row of U by its pivot',
    note: 'The pivots go on the diagonal of $D$, and dividing each row by its pivot leaves a unit upper-triangular $U$. Now $L$ and $U$ both have 1s on the diagonal, and $D$ holds the pivots.',
    tex: [`D = ${texMatrix(F, D)}, \\quad U' = ${texMatrix(F, U1)}`],
  });
  const P = r.swaps ? [{ name: 'P', tex: texMatrix(F, permutationMatrix(F, r.perm)) }] : [];
  return {
    ok: true,
    summary: r.swaps ? `PA = LDU with ${r.swaps} row swap${r.swaps > 1 ? 's' : ''}.` : `A = LDU with ${n} nonzero pivots and no row swaps.`,
    steps,
    factors: [...P, { name: 'L', tex: texMatrix(F, r.L) }, { name: 'D', tex: texMatrix(F, D) }, { name: 'U', tex: texMatrix(F, U1) }],
    checks: [check(F, `${lhsName(r.swaps)} = LDU`, permute(A, r.perm), multiply(F, multiply(F, r.L, D), U1))],
  };
}

export function determinant<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting): { det: T; r: LU<T> } {
  const r = lu(F, A, pivoting, false);
  return { det: detFrom(F, r), r };
}

function detFrom<T>(F: Field<T>, r: LU<T>): T {
  if (r.zeroPivots.length) return F.zero;
  let det = r.swaps % 2 ? F.neg(F.one) : F.one;
  for (let i = 0; i < r.U.length; i++) det = F.mul(det, r.U[i][i]);
  return det;
}

export function detOutcome<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting): Outcome {
  const r = lu(F, A, pivoting);
  const det = detFrom(F, r);
  const n = A.length;
  const diag = Array.from({ length: n }, (_, i) => `(${F.tex(r.U[i][i])})`).join('\\cdot ');
  const sign = r.swaps % 2 ? '-' : '';
  return {
    ok: true,
    summary: `det A = ${plain(F, det)}${F.isZero(det, maxAbs(F, A)) ? ', so A is singular' : ''}.`,
    steps: [
      ...r.steps,
      {
        kind: 'result',
        title: 'Multiply the pivots',
        note: `$\\det(L) = 1$ and $\\det(U)$ is the product of its diagonal. Each row swap flips the sign, and there ${r.swaps === 1 ? 'was 1 swap' : `were ${r.swaps} swaps`}, so $\\det A = ${r.swaps % 2 ? '-' : '+'}\\det U$.`,
        tex: [`\\det A = ${sign}${diag} = ${F.tex(det)}`],
      },
    ],
    factors: [{ name: '\\det A', tex: F.tex(det) }],
    checks: [check(F, `${lhsName(r.swaps)} = LU`, permute(A, r.perm), multiply(F, r.L, r.U))],
  };
}

/** Solves LUx = Pb by forward then back substitution. Returns null if U has a zero pivot. */
export function substitute<T>(F: Field<T>, r: LU<T>, b: T[], steps?: Step[], label = 'x'): T[] | null {
  const n = b.length;
  if (r.zeroPivots.length) return null;
  const pb = r.perm.map((p) => b[p]);
  const y: T[] = [];
  for (let i = 0; i < n; i++) {
    let s = pb[i];
    for (let j = 0; j < i; j++) s = F.sub(s, F.mul(r.L[i][j], y[j]));
    y.push(s);
  }
  steps?.push({
    kind: 'eliminate',
    title: `Forward substitution: solve Ly = ${r.swaps ? 'Pb' : 'b'}`,
    note: '$L$ is lower-triangular with 1s on the diagonal, so go top to bottom: each $y_i$ is the right-hand side minus the parts already known.',
    tex: [
      ...y.map((v, i) => `y_{${i + 1}} = ${F.tex(pb[i])}${Array.from({ length: i }, (_, j) => (F.isZero(r.L[i][j]) ? '' : ` - (${F.tex(r.L[i][j])})(${F.tex(y[j])})`)).join('')} = ${F.tex(v)}`),
    ],
  });
  const x: T[] = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s = F.sub(s, F.mul(r.U[i][j], x[j]));
    x[i] = F.div(s, r.U[i][i]);
  }
  steps?.push({
    kind: 'eliminate',
    title: 'Back substitution: solve Ux = y',
    note: '$U$ is upper-triangular, so go bottom to top: each unknown is the remaining right-hand side divided by the pivot.',
    tex: x
      .map((v, i) => {
        const terms = Array.from({ length: n - i - 1 }, (_, t) => i + 1 + t)
          .filter((j) => !F.isZero(r.U[i][j]))
          .map((j) => ` - (${F.tex(r.U[i][j])})(${F.tex(x[j])})`)
          .join('');
        return `${label}_{${i + 1}} = \\frac{${F.tex(y[i])}${terms}}{${F.tex(r.U[i][i])}} = ${F.tex(v)}`;
      })
      .reverse(),
  });
  return x;
}

export function solveOutcome<T>(F: Field<T>, A: Matrix<T>, b: T[], pivoting: Pivoting): Outcome {
  const r = lu(F, A, pivoting);
  const steps: Step[] = [...r.steps, { kind: 'info', title: 'Factorisation done; now solve in two triangular steps', tex: [`Ax = b \\;\\Rightarrow\\; ${r.swaps ? 'PA' : 'A'}x = LUx = ${r.swaps ? 'Pb' : 'b'}`] }];
  const x = substitute(F, r, b, steps);
  if (!x) {
    steps.push({ kind: 'warn', title: 'No unique solution', note: '$U$ has a zero pivot, so $A$ is singular. $Ax = b$ has either no solution or infinitely many, and back substitution would divide by zero.' });
    return { ok: false, summary: 'A is singular, so Ax = b has no unique solution.', steps, factors: factorsLU(F, r), checks: [] };
  }
  const X = x.map((v) => [v]);
  const B = b.map((v) => [v]);
  return {
    ok: true,
    summary: 'Solved Ax = b by LU, then forward and back substitution.',
    steps,
    factors: [{ name: 'x', tex: texVector(F, x) }, ...factorsLU(F, r)],
    checks: [check(F, 'Ax = b', B, multiply(F, A, X))],
  };
}

export function inverseOutcome<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting): Outcome {
  const n = A.length;
  const r = lu(F, A, pivoting);
  const steps: Step[] = [...r.steps];
  if (r.zeroPivots.length) {
    steps.push({ kind: 'warn', title: 'A has no inverse', note: '$U$ has a zero pivot, so $\\det A = 0$ and $A$ is singular. No matrix multiplies it back to $I$.' });
    return { ok: false, summary: 'A is singular, so it has no inverse.', steps, factors: factorsLU(F, r), checks: [] };
  }
  const I = identity(F, n);
  const cols: T[][] = [];
  for (let j = 0; j < n; j++) {
    const sub: Step[] = [];
    const x = substitute(F, r, I.map((row) => row[j]), sub)!;
    cols.push(x);
    steps.push({
      kind: 'eliminate',
      title: `Column ${j + 1} of A⁻¹: solve Ax = e${j + 1}`,
      note: 'Reuse the same $L$ and $U$. Only the right-hand side changes, so each column costs $O(n^2)$, not another $O(n^3)$ elimination.',
      tex: [`e_{${j + 1}} \\to y = ${texVector(F, forward(F, r, I.map((row) => row[j])))} \\to x = ${texVector(F, x)}`],
    });
  }
  const inv = Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
  return {
    ok: true,
    summary: `A⁻¹ found from one LU factorisation and ${n} pairs of triangular solves.`,
    steps,
    factors: [{ name: 'A^{-1}', tex: texMatrix(F, inv) }],
    checks: [check(F, 'A A^{-1} = I', I, multiply(F, A, inv))],
  };
}

function forward<T>(F: Field<T>, r: LU<T>, b: T[]): T[] {
  const pb = r.perm.map((p) => b[p]);
  const y: T[] = [];
  pb.forEach((v, i) => {
    let s = v;
    for (let j = 0; j < i; j++) s = F.sub(s, F.mul(r.L[i][j], y[j]));
    y.push(s);
  });
  return y;
}

/** Row echelon form by Gaussian elimination; works for any m×n matrix. */
export function rankOutcome<T>(F: Field<T>, A: Matrix<T>): Outcome {
  const [m, n] = [A.length, A[0].length];
  const R = clone(A);
  const scale = maxAbs(F, A);
  const steps: Step[] = [{ kind: 'info', title: 'Reduce A to row echelon form', tex: [texMatrix(F, R)] }];
  const pivots: [number, number][] = [];
  let row = 0;
  for (let col = 0; col < n && row < m; col++) {
    let best = row;
    for (let i = row + 1; i < m; i++) if (F.size(R[i][col]) > F.size(R[best][col])) best = i;
    if (F.isZero(R[best][col], scale)) {
      steps.push({ kind: 'info', title: `Column ${col + 1}: no pivot`, note: `Every entry from row ${row + 1} down is 0, so column ${col + 1} depends on the columns before it. Move right.` });
      continue;
    }
    if (best !== row) {
      [R[row], R[best]] = [R[best], R[row]];
      steps.push({ kind: 'swap', title: `Swap rows ${row + 1} and ${best + 1}`, note: F.isZero(R[best][col], scale) ? 'The pivot position is 0, so a row with a nonzero entry moves up.' : 'Move the largest entry up as the pivot.', tex: [texMatrix(F, R, { rows: [row, best] })] });
    }
    const changed: number[] = [];
    for (let i = row + 1; i < m; i++) {
      if (F.isZero(R[i][col], scale)) continue;
      const k = F.div(R[i][col], R[row][col]);
      for (let j = col; j < n; j++) R[i][j] = F.sub(R[i][j], F.mul(k, R[row][j]));
      R[i][col] = F.zero;
      changed.push(i);
    }
    pivots.push([row, col]);
    if (changed.length) steps.push({ kind: 'eliminate', title: `Eliminate below the pivot in column ${col + 1}`, note: `Row ${changed.map((i) => i + 1).join(', ')} minus a multiple of row ${row + 1}.`, tex: [texMatrix(F, R, { rows: changed, cells: [[row, col]] })] });
    row++;
  }
  const rank = pivots.length;
  steps.push({
    kind: 'result',
    title: `${rank} pivot${rank === 1 ? '' : 's'}, so rank A = ${rank}`,
    note: `The rank is the number of pivots: the number of independent rows (and columns). ${rank === Math.min(m, n) ? 'A has full rank.' : `A is rank-deficient: ${Math.min(m, n) - rank} short of full rank ${Math.min(m, n)}.`}`,
    tex: [texMatrix(F, R, { cells: pivots })],
  });
  return { ok: true, summary: `rank A = ${rank} (of a possible ${Math.min(m, n)}).`, steps, factors: [{ name: '\\operatorname{rank} A', tex: String(rank) }], checks: [] };
}
