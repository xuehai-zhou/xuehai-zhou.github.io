// GitHub Pages entry point. Publish only the public portfolio and previously linked papers.
import { mkdirSync, copyFileSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const dist = 'dist-web';
const cv = 'Xuehai-Zhou-CV.pdf';
const origin = 'https://xuehai-zhou.github.io/';
const files = [
  'index.html',
  'mark.svg',
  'style.css',
  'root-viewer.js',
  'site.js',
  cv,
  ...['inter', 'manrope', 'mono'].flatMap((font) => [
    'fonts/' + font + '.woff2',
    'fonts/' + font + '-LICENSE.txt',
  ]),
  ...['rootweave.webp', 'soybean.webp', 'ct.jpg', 'specimen.bin', 'preview.jpg'].map(
    (name) => 'media/' + name,
  ),
  ...['tracing', 'multimap', 'roots-in-ct', 'scanner', 'slices'].flatMap((name) => [
    'media/' + name + '.jpg',
    'media/' + name + '.mp4',
  ]),
];
const redirects = {
  projects: '#research',
  'projects/ct': '#ct',
  'projects/root_segment': '#rootweave',
  'projects/fruit_counting': '#multimap',
  publications: '?show=all#publications',
  'publications/conference': '?show=Conference#publications',
  'publications/journal': '?show=Journal#publications',
  news: '#publications',
  'news/announcement_1': '?show=Conference#publications',
  'news/announcement_2': '?show=Journal#publications',
  'news/announcement_3': '?show=Journal#publications',
  'news/announcement_4': '#about',
  'news/announcement_5': '?show=Journal#publications',
  cv: cv,
};
function output(file) {
  const path = join(dist, file);
  mkdirSync(dirname(path), { recursive: true });
  return path;
}
for (const file of files) copyFileSync(join('portfolio', file), output(file));
copyFileSync(join('portfolio', cv), output('assets/pdf/cv.pdf'));
const index = readFileSync(join(dist, 'index.html'), 'utf8');
for (const [, file] of index.matchAll(/href="(assets\/pdf\/[a-z_]+\.pdf)"/g)) {
  copyFileSync(file, output(file));
}
for (const [route, slug] of Object.entries(redirects)) {
  const target = '/' + slug;
  writeFileSync(
    output(route + '/index.html'),
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Xuehai Zhou</title>' +
      '<link rel="canonical" href="' +
      origin +
      slug +
      '"><meta http-equiv="refresh" content="0;url=' +
      target +
      '">' +
      '<a href="' +
      target +
      '">Continue to Xuehai Zhou’s website</a></html>',
  );
}
writeFileSync(
  output('404.html'),
  `<!doctype html><html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found | Xuehai Zhou</title><link rel="stylesheet" href="/style.css">
  </head><body><main class="wrap intro">
  <a class="brand" href="/"><img src="/mark.svg" alt="Xuehai Zhou"></a>
  <p class="eyebrow">404</p><h2>Page not found</h2>
  <p class="socials"><a class="cv" href="/">Home</a><a href="/#research">Research</a>
  <a href="/?show=all#publications">Publications</a></p></main></body></html>`,
);
writeFileSync(output('robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + 'sitemap.xml\n');
writeFileSync(
  output('sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    origin +
    '</loc></url></urlset>\n',
);
writeFileSync(output('.nojekyll'), '');
for (const [, link] of index.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|mailto:|#)/.test(link)) continue;
  if (!existsSync(join(dist, link))) throw Error('Missing portfolio asset: ' + link);
}
if (existsSync(join(dist, 'people')) || /href="[^"]*\/people\//i.test(index))
  throw Error('Check output directory for old pages.');
console.log('Built ' + dist + ' with ' + readdirSync(join(dist, 'media')).length + ' media assets.');
