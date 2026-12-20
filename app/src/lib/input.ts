import { decimal, exact } from './field';
import { cholesky, qr, type GramSchmidt } from './factor';
import type { Pivoting } from './lu';
import { detOutcome, inverseOutcome, lduOutcome, luOutcome, rankOutcome, solveOutcome } from './ops';
import { Fraction } from './rational';
import { decimalRoots, exactRoots } from './roots';
import type { Mode } from './field';
import type { Outcome } from './steps';

export const MAX_SIZE = 8;

export type Op = 'lu' | 'ldu' | 'cholesky' | 'qr' | 'det' | 'rank' | 'inverse' | 'solve';

export const OPS: { id: Op; label: string; shape: 'square' | 'any' }[] = [
  { id: 'ldu', label: 'LDU', shape: 'square' },
  { id: 'lu', label: 'LU / PLU', shape: 'square' },
  { id: 'cholesky', label: 'Cholesky', shape: 'square' },
  { id: 'qr', label: 'QR', shape: 'any' },
  { id: 'det', label: 'Determinant', shape: 'square' },
  { id: 'rank', label: 'Rank', shape: 'any' },
  { id: 'inverse', label: 'Inverse', shape: 'square' },
  { id: 'solve', label: 'Solve Ax = b', shape: 'square' },
];

export interface LabState {
  cells: string[][];
  b: string[];
  op: Op;
  mode: Mode;
  pivoting: Pivoting;
  gs: GramSchmidt;
}

export const DEFAULT_CELLS = [
  ['2', '1', '1'],
  ['4', '-6', '0'],
  ['-2', '7', '2'],
];
export const DEFAULT_B = ['5', '-2', '9'];

export const DEFAULT_STATE: LabState = { cells: DEFAULT_CELLS, b: DEFAULT_B, op: 'ldu', mode: 'exact', pivoting: 'needed', gs: 'classical' };

const isOp = (s: string | null): s is Op => OPS.some((o) => o.id === s);

/** Reads the lab state from the query string; anything missing or invalid falls back to the default. */
export function readState(params: URLSearchParams): LabState {
  const parsed = parseMatrixParam(params.get('m'));
  const cells = parsed ?? DEFAULT_CELLS;
  const bRaw = params.get('b')?.split(',') ?? [];
  const b = cells.map((_, i) => bRaw[i]?.trim() || (parsed ? '0' : DEFAULT_B[i]));
  const op = params.get('op');
  return {
    cells,
    b,
    op: isOp(op) ? op : 'ldu',
    mode: params.get('mode') === 'decimal' ? 'decimal' : 'exact',
    pivoting: params.get('pivot') === 'partial' ? 'partial' : 'needed',
    gs: params.get('gs') === 'modified' ? 'modified' : 'classical',
  };
}

export function writeState(s: LabState): string {
  const q = new URLSearchParams();
  q.set('m', s.cells.map((r) => r.map((c) => c.trim() || '0').join(',')).join(';'));
  if (s.op === 'solve') q.set('b', s.b.map((c) => c.trim() || '0').join(','));
  q.set('op', s.op);
  if (s.mode !== 'exact') q.set('mode', s.mode);
  if (s.pivoting !== 'needed') q.set('pivot', s.pivoting);
  if (s.gs !== 'classical') q.set('gs', s.gs);
  return q.toString();
}

function parseMatrixParam(raw: string | null): string[][] | null {
  if (!raw) return null;
  const rows = raw.split(';').map((r) => r.split(',').map((c) => c.trim()));
  const n = rows[0].length;
  if (rows.length > MAX_SIZE || n > MAX_SIZE || n === 0 || rows.some((r) => r.length !== n)) return null;
  return rows;
}

/**
 * Parses pasted text into a grid. Rows are lines (or ";"), and entries are separated by commas, tabs or spaces.
 * Brackets are ignored, so "[[1, 2], [3, 4]]" works too.
 */
export function parsePasted(text: string): string[][] | null {
  let t = text.trim();
  if (!t) return null;
  if (/^\[\s*\[/.test(t)) t = t.replace(/\]\s*,\s*\[/g, '\n');
  t = t.replace(/[[\]]/g, '');
  const rows = t
    .split(/\r?\n|;/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/[,\t]|\s+/).map((c) => c.trim()).filter(Boolean));
  if (!rows.length) return null;
  const n = Math.max(...rows.map((r) => r.length));
  if (rows.length > MAX_SIZE || n > MAX_SIZE) return null;
  return rows.map((r) => Array.from({ length: n }, (_, j) => r[j] ?? '0'));
}

export interface Parsed {
  A: Fraction[][] | null;
  b: Fraction[] | null;
  bad: [number, number][];
  badB: number[];
}

export function parseCells(cells: string[][], b: string[]): Parsed {
  const bad: [number, number][] = [];
  const A = cells.map((r, i) =>
    r.map((c, j) => {
      const f = c.trim() === '' ? Fraction.ZERO : Fraction.parse(c);
      if (!f) bad.push([i, j]);
      return f ?? Fraction.ZERO;
    }),
  );
  const badB: number[] = [];
  const bv = b.map((c, i) => {
    const f = c.trim() === '' ? Fraction.ZERO : Fraction.parse(c);
    if (!f) badB.push(i);
    return f ?? Fraction.ZERO;
  });
  return { A: bad.length ? null : A, b: badB.length ? null : bv, bad, badB };
}

/** Runs the chosen operation in the chosen arithmetic. */
export function run(s: LabState, A: Fraction[][], b: Fraction[]): Outcome {
  const square = A.length === A[0].length;
  const def = OPS.find((o) => o.id === s.op)!;
  if (def.shape === 'square' && !square)
    return {
      ok: false,
      summary: `${def.label} needs a square matrix; this one is ${A.length}×${A[0].length}.`,
      steps: [{ kind: 'warn', title: 'Square matrix needed', note: `${def.label} is defined for $n×n$ matrices. Make the grid square, or try QR or rank, which work for rectangular matrices.` }],
      factors: [],
      checks: [],
    };
  if (s.mode === 'exact') return dispatch(s, exact, A, b, exactRoots);
  const Ad = A.map((r) => r.map((x) => x.toNumber()));
  return dispatch(s, decimal, Ad, b.map((x) => x.toNumber()), decimalRoots);
}

function dispatch<T, S>(
  s: LabState,
  F: Parameters<typeof luOutcome<T>>[0],
  A: T[][],
  b: T[],
  R: Parameters<typeof cholesky<T, S>>[0],
): Outcome {
  switch (s.op) {
    case 'lu':
      return luOutcome(F, A, s.pivoting);
    case 'ldu':
      return lduOutcome(F, A, s.pivoting);
    case 'det':
      return detOutcome(F, A, s.pivoting);
    case 'inverse':
      return inverseOutcome(F, A, s.pivoting);
    case 'solve':
      return solveOutcome(F, A, b, s.pivoting);
    case 'rank':
      return rankOutcome(F, A);
    case 'cholesky':
      return cholesky(R, A);
    case 'qr':
      return qr(R, A, s.gs);
  }
}
