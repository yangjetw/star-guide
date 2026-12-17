import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const scannableExtensions = /\.(?:css|html|json|md|mjs|ya?ml)$/i;

async function sourceFiles(directory = root) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (['.git', '.superpowers', 'assets', 'node_modules'].includes(entry.name)) continue;
    const url = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, directory);
    if (entry.isDirectory()) files.push(...await sourceFiles(url));
    else if (scannableExtensions.test(entry.name) && entry.name !== 'site-deployment.test.mjs') files.push(url);
  }
  return files;
}

test('stages every public HTML route in the GitHub Pages artifact', async () => {
  const workflow = await readFile(new URL('.github/workflows/pages.yml', root), 'utf8');
  const stagingStep = workflow.match(/- name: Build a clean Pages artifact[\s\S]*?(?=\n\s+- name:)/)?.[0] ?? '';
  for (const page of ['index.html', 'gift.html', 'apply.html', 'payment.html', 'navigator.html', 'refund.html']) {
    assert.match(stagingStep, new RegExp(`\\b${page.replace('.', '\\.')}\\b`), `${page} must be staged`);
  }
});

test('publishes robots.txt and a sitemap that omits the payment page', async () => {
  const workflow = await readFile(new URL('.github/workflows/pages.yml', root), 'utf8');
  const stagingStep = workflow.match(/- name: Build a clean Pages artifact[\s\S]*?(?=\n\s+- name:)/)?.[0] ?? '';
  assert.match(stagingStep, /\brobots\.txt\b/);
  assert.match(stagingStep, /\bsitemap\.xml\b/);

  const robots = await readFile(new URL('robots.txt', root), 'utf8');
  assert.match(robots, /^User-agent:\s*\*/m);
  assert.match(robots, /^Allow:\s*\/\s*$/m);
  assert.match(robots, /^Disallow:\s*\/star-guide\/payment\.html\s*$/m);
  assert.match(robots, /^Sitemap:\s*https:\/\/yangjetw\.github\.io\/star-guide\/sitemap\.xml\s*$/m);

  const sitemap = await readFile(new URL('sitemap.xml', root), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locations, [
    'https://yangjetw.github.io/star-guide/',
    'https://yangjetw.github.io/star-guide/gift.html',
    'https://yangjetw.github.io/star-guide/apply.html',
    'https://yangjetw.github.io/star-guide/navigator.html',
    'https://yangjetw.github.io/star-guide/refund.html',
  ]);
  assert.equal(sitemap.includes('payment.html'), false);
});

test('documents the public/private fulfilment boundary', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8');
  assert.ok(readme.includes('公開網站不揭露兌換碼格式、發行分類或贈送用的私人入口'));
});

test('keeps Google Form URLs and opaque form IDs out of tracked source material except the public application form', async () => {
  const googleFormUrl = new RegExp(['docs\\.google\\.com', 'forms'].join('[^\\s]*'), 'i');
  const opaqueGoogleFormId = new RegExp(['1FAIpQL', '[A-Za-z0-9_-]{20,}'].join(''), 'i');
  const applicationFormId = ['1FAIpQLSffJqnxsiOWn9CbexbKq', 'FDhvoQSYX2IvbZeFqFb0psHxdjetw'].join('');
  for (const file of await sourceFiles()) {
    const content = await readFile(file, 'utf8');
    const isApplyPage = file.pathname.endsWith('/apply.html');
    if (isApplyPage) {
      assert.equal(content.split(applicationFormId).length - 1, 1, 'apply.html links the public application form exactly once');
      const rest = content.replace(new RegExp(`https://docs\\.google\\.com/forms/d/e/${applicationFormId}/viewform`, 'g'), '');
      assert.doesNotMatch(rest, googleFormUrl, `${file.pathname} contains another Google Form URL`);
      assert.doesNotMatch(rest, opaqueGoogleFormId, `${file.pathname} contains another opaque Google Form ID`);
      continue;
    }
    assert.doesNotMatch(content, googleFormUrl, `${file.pathname} contains a Google Form URL`);
    assert.doesNotMatch(content, opaqueGoogleFormId, `${file.pathname} contains an opaque Google Form ID`);
  }
});
