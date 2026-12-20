export type StepKind = 'info' | 'eliminate' | 'swap' | 'warn' | 'result';

/** One numbered line of working: a sentence, then display equations in KaTeX. */
export interface Step {
  kind: StepKind;
  title: string;
  /** Plain-language explanation; may contain inline TeX between $…$. */
  note?: string;
  tex?: string[];
}

export interface Factor {
  name: string;
  tex: string;
}

export interface Check {
  /** The identity being checked, in TeX, e.g. "PA = LU". */
  claim: string;
  ok: boolean;
  /** Relative residual ‖lhs − rhs‖/‖lhs‖, reported in decimal mode. */
  residual?: number;
  /** The product, so the reader can compare it with A. */
  product?: string;
}

export interface Outcome {
  /** True when the operation finished; false when the matrix does not qualify (e.g. Cholesky on a non-SPD matrix). */
  ok: boolean;
  summary: string;
  steps: Step[];
  factors: Factor[];
  checks: Check[];
}
