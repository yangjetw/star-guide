import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const pages = ['index.html', 'gift.html', 'navigator.html', 'refund.html'];
const lineUrl = 'https://lin.ee/gMMpzNy';
const navigatorFormUrl = 'https://forms.gle/GsUYYrCTFfHkA6RE8';
const sellerFacts = ['星學會有限公司', '69708677', 'astrokidsguide@gmail.com'];
const forbiddenWords = ['代表人', '營業地址', '營業所地址', '三民路', '西湖里', '最多家長選擇'];

const readPage = (name) => readFile(new URL(name, root), 'utf8');
const anchors = (html) => html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) ?? [];
const forbiddenPublicOperations = [
  /\bSTAR-/,
  /\bGIFT-/,
  /品牌主動贈送|品牌贈送|朋友試用|朋友體驗/,
  /同一份兌換流程|共用兌換流程|兌換碼前綴|代碼示例/,
];

test('treats only uppercase internal code prefixes as forbidden', () => {
  assert.doesNotMatch('gift-hero', forbiddenPublicOperations[1]);
  assert.match('GIFT-2026-001', forbiddenPublicOperations[1]);
  assert.doesNotMatch('star-guide', forbiddenPublicOperations[0]);
  assert.match('STAR-2026-001', forbiddenPublicOperations[0]);
});

test('describes the gift as payment by the giver and data from the recipient parent', async () => {
  const html = await readPage('gift.html');
  assert.ok(html.includes('你付款，收禮家長填孩子的資料。'));
});

test('publishes six semantic pages with consistent seller disclosure', async () => {
  for (const page of [...pages, 'apply.html', 'payment.html']) {
    assert.ok(existsSync(new URL(page, root)), `${page} must exist`);
    const html = await readPage(page);
    assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
    assert.match(html, /<main\b[^>]*id=["']main-content["']/i);
    assert.match(html, /<footer\b/i);
    for (const fact of sellerFacts) assert.ok(html.includes(fact), `${page} must include ${fact}`);
    for (const word of forbiddenWords) assert.equal(html.includes(word), false, `${page} must not include ${word}`);
  }
});

test('keeps LINE as a contact channel, not a purchase path', async () => {
  const [home, gift, navigator, refund] = await Promise.all(pages.map(readPage));

  for (const html of [home, gift, navigator, refund]) {
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] ?? '';
    assert.match(footer, new RegExp(lineUrl));
  }

  assert.match(home, /看看送禮方案/);
  assert.match(home, /為自己的孩子申請/);
  assert.match(gift, /href="apply\.html#gift-flow"/);
  assert.ok(gift.includes('出生時間必須可以確認，誤差不超過 30 分鐘。'));
  assert.ok(gift.includes('填寫送禮申請'));

  const pricing = gift.match(/<section\b[^>]*id=["']gift-plans["'][\s\S]*?<\/section>/i)?.[0] ?? '';
  assert.equal((pricing.match(/填寫送禮申請/g) ?? []).length, 3);
  for (const retired of ['前往 LINE 選購', '加入 LINE 完成購買', '依選單選擇方案並自行完成購買']) {
    assert.ok(!gift.includes(retired), `${retired} must not appear: LINE is not on the purchase path`);
    assert.ok(!refund.includes(retired), `${retired} must not appear: LINE is not on the purchase path`);
  }
  assert.ok(gift.includes('10 份以上'));
  assert.match(refund, new RegExp(lineUrl));
});

test('publishes the approved gift prices and approval-safe calls to action', async () => {
  const html = await readPage('gift.html');
  for (const price of ['NT$3,980', 'NT$7,600', 'NT$17,900']) assert.ok(html.includes(price));
  for (const quantity of ['1 份', '2 份', '5 份']) assert.ok(html.includes(quantity), quantity + ' must be disclosed');
  assert.ok(html.includes('10 份以上'));
  const purchaseCtas = anchors(html)
    .filter((anchor) => anchor.replace(/<[^>]+>/g, '').includes('填寫送禮申請'));
  assert.equal(purchaseCtas.length, 4);
  for (const anchor of purchaseCtas) assert.match(anchor, /href=["']apply\.html#gift-flow["']/i);
  assert.doesNotMatch(html, /立即付款|代收|轉帳繳費|LINE Bank|虛擬帳號/i);
  assert.doesNotMatch(html, /省 NT\$|最多家長選擇/);
});

test('presents the gift journey in short steps', async () => {
  const html = await readPage('gift.html');
  assert.match(html, /<h1\b[^>]*>送一份親子成長指南<\/h1>/);
  for (const item of [
    '你付款，收禮家長填孩子的資料。',
    '確認信會附上邀請碼與付款說明。',
    '把填表連結轉給收禮家長',
    '資料到齊後約 14 天內寄出。',
    '收禮家長填寫完成後即開始製作，不適用七日猶豫期。',
  ]) assert.ok(html.includes(item), `${item} must be disclosed`);
});

test('explains purchase, delivery, privacy, paper invoices, and support without internal operations', async () => {
  const html = await readPage('refund.html');
  for (const phrase of [
    '購買前說明',
    '安心購買與服務說明',
    '星學會有限公司',
    '目前開立紙本統一發票',
    '只有聯絡資料（Email、LINE 暱稱、發票寄送地址、統編）會在指南交付後 90 天刪除。孩子和照顧者的暱稱與出生資料會保存、不設到期日，用於製作與去識別化研究。',
    '付款前',
    '付款後',
    '若最後無法完成製作，將全額退款。',
    '資料到齊後約 14 天內交付。',
    'Google 表單、Gmail、Google Apps Script（寄送確認信，與 Google 表單、Gmail 同屬 Google 服務）、LINE、AI 工具、街口支付（JKOPAY／TWQR，付款）',
    'astrokidsguide@gmail.com',
    '官方 LINE',
  ]) assert.ok(html.includes(phrase), `${phrase} must be disclosed`);
  assert.match(html, /你隨時可以要求查詢、複製、更正、停止使用或刪除資料/);
  assert.match(html, /去識別化後的資料不再是個人資料，可能保留統計/);
  assert.match(html, /本平台得將去識別化後之統計數據用於公開行銷或商業報告/);
  assert.match(html, /依法應保存的訂單、付款與發票資料不在此限/);
  assert.doesNotMatch(html, /沒有付款期限/);
  for (const pattern of forbiddenPublicOperations) assert.doesNotMatch(html, pattern);
});

test('routes navigator interest directly to the approved public form', async () => {
  const html = await readPage('navigator.html');
  const formAnchor = anchors(html).find((anchor) => anchor.includes(navigatorFormUrl)) ?? '';
  assert.match(formAnchor, /\btarget=["']_blank["']/i);
  assert.match(formAnchor, /\brel=["'][^"']*\bnoopener\b[^"']*\bnoreferrer\b[^"']*["']/i);
  assert.match(html, /加入導航者同行名單/);
});

test('presents the navigator page as a concise vision call without publishing a curriculum', async () => {
  const html = await readPage('navigator.html');
  for (const phrase of [
    '導航者',
    '陪伴更多家庭理解孩子。',
    '加入導航者同行名單',
    '不代替家長作決定',
    '不為孩子貼標籤',
    '不提供醫療、心理治療、發展篩檢或教育診斷',
  ]) assert.ok(html.includes(phrase), `${phrase} must be disclosed`);
  assert.doesNotMatch(html, /保證就業|保證收入|專業執照|取得認證|官方認證/);
});

test('keeps internal fulfilment rules out of every public page', async () => {
  const publicPages = ['index.html', 'gift.html', 'apply.html', 'payment.html', 'navigator.html', 'refund.html'];
  const htmlByPage = new Map(await Promise.all(publicPages.map(async (page) => [page, await readPage(page)])));
  const corpus = [...htmlByPage.values()].join('\n');
  for (const pattern of forbiddenPublicOperations) assert.doesNotMatch(corpus, pattern);
  assert.doesNotMatch(corpus, /<form\b|<iframe\b/i);
  assert.doesNotMatch(corpus, /<script\b/i);
  for (const word of forbiddenWords) assert.equal(corpus.includes(word), false, `${word} must stay off the public site`);
});

test('allows only approved destinations for every public external link', async () => {
  const approvedPublicDestinations = new Set([lineUrl, navigatorFormUrl]);
  const htmlPages = await Promise.all(pages.map(readPage));
  const pagesByName = new Map(pages.map((page, index) => [page, htmlPages[index]]));
  assert.ok(pagesByName.get('navigator.html').includes(navigatorFormUrl));
  for (const page of pages.filter((page) => page !== 'navigator.html')) {
    assert.equal(pagesByName.get(page).includes(navigatorFormUrl), false, `${page} must not link to the navigator form`);
  }
  for (const anchor of htmlPages.flatMap(anchors)) {
    const href = anchor.match(/\bhref=["']((?:https?:)?\/\/[^"']+)["']/i)?.[1];
    if (href) assert.ok(approvedPublicDestinations.has(href), `${href} is not an approved public-link destination`);
  }
});
