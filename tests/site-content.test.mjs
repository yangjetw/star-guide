import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const pages = ['index.html', 'gift.html', 'apply.html', 'payment.html', 'navigator.html', 'refund.html'];
const qrHash = 'fc4ab5366debf17e4a2177ec051227f2ccf10035a706175850cc3575f57768a9';

async function publishedTextFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryUrl = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) files.push(...await publishedTextFiles(entryUrl));
    else {
      const contents = await readFile(entryUrl);
      if (!contents.includes(0)) files.push([entryUrl, contents.toString('utf8')]);
    }
  }
  return files;
}

test('defines the zero-install static site package contract', async () => {
  assert.ok(existsSync(new URL('package.json', root)));
  assert.deepEqual(JSON.parse(await read('package.json')), { name: 'parent-star-guide', version: '1.0.0', private: true, scripts: { test: 'node --test' } });
});

test('ships local imagery and an unchanged payment QR', async () => {
  const html = await read('index.html');
  for (const filename of [
    'hero-parent-child.webp',
    'guide-parent-child.webp',
    'closing-cosmos-family.webp',
  ]) {
    const assetStat = await stat(new URL(`assets/images/${filename}`, root));
    assert.ok(assetStat.size > 5_000, `${filename} should be a real local image`);
  }
  assert.equal(existsSync(new URL('assets/images/samples', root)), false);
  assert.match(html, /src="assets\/images\/hero-parent-child\.webp"/);
  assert.match(html, /src="assets\/images\/guide-parent-child\.webp"/);
  assert.match(html, /src="assets\/images\/closing-cosmos-family\.webp"[^>]*loading="eager"/);
  assert.match(await read('styles.css'), /gift-banner[\s\S]*closing-cosmos-family\.webp/);
  assert.doesNotMatch(html, /required-data-family\.webp/);
  assert.doesNotMatch(await read('apply.html'), /required-data-family\.webp/);
  assert.doesNotMatch(html, /左右滑動看 3 頁示範內頁|個人分析解讀|實用情境範例|關係節奏圖像/);
  const qr = await readFile(new URL('assets/images/jkos-twqr.png', root));
  assert.equal(createHash('sha256').update(qr).digest('hex'), qrHash);
  assert.match(await read('payment.html'), /src="assets\/images\/jkos-twqr\.png"/);
  assert.doesNotMatch(html, /(?:imgproxy\.)?gamma\.app/i);
});

test('reserves image space on every public page', async () => {
  for (const page of pages) {
    const html = await read(page);
    for (const image of html.match(/<img\b[^>]*>/gi) ?? []) {
      assert.match(image, /\bwidth="\d+"/i, `${page} image needs width`);
      assert.match(image, /\bheight="\d+"/i, `${page} image needs height`);
    }
  }
});

test('includes the GitHub Pages publishing package', async () => {
  assert.ok(existsSync(new URL('.nojekyll', root)));
  assert.equal(await read('.nojekyll'), '');
  const readme = await read('README.md');
  for (const text of ['node --test', 'http.server 4173', 'GitHub Pages', 'GitHub Actions']) assert.ok(readme.includes(text));
});

test('uses GitHub Actions to deploy a clean Pages artifact', async () => {
  const workflow = await read('.github/workflows/pages.yml');
  for (const text of ['contents: read', 'pages: write', 'id-token: write', 'index.html', 'styles.css', '.nojekyll', 'assets/', 'actions/upload-pages-artifact@', 'actions/deploy-pages@']) assert.ok(workflow.includes(text));
  assert.match(workflow, /path:\s*\$\{\{\s*runner\.temp\s*\}\}\/pages-staging/);
  assert.doesNotMatch(workflow, /path:\s*\.\s*$/m);
});

test('does not publish the private redemption form identifier in deployed artifacts', async () => {
  const privatePrefix = ['1FAIp', 'QLSev'].join('');
  const files = [
    [new URL('index.html', root), await read('index.html')],
    [new URL('styles.css', root), await read('styles.css')],
    [new URL('.nojekyll', root), await read('.nojekyll')],
    ...await publishedTextFiles(new URL('assets/', root)),
  ];
  for (const [file, contents] of files) assert.ok(!contents.includes(privatePrefix), `${file.pathname} exposes a private form identifier`);
});

test('defines the Traditional Chinese HTML page contract', async () => {
  const [html, css] = await Promise.all([read('index.html'), read('styles.css')]);
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html\s+lang=["']zh-Hant["']>/i);
  assert.match(html, /<meta\s+charset=["']UTF-8["']\s*\/?>/i);
  assert.match(html, /<meta\s+name=["']viewport["']\s+content=["']width=device-width, initial-scale=1["']\s*\/?>/i);
  assert.match(html, /<link\s+rel=["']stylesheet["']\s+href=["']styles\.css\?v=20261120-1["']\s*\/?>/i);
  assert.match(html, /<title>赫爾墨斯的小宇宙｜親子成長指南<\/title>/i);
  assert.match(html, /<meta\s+property=["']og:image["']\s+content=["']https:\/\/yangjetw\.github\.io\/star-guide\/assets\/images\/hero-parent-child\.webp["']/i);
  assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
  assert.ok(css.trim());
  assert.doesNotMatch(css, /preview-note/);
});

test('loads the warm stylesheet cache key on every public page', async () => {
  for (const page of pages) {
    const html = await read(page);
    assert.match(html, /<link\s+rel=["']stylesheet["']\s+href=["']styles\.css\?v=20261120-1["']\s*\/?>/i, `${page} should load the warm stylesheet cache key`);
    assert.doesNotMatch(html, /preview-note|本機改版預覽版/);
    assert.doesNotMatch(html, /<script\b/i, `${page} must not include a script`);
  }
});

test('keeps the redesigned homepage story in reading order', async () => {
  const html = await read('index.html');
  const markers = ['讀懂孩子', '為什麼那樣反應', '你會拿到什麼', '指南提綱', '氣質與天賦解碼', '成長挑戰與引導', '具體生活場景應用', '親子關係與自我成長', '怎麼拿到', '要準備什麼', '方案價格', '安心購買'];
  assert.match(html, /<h1 id="hero-title"><span>讀懂孩子<\/span><span>為什麼那樣反應<\/span><\/h1>/);
  let cursor = -1;
  for (const marker of markers) {
    const next = html.indexOf(marker, cursor + 1);
    assert.ok(next > cursor, `${marker} should appear in source order`);
    cursor = next;
  }
  for (const phrase of [
    '《親子成長指南》',
    '為 3–12 歲孩子量身寫的客製 PDF：他的氣質與天賦、情緒容易卡住的地方，還有你們親子相處的具體做法。',
    '孩子的氣質、節奏和互動偏好，幫你看見他的內在世界。',
    '孩子情緒容易卡在哪裡，你可以怎麼回應。',
    '常見教養場景的具體溝通建議和做法示範。',
    '你和孩子之間的互動模式，幫你找到適合你們的相處方式。',
    '孩子出生時間（誤差不超過 30 分鐘）',
    '出生城市',
    '孩子暱稱（不用真名）',
    '一位家長的出生資料',
    'NT$3,980',
    'NT$7,600',
    'NT$17,900',
    '資料到齊後約 14 天內',
    '用 email 和私人連結寄給你',
    '客製 PDF',
    '聯絡資料交付後 90 天刪除',
    '無法完成製作，全額退款',
    '為自己的孩子申請',
    '看看送禮方案',
  ]) assert.ok(html.includes(phrase), `${phrase} must be retained`);
  assert.match(html, /href="gift\.html"/);
  assert.match(html, /href="navigator\.html"/);
  assert.doesNotMatch(html, /href="https:\/\/docs[.]google[.]com\/forms/i);
  assert.doesNotMatch(html, /最多家長選擇|超過 8,000 字|省 NT\$/);
  assert.doesNotMatch(html, /<table\b/i);
});

test('uses the same navigation and footer on every public page', async () => {
  const publicPages = await Promise.all(pages.map(read));
  const extract = (html, tag) => html
    .match(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, 'i'))?.[0]
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedNav = (html) => extract(html, 'nav').replace(/\s+aria-current=["']page["']/gi, '');
  assert.equal(new Set(publicPages.map(normalizedNav)).size, 1);
  assert.equal(new Set(publicPages.map((html) => extract(html, 'footer'))).size, 1);
});

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shareImage = 'https://yangjetw.github.io/star-guide/assets/images/hero-parent-child.webp';
const pageMeta = {
  'index.html': {
    canonical: 'https://yangjetw.github.io/star-guide/',
    title: '赫爾墨斯的小宇宙｜親子成長指南',
    description: '給 3–12 歲孩子家長的客製 PDF 親子指南。',
  },
  'gift.html': {
    canonical: 'https://yangjetw.github.io/star-guide/gift.html',
    title: '送一份親子成長指南｜赫爾墨斯的小宇宙',
    description: '送一份親子成長指南：你付款，收禮家長填孩子的資料。',
  },
  'apply.html': {
    canonical: 'https://yangjetw.github.io/star-guide/apply.html',
    title: '申請前說明｜赫爾墨斯的小宇宙',
    description: '填寫《親子成長指南》申請前，先準備好這些資料。',
  },
  'payment.html': {
    canonical: 'https://yangjetw.github.io/star-guide/payment.html',
    title: '付款說明｜赫爾墨斯的小宇宙',
    description: '收到確認信後，掃碼完成付款。',
  },
  'navigator.html': {
    canonical: 'https://yangjetw.github.io/star-guide/navigator.html',
    title: '導航者｜赫爾墨斯的小宇宙',
    description: '導航者：陪伴更多家庭理解孩子。',
  },
  'refund.html': {
    canonical: 'https://yangjetw.github.io/star-guide/refund.html',
    title: '安心購買與服務說明｜赫爾墨斯的小宇宙',
    description: '安心了解親子成長指南的申請、付款、製作、交付、資料保存，以及取消、退款與申訴方式。',
  },
};

test('publishes canonical, Open Graph, and Twitter Card metadata with an absolute share image', async () => {
  for (const [page, meta] of Object.entries(pageMeta)) {
    const html = await read(page);
    const head = html.match(/<head\b[\s\S]*?<\/head>/i)?.[0] ?? '';
    assert.match(head, new RegExp(`<title>${escapeRegExp(meta.title)}</title>`), `${page} title`);
    assert.match(head, new RegExp(`<meta\\s+name=["']description["']\\s+content=["']${escapeRegExp(meta.description)}["']`, 'i'), `${page} description`);
    assert.match(head, new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${escapeRegExp(meta.canonical)}["']`, 'i'), `${page} canonical`);
    for (const [property, value] of [
      ['og:type', 'website'],
      ['og:site_name', '赫爾墨斯的小宇宙'],
      ['og:locale', 'zh_TW'],
      ['og:url', meta.canonical],
      ['og:title', meta.title],
      ['og:description', meta.description],
      ['og:image', shareImage],
    ]) {
      assert.match(head, new RegExp(`<meta\\s+property=["']${property}["']\\s+content=["']${escapeRegExp(value)}["']`, 'i'), `${page} ${property}`);
    }
    for (const [name, value] of [
      ['twitter:card', 'summary_large_image'],
      ['twitter:title', meta.title],
      ['twitter:description', meta.description],
      ['twitter:image', shareImage],
    ]) {
      assert.match(head, new RegExp(`<meta\\s+name=["']${name}["']\\s+content=["']${escapeRegExp(value)}["']`, 'i'), `${page} ${name}`);
    }
    if (page === 'payment.html') assert.match(head, /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']/i);
    else assert.doesNotMatch(head, /<meta\s+name=["']robots["']/i, `${page} should stay indexable`);
  }
});

test('points prepared applicants to the form and keeps the payment QR steps', async () => {
  const [apply, payment] = await Promise.all([read('apply.html'), read('payment.html')]);
  assert.match(apply, /href="https:\/\/docs\.google\.com\/forms\/d\/e\/[^"]+\/viewform"/);
  assert.equal((apply.match(/docs\.google\.com\/forms/g) ?? []).length, 1);
  assert.ok(apply.includes('送出申請表後會收到確認信'));
  assert.ok(apply.includes('不適用七日猶豫期'));
  assert.ok(apply.includes('Google Apps Script（寄送確認信，與 Google 表單、Gmail 同屬 Google 服務）'));
  assert.ok(apply.includes('街口支付（JKOPAY／TWQR，付款）'));
  assert.match(payment, /assets\/images\/jkos-twqr\.png/);
  assert.ok(payment.includes('1 份 NT$3,980／2 份 NT$7,600／5 份 NT$17,900'));
  assert.ok(payment.includes('付款前都可以取消。'));
  assert.doesNotMatch(payment, /沒有付款期限/);
});

test('does not reference the physical-book illustration on any HTML page', async () => {
  for (const page of pages) {
    assert.doesNotMatch(await read(page), /deliverables-reading/, `${page} must not reference deliverables-reading`);
  }
});

test('does not reference the unfinished guide preview image on any HTML page', async () => {
  for (const page of pages) {
    assert.doesNotMatch(await read(page), /guide-preview/, `${page} must not reference guide-preview`);
  }
});

test('keeps unfinished phone-format and sample wording off every public page', async () => {
  const banned = [
    ['手', '機版'].join(''),
    ['船', '艦'].join(''),
    ['能源', '配比'].join(''),
    ['虛構', '示範樣本'].join(''),
    ['sample', 'shipmap'].join('-'),
    ['sample', 'script'].join('-'),
    ['sample', 'dashboard'].join('-'),
    ['sample', 'cover'].join('-'),
  ];
  for (const page of pages) {
    const html = await read(page);
    for (const word of banned) assert.equal(html.includes(word), false, `${page} must not contain ${word}`);
  }
  const css = await read('styles.css');
  for (const word of banned) assert.equal(css.includes(word), false, `styles.css must not contain ${word}`);
});
