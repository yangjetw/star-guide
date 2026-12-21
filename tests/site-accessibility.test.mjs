import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const pages = ['index.html', 'gift.html', 'navigator.html', 'refund.html', 'apply.html', 'payment.html'];

const readPage = (name) => readFile(new URL(name, root), 'utf8');
const externalAnchors = (html) => (html.match(/<a\b[^>]*>/gi) ?? [])
  .filter((anchor) => /href=["'](?:https?:)?\/\//i.test(anchor));

test('preserves semantic landmarks and the skip link', async () => {
  const html = await readPage('index.html');
  const css = await readPage('styles.css');
  assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
  assert.match(html, /<main\b[^>]*id=["']main-content["']/i);
  assert.match(html, /<a[^>]+class=["'][^"']*skip-link[^"']*["'][^>]*href=["']#main-content["']/i);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*3px/i);
  assert.match(css, /\.skip-link:focus\s*\{[^}]*top:\s*0/i);
});

test('marks the current route in shared navigation', async () => {
  for (const page of ['index.html', 'gift.html', 'navigator.html', 'refund.html', 'apply.html']) {
    const html = await readPage(page);
    const nav = html.match(/<nav\b[^>]*class=["'][^"']*site-nav[^"']*["'][\s\S]*?<\/nav>/i)?.[0] ?? '';
    const currentAnchors = nav.match(/<a\b[^>]*\baria-current=["']page["'][^>]*>/gi) ?? [];
    assert.equal(currentAnchors.length, 1, `${page} needs one current-page marker in its navigation`);
    assert.equal(
      currentAnchors[0].match(/\bhref=["']([^"']+)["']/i)?.[1],
      page,
      `${page} must mark its own route as current`,
    );
  }
});

test('respects reduced motion', async () => {
  const css = await readPage('styles.css');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/i);
  assert.match(css, /scroll-behavior:\s*auto/i);
  assert.match(css, /(?:animation|transition)-duration:\s*0\.01ms/i);
});

test('keeps each public page keyboard-accessible and secures every external link', async () => {
  for (const page of pages) {
    const html = await readPage(page);
    assert.equal((html.match(/<h1\b/gi) ?? []).length, 1, `${page} needs one h1`);
    assert.match(html, /<main\b[^>]*id=["']main-content["']/i);
    assert.match(html, /<a[^>]+class=["'][^"']*skip-link[^"']*["'][^>]*href=["']#main-content["']/i);
    for (const anchor of externalAnchors(html)) {
      assert.doesNotMatch(anchor, /href=["']http:\/\//i);
      assert.doesNotMatch(anchor, /href=["']\/\//i);
      assert.match(anchor, /target=["']_blank["']/i);
      assert.match(anchor, /rel=["'][^"']*noopener/i);
    }
    for (const image of html.match(/<img\b[^>]*>/gi) ?? []) {
      if (/\bclass=["'][^"']*brand-mark/.test(image)) assert.match(image, /\balt=["']["']/i);
      else assert.match(image, /\balt=["'][^"']+["']/i, `${page} content images need descriptive alt text`);
    }
  }
});

test('keeps brand assets and the redesigned theme color', async () => {
  const html = await readPage('index.html');
  assert.match(html, /<meta\s+name=["']theme-color["']\s+content=["']#0d142c["']/i);
  assert.match(html, /<link\s+rel=["']icon["']\s+href=["']assets\/favicon\.svg["']/i);
  for (const asset of ['assets/brand-mark.svg', 'assets/favicon.svg']) {
    assert.ok(existsSync(new URL(asset, root)));
    const svg = await readFile(new URL(asset, root), 'utf8');
    assert.match(svg, /<svg\b[^>]*viewBox=["']0 0 64 64["']/i);
    assert.match(svg, /#1b1d3e/i);
    assert.match(svg, /#efcb7d/i);
  }
});
