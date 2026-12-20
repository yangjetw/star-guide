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
    assert.match(html, new RegExp(`src="assets/images/${filename}"`));
  }
  assert.doesNotMatch(html, /(?:imgproxy\.)?gamma\.app/i);
  assert.match(html, /loading="eager"[^>]+fetchpriority="high"/);
  assert.equal((html.match(/loading="lazy"/g) ?? []).length >= 6, true);
});

test('reserves image space and supplies responsive sizing hints', async () => {
  const html = await read('index.html');
  for (const image of html.match(/<img\b[^>]*>/gi) ?? []) {
    assert.match(image, /\bwidth="\d+"/i);
    assert.match(image, /\bheight="\d+"/i);
  }
  for (const asset of [
    'concerns-family.webp',
    'guide-parent-child.webp',
    'process-wonder.webp',
    'required-data-family.webp',
    'deliverables-reading.webp',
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
  '你是否也有這些困惑？',
  '每個孩子都是獨特的',
  '我們怎麼做的？',
  '❌做測驗，❌填問卷，✅只要：',
  '送給在乎的家庭',
  '你將得到什麼？',
  '方案價格',
  '指南帶來的轉變',
  '家長們的真實心聲',
  '為自己的孩子申請',
];

const expectedSectionText = {
  hero: [
    '《親子成長指南》',
    '看見孩子獨特的宇宙',
    '3–12 歲客製 PDF。',
    '《親子成長指南》是什麼？',
    '看看方案與申請方式',
    '為自己的孩子申請',
  ],
  concerns: [
    '你是否也有這些困惑？',
    '情緒爆發',
    '失控？',
    '潛力未發揮',
    '沒動力？',
    '教養方式不適用',
    '無效？',
    '內心想法成謎',
    '在想什麼？',
    '還沒拿到說明書。',
  ],
  'unique-child': [
    '每個孩子都是獨特的',
    '3–12 歲工具書。',
    '個性橋接',
    '親子差異',
    '氣質與天賦',
    '個別解讀',
    '情緒與衝突',
    '應對方法',
  ],
  method: [
    '我們怎麼做的？',
    '🔍 出生資料',
    '✍️ 占星分析',
    '🎯 兒童心理學',
    '寫成指南',
    '📎 量身定製。',
  ],
  'required-data': [
    '❌做測驗，❌填問卷，✅只要：',
    '出生時間',
    '誤差 ≤ 30 分鐘',
    '出生地點',
    '城市即可',
    '孩子暱稱',
    '不用真名',
    '照顧者資料',
    '一位家長出生資料',
    '聯絡資料 90 天刪除。出生資料會保存。詳見《安心購買與服務說明》 。',
  ],
  deliverables: [
    '你將得到什麼？',
    '客製 PDF。',
    '📄 超過 8,000 字',
    '個人分析解讀',
    '氣質與節奏',
    '情緒節點解析',
    '互動節點',
    '實用情境範例',
    '教養建議',
    '關係節奏圖像',
    '互動模式',
    'ℹ️可重讀。',
  ],
  'value-comparison': [
    '方案價格',
    '1 份 NT$3,980｜2 份 NT$7,600｜5 份 NT$17,900',
    '自己用或送禮。',
    '產品類型',
    '價格區間',
    '通常內容',
    '我們提供',
    '星盤解讀',
    'NT$600～1,200',
    '命盤',
    '✅ 客製',
    '教養諮詢',
    'NT$1,800～2,500',
    '口頭',
    '✅ 可重讀',
    '親子書籍',
    'NT$380～680',
    '通則',
    '✅ 個別寫',
    '占星PDF',
    'NT$1,800～6,000',
    '模版',
    '✅ 心理＋星座',
    '本指南',
    'NT$3,980',
    '✅ 全客製',
    '❤️ 理解',
  ],
  transformation: [
    '指南帶來的轉變',
    '理解原因',
    '為什麼',
    '互動平衡',
    '放手或靠近',
    '溝通參考',
    '句型',
    '家長閱讀後的感受',
    '不是故意頂嘴。',
  ],
  testimonials: [
    '家長們的真實心聲',
    '經同意分享。',
  ],
  closing: [
    '開始申請',
    '為自己的孩子申請',
    '懂，是比愛更深刻的慈悲。',
    '3–12 歲。',
    '《親子成長指南》。',
    '為自己的孩子申請',
    '看看方案與送禮方式',
  ],
};

const section = (html, id) => html.match(new RegExp(`<section\\b[^>]*id="${id}"[\\s\\S]*?<\\/section>`, 'i'))?.[0] ?? '';

const topicPages = {
  concerns: ['concerns'],
  'unique-child': ['unique-child'],
  'required-data': ['required-data'],
  deliverables: ['deliverables'],
  transformation: ['transformation'],
  closing: ['closing'],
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

  for (const id of ['hero', 'concerns', 'unique-child', 'method', 'required-data', 'gift-bridge', 'deliverables', 'value-comparison', 'transformation', 'testimonials', 'role-journey', 'closing']) {
    assert.ok(section(main, id), `${id} should remain in the gift journey`);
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
    'class="process-steps"',
    'class="proof-gallery"',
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
  const roleJourney = section(html, 'role-journey');
  const guideStart = html.indexOf('《親子成長指南》');
  const testimonials = html.indexOf('家長們的真實心聲');
  const roles = html.indexOf('三種方式，讓理解繼續發生');
  assert.ok(guideStart >= 0 && testimonials > guideStart && roles > testimonials);
  for (const phrase of [
    '點星者',
    '領航者',
    '導航者',
  ]) assert.ok(roleJourney.includes(phrase), `${phrase} must appear in #role-journey`);
  assert.doesNotMatch(roleJourney, /<p\b[^>]*class=["'][^"']*\beyebrow\b[^"']*["']/i);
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
  for (const phrase of ['還沒拿到說明書。', '超過 8,000 字', '懂，是比愛更深刻的慈悲。']) assert.ok(html.includes(phrase), `${phrase} must be retained`);
});

test('routes the story into the gift marketplace without its retired payment form', async () => {
  const html = await read('index.html');
  assert.match(html, /href="gift\.html"/);
  assert.match(html, /送給在乎的家庭/);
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
  const uniqueChild = topicSection(html, 'unique-child');
  const requiredData = topicSection(html, 'required-data');
  const deliverables = topicSection(html, 'deliverables');
  const comparison = section(html, 'value-comparison');
  const transformation = topicSection(html, 'transformation');
  const testimonials = section(html, 'testimonials');
  const method = section(html, 'method');
  const closing = topicSection(html, 'closing');
  assert.match(transformation, /<figure\b[^>]*class="reader-quote"[\s\S]*?<figcaption\b[^>]*class="reader-quote__label">家長閱讀後的感受<\/figcaption>[\s\S]*?<blockquote\b[^>]*class="reader-quote__text">/i);
  assert.equal((uniqueChild.match(/<li\b/gi) ?? []).length, 3);
  assert.equal((requiredData.match(/<li\b/gi) ?? []).length, 4);
  assert.equal((deliverables.match(/<li\b/gi) ?? []).length, 4);
  const comparisonHeader = comparison.match(/<thead[\s\S]*?<\/thead>/i)?.[0] ?? '';
  assert.equal((comparisonHeader.match(/<th\b/gi) ?? []).length, 4);
  const comparisonBody = comparison.match(/<tbody[\s\S]*?<\/tbody>/i)?.[0] ?? '';
  assert.equal((comparisonBody.match(/<tr\b/gi) ?? []).length, 5);
  assert.equal((transformation.match(/<li\b/gi) ?? []).length, 3);
  assert.equal((testimonials.match(/<figure\b/gi) ?? []).length, 3);
  assert.equal((method.match(/<li\b/gi) ?? []).length, 4);
  assert.equal((closing.match(new RegExp(lineUrl, 'g')) ?? []).length, 0);
  assert.equal((closing.match(/href="apply\.html"/g) ?? []).length, 1);
  assert.equal((closing.match(/href="gift\.html#gift-plans"/g) ?? []).length, 1);
  assert.equal((closing.match(/href="gift\.html#gift-journey-title"/g) ?? []).length, 0);
  assert.match(closing, /<a class="button button-primary" href="apply\.html">為自己的孩子申請<\/a>/);
  assert.match(closing, /<a class="button button-line" href="gift\.html#gift-plans">看看方案與送禮方式<\/a>/);
});

test('retains the complete exact comparison-table cell copy', async () => {
  const html = await read('index.html');
  const comparison = section(html, 'value-comparison');
  const cells = [...comparison.matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((match) => visibleText(match[1]));
  assert.deepEqual(cells, expectedSectionText['value-comparison'].slice(3));
});

test('identifies comparison table column and row headers for assistive technology', async () => {
  const html = await read('index.html');
  const comparison = section(html, 'value-comparison');
  const columnHeaders = comparison.match(/<thead[\s\S]*?<\/thead>/i)?.[0].match(/<th\b[^>]*>/gi) ?? [];
  const rowHeaders = comparison.match(/<tbody[\s\S]*?<\/tbody>/i)?.[0].match(/<th\b[^>]*>/gi) ?? [];

  assert.equal(columnHeaders.length, 4);
  assert.equal(rowHeaders.length, 5);
  for (const header of columnHeaders) assert.match(header, /\bscope="col"/i);
  for (const header of rowHeaders) assert.match(header, /\bscope="row"/i);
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
