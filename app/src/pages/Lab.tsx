import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router';
import MatrixInput from '../components/MatrixInput';
import Result from '../components/Result';
import { PageHeader, Segmented } from '../components/ui';
import type { GramSchmidt } from '../lib/factor';
import type { Mode } from '../lib/field';
import { OPS, parseCells, readState, run, writeState, type LabState, type Op } from '../lib/input';
import type { Pivoting } from '../lib/lu';
import type { Outcome } from '../lib/steps';
import { useTitle } from '../lib/useTitle';

const LU_FAMILY: Op[] = ['lu', 'ldu', 'det', 'inverse', 'solve'];
const LEARN: Partial<Record<Op, string>> = { lu: '/learn/lu', ldu: '/learn/lu', cholesky: '/learn/cholesky', qr: '/learn/qr' };

function compute(s: LabState): { outcome?: Outcome; bad: [number, number][]; badB: number[]; error?: string } {
  const p = parseCells(s.cells, s.b);
  if (!p.A || (s.op === 'solve' && !p.b)) return { bad: p.bad, badB: p.badB };
  try {
    return { outcome: run(s, p.A, p.b ?? []), bad: [], badB: [] };
  } catch (e) {
    return { bad: [], badB: [], error: e instanceof Error ? e.message : String(e) };
  }
}

const noop = () => () => {};

export default function Lab() {
  // The prerendered controls stay disabled until React takes over, so nothing typed before then is lost.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  useTitle('LU, LDU, Cholesky and QR step by step');
  const [params, setParams] = useSearchParams();
  const [state, setState] = useState<LabState>(() => readState(params));
  const deferred = useDeferredValue(state);
  const result = useMemo(() => compute(deferred), [deferred]);
  const update = (patch: Partial<LabState>) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => {
    const next = writeState(state);
    if (next !== params.toString()) setParams(next, { replace: true });
  }, [state, params, setParams]);

  const op = OPS.find((o) => o.id === state.op)!;
  const square = state.cells.length === state.cells[0].length;

  return (
    <>
      <PageHeader
        title="Factor a matrix, step by step"
        description="Type or paste a matrix, pick a decomposition, and follow every row operation. Answers are exact fractions by default, so you see 3/2 rather than 1.4999999. Every result is checked by multiplying the factors back together."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        <fieldset disabled={!ready} className="m-0 grid min-w-0 grid-cols-1 gap-4 border-0 p-0 lg:sticky lg:top-28">
          <legend className="sr-only">Input</legend>
          <section aria-labelledby="input-title" className="card">
            <h2 id="input-title" className="text-lg font-bold tracking-tight">
              Matrix A
            </h2>
            <div className="mt-3">
              <MatrixInput
                cells={state.cells}
                bad={result.bad}
                onChange={(cells) => update({ cells, b: cells.map((_, i) => state.b[i] ?? '0') })}
                onPreset={(p, cells) => update({ cells, b: cells.map((_, i) => state.b[i] ?? '1'), ...(p.op ? { op: p.op } : {}) })}
              />
            </div>
            {state.op === 'solve' && (
              <fieldset className="mt-4">
                <legend className="text-sm font-semibold">Right-hand side b</legend>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {state.b.map((v, i) => (
                    <input
                      key={i}
                      className={`field num h-10 w-16 px-2 text-center ${result.badB.includes(i) ? 'border-red-500' : ''}`}
                      value={v}
                      aria-label={`b, row ${i + 1}`}
                      aria-invalid={result.badB.includes(i) || undefined}
                      onChange={(e) => update({ b: state.b.map((x, k) => (k === i ? e.target.value : x)) })}
                      onFocus={(e) => e.target.select()}
                    />
                  ))}
                </div>
              </fieldset>
            )}
          </section>

          <section aria-labelledby="op-title" className="card">
            <h2 id="op-title" className="text-lg font-bold tracking-tight">
              Operation
            </h2>
            <fieldset className="mt-3">
              <legend className="sr-only">Operation</legend>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                {OPS.map((o) => {
                  const disabled = o.shape === 'square' && !square;
                  return (
                    <label
                      key={o.id}
                      className={`flex min-h-10 cursor-pointer items-center justify-center rounded-card border px-2 text-center text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary dark:has-checked:border-indigo-500 dark:has-checked:bg-indigo-500 ${
                        disabled ? 'cursor-not-allowed border-slate-200 text-slate-400 dark:border-slate-800 dark:text-slate-500' : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <input type="radio" name="op" className="sr-only" value={o.id} checked={state.op === o.id} disabled={disabled} onChange={() => update({ op: o.id })} />
                      {o.label}
                    </label>
                  );
                })}
              </div>
              {!square && <p className="muted mt-2 text-xs">A is not square: only QR and rank apply.</p>}
            </fieldset>
            <div className="mt-4 grid gap-3">
              <Segmented<Mode>
                name="mode"
                label="Numbers"
                value={state.mode}
                options={[
                  { value: 'exact', label: 'Fractions' },
                  { value: 'decimal', label: 'Decimals' },
                ]}
                onChange={(mode) => update({ mode })}
              />
              {LU_FAMILY.includes(state.op) && (
                <Segmented<Pivoting>
                  name="pivot"
                  label="Swap rows"
                  value={state.pivoting}
                  options={[
                    { value: 'needed', label: 'When needed' },
                    { value: 'partial', label: 'Partial pivoting' },
                  ]}
                  onChange={(pivoting) => update({ pivoting })}
                />
              )}
              {state.op === 'qr' && (
                <Segmented<GramSchmidt>
                  name="gs"
                  label="Gram–Schmidt"
                  value={state.gs}
                  options={[
                    { value: 'classical', label: 'Classical' },
                    { value: 'modified', label: 'Modified' },
                  ]}
                  onChange={(gs) => update({ gs })}
                />
              )}
            </div>
            {LEARN[state.op] && (
              <p className="mt-3 text-sm">
                <Link className="link" to={LEARN[state.op]!}>
                  How {op.label} works
                </Link>
              </p>
            )}
          </section>
        </fieldset>

        <div className="min-w-0" aria-busy={state !== deferred}>
          {result.outcome ? (
            <Result outcome={result.outcome} mode={deferred.mode} />
          ) : (
            <div className="card">
              <p className="text-sm">{result.error ? `Something went wrong: ${result.error}` : 'Fix the highlighted entries to see the result.'}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
