# Matrix Decomposition Lab

[![CI](https://github.com/arjunkadampatil/matrix-decomposition-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/arjunkadampatil/matrix-decomposition-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-4F46E5.svg)](LICENSE)

A step-by-step calculator for LU, LDU, Cholesky and QR decompositions, built for students learning linear algebra. Type or paste a matrix of up to 8×8 and the Lab shows each row operation, the multiplier it used and the matrix that results. It then multiplies the factors back together to prove the answer is right.

**Live:** https://matrix-lab-arjunkadam.vercel.app

![The Lab factoring a matrix that needs a row swap, with the verification check](docs/screenshots/lab-pivoting.png)

## What it does

- **Exact arithmetic by default.** Entries are rational numbers (bigint numerators and denominators), so you see `3/2`, not `1.4999999`. Square roots from Cholesky and QR stay exact as well, written as `c·√r`. Switch to decimals to see real floating-point behaviour.
- **Decompositions with numbered working, typeset in KaTeX:**
  - **LU and LDU (Doolittle).** These switch to PA = LU with row swaps when a pivot is zero (or, in decimal mode, tiny), and each swap comes with an explanation. Partial pivoting can be turned on to see why libraries always use it.
  - **Cholesky.** It checks symmetry, and stops on a non-positive pivot with an explanation of why A is not positive definite.
  - **QR by Gram–Schmidt**, classical or modified, for square or tall matrices.
  - **Determinant, rank, inverse and solving Ax = b**, all done with LU plus forward and back substitution.
- **Verification on every result.** The page shows L·D·U = A (or PA = LU, LLᵀ = A, QR = A and QᵀQ = I) with a green check. Fraction mode checks exact equality; decimal mode shows the relative residual.
- **Input that is quick to use:**
  - A keyboard-friendly grid: arrow keys move between cells and Enter moves down.
  - Paste from text, CSV or `[[1, 2], [3, 4]]`.
  - Random matrices and presets: identity, singular, needs pivoting, symmetric positive definite, Hilbert, and a tall 4×3 for QR.
  - Shareable URLs: the matrix and options live in the query string.
- **Learn pages.** Short explanations of each decomposition, when to use it and what it costs. A numerical-stability page shows the tiny-pivot example, plus a Hilbert matrix table computed by this site's own code. The tables put numbers on it: in double precision the 10×10 Hilbert system loses about 4 of its 16 digits, while exact fractions give an error of 0. On the 8×8 Hilbert matrix, classical Gram–Schmidt loses orthogonality completely (‖QᵀQ − I‖ ≈ 0.5), while modified Gram–Schmidt keeps it to about 3 × 10⁻⁷.

| Cholesky, dark mode | Numerical stability | 360 px |
| --- | --- | --- |
| ![Cholesky in dark mode](docs/screenshots/lab-cholesky-dark.png) | ![Stability page with the Hilbert table](docs/screenshots/learn-stability.png) | ![The Lab on a phone](docs/screenshots/mobile-lab.png) |

## How it is built

A static, client-side React app: there is no server, account or tracking.

- **React 19, TypeScript, Vite and Tailwind CSS 4.**
  - Design tokens: Inter and Plus Jakarta Sans; indigo `#4F46E5`, cyan `#06B6D4` and slate; a 12 px radius.
  - Light and dark modes.
- **Maths library, written from scratch** in [`app/src/lib`](app/src/lib):
  - A generic `Field<T>` interface, so every algorithm runs unchanged on exact fractions ([`rational.ts`](app/src/lib/rational.ts)) or on doubles.
  - Square roots are a `Surd` type ([`surd.ts`](app/src/lib/surd.ts)). Each column of L or Q shares one radical, so products of factors are rational again and the checks stay exact.
- **KaTeX** for the maths.
- **Prerendering.** Each route is prerendered to static HTML at build time and hydrated after first paint. Pages and KaTeX load as separate chunks, and each page preloads only the KaTeX fonts it uses.

### Tests

| Suite | What it checks |
| --- | --- |
| **Vitest + fast-check** (39 tests, 89.6 % line coverage) | Property tests on random matrices, 100–300 cases each: <ul><li>In exact mode, PA = LU holds exactly, L is unit lower-triangular, U is upper-triangular and P is a permutation.</li><li>The determinant matches cofactor expansion.</li><li>Cholesky gives LLᵀ = A for random SPD matrices.</li><li>Q is orthogonal to within a tolerance in decimal mode.</li><li>Partial pivoting keeps every multiplier within 1.</li></ul>Edge cases: 1×1, zero pivots, singular matrices, and the exact 8×8 Hilbert inverse. Page tests cover URL state, pasting and validation. |
| **Playwright** in real Chrome, on the production build (desktop and 360 px) | <ul><li>Enters a matrix, runs every operation and checks that each verification passes.</li><li>Row swaps.</li><li>Every page through the navigation.</li><li>No sideways scrolling at 360 px.</li><li>Dark mode persists across reloads.</li><li>No console or page errors.</li></ul> |

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, typecheck, the unit tests with coverage, the build, and the Playwright suite.

**Lighthouse** 12 results, mobile preset, on the production build, as ranges over repeated runs:

| Category | Score |
| --- | --- |
| Performance: Lab | 94–98 |
| Performance: Learn pages | 97–98 |
| Performance: About | 99 |
| Accessibility, Best Practices, SEO | 100 on every page |
| Desktop performance | 100 |

## Run it locally

```bash
cd app
npm ci
npm run dev          # http://localhost:5173
npm test             # unit and property tests
npm run build        # type-check, build and prerender
npm run preview      # serves dist on http://localhost:4180
npm run test:e2e     # Playwright against the preview (needs Chrome installed)
```

No environment variables are needed (see [`app/.env.example`](app/.env.example)).

## Deploying

The app deploys to Vercel as a static Vite site:

- Root directory: `app`.
- The build command and headers are in [`app/vercel.json`](app/vercel.json).
- No environment variables.

## Team & Credits

**Version 1 (2024)** was our first-semester Introduction to Computing (ITC) group project at Sitare University: an LDU decomposition calculator in plain HTML, CSS and JavaScript. The original repository is [Sauhardrai/itc_project](https://github.com/Sauhardrai/itc_project). Its full commit history is imported here, and the files live unchanged in [`legacy/v1`](legacy/v1).

- **Sauhard Rai** wrote most of version 1: the decomposition logic, the page and most of the commits.
- **Rohit Malviya** added the styling and the team section, fixed bugs and added the documentation file.
- **Rakshita K Biradar** worked on the styling and the project documentation.
- **Arjun Kadam** made one small contribution, an update to `index.html`.

**Version 2 (2026)** is a rebuild by **Arjun Kadam**. The app in `app/` is new code:

- The exact-arithmetic library and the four decompositions.
- Determinant, rank, inverse and solve.
- The Learn pages and the test suites.

It keeps version 1's central idea: show every elimination step, and swap rows when a pivot is zero. It also fixes a version 1 bug: after a row swap, version 1 did not record the permutation or move the stored multipliers, so its L·D·U no longer equalled A. Version 2 records the swaps and produces a correct PA = LU.

The Learn pages draw on these standard textbooks, cited by name:

- Gilbert Strang, *Introduction to Linear Algebra*.
- Lloyd N. Trefethen and David Bau III, *Numerical Linear Algebra*.
- Gene H. Golub and Charles F. Van Loan, *Matrix Computations*.
- Nicholas J. Higham, *Accuracy and Stability of Numerical Algorithms*.

## License

MIT © 2026 Arjun Kadam. The files in `legacy/v1` belong to the original team.
