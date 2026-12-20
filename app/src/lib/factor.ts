import { EPS } from './field';
import { maxAbs, texMatrix, texVector, type Matrix } from './matrix';
import { RESIDUAL_OK } from './ops';
import type { Roots } from './roots';
import { texRootMatrix } from './roots';
import type { Check, Outcome, Step } from './steps';

function residual(lhs: number[][], rhs: number[][]): number {
  let num = 0;
  let den = 0;
  lhs.forEach((r, i) =>
    r.forEach((a, j) => {
      num += (a - rhs[i][j]) ** 2;
      den += a * a;
    }),
  );
  return den === 0 ? Math.sqrt(num) : Math.sqrt(num / den);
}

/** Compares a product computed in the field with the target, exactly or within rounding error. */
function rootCheck<T>(R: Roots<T, unknown>, claim: string, target: Matrix<T>, product: Matrix<T | null>): Check {
  const F = R.F;
  const shown = product.map((r) => r.map((x) => (x === null ? '?' : F.tex(x))));
  const productTex = `\\begin{bmatrix} ${shown.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
  if (F.mode === 'exact') return { claim, ok: product.every((r, i) => r.every((x, j) => x !== null && F.eq(x, target[i][j]))), product: productTex };
  const res = residual(
    target.map((r) => r.map((x) => F.toNumber(x))),
    product.map((r) => r.map((x) => (x === null ? NaN : F.toNumber(x)))),
  );
  return { claim, ok: res <= RESIDUAL_OK, residual: res, product: productTex };
}

/** Cholesky A = LLᵀ, column by column, for a symmetric positive definite A. */
export function cholesky<T, S>(R: Roots<T, S>, A: Matrix<T>): Outcome {
  const F = R.F;
  const n = A.length;
  const scale = maxAbs(F, A);
  const steps: Step[] = [{ kind: 'info', title: 'Cholesky needs A to be symmetric and positive definite', tex: [`A = ${texMatrix(F, A)}`] }];

  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (!F.isZero(F.sub(A[i][j], A[j][i]), scale)) {
        steps.push({
          kind: 'warn',
          title: 'A is not symmetric',
          note: `$a_{${i + 1}${j + 1}} = ${F.tex(A[i][j])}$ but $a_{${j + 1}${i + 1}} = ${F.tex(A[j][i])}$. $LL^{\\mathsf T}$ is always symmetric, so a non-symmetric $A$ cannot be written that way. Try LU or LDU instead.`,
        });
        return { ok: false, summary: 'A is not symmetric, so it has no Cholesky factorisation.', steps, factors: [], checks: [] };
      }

  const L: S[][] = A.map(() => A.map(() => R.zero));
  for (let j = 0; j < n; j++) {
    let s = A[j][j];
    for (let k = 0; k < j; k++) s = F.sub(s, R.mulSame(L[j][k], L[j][k]));
    const sum = j === 0 ? '' : ` - \\sum_{k<${j + 1}} \\ell_{${j + 1}k}^2`;
    if (F.isNegative(s) || F.isZero(s, scale)) {
      steps.push({
        kind: 'warn',
        title: `Stop: the pivot for column ${j + 1} is ${F.isZero(s, scale) ? 'zero' : 'negative'}`,
        note: `$\\ell_{${j + 1}${j + 1}}^2$ would have to be $${F.tex(s)}$, and a real square root needs a positive number. That happens exactly when $A$ is not positive definite: some vector $x$ gives $x^{\\mathsf T}Ax \\le 0$, and the leading ${j + 1}×${j + 1} block has determinant $\\le 0$. LU (or $LDL^{\\mathsf T}$) still works when the pivots are nonzero.`,
        tex: [`\\ell_{${j + 1}${j + 1}}^2 = a_{${j + 1}${j + 1}}${sum} = ${F.tex(s)} ${F.isZero(s, scale) ? '= 0' : '< 0'}`],
      });
      return { ok: false, summary: 'A is symmetric but not positive definite, so Cholesky fails.', steps, factors: [], checks: [] };
    }
    L[j][j] = R.sqrt(s);
    const tex = [`\\ell_{${j + 1}${j + 1}} = \\sqrt{a_{${j + 1}${j + 1}}${sum}} = \\sqrt{${F.tex(s)}} = ${R.tex(L[j][j])}`];
    for (let i = j + 1; i < n; i++) {
      let t = A[i][j];
      for (let k = 0; k < j; k++) t = F.sub(t, R.mulSame(L[i][k], L[j][k]));
      L[i][j] = R.divideInto(t, L[j][j]);
      const part = j === 0 ? '' : ` - \\sum_{k<${j + 1}} \\ell_{${i + 1}k}\\ell_{${j + 1}k}`;
      tex.push(`\\ell_{${i + 1}${j + 1}} = \\frac{a_{${i + 1}${j + 1}}${part}}{\\ell_{${j + 1}${j + 1}}} = \\frac{${F.tex(t)}}{${R.tex(L[j][j])}} = ${R.tex(L[i][j])}`);
    }
    tex.push(`L = ${texRootMatrix(R, L, (_, c) => c === j)}`);
    steps.push({
      kind: 'eliminate',
      title: `Column ${j + 1} of L`,
      note:
        j === 0
          ? 'The diagonal entry is the square root of what is left of $a_{11}$. The entries below it are divided by that root.'
          : `Subtract what the earlier columns already account for, take the square root on the diagonal, then divide the entries below by it.`,
      tex,
    });
  }

  const LT = L[0].map((_, j) => L.map((row) => row[j]));
  const product = A.map((_, i) => A.map((_, j) => {
    let s = F.zero;
    for (let k = 0; k < n; k++) s = F.add(s, R.mulSame(L[i][k], L[j][k]));
    return s;
  }));
  return {
    ok: true,
    summary: 'A is symmetric positive definite, so A = LLᵀ with a positive diagonal in L.',
    steps,
    factors: [
      { name: 'L', tex: texRootMatrix(R, L) },
      { name: 'L^{\\mathsf T}', tex: texRootMatrix(R, LT) },
    ],
    checks: [rootCheck(R as Roots<T, unknown>, 'LL^{\\mathsf T} = A', A, product)],
  };
}

export type GramSchmidt = 'classical' | 'modified';

/** Thin QR by Gram–Schmidt: A (m×n, m ≥ n, independent columns) = QR with orthonormal columns in Q. */
export function qr<T, S>(R: Roots<T, S>, A: Matrix<T>, method: GramSchmidt = 'classical'): Outcome {
  const F = R.F;
  const [m, n] = [A.length, A[0].length];
  const steps: Step[] = [];
  if (m < n) {
    steps.push({ kind: 'warn', title: 'More columns than rows', note: `$A$ is ${m}×${n}. Its ${n} columns live in a space of dimension ${m}, so they cannot all be independent and Gram–Schmidt runs out of new directions. QR as computed here needs at least as many rows as columns.` });
    return { ok: false, summary: 'QR by Gram–Schmidt needs m ≥ n.', steps, factors: [], checks: [] };
  }
  const scale = maxAbs(F, A);
  const col = (j: number) => A.map((r) => r[j]);
  const Q: S[][] = A.map(() => Array.from({ length: n }, () => R.zero));
  const Rm: S[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => R.zero));
  steps.push({
    kind: 'info',
    title: method === 'classical' ? 'Classical Gram–Schmidt, one column at a time' : 'Modified Gram–Schmidt, one column at a time',
    note:
      method === 'classical'
        ? 'Each column $a_j$ has its components along the earlier $q_k$ removed, all measured against the original $a_j$. What is left is normalised to give $q_j$.'
        : 'Same idea, but each projection is measured against the partly-reduced vector rather than the original $a_j$. With exact arithmetic the result is identical; with rounding it keeps $Q$ far closer to orthogonal.',
  });

  for (let j = 0; j < n; j++) {
    const v = col(j);
    const tex: string[] = [];
    for (let k = 0; k < j; k++) {
      const qk = Q.map((r) => r[k]);
      const r = R.dot(qk, method === 'classical' ? col(j) : v);
      Rm[k][j] = r;
      for (let i = 0; i < m; i++) v[i] = F.sub(v[i], R.mulSame(r, Q[i][k]));
      tex.push(`r_{${k + 1}${j + 1}} = q_{${k + 1}}^{\\mathsf T}${method === 'classical' ? `a_{${j + 1}}` : `v`} = ${R.tex(r)}`);
    }
    let norm2 = F.zero;
    for (const x of v) norm2 = F.add(norm2, F.mul(x, x));
    const vanished = F.mode === 'exact' ? F.isZero(norm2) : Math.sqrt(F.toNumber(norm2)) <= EPS * m * Math.max(1, scale);
    if (vanished) {
      steps.push({
        kind: 'warn',
        title: `Column ${j + 1} depends on the earlier columns`,
        note: `After removing its components along $q_1, \\dots, q_{${j}}$, nothing is left of $a_{${j + 1}}$: it is a combination of the earlier columns. Gram–Schmidt cannot create a new unit vector from zero, so this QR needs independent columns (full column rank).`,
        tex: [...tex, `v_{${j + 1}} = ${texVector(F, v)}`],
      });
      return { ok: false, summary: `The columns of A are dependent (column ${j + 1}), so Gram–Schmidt QR fails.`, steps, factors: [], checks: [] };
    }
    Rm[j][j] = R.sqrt(norm2);
    for (let i = 0; i < m; i++) Q[i][j] = R.divideInto(v[i], Rm[j][j]);
    tex.push(
      `v_{${j + 1}} = a_{${j + 1}}${j ? ` - \\sum_{k<${j + 1}} r_{k${j + 1}} q_k` : ''} = ${texVector(F, v)}`,
      `r_{${j + 1}${j + 1}} = \\lVert v_{${j + 1}} \\rVert = \\sqrt{${F.tex(norm2)}} = ${R.tex(Rm[j][j])}`,
      `q_{${j + 1}} = \\frac{v_{${j + 1}}}{r_{${j + 1}${j + 1}}} = ${texRootMatrix(R, Q.map((r) => [r[j]]))}`,
    );
    steps.push({ kind: 'eliminate', title: `Column ${j + 1}: ${j ? 'remove earlier directions, then ' : ''}normalise`, tex });
  }

  const product = A.map((_, i) => Array.from({ length: n }, (_, j) => {
    let s = F.zero;
    for (let k = 0; k < n; k++) s = F.add(s, R.mulSame(Q[i][k], Rm[k][j]));
    return s;
  }));
  const gram = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => R.gram(Q.map((r) => r[a]), Q.map((r) => r[b]))));
  const I = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? F.one : F.zero)));
  return {
    ok: true,
    summary: m > n ? `Thin QR: Q is ${m}×${n} with orthonormal columns, R is ${n}×${n} upper-triangular.` : 'A = QR with Q orthogonal and R upper-triangular.',
    steps,
    factors: [
      { name: 'Q', tex: texRootMatrix(R, Q) },
      { name: 'R', tex: texRootMatrix(R, Rm) },
    ],
    checks: [rootCheck(R as Roots<T, unknown>, 'QR = A', A, product), rootCheck(R as Roots<T, unknown>, 'Q^{\\mathsf T}Q = I', I, gram)],
  };
}
