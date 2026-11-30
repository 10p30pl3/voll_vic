// Monta a pasta public/ servida pela Vercel.
// As páginas de teste (demo/) são internas: só entram fora de produção
// (preview/dev) ou quando INCLUDE_TEST_PAGES=1 estiver definido.
import fs from 'node:fs';

const isProduction = process.env.VERCEL_ENV === 'production';
const includeTestPages = process.env.INCLUDE_TEST_PAGES === '1' || !isProduction;

fs.rmSync('public', { recursive: true, force: true });
fs.mkdirSync('public/widget', { recursive: true });
fs.copyFileSync('dist/widget/voll-voice-widget.js', 'public/widget/voll-voice-widget.js');
if (fs.existsSync('dist/widget/voll-voice-widget.js.map')) {
  fs.copyFileSync('dist/widget/voll-voice-widget.js.map', 'public/widget/voll-voice-widget.js.map');
}

if (includeTestPages) {
  fs.copyFileSync('demo/index.html', 'public/index.html');
  fs.copyFileSync('demo/test-embed.html', 'public/test-embed.html');
  console.log('[build-vercel] Páginas de teste incluídas.');
} else {
  console.log('[build-vercel] Produção: páginas de teste omitidas (defina INCLUDE_TEST_PAGES=1 para incluir).');
}
