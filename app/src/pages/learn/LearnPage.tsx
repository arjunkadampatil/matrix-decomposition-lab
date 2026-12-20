import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { PageHeader } from '../../components/ui';
import { useTitle } from '../../lib/useTitle';

const TOPICS = [
  { to: '/learn', label: 'Overview', end: true },
  { to: '/learn/lu', label: 'LU, LDU and PLU' },
  { to: '/learn/cholesky', label: 'Cholesky' },
  { to: '/learn/qr', label: 'QR and Gram–Schmidt' },
  { to: '/learn/stability', label: 'Numerical stability' },
];

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card min-w-0">
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      <div className="prose-sm mt-2 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{children}</div>
    </section>
  );
}

export function TryIt({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="btn btn-ghost whitespace-normal">
      {children}
    </Link>
  );
}

export default function LearnPage({ title, description, children, sources }: { title: string; description: string; children: ReactNode; sources?: string[] }) {
  useTitle(title);
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Learn topics" className="lg:sticky lg:top-28">
          <ul className="flex flex-wrap gap-1 lg:flex-col">
            {TOPICS.map((t) => (
              <li key={t.to} className="shrink-0">
                <NavLink
                  to={t.to}
                  end={t.end}
                  className={({ isActive }) =>
                    `block rounded-card px-3 py-2 text-sm font-medium ${isActive ? 'bg-primary-soft text-primary dark:bg-indigo-500/15 dark:text-indigo-300' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`
                  }
                >
                  {t.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {children}
          {sources && (
            <section className="card min-w-0">
              <h2 className="text-base font-bold tracking-tight">Further reading</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {sources.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
