import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const lineUrl = 'https://lin.ee/gMMpzNy';
const read = (path) => readFile(new URL(path, root), 'utf8');

const approvedImages = [
  'hero-parent-child.webp',
  'concerns-family.webp',
  'guide-parent-child.webp',
  'process-wonder.webp',
  'required-data-family.webp',
  'deliverables-reading.webp',
  'closing-cosmos-family.webp',
  'guide-preview.webp',
];
const homepageImages = [
  'hero-parent-child.webp',
  'required-data-family.webp',
];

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

test('ships approved original imagery locally with stable metadata', async () => {
  const html = await read('index.html');
  for (const filename of approvedImages) {
    const asset = new URL(`assets/images/${filename}`, root);
    const assetStat = await stat(asset);
    assert.ok(assetStat.size > 5_000, `${filename} should be a real local image`);
  }
  for (const filename of homepageImages) {
    assert.match(html, new RegExp(`src="assets/images/${filename}"`));
  }
  assert.doesNotMatch(html, /(?:imgproxy\.)?gamma\.app/i);
  assert.match(html, /loading="eager"[^>]+fetchpriority="high"/);
  assert.equal((html.match(/loading="lazy"/g) ?? []).length >= 1, true);
});

test('reserves image space and supplies responsive sizing hints', async () => {
  const html = await read('index.html');
  for (const image of html.match(/<img\b[^>]*>/gi) ?? []) {
    assert.match(image, /\bwidth="\d+"/i);
    assert.match(image, /\bheight="\d+"/i);
  }
  for (const asset of [
    'required-data-family.webp',
  ]) {
    const tag = html.match(new RegExp(`<img\\b[^>]*src="assets/images/${asset}"[^>]*>`, 'i'))?.[0] ?? '';
    assert.match(tag, /\bsizes="/i, `${asset} needs responsive sizes`);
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
  assert.match(html, /<title>[^<]+<\/title>/i);
  assert.match(html, /<meta\s+property=["']og:image["']\s+content=["']https:\/\/yangjetw\.github\.io\/star-guide\/assets\/images\/hero-parent-child\.webp["']/i);
  assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
  assert.ok(css.trim());
});

test('loads the warm stylesheet cache key on every public page', async () => {
  for (const page of ['index.html', 'gift.html', 'apply.html', 'payment.html', 'navigator.html', 'refund.html']) {
    assert.match(await read(page), /<link\s+rel=["']stylesheet["']\s+href=["']styles\.css\?v=20261120-1["']\s*\/?>/i, `${page} should load the warm stylesheet cache key`);
  }
});

const orderedMarkers = [
  '《親子成長指南》',
  '需要準備的資料',
  '方案價格',
  '為自己的孩子申請',
];

const expectedSectionText = {
  hero: [
    '《親子成長指南》',
    '看見孩子獨特的宇宙',
    '給 3–12 歲孩子的家長。這是從出生資料撰寫的客製 PDF 親子指南。',
    '為自己的孩子申請',
    '看看送禮方案',
  ],
  'required-data': [
    '需要準備的資料',
    '孩子出生時間',
    '誤差不超過 30 分鐘。',
    '出生地點',
    '提供城市即可。',
    '孩子暱稱',
    '不用填真名。',
    '照顧者資料',
    '一位家長的出生資料。',
    '詳見《安心購買與服務說明》 。',
  ],
  'gift-bridge': [
    '方案價格',
    '1 份 NT$3,980',
    '2 份 NT$7,600',
    '5 份 NT$17,900',
    '自己用或送禮都可以。',
    '為自己的孩子申請',
    '看看送禮方案',
    '導航者',
    '赫爾墨斯的小宇宙，由星學會運營。',
  ],
};

const section = (html, id) => html.match(new RegExp(`<section\\b[^>]*id="${id}"[\\s\\S]*?<\\/section>`, 'i'))?.[0] ?? '';

const topicPages = {
  'required-data': ['required-data'],
};

const topicSection = (html, id) => (topicPages[id] ?? [id]).map((pageId) => section(html, pageId)).join(' ');

function visibleText(fragment) {
  return fragment
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<\/(?:a|p|h[1-6]|li|th|td|strong|blockquote|cite)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

test('groups the story into one semantic brand journey without decorative chapter-number hooks', async () => {
  const [html, css] = await Promise.all([read('index.html'), read('styles.css')]);
  const main = html.match(/<main\b[^>]*id="main-content"[\s\S]*?<\/main>/i)?.[0] ?? '';
  assert.match(main, /^<main\b[^>]*id="main-content"[^>]*>\s*<article\b[^>]*class="brand-story"/i);
  assert.match(main, /<\/article>\s*<\/main>$/i);

  for (const id of ['hero', 'required-data', 'gift-bridge']) {
    assert.ok(section(main, id), `${id} should remain on the homepage`);
  }
  for (const removedId of ['concerns', 'unique-child', 'method', 'deliverables', 'value-comparison', 'transformation', 'testimonials', 'role-journey', 'closing']) {
    assert.equal(section(main, removedId), '', `${removedId} should be removed from the text-cut homepage`);
  }

  for (const retiredId of ['concerns-details', 'unique-child-details', 'required-data-details', 'deliverables-details', 'transformation-details', 'closing-vision']) {
    assert.equal(section(main, retiredId), '', `${retiredId} should be merged into its topic chapter`);
  }

  assert.doesNotMatch(html, /\bdata-chapter=/i);
  assert.doesNotMatch(css, /\[data-chapter\]::before/i);
  assert.doesNotMatch(html, /\bbook-page\b/i);
  assert.doesNotMatch(css, /aspect-ratio:\s*4\s*\/\s*3/i);
});

test('uses professional semantic content patterns and consistent static chrome', async () => {
  const publicPages = await Promise.all(['index.html', 'gift.html', 'apply.html', 'payment.html', 'navigator.html', 'refund.html'].map(read));
  const homepage = publicPages[0];
  for (const marker of [
    'class="brand-story"',
    'section-shell editorial-layout',
    'class="fact-list',
    'class="action-group"',
  ]) assert.match(homepage, new RegExp(marker, 'i'));

  for (const retired of [
    'story-section-focus',
    'chapter-feature-list',
    'chapter-grid',
    'process-list',
    'testimonial-gallery',
  ]) assert.doesNotMatch(homepage, new RegExp(`\\b${retired}\\b`, 'i'));

  const extract = (html, tag) => html
    .match(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, 'i'))?.[0]
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedNav = (html) => extract(html, 'nav').replace(/\s+aria-current=["']page["']/gi, '');
  assert.equal(new Set(publicPages.map(normalizedNav)).size, 1);
  assert.equal(new Set(publicPages.map((html) => extract(html, 'footer'))).size, 1);
});

const brandOperatorStatement = '赫爾墨斯的小宇宙，由星學會運營。';

test('keeps the guide primary and introduces the three roles only after product proof', async () => {
  const html = await read('index.html');
  assert.ok(html.includes('《親子成長指南》'));
  assert.match(html, /href="navigator\.html"/);
  assert.ok(html.includes(brandOperatorStatement), 'the homepage needs the exact operator statement');
});

test('uses current customer-facing metadata for navigator and assurance routes', async () => {
  const [navigator, refund] = await Promise.all([read('navigator.html'), read('refund.html')]);
  assert.match(navigator, /<title>導航者計畫｜赫爾墨斯的小宇宙<\/title>/i);
  assert.match(
    navigator,
    /<meta\s+name=["']description["']\s+content=["']領航者的獲利，來自幫助他人提高幸福能力；加入導航者同行名單，讓理解走進更多家庭。["']/i,
  );
  assert.match(refund, /<title>安心購買與服務說明｜赫爾墨斯的小宇宙<\/title>/i);
  assert.match(
    refund,
    /<meta\s+name=["']description["']\s+content=["']安心了解親子成長指南的申請、付款、製作、交付、資料保存，以及取消、退款與聯絡方式。["']/i,
  );
});

test('reproduces the original Gamma story in order', async () => {
  const html = await read('index.html');
  let cursor = -1;
  for (const marker of orderedMarkers) {
    const next = html.indexOf(marker, cursor + 1);
    assert.ok(next > cursor, `${marker} should appear in source order`);
    cursor = next;
  }
  for (const phrase of ['需要準備的資料', '方案價格', 'NT$3,980']) assert.ok(html.includes(phrase), `${phrase} must be retained`);
});

test('routes the story into the gift marketplace without its retired payment form', async () => {
  const html = await read('index.html');
  assert.match(html, /href="gift\.html"/);
  assert.match(html, /看看送禮方案/);
  assert.doesNotMatch(html, /href="https:\/\/docs[.]google[.]com\/forms/i);
});

test('retains the complete exact visible copy in every Gamma section', async () => {
  const html = await read('index.html');
  for (const [id, expectedText] of Object.entries(expectedSectionText)) {
    assert.equal(visibleText(topicSection(html, id)), expectedText.join(' '), `${id} visible copy must exactly match the approved source`);
  }
});

test('retains every original Gamma section structure', async () => {
  const html = await read('index.html');
  const requiredData = topicSection(html, 'required-data');
  const prices = section(html, 'gift-bridge');
  assert.equal((requiredData.match(/<li\b/gi) ?? []).length, 4);
  assert.match(prices, /NT\$3,980/);
  assert.match(prices, /NT\$7,600/);
  assert.match(prices, /NT\$17,900/);
  assert.match(html, /<a class="button button-primary" href="apply\.html">為自己的孩子申請<\/a>/);
  assert.match(html, /href="gift\.html#gift-plans"/);
  assert.doesNotMatch(html, /超過 8,000 字/);
  assert.doesNotMatch(html, /<table\b/i);
});

test('retains the exact visible site chrome copy', async () => {
  const html = await read('index.html');
  assert.equal(visibleText(html.match(/<a\b[^>]*class="skip-link"[\s\S]*?<\/a>/i)?.[0] ?? ''), '跳到主要內容');
  assert.equal(visibleText(html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? ''), '指南介紹 送一份祝福 導航者 安心購買 官方 LINE 為自己的孩子申請');
  assert.equal(visibleText(html.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] ?? ''), '赫爾墨斯的小宇宙 ，由星學會運營。 星學會有限公司｜統一編號 69708677 astrokidsguide@gmail.com ｜官方 LINE ｜安心購買與服務說明');
});

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shareImage = 'https://yangjetw.github.io/star-guide/assets/images/hero-parent-child.webp';
const pageMeta = {
  'index.html': {
    canonical: 'https://yangjetw.github.io/star-guide/',
    title: '親子成長指南｜看見孩子獨特的宇宙 — 赫爾墨斯的小宇宙',
    description: '專為 3–12 歲孩子量身撰寫的《親子成長指南》客製化 PDF 工具書，從出生資料出發，協助家長理解孩子的氣質、情緒節奏與日常溝通方式。',
  },
  'gift.html': {
    canonical: 'https://yangjetw.github.io/star-guide/gift.html',
    title: '送一份真正懂孩子的禮物｜赫爾墨斯的小宇宙',
    description: '把一份真正懂孩子的《親子成長指南》送給在乎的家庭。提供 1 份、2 份與 5 份送禮方案，送禮人無須知道孩子出生時間，由收禮家長親自填寫。',
  },
  'apply.html': {
    canonical: 'https://yangjetw.github.io/star-guide/apply.html',
    title: '申請前說明｜赫爾墨斯的小宇宙',
    description: '《親子成長指南》申請前說明：準備孩子與照顧者的出生資料、了解自己用與送禮的差別、資料使用方式，以及付款前需知。',
  },
  'payment.html': {
    canonical: 'https://yangjetw.github.io/star-guide/payment.html',
    title: '付款說明｜赫爾墨斯的小宇宙',
    description: '收到《親子成長指南》確認信後，使用街口 TWQR 掃碼付款、回傳邀請碼與付款截圖，以及核對款項後開始製作的說明。',
  },
  'navigator.html': {
    canonical: 'https://yangjetw.github.io/star-guide/navigator.html',
    title: '導航者計畫｜赫爾墨斯的小宇宙',
    description: '領航者的獲利，來自幫助他人提高幸福能力；加入導航者同行名單，讓理解走進更多家庭。',
  },
  'refund.html': {
    canonical: 'https://yangjetw.github.io/star-guide/refund.html',
    title: '安心購買與服務說明｜赫爾墨斯的小宇宙',
    description: '安心了解親子成長指南的申請、付款、製作、交付、資料保存，以及取消、退款與聯絡方式。',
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
    assert.doesNotMatch(head, /property=["']og:image["'][^>]*content=["'](?!https:\/\/)/i, `${page} og:image must be absolute`);
    assert.doesNotMatch(head, /name=["']twitter:image["'][^>]*content=["'](?!https:\/\/)/i, `${page} twitter:image must be absolute`);
    if (page === 'payment.html') assert.match(head, /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']/i);
    else assert.doesNotMatch(head, /<meta\s+name=["']robots["']/i, `${page} should stay indexable`);
  }
});

test('publishes Organization and Product JSON-LD for the three guide offers', async () => {
  const html = await read('index.html');
  const block = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i)?.[0] ?? '';
  assert.ok(block, 'index.html should include JSON-LD');
  assert.doesNotMatch(block, /\bsrc\s*=/i);
  const data = JSON.parse(block.replace(/<\/?script\b[^>]*>/gi, ''));
  assert.equal(data['@context'], 'https://schema.org');
  const organization = data['@graph'].find((node) => node['@type'] === 'Organization');
  const product = data['@graph'].find((node) => node['@type'] === 'Product');
  assert.equal(organization.name, '星學會有限公司');
  assert.equal(organization.alternateName, '赫爾墨斯的小宇宙');
  assert.equal(organization.url, 'https://yangjetw.github.io/star-guide/');
  assert.equal(organization.email, 'astrokidsguide@gmail.com');
  assert.equal(product.name, '親子成長指南');
  assert.equal(product.brand['@type'], 'Brand');
  assert.equal(product.brand.name, '赫爾墨斯的小宇宙');
  assert.deepEqual(
    product.offers.map((offer) => [offer['@type'], offer.name, offer.price, offer.priceCurrency]),
    [
      ['Offer', '1 份', '3980', 'TWD'],
      ['Offer', '2 份', '7600', 'TWD'],
      ['Offer', '5 份', '17900', 'TWD'],
    ],
  );
});

test('points prepared applicants to the form and explains mobile payment', async () => {
  const [apply, payment] = await Promise.all([read('apply.html'), read('payment.html')]);
  const hero = apply.match(/<header\b[^>]*class=["'][^"']*\bpage-hero\b[^"']*["'][\s\S]*?<\/header>/i)?.[0] ?? '';
  assert.match(hero, /<a class="button button-outline" href="#go-form">已準備好資料，直接前往申請表<\/a>/);
  assert.match(apply, /<section\b[^>]*\bid=["']go-form["'][^>]*>/);
  assert.ok(apply.includes('送出申請表後，我們會寄出確認信（內含邀請碼、應付金額與付款說明）；若未在收件匣看到，請先檢查垃圾信件匣，或透過官方 LINE／信箱聯絡我們。收到禮物的家長填完即可，不需要付款。'));
  const qr = payment.match(/<figure\b[^>]*class=["']pay-qr["'][\s\S]*?<\/figure>/i)?.[0] ?? '';
  const afterQr = payment.slice(payment.indexOf(qr) + qr.length);
  assert.match(afterQr, /<p><strong>手機瀏覽怎麼掃碼？<\/strong>長按或截圖儲存上方收款碼圖片，打開支援的支付 App（例如街口支付），點選『掃描』後選擇『從相簿匯入圖片』即可完成付款。<\/p>/);
  assert.match(payment, /<a href="apply\.html">回到申請前說明<\/a>｜<a href="refund\.html">安心購買與服務說明<\/a>/);
});
