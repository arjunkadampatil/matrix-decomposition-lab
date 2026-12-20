import { expect, it } from 'vitest';
import { gramSchmidtTable, hilbertTable, tinyPivotDemo } from './demos';

it('Hilbert systems lose accuracy in decimals but not in fractions', () => {
  const rows = hilbertTable([4, 6, 8, 10, 11, 12]);
  expect(rows.every((r) => r.exactError === 0)).toBe(true);
  expect(rows[2].decimalError!).toBeGreaterThan(rows[0].decimalError! * 1000);
  expect(rows[2].condition).toBeGreaterThan(1e10);
});

it('modified Gram–Schmidt loses far less orthogonality', () => {
  const rows = gramSchmidtTable([4, 6, 8]);
  expect(rows[2].modified * 100).toBeLessThan(rows[2].classical);
});

it('a tiny pivot without a swap gives a wrong answer', () => {
  const d = tinyPivotDemo();
  expect(d.withoutSwap[0]).toBe(0);
  expect(d.withSwap[0]).toBeCloseTo(1, 12);
});
