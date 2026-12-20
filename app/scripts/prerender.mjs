// Writes each route's static HTML into dist/<route>/index.html (run after the client and SSR builds).
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROUTES = {
  '/': null,
  '/learn': 'Learn: matrix decompositions',
  '/learn/lu': 'LU, LDU and PLU',
  '/learn/cholesky': 'Cholesky',
  '/learn/qr': 'QR and Gram–Schmidt',
  '/learn/stability': 'Numerical stability',
  '/about': 'About',
};

const { render } = await import(pathToFileURL('dist-ssr/entry-server.js').href);
const template = readFileSync('dist/index.html', 'utf8');
const fontFiles = readdirSync('dist/assets').filter((f) => /^KaTeX_.*\.woff2$/.test(f));

// KaTeX fonts a page's maths needs, found from KaTeX's class names, so they load alongside the CSS instead of after layout.
const KATEX_FONTS = [
  ['Main-Regular', /class="katex"/],
  ['Math-Italic', /class="mord mathnormal/],
  ['Main-Bold', /mathbf|textbf|enclosing hl/],
  ['SansSerif-Regular', /mathsf|textsf/],
  ['Size1-Regular', /delimsizing size1|small-op/],
  ['Size2-Regular', /delimsizing size2|large-op/],
  ['Size3-Regular', /delimsizing size3/],
  ['Size4-Regular', /delimsizing size4/],
];
function fontPreloads(body) {
  return KATEX_FONTS.filter(([, re]) => re.test(body))
    .map(([name]) => fontFiles.find((f) => f.startsWith(`KaTeX_${name}-`)))
    .filter(Boolean)
    .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`)
    .join('');
}
for (const [path, title] of Object.entries(ROUTES)) {
  const body = render(path);
  let html = template.replace('<div id="root"></div>', `<div id="root" data-path="${path}">${body}</div>`).replace('</head>', `${fontPreloads(body)}</head>`);
  if (title) html = html.replace(/<title>.*?<\/title>/, `<title>${title} · Matrix Decomposition Lab</title>`);
  const dir = path === '/' ? 'dist' : `dist${path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, html);
}
rmSync('dist-ssr', { recursive: true, force: true });
console.log(`prerendered ${Object.keys(ROUTES).length} routes`);
