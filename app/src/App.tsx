import { lazy, Suspense, type ComponentType } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/Layout';

export type Pages = Record<'Lab' | 'Overview' | 'LuTopic' | 'CholeskyTopic' | 'QrTopic' | 'StabilityTopic' | 'About' | 'NotFound', ComponentType>;

const topics = () => import('./pages/learn/topics');
const pages: Pages = {
  Lab: lazy(() => import('./pages/Lab')),
  Overview: lazy(() => topics().then((m) => ({ default: m.Overview }))),
  LuTopic: lazy(() => topics().then((m) => ({ default: m.LuTopic }))),
  CholeskyTopic: lazy(() => topics().then((m) => ({ default: m.CholeskyTopic }))),
  QrTopic: lazy(() => topics().then((m) => ({ default: m.QrTopic }))),
  StabilityTopic: lazy(() => topics().then((m) => ({ default: m.StabilityTopic }))),
  About: lazy(() => import('./pages/About')),
  NotFound: lazy(() => import('./pages/NotFound')),
};

/** The route tree, shared by the browser (lazy pages) and the build-time prerender (eager pages) so hydration matches. */
export function Shell({ pages: P }: { pages: Pages }) {
  return (
    <Layout>
      <Suspense fallback={<p className="muted text-sm">Loading…</p>}>
        <Routes>
          <Route path="/" element={<P.Lab />} />
          <Route path="/learn" element={<P.Overview />} />
          <Route path="/learn/lu" element={<P.LuTopic />} />
          <Route path="/learn/cholesky" element={<P.CholeskyTopic />} />
          <Route path="/learn/qr" element={<P.QrTopic />} />
          <Route path="/learn/stability" element={<P.StabilityTopic />} />
          <Route path="/about" element={<P.About />} />
          <Route path="*" element={<P.NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return <Shell pages={pages} />;
}
