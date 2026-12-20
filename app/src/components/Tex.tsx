import katex from 'katex';
import { Fragment, useMemo } from 'react';

const OPTIONS = {
  throwOnError: false,
  strict: 'ignore' as const,
  trust: (ctx: { command: string }) => ctx.command === '\\htmlClass',
};

/** KaTeX as HTML; display maths scrolls sideways on its own when a matrix is wider than the screen. */
export function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(tex, { ...OPTIONS, displayMode: display }), [tex, display]);
  if (display) return <div className="math-scroll" dangerouslySetInnerHTML={{ __html: html }} />;
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Plain text with inline maths between $…$. */
export function Rich({ text }: { text: string }) {
  const parts = text.split('$');
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <Tex key={i} tex={p} /> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}
