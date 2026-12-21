import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('defines the redesigned palette and typography', async () => {
  const css = await read('styles.css');
  for (const token of [
    '--color-night: #0d142c',
    '--color-night-soft: #1b2850',
    '--color-ivory: #fbf5ec',
    '--color-paper: #fffaf4',
    '--color-ink: #1b2038',
    '--color-coral: #c4472e',
    '--color-jade: #226944',
    '--color-gold: #e7bf77',
  ]) assert.ok(css.toLowerCase().includes(token), `${token} should be defined`);
  assert.match(css, /--font-display:[^;]*Noto Serif TC[^;]*serif/i);
  assert.match(css, /--font-body:[^;]*Noto Sans TC[^;]*sans-serif/i);
  assert.doesNotMatch(css, /@import\s+url|fonts\.googleapis\.com/i);
  assert.doesNotMatch(css, /\.preview-note\b/);
});

test('keeps the redesigned layout hooks', async () => {
  const [html, css] = await Promise.all([read('index.html'), read('styles.css')]);
  assert.match(html, /class="hero-cosmos"/);
  assert.match(html, /class="guide-preview"/);
  assert.match(html, /class="pricing-grid"/);
  assert.match(css, /\.hero-cosmos\s*\{/);
  assert.match(css, /\.guide-preview\s*\{/);
  assert.doesNotMatch(css, /\.sample-/);
  assert.match(css, /\.pricing-grid\s*\{/);
  assert.match(css, /\.btn-primary\s*\{/);
  assert.match(css, /body\s*\{[^}]*overflow-x:\s*(?:clip|hidden)/is);
});

test('supports a phone layout and a desktop navigation', async () => {
  const css = await read('styles.css');
  assert.match(css, /@media\s*\(min-width:\s*768px\)/i);
  assert.match(css, /\.subnav-bar\s*\{/);
  assert.match(css, /\.sticky-cta\s*\{[^}]*position:\s*fixed/is);
  assert.match(css, /@media\s*\(min-width:\s*768px\)[\s\S]*?\.sticky-cta\s*\{[^}]*display:\s*none/is);
});

test('provides visible focus and reduced-motion fallbacks', async () => {
  const css = await read('styles.css');
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--color-gold\)/is);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/i);
  assert.match(css, /scroll-behavior:\s*auto/i);
  assert.match(css, /(?:animation|transition)-duration:\s*0\.01ms/i);
});
