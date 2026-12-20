import type { Field } from './field';
import { clone, identity, maxAbs, texGrid, texMatrix, type Matrix } from './matrix';
import type { Step } from './steps';

export type Pivoting = 'needed' | 'partial';

export interface LU<T> {
  /** Row i of PA is row perm[i] of A. */
  perm: number[];
  swaps: number;
  L: Matrix<T>;
  U: Matrix<T>;
  /** Columns where no nonzero pivot could be found. */
  zeroPivots: number[];
  steps: Step[];
}

/** Below this fraction of the column's largest entry, a decimal pivot counts as "small" and triggers a swap. */
export const SMALL_PIVOT = 1e-8;

/**
 * Doolittle LU with row swaps: PA = LU, L unit lower-triangular, U upper-triangular.
 * With `needed`, rows are swapped only when the pivot is zero (or, in decimal mode, tiny next to the entries below it);
 * with `partial`, the largest available pivot is always moved up.
 * Zero columns are skipped, so singular matrices still factor (U then has a zero on its diagonal).
 */
export function lu<T>(F: Field<T>, A: Matrix<T>, pivoting: Pivoting = 'needed', detail = true): LU<T> {
  const n = A.length;
  const U = clone(A);
  const L = identity(F, n);
  const perm = A.map((_, i) => i);
  const steps: Step[] = [];
  const zeroPivots: number[] = [];
  const scale = maxAbs(F, A);
  const zero = (x: T) => F.isZero(x, scale);
  let swaps = 0;

  steps.push({ kind: 'info', title: 'Start with U = A and L = I', tex: [`U = ${texMatrix(F, U)}`] });

  for (let k = 0; k < n; k++) {
    let best = k;
    for (let i = k + 1; i < n; i++) if (F.size(U[i][k]) > F.size(U[best][k])) best = i;
    const colMax = F.size(U[best][k]);

    if (zero(U[best][k])) {
      zeroPivots.push(k);
      steps.push({
        kind: 'warn',
        title: `Column ${k + 1} has no usable pivot`,
        note:
          k === n - 1
            ? `The last pivot $u_{${k + 1}${k + 1}}$ is 0, so $U$ has a zero on its diagonal and $A$ is singular.`
            : `Every entry from row ${k + 1} down in column ${k + 1} is 0, so there is nothing to eliminate and no row to swap in. $A$ is singular; the factorisation carries on with the next column.`,
      });
      continue;
    }

    const pivotZero = zero(U[k][k]);
    const pivotSmall = F.mode === 'decimal' && F.size(U[k][k]) < SMALL_PIVOT * colMax;
    const swap = best !== k && (pivoting === 'partial' ? F.size(U[best][k]) > F.size(U[k][k]) : pivotZero || pivotSmall);
    if (swap) {
      [U[k], U[best]] = [U[best], U[k]];
      [perm[k], perm[best]] = [perm[best], perm[k]];
      for (let j = 0; j < k; j++) [L[k][j], L[best][j]] = [L[best][j], L[k][j]];
      swaps++;
      const why = pivotZero
        ? `The pivot $u_{${k + 1}${k + 1}}$ is 0, and dividing by it to find the multipliers is impossible. Row ${best + 1} has the largest entry in column ${k + 1}, so it moves up.`
        : pivotSmall
          ? `The pivot $u_{${k + 1}${k + 1}} = ${F.tex(U[best][k])}$ is tiny next to $${F.tex(U[k][k])}$ below it. Dividing by it would create huge multipliers that magnify rounding errors, so row ${best + 1} moves up.`
          : `Partial pivoting: row ${best + 1} has the largest entry in column ${k + 1}. Using it as the pivot keeps every multiplier at most 1 in size, which limits how rounding errors grow.`;
      steps.push({
        kind: 'swap',
        title: `Swap rows ${k + 1} and ${best + 1}  (R${k + 1} ↔ R${best + 1})`,
        note: `${why} The swap is recorded in $P$, and the multipliers already in $L$ for these two rows swap too.`,
        tex: [`U = ${texMatrix(F, U, { rows: [k, best] })}`],
      });
    }

    const pivot = U[k][k];
    const skipped: number[] = [];
    for (let i = k + 1; i < n; i++) {
      if (zero(U[i][k])) {
        U[i][k] = F.zero;
        skipped.push(i);
        continue;
      }
      const m = F.div(U[i][k], pivot);
      L[i][k] = m;
      const before = U[i][k];
      for (let j = k; j < n; j++) U[i][j] = F.sub(U[i][j], F.mul(m, U[k][j]));
      U[i][k] = F.zero;
      if (!detail) continue;
      const tex = [
        `\\ell_{${i + 1}${k + 1}} = \\frac{u_{${i + 1}${k + 1}}}{u_{${k + 1}${k + 1}}} = \\frac{${F.tex(before)}}{${F.tex(pivot)}} = ${F.tex(m)}`,
      ];
      if (n <= 4) tex.push(`E_{${i + 1}${k + 1}} = ${elimination(F, n, i, k, m)}`);
      tex.push(`U = ${texMatrix(F, U, { rows: [i] })}`);
      steps.push({
        kind: 'eliminate',
        title: `R${i + 1} ← R${i + 1} − (${plain(F, m)})·R${k + 1}`,
        note: `Subtract ${plain(F, m)} times row ${k + 1} from row ${i + 1} to make the entry below the pivot zero. The multiplier goes into $L$ at row ${i + 1}, column ${k + 1}.`,
        tex,
      });
    }
    if (detail && skipped.length && k < n - 1)
      steps.push({ kind: 'info', title: `Column ${k + 1}: ${skipped.map((i) => `row ${i + 1}`).join(', ')} already 0`, note: 'Nothing to eliminate there, so the multiplier is 0.' });
  }

  return { perm, swaps, L, U, zeroPivots, steps };
}

function elimination<T>(F: Field<T>, n: number, i: number, k: number, m: T): string {
  return texGrid(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? '1' : r === i && c === k ? F.tex(F.neg(m)) : '0'))), { cells: [[i, k]] });
}

/** A short plain-text form of a value for step titles. */
export function plain<T>(F: Field<T>, x: T): string {
  return F.mode === 'exact' ? String(x) : String(Number(F.toNumber(x).toPrecision(4)));
}
