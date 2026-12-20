import type { Mode } from '../lib/field';
import { formatDecimal } from '../lib/field';
import type { Check, Outcome, Step } from '../lib/steps';
import { Rich, Tex } from './Tex';

const KIND_STYLE: Record<Step['kind'], string> = {
  info: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  eliminate: 'bg-primary-soft text-primary dark:bg-indigo-500/15 dark:text-indigo-300',
  swap: 'bg-cyan-50 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300',
  warn: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
  result: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const KIND_LABEL: Record<Step['kind'], string> = { info: 'Setup', eliminate: 'Step', swap: 'Row swap', warn: 'Note', result: 'Result' };

function CheckRow({ c, mode }: { c: Check; mode: Mode }) {
  return (
    <li className={`rounded-card border p-3 ${c.ok ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40' : 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40'}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <span aria-hidden="true" className={`grid h-6 w-6 place-items-center rounded-full text-white ${c.ok ? 'bg-emerald-600' : 'bg-red-600'}`}>
          {c.ok ? '✓' : '✕'}
        </span>
        <Tex tex={c.claim} />
        <span className={c.ok ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'}>
          {c.ok ? (mode === 'exact' ? 'holds exactly' : 'holds to rounding error') : mode === 'exact' ? 'does not hold' : 'fails beyond rounding error'}
        </span>
      </p>
      {c.residual !== undefined && (
        <p className="mt-1 text-sm">
          Relative residual <span className="num font-semibold">{formatDecimal(c.residual, 3)}</span>
          <span className="muted"> (‖left − right‖ ÷ ‖left‖; machine precision is about 1.1 × 10⁻¹⁶)</span>
        </p>
      )}
      {c.product && (
        <details className="mt-1 text-sm">
          <summary className="muted cursor-pointer">Show the product</summary>
          <Tex tex={c.product} display />
        </details>
      )}
    </li>
  );
}

export default function Result({ outcome, mode }: { outcome: Outcome; mode: Mode }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <section aria-labelledby="answer" className="card">
        <h2 id="answer" className="text-lg font-bold tracking-tight">
          Result
        </h2>
        <p role="status" className={`mt-1 text-sm font-medium ${outcome.ok ? '' : 'text-amber-800 dark:text-amber-200'}`}>
          {outcome.summary}
        </p>
        {outcome.factors.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            {outcome.factors.map((f) => (
              <div key={f.name} className="min-w-0 max-w-full">
                <Tex tex={`${f.name} = ${f.tex}`} display />
              </div>
            ))}
          </div>
        )}
      </section>

      {outcome.checks.length > 0 && (
        <section aria-labelledby="verify" className="card">
          <h2 id="verify" className="text-lg font-bold tracking-tight">
            Verification
          </h2>
          <p className="muted mt-1 text-sm">The factors multiplied back together, compared with the original.</p>
          <ul className="mt-3 grid gap-2">
            {outcome.checks.map((c) => (
              <CheckRow key={c.claim} c={c} mode={mode} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="working" className="card">
        <h2 id="working" className="text-lg font-bold tracking-tight">
          Working <span className="muted text-sm font-normal">({outcome.steps.length} steps)</span>
        </h2>
        <ol className="mt-3 grid gap-3">
          {outcome.steps.map((s, i) => (
            <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0 dark:border-slate-800">
              <span aria-hidden="true" className="num pt-0.5 text-right text-sm font-semibold text-slate-500 dark:text-slate-400">
                {i + 1}.
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`chip ${KIND_STYLE[s.kind]}`}>{KIND_LABEL[s.kind]}</span>
                  <span className="font-semibold">{s.title}</span>
                </p>
                {s.note && (
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    <Rich text={s.note} />
                  </p>
                )}
                {s.tex?.map((t, k) => (
                  <Tex key={k} tex={t} display />
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
