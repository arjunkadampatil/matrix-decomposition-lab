import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import App from '../App';

function Where() {
  const { pathname, search } = useLocation();
  return <div data-testid="url">{pathname + search}</div>;
}

/** Renders the app at a path and waits for its lazily loaded page. */
async function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Where />
    </MemoryRouter>,
  );
  return screen.findByRole('heading', { level: 1 });
}

const verification = () => within(screen.getByRole('region', { name: 'Verification' }));

describe('Lab', () => {
  it('factors the default matrix as LDU and verifies it exactly', async () => {
    await open('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Factor a matrix, step by step' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'LDU' })).toBeChecked();
    expect(verification().getByText('holds exactly')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/A = LDU/);
  });

  it('reads the matrix and operation from the URL and swaps rows for a zero pivot', async () => {
    await open('/?m=0,2,1;1,1,1;2,1,0&op=lu');
    expect(screen.getByRole('textbox', { name: 'Row 1, column 1' })).toHaveValue('0');
    expect(screen.getByRole('status')).toHaveTextContent('PA = LU with 1 row swap');
    expect(screen.getAllByText('Row swap').length).toBeGreaterThan(0);
    expect(verification().getByText('holds exactly')).toBeInTheDocument();
  });

  it('keeps edits in the URL and flags entries that are not numbers', async () => {
    const user = userEvent.setup();
    await open('/');
    const cell = screen.getByRole('textbox', { name: 'Row 1, column 1' });
    await user.clear(cell);
    await user.type(cell, '3/2');
    expect(screen.getByTestId('url')).toHaveTextContent('m=3%2F2%2C1%2C1');
    await user.clear(cell);
    await user.type(cell, 'abc');
    expect(screen.getByRole('alert')).toHaveTextContent('One entry is not a number');
    expect(cell).toHaveAttribute('aria-invalid', 'true');
  });

  it('pastes a matrix from text and runs Cholesky', async () => {
    const user = userEvent.setup();
    await open('/');
    await user.click(screen.getByRole('button', { name: 'Paste text or CSV' }));
    await user.type(screen.getByRole('textbox', { name: /One row per line/ }), '4, 2{enter}2, 3');
    await user.click(screen.getByRole('button', { name: 'Use this matrix' }));
    await user.click(screen.getByRole('radio', { name: 'Cholesky' }));
    expect(screen.getByRole('textbox', { name: 'Row 2, column 2' })).toHaveValue('3');
    expect(verification().getByText('holds exactly')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('op=cholesky');
  });

  it('only offers QR and rank for a rectangular matrix', async () => {
    await open('/?m=1,1,0;1,0,1;0,1,1;1,1,1&op=qr');
    expect(screen.getByRole('radio', { name: 'LDU' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'QR' })).toBeChecked();
    expect(verification().getAllByText('holds exactly')).toHaveLength(2);
  });

  it('shows the residual in decimal mode', async () => {
    await open('/?m=4,12,-16;12,37,-43;-16,-43,98&op=cholesky&mode=decimal');
    expect(verification().getByText('holds to rounding error')).toBeInTheDocument();
    expect(verification().getByText(/Relative residual/)).toBeInTheDocument();
  });

  it('explains why Cholesky fails for a matrix that is not positive definite', async () => {
    await open('/?m=1,2;2,1&op=cholesky');
    expect(screen.getByRole('status')).toHaveTextContent(/not positive definite/i);
  });
});

describe('Learn and other pages', () => {
  it.each([
    ['/learn', 'Learn: matrix decompositions'],
    ['/learn/lu', 'LU, LDU and PLU'],
    ['/learn/cholesky', 'Cholesky'],
    ['/learn/qr', 'QR and Gram–Schmidt'],
    ['/learn/stability', 'Numerical stability'],
    ['/about', 'About'],
    ['/nowhere', 'Page not found'],
  ])('%s renders', async (path, heading) => {
    expect(await open(path)).toHaveAccessibleName(heading);
  });

  it('credits the original team on the About page', async () => {
    await open('/about');
    for (const name of ['Sauhard Rai', 'Rohit Malviya', 'Rakshita K Biradar']) expect(screen.getByText(new RegExp(name))).toBeInTheDocument();
  });
});
