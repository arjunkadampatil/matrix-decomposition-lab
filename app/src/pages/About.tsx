import { Link } from 'react-router';
import { PageHeader } from '../components/ui';
import { useTitle } from '../lib/useTitle';

const REPO = 'https://github.com/arjunkadampatil/matrix-decomposition-lab';

export default function About() {
  useTitle('About');
  return (
    <>
      <PageHeader title="About" description="A step-by-step matrix decomposition calculator for students, rebuilt from a first-semester group project." />
      <div className="grid max-w-3xl grid-cols-1 gap-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section className="card space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">What it does</h2>
          <p>
            Type or paste a matrix of up to 8×8 and the <Link to="/" className="link">Lab</Link> factors it: LU, LDU (with row swaps as PA = LU when needed), Cholesky and QR. It also finds the determinant, rank, inverse and the solution of Ax = b. Every row operation is numbered and shown with its multiplier and the matrix it produces.
          </p>
          <p>
            By default all arithmetic uses exact fractions, so the check that the factors multiply back to A is an exact equality, not a rounding-error estimate. Square roots from Cholesky and QR are kept exact too. Switch to decimals to see real floating-point behaviour and the relative residual.
          </p>
          <p>Everything runs in your browser. There is no server, no account and no tracking. The address bar holds the matrix, so a link reproduces exactly what you see.</p>
        </section>
        <section className="card space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Team and credits</h2>
          <p>
            <strong>Version 1 (2024)</strong> was an Introduction to Computing group project at Sitare University: an LDU decomposition calculator in plain HTML, CSS and JavaScript. Sauhard Rai wrote most of it. Rohit Malviya built the team section and styling and fixed bugs. Rakshita K Biradar worked on the styling and the project documentation. Arjun Kadam made a small contribution. Its full history is kept in the <a className="link" href={`${REPO}/tree/main/legacy/v1`}>legacy/v1</a> folder of the repository.
          </p>
          <p>
            <strong>Version 2</strong> is a rebuild by Arjun Kadam. It is new code in React and TypeScript, with exact rational arithmetic, more decompositions, the Learn pages and automated tests. It keeps version 1’s central idea: show each elimination step and swap rows when a pivot is zero. It also fixes a version 1 bug, where a row swap was not recorded in L, so the factors no longer multiplied back to A.
          </p>
        </section>
        <section className="card space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Built with</h2>
          <p>React, TypeScript, Vite, Tailwind CSS and KaTeX. The maths library is written from scratch, with property-based tests (Vitest and fast-check) and browser tests (Playwright).</p>
          <p>
            <a className="link" href={REPO}>
              Source code on GitHub
            </a>{' '}
            · MIT licence
          </p>
        </section>
      </div>
    </>
  );
}
