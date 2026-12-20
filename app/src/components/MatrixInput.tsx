import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { MAX_SIZE, parsePasted } from '../lib/input';
import { PRESETS, randomCells, type Preset } from '../lib/presets';

const SIZES = Array.from({ length: MAX_SIZE }, (_, i) => i + 1);

function resize(cells: string[][], m: number, n: number): string[][] {
  return Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => cells[i]?.[j] ?? '0'));
}

/** An m×n grid of text cells that accept fractions and decimals. Arrow keys move between cells. */
export default function MatrixInput({ cells, bad, onChange, onPreset }: {
  cells: string[][];
  bad: [number, number][];
  onChange: (cells: string[][]) => void;
  onPreset: (p: Preset, cells: string[][]) => void;
}) {
  const id = useId();
  const grid = useRef<HTMLDivElement>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [text, setText] = useState('');
  const [pasteError, setPasteError] = useState('');
  const m = cells.length;
  const n = cells[0].length;
  const badSet = new Set(bad.map(([i, j]) => `${i},${j}`));

  const focus = (i: number, j: number) => grid.current?.querySelector<HTMLInputElement>(`[data-cell="${i},${j}"]`)?.select();

  const onKey = (e: KeyboardEvent<HTMLInputElement>, i: number, j: number) => {
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    const atEnd = el.selectionStart === el.value.length;
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    let target: [number, number] | null = null;
    if (e.key === 'ArrowUp') target = [i - 1, j];
    else if (e.key === 'ArrowDown' || e.key === 'Enter') target = [i + 1, j];
    else if (e.key === 'ArrowLeft' && (atStart || all)) target = [i, j - 1];
    else if (e.key === 'ArrowRight' && (atEnd || all)) target = [i, j + 1];
    if (!target) return;
    const [a, b] = target;
    if (a < 0 || a >= m || b < 0 || b >= n) return;
    e.preventDefault();
    focus(a, b);
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const data = e.clipboardData.getData('text');
    if (!/[\s,;\t]/.test(data.trim())) return;
    const parsed = parsePasted(data);
    if (!parsed) return;
    e.preventDefault();
    onChange(parsed);
  };

  const set = (i: number, j: number, v: string) => onChange(cells.map((r, a) => (a === i ? r.map((c, b) => (b === j ? v : c)) : r)));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm">
          <span className="muted text-xs font-semibold tracking-wide uppercase">Rows</span>
          <select className="field h-9 w-auto py-1" value={m} onChange={(e) => onChange(resize(cells, Number(e.target.value), n))}>
            {SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="muted text-xs font-semibold tracking-wide uppercase">Columns</span>
          <select className="field h-9 w-auto py-1" value={n} onChange={(e) => onChange(resize(cells, m, Number(e.target.value)))}>
            {SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {m !== n && (
          <button type="button" className="link text-sm" onClick={() => onChange(resize(cells, Math.max(m, n), Math.max(m, n)))}>
            Make square
          </button>
        )}
      </div>

      <div ref={grid} role="group" aria-labelledby={`${id}-label`} className="mt-3 overflow-x-auto pb-1">
        <p id={`${id}-label`} className="sr-only">
          Matrix A, {m} by {n}. Use the arrow keys to move between cells.
        </p>
        <div className="inline-grid gap-1.5 border-x-2 border-slate-400 px-2 py-1 dark:border-slate-500" style={{ gridTemplateColumns: `repeat(${n}, minmax(3.75rem, 4.5rem))` }}>
          {cells.map((row, i) =>
            row.map((c, j) => (
              <input
                key={`${i},${j}`}
                data-cell={`${i},${j}`}
                className={`field num h-10 px-2 text-center ${badSet.has(`${i},${j}`) ? 'border-red-500 bg-red-50 dark:border-red-400 dark:bg-red-950/40' : ''}`}
                value={c}
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                aria-label={`Row ${i + 1}, column ${j + 1}`}
                aria-invalid={badSet.has(`${i},${j}`) || undefined}
                onChange={(e) => set(i, j, e.target.value)}
                onKeyDown={(e) => onKey(e, i, j)}
                onPaste={onPaste}
                onFocus={(e) => e.target.select()}
              />
            )),
          )}
        </div>
      </div>
      {bad.length > 0 && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
          {bad.length === 1 ? 'One entry is' : `${bad.length} entries are`} not a number. Use integers, decimals or fractions such as 3/2.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
        <span className="muted">Examples:</span>
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="link" onClick={() => onPreset(p, p.cells(Math.max(m, 2)))}>
            {p.label}
          </button>
        ))}
        <button type="button" className="link" onClick={() => onChange(randomCells(m, n))}>
          Random
        </button>
        <button type="button" className="link" onClick={() => onChange(resize([], m, n))}>
          Clear
        </button>
        <button type="button" className="link" aria-expanded={pasteOpen} onClick={() => setPasteOpen(!pasteOpen)}>
          Paste text or CSV
        </button>
      </div>

      {pasteOpen && (
        <div className="mt-3">
          <label htmlFor={`${id}-paste`} className="text-sm">
            One row per line, entries separated by spaces, commas or tabs. <span className="muted">[[1, 2], [3, 4]] also works.</span>
          </label>
          <textarea id={`${id}-paste`} className="field num mt-1 h-28 font-mono" value={text} onChange={(e) => setText(e.target.value)} placeholder={'4 12 -16\n12 37 -43\n-16 -43 98'} />
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const parsed = parsePasted(text);
                if (!parsed) return setPasteError(`Could not read a matrix of at most ${MAX_SIZE}×${MAX_SIZE} from that text.`);
                setPasteError('');
                setPasteOpen(false);
                onChange(parsed);
              }}
            >
              Use this matrix
            </button>
            {pasteError && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                {pasteError}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
