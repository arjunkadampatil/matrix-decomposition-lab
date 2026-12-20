import { Rich, Tex } from '../../components/Tex';
import { gramSchmidtTable, hilbertTable, tinyPivotDemo } from '../../lib/demos';
import LearnPage, { Section, TryIt } from './LearnPage';

const STRANG = 'Gilbert Strang, Introduction to Linear Algebra';
const TREFETHEN = 'Lloyd N. Trefethen and David Bau III, Numerical Linear Algebra';
const GOLUB = 'Gene H. Golub and Charles F. Van Loan, Matrix Computations';
const HIGHAM = 'Nicholas J. Higham, Accuracy and Stability of Numerical Algorithms';

const lab = (m: string, op: string, extra = '') => `/?m=${encodeURIComponent(m)}&op=${op}${extra}`;

export function Overview() {
  const rows = [
    ['LU', 'A = LU', 'Square; nonzero pivots (or allow row swaps: PA = LU)', '\\tfrac{2}{3}n^3', 'Solving Ax = b for many right-hand sides; determinants'],
    ['LDU', 'A = LDU', 'Square; every pivot nonzero', '\\tfrac{2}{3}n^3', 'Same as LU, with the pivots pulled out into D; symmetric A gives A = LDL^{\\mathsf T}'],
    ['Cholesky', 'A = LL^{\\mathsf T}', 'Symmetric positive definite', '\\tfrac{1}{3}n^3', 'Covariance matrices, least squares by normal equations, optimisation'],
    ['QR', 'A = QR', 'm \\ge n, independent columns', '2mn^2', 'Least squares, eigenvalue algorithms, orthogonal bases'],
  ];
  return (
    <LearnPage
      title="Learn: matrix decompositions"
      description="A decomposition rewrites A as a product of simpler matrices: triangular, diagonal or orthogonal. Hard problems become easy ones you can solve by substitution."
      sources={[STRANG, TREFETHEN, GOLUB]}
    >
      <Section title="The four decompositions">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Form</th>
                <th scope="col">Needs</th>
                <th scope="col">Cost (flops)</th>
                <th scope="col">Used for</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, form, needs, cost, use]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    <Tex tex={form} />
                  </td>
                  <td>{needs}</td>
                  <td>
                    <Tex tex={cost} />
                  </td>
                  <td>
                    <Rich text={use.replace('LDL^{\\mathsf T}', '$LDL^{\\mathsf T}$')} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          All four take <Tex tex="O(n^3)" /> work for an <Tex tex="n \times n" /> matrix: doubling the size makes them about eight times slower. Once you have the factors, each new right-hand side costs only <Tex tex="O(n^2)" /> by forward and back substitution. That is why you factor once and reuse the factors, rather than computing <Tex tex="A^{-1}" />.
        </p>
      </Section>
      <Section title="Why triangular factors help">
        <p>
          A triangular system can be solved one unknown at a time. In <Tex tex="Ux = y" /> the last equation has a single unknown, the one above it has two, and so on. With <Tex tex="A = LU" />, solving <Tex tex="Ax = b" /> becomes two such easy solves: first <Tex tex="Ly = b" /> top to bottom, then <Tex tex="Ux = y" /> bottom to top.
        </p>
        <p>
          The determinant comes almost free as well: <Tex tex="\det A = \pm\, u_{11} u_{22} \cdots u_{nn}" />, with the sign flipped once for every row swap.
        </p>
      </Section>
      <Section title="Where to start">
        <ul className="list-disc space-y-1 pl-5">
          <li>New to this? Start with LU: it is Gaussian elimination, written down as a product.</li>
          <li>
            Symmetric with positive pivots? Cholesky does half the work of LU and never needs a row swap.
          </li>
          <li>Rectangular, or need orthogonal directions? Use QR.</li>
        </ul>
      </Section>
    </LearnPage>
  );
}

export function LuTopic() {
  return (
    <LearnPage
      title="LU, LDU and PLU"
      description="Gaussian elimination, written as a product: L records what you did, U is what is left."
      sources={[STRANG, TREFETHEN, HIGHAM]}
    >
      <Section title="Elimination is LU">
        <p>
          To clear the entry below a pivot, subtract a multiple of the pivot row: <Tex tex="R_i \leftarrow R_i - \ell_{ik} R_k" /> with multiplier <Tex tex="\ell_{ik} = u_{ik}/u_{kk}" />. Each such step is multiplication by an elimination matrix <Tex tex="E_{ik}" />: the identity with <Tex tex="-\ell_{ik}" /> in position <Tex tex="(i,k)" />. When every entry below the diagonal is cleared, what remains is upper-triangular, and that is <Tex tex="U" />.
        </p>
        <p>
          Undoing the steps puts the multipliers back. Remarkably, they land in <Tex tex="L" /> exactly where they were used, with 1s on the diagonal. This is the Doolittle form:
        </p>
        <Tex display tex="A = LU, \qquad L = \begin{bmatrix} 1 & & \\ \ell_{21} & 1 & \\ \ell_{31} & \ell_{32} & 1 \end{bmatrix}" />
      </Section>
      <Section title="LDU: pulling out the pivots">
        <p>
          Divide each row of <Tex tex="U" /> by its pivot, and keep the pivots in a diagonal matrix <Tex tex="D" />. Then <Tex tex="A = LDU" /> with both <Tex tex="L" /> and <Tex tex="U" /> unit triangular. This form is unique when the pivots are nonzero. For a symmetric <Tex tex="A" /> it becomes <Tex tex="A = LDL^{\mathsf T}" />: the upper factor is the transpose of the lower one.
        </p>
        <TryIt to={lab('2,1,1;4,-6,0;-2,7,2', 'ldu')}>Try LDU on Strang’s example</TryIt>
      </Section>
      <Section title="PLU: when a row swap is needed">
        <p>
          If a pivot is 0, its multipliers would mean dividing by zero. Elimination fails, even when <Tex tex="A" /> is invertible. The fix, which the original 2024 version of this project already used, is to swap in a lower row that has a nonzero entry in that column. Recording every swap in a permutation matrix <Tex tex="P" /> gives
        </p>
        <Tex display tex="PA = LU" />
        <p>
          A swap also exchanges the multipliers already stored for those two rows, so that <Tex tex="L" /> stays consistent with the reordered <Tex tex="A" />. A singular matrix still factors: <Tex tex="U" /> ends up with a zero on its diagonal.
        </p>
        <TryIt to={lab('0,2,1;1,1,1;2,1,0', 'lu')}>Try a matrix with a zero pivot</TryIt>
      </Section>
      <Section title="Cost">
        <p>
          Clearing column <Tex tex="k" /> touches an <Tex tex="(n-k)\times(n-k)" /> block, so the total is about <Tex tex="\sum_k 2(n-k)^2 \approx \tfrac{2}{3}n^3" /> flops. Forward and back substitution then cost <Tex tex="n^2" /> each.
        </p>
      </Section>
    </LearnPage>
  );
}

export function CholeskyTopic() {
  return (
    <LearnPage
      title="Cholesky"
      description="For symmetric positive definite matrices: A = LLᵀ, at half the cost of LU and with no pivoting."
      sources={[STRANG, TREFETHEN, GOLUB]}
    >
      <Section title="The factorisation">
        <p>
          A symmetric <Tex tex="A" /> is positive definite when <Tex tex="x^{\mathsf T}Ax > 0" /> for every nonzero <Tex tex="x" />. Equivalently, all its pivots, or all its eigenvalues, are positive. Then <Tex tex="A = LDL^{\mathsf T}" /> with positive <Tex tex="D" />, and splitting <Tex tex="D = \sqrt{D}\sqrt{D}" /> gives
        </p>
        <Tex display tex="A = LL^{\mathsf T}, \qquad \ell_{jj} = \sqrt{a_{jj} - \textstyle\sum_{k<j} \ell_{jk}^2}, \qquad \ell_{ij} = \frac{a_{ij} - \sum_{k<j} \ell_{ik}\ell_{jk}}{\ell_{jj}}" />
        <p>
          The algorithm itself is a test for positive definiteness. If the number under a square root is ever zero or negative, <Tex tex="A" /> is not positive definite, and the Lab stops there and says which column failed.
        </p>
        <p>
          In fraction mode, the Lab keeps square roots exact. Every entry in a column of <Tex tex="L" /> shares one radical, such as <Tex tex="\tfrac{3}{2}\sqrt{2}" />, so <Tex tex="LL^{\mathsf T}" /> multiplies back to <Tex tex="A" /> with no rounding at all.
        </p>
        <TryIt to={lab('4,12,-16;12,37,-43;-16,-43,98', 'cholesky')}>Try a classic SPD example</TryIt>
      </Section>
      <Section title="Why use it">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            About <Tex tex="\tfrac{1}{3}n^3" /> flops, half of LU, because symmetry means only one triangle is computed.
          </li>
          <li>
            Stable without pivoting: every <Tex tex="|\ell_{ij}| \le \sqrt{a_{ii}}" />, so the entries cannot blow up.
          </li>
          <li>Common uses: covariance matrices in statistics, sampling correlated random variables, normal equations for least squares, and Newton steps in optimisation.</li>
        </ul>
      </Section>
    </LearnPage>
  );
}

export function QrTopic() {
  const rows = gramSchmidtTable([4, 6, 8]);
  return (
    <LearnPage
      title="QR and Gram–Schmidt"
      description="Turn the columns of A into orthonormal directions Q, and record how to rebuild A from them in an upper-triangular R."
      sources={[TREFETHEN, GOLUB, STRANG]}
    >
      <Section title="Gram–Schmidt">
        <p>
          Take the columns of <Tex tex="A" /> one at a time. From each column <Tex tex="a_j" />, subtract its components along the directions already found, then scale what is left to length 1:
        </p>
        <Tex display tex="v_j = a_j - \sum_{k<j} (q_k^{\mathsf T} a_j)\, q_k, \qquad q_j = \frac{v_j}{\lVert v_j \rVert}, \qquad r_{kj} = q_k^{\mathsf T}a_j,\; r_{jj} = \lVert v_j \rVert" />
        <p>
          Then <Tex tex="A = QR" />, where <Tex tex="Q" /> has orthonormal columns (<Tex tex="Q^{\mathsf T}Q = I" />) and <Tex tex="R" /> is upper-triangular. For a tall <Tex tex="m \times n" /> matrix this is the thin QR: <Tex tex="Q" /> is <Tex tex="m \times n" />. If some <Tex tex="v_j" /> is zero, column <Tex tex="j" /> depends on the earlier columns and the process stops.
        </p>
        <TryIt to={lab('1,1,0;1,0,1;0,1,1;1,1,1', 'qr')}>Try QR on a 4×3 matrix</TryIt>
      </Section>
      <Section title="Classical against modified Gram–Schmidt">
        <p>
          The classical version measures every projection against the original <Tex tex="a_j" />. The modified version removes each component as soon as it is found and measures the next projection against what is left. In exact arithmetic the two give identical answers. With rounding, the modified version keeps <Tex tex="Q" /> far closer to orthogonal.
        </p>
        <p>Here is the loss of orthogonality on the Hilbert matrix, computed by this site’s own QR in double precision:</p>
        <div className="overflow-x-auto">
          <table className="data-table">
            <caption className="sr-only">Orthogonality loss for Hilbert matrices</caption>
            <thead>
              <tr>
                <th scope="col">n</th>
                <th scope="col" className="text-right">
                  Classical
                </th>
                <th scope="col" className="text-right">
                  Modified
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.n}>
                  <th scope="row">{r.n}</th>
                  <td className="num text-right"><Tex tex={sci(r.classical)} /></td>
                  <td className="num text-right"><Tex tex={sci(r.modified)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted text-xs">
          Values are <Tex tex="\lVert Q^{\mathsf T}Q - I \rVert_F / \lVert I \rVert_F" />. Machine precision is about <Tex tex="1.1\times 10^{-16}" />.
        </p>
        <p>
          At <Tex tex="n = 8" /> the classical <Tex tex="Q" /> is no longer orthogonal in any useful sense. Production libraries go further still and use Householder reflections, which keep <Tex tex="Q" /> orthogonal to machine precision. They cost about <Tex tex="2mn^2 - \tfrac{2}{3}n^3" /> flops.
        </p>
        <TryIt to={`${lab(Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => `1/${i + j + 1}`).join(',')).join(';'), 'qr')}&mode=decimal`}>Try classical Gram–Schmidt on the 8×8 Hilbert matrix</TryIt>
      </Section>
    </LearnPage>
  );
}

export function StabilityTopic() {
  const hil = hilbertTable([4, 6, 8, 10]);
  const pivot = tinyPivotDemo();
  return (
    <LearnPage
      title="Numerical stability"
      description="Exact arithmetic never lies; floating point can. Why pivoting matters, and why some matrices are hard for any method."
      sources={[HIGHAM, TREFETHEN, GOLUB]}
    >
      <Section title="A tiny pivot gives a wrong answer">
        <p>
          Solve <Tex tex="\begin{bmatrix} \varepsilon & 1 \\ 1 & 1 \end{bmatrix} x = \begin{bmatrix} 1 \\ 2 \end{bmatrix}" /> with <Tex tex="\varepsilon = 10^{-20}" />. The true answer is very close to <Tex tex="x = (1, 1)" />. Exactly, it is <Tex tex={`x_1 = ${fracTex(pivot.exact[0])}`} />.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>No swap:</strong> the multiplier is <Tex tex="1/\varepsilon = 10^{20}" />. The subtraction <Tex tex="1 - 10^{20}" /> rounds to <Tex tex="-10^{20}" />, so the information in the original 1 is lost. Double precision gives{' '}
            <Tex tex={`x = (${pivot.withoutSwap[0]}, ${pivot.withoutSwap[1]})`} />, and <Tex tex="x_1" /> is completely wrong.
          </li>
          <li>
            <strong>Swap the rows first:</strong> the multiplier is <Tex tex="\varepsilon" />, and double precision gives <Tex tex={`x = (${pivot.withSwap[0]}, ${pivot.withSwap[1]})`} />, correct to every digit shown.
          </li>
        </ul>
        <p>
          Partial pivoting always uses the largest available entry as the pivot, so every multiplier satisfies <Tex tex="|\ell_{ij}| \le 1" />. That keeps rounding errors from being magnified, and it is what LAPACK and NumPy do by default. In the Lab, choose “Partial pivoting” to see it; “When needed” swaps only for zero (or, in decimal mode, tiny) pivots.
        </p>
      </Section>
      <Section title="Ill-conditioned matrices: the Hilbert matrix">
        <p>
          Some matrices are hard for any method. The Hilbert matrix <Tex tex="h_{ij} = \frac{1}{i+j-1}" /> is the classic example. Its condition number <Tex tex="\kappa(A) = \lVert A \rVert\,\lVert A^{-1} \rVert" /> grows explosively, and a rule of thumb says you lose about <Tex tex="\log_{10}\kappa" /> of the 16 digits that double precision carries.
        </p>
        <p>
          The table below solves <Tex tex="Hx = b" /> where <Tex tex="b = H\cdot\mathbf 1" />, so the true answer is all ones. It uses LU with partial pivoting in double precision, and again in exact fractions.
        </p>
        <div className="overflow-x-auto">
          <table className="data-table">
            <caption className="sr-only">Hilbert matrix accuracy</caption>
            <thead>
              <tr>
                <th scope="col">n</th>
                <th scope="col" className="text-right">
                  Condition number κ∞
                </th>
                <th scope="col" className="text-right">
                  Largest error, decimals
                </th>
                <th scope="col" className="text-right">
                  Largest error, fractions
                </th>
              </tr>
            </thead>
            <tbody>
              {hil.map((r) => (
                <tr key={r.n}>
                  <th scope="row">{r.n}</th>
                  <td className="num text-right"><Tex tex={sci(r.condition)} /></td>
                  <td className="num text-right">{r.decimalError === null ? 'treated as singular' : <Tex tex={sci(r.decimalError)} />}</td>
                  <td className="num text-right">{r.exactError}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          This is not a bug in LU. The algorithm is backward stable: it solves a problem very close to the one you gave it. When <Tex tex="\kappa" /> is huge, though, nearby problems have very different answers. Exact fractions avoid rounding altogether, which is why the Lab uses them by default for learning. Real data with measurement noise has no exact version, so there the condition number is a property of the problem itself.
        </p>
        <TryIt to={`${lab(Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => `1/${i + j + 1}`).join(',')).join(';'), 'inverse')}`}>Invert the 8×8 Hilbert matrix exactly</TryIt>
      </Section>
      <Section title="What the verification residual means">
        <p>
          In decimal mode, the Lab multiplies the factors back together and reports <Tex tex="\lVert A - \hat L \hat U \rVert / \lVert A \rVert" />. A stable factorisation keeps this near machine precision, about <Tex tex="10^{-16}" />, even for the Hilbert matrix. A small residual says the factors are right for <Tex tex="A" />. It does not promise that the solution <Tex tex="x" /> is accurate when <Tex tex="A" /> is ill-conditioned.
        </p>
      </Section>
    </LearnPage>
  );
}

function sci(x: number) {
  const [m, e] = x.toExponential(1).split('e');
  return `${m}\\times 10^{${Number(e)}}`;
}

function fracTex(s: string) {
  const [n, d] = s.split('/');
  return d ? `\\frac{${n}}{${d}}` : n;
}
