import type { Op } from './input';

export interface Preset {
  id: string;
  label: string;
  /** The operation that shows this example best. */
  op?: Op;
  cells: (n: number) => string[][];
}

const grid = (n: number, f: (i: number, j: number) => string) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j)));

export const PRESETS: Preset[] = [
  { id: 'identity', label: 'Identity', cells: (n) => grid(n, (i, j) => (i === j ? '1' : '0')) },
  {
    id: 'pivot',
    label: 'Needs pivoting',
    op: 'lu',
    cells: () => [
      ['0', '2', '1'],
      ['1', '1', '1'],
      ['2', '1', '0'],
    ],
  },
  {
    id: 'singular',
    label: 'Singular',
    op: 'ldu',
    cells: () => [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
    ],
  },
  {
    id: 'spd',
    label: 'Symmetric positive definite',
    op: 'cholesky',
    cells: () => [
      ['4', '12', '-16'],
      ['12', '37', '-43'],
      ['-16', '-43', '98'],
    ],
  },
  { id: 'hilbert', label: 'Hilbert', cells: (n) => grid(n, (i, j) => `1/${i + j + 1}`) },
  {
    id: 'tall',
    label: 'Tall 4×3 (for QR)',
    op: 'qr',
    cells: () => [
      ['1', '1', '0'],
      ['1', '0', '1'],
      ['0', '1', '1'],
      ['1', '1', '1'],
    ],
  },
];

/** A random integer matrix with entries in −9…9, from the given random source. */
export function randomCells(n: number, m: number, random: () => number = Math.random): string[][] {
  return Array.from({ length: n }, () => Array.from({ length: m }, () => String(Math.floor(random() * 19) - 9)));
}
