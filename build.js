// Build: Tailwind CSS (compiled, inlined) + esbuild (JSX -> JS) -> dist/index.html (PWA) and dist/artifact.html (single-file page)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const esbuild = require('esbuild');

const REACT = 'https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js';
const REACT_DOM = 'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js';
const FONTS = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=Hind:wght@400;500;600;700&family=Noto+Sans+Telugu:wght@400;600;700&display=swap';

execSync('npx tailwindcss -c tailwind.config.js -i src/styles.css -o dist/styles.css --minify', { stdio: 'inherit' });
const css = fs.readFileSync('dist/styles.css', 'utf8');

const app = esbuild.buildSync({
  entryPoints: ['src/app.jsx'], bundle: false, write: false, minify: true, jsx: 'transform', target: 'es2019', loader: { '.jsx': 'jsx' }
}).outputFiles[0].text;
const engine = esbuild.buildSync({ entryPoints: ['src/engine.js'], write: false, minify: true, target: 'es2019' }).outputFiles[0].text;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');

function page({ pwa }) {
  const head = `<title>Vyapaar Saathi</title>
<meta name="theme-color" content="#0f3d2e">
${pwa ? '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon.svg" type="image/svg+xml">' : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<style>${css}</style>`;
  const body = `<div id="root"></div>
<script src="${REACT}"></script>
<script src="${REACT_DOM}"></script>
<script>window.__PWA__=${pwa ? 'true' : 'false'};</script>
<script>${safe(engine)}</script>
<script>${safe(app)}</script>`;
  if (pwa) return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
  return `${head}\n${body}\n`;
}

fs.writeFileSync('dist/index.html', page({ pwa: true }));
fs.writeFileSync('dist/artifact.html', page({ pwa: false }));
for (const f of fs.readdirSync('public')) fs.copyFileSync(path.join('public', f), path.join('dist', f));
console.log('built', fs.statSync('dist/index.html').size, 'bytes');
