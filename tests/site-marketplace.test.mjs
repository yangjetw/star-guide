import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const pages = ['index.html', 'gift.html', 'navigator.html', 'refund.html'];
const lineUrl = 'https://lin.ee/gMMpzNy';
const navigatorFormUrl = 'https://forms.gle/GsUYYrCTFfHkA6RE8';
const sellerFacts = ['星學會有限公司', '69708677', 'astrokidsguide@gmail.com'];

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

test('describes the gift as a path toward understanding, reconciliation, and family leadership', async () => {
  const html = await readPage('gift.html');
  assert.ok(html.includes('點星者促成理解與和解；使指南陪伴父母成為自己孩子的領航者。'));
  assert.ok(!html.includes('點星者促成理解開始；真正使用指南陪伴孩子的父母，將成為自己家庭的領航者。'));
});

test('publishes six semantic pages with consistent seller disclosure', async () => {
  for (const page of [...pages, 'apply.html', 'payment.html']) {
    assert.ok(existsSync(new URL(page, root)), `${page} must exist`);
    const html = await readPage(page);
    assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
    assert.match(html, /<main\b[^>]*id=["']main-content["']/i);
    assert.match(html, /<footer\b/i);
    for (const fact of sellerFacts) assert.ok(html.includes(fact), `${page} must include ${fact}`);
  }
});

test('keeps LINE as a contact channel, not a purchase path', async () => {
  const [home, gift, navigator, refund] = await Promise.all(pages.map(readPage));

  for (const html of [home, gift, navigator, refund]) {
    const navigation = html.match(/<nav\b[\s\S]*?<\/nav>/i)?.[0] ?? '';
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] ?? '';
    assert.match(navigation, new RegExp(lineUrl));
    assert.match(footer, new RegExp(lineUrl));
  }

  assert.match(home, /看看方案與申請方式/);
  assert.match(home, /為自己的孩子申請/);

  const assurance = gift.match(/<section\b[^>]*class=["'][^"']*\bgift-assurance\b[^"']*["'][\s\S]*?<\/section>/i)?.[0] ?? '';
  assert.match(assurance, /href="apply\.html#gift-flow"/);
  assert.doesNotMatch(assurance, new RegExp(lineUrl));
  assert.doesNotMatch(assurance, /\beyebrow\b/i);
  assert.ok(assurance.includes('孩子的出生時間必須可以確認，建議誤差不超過 30 分鐘；若無法確認，請勿購買。'));
  assert.ok(assurance.includes('填寫送禮申請'));

  const pricing = gift.match(/<section\b[^>]*id=["']gift-plans["'][\s\S]*?<\/section>/i)?.[0] ?? '';
  assert.equal((pricing.match(/填寫送禮申請/g) ?? []).length, 3);
  for (const retired of ['前往 LINE 選購', '加入 LINE 完成購買', '依選單選擇方案並自行完成購買']) {
    assert.ok(!gift.includes(retired), `${retired} must not appear: LINE is not on the purchase path`);
    assert.ok(!refund.includes(retired), `${retired} must not appear: LINE is not on the purchase path`);
  }
  assert.ok(gift.includes('10 份以上的送禮需求，價格依五份方案價格推算；請到'));

  for (const phrase of ['洽詢購買', '客服陪伴', '有問題請詢問', '填寫前有疑問']) {
    assert.ok(!home.includes(phrase), `${phrase} must not appear on the homepage`);
    assert.ok(!gift.includes(phrase), `${phrase} must not appear in the ordinary gift flow`);
    assert.ok(!navigator.includes(phrase), `${phrase} must not appear beside navigator application`);
  }
  assert.match(refund, new RegExp(lineUrl));
});

test('publishes the approved gift prices and approval-safe calls to action', async () => {
  const html = await readPage('gift.html');
  for (const price of ['NT$3,980', 'NT$7,600', 'NT$17,900']) assert.ok(html.includes(price));
  for (const quantity of ['1 \u4efd', '2 \u4efd', '5 \u4efd']) assert.ok(html.includes(quantity), quantity + ' must be disclosed');
  assert.ok(html.includes('10 \u4efd\u4ee5\u4e0a\u7684\u9001\u79ae\u9700\u6c42'));
  const purchaseCtas = anchors(html)
    .filter((anchor) => anchor.replace(/<[^>]+>/g, '').includes('填寫送禮申請'));
  assert.equal(purchaseCtas.length, 4);
  for (const anchor of purchaseCtas) assert.match(anchor, /href=["']apply\.html#gift-flow["']/i);
  assert.doesNotMatch(html, /立即付款|代收|轉帳繳費|LINE Bank|虛擬帳號/i);
});

test('presents the public gift-card brand and complete delivery contents', async () => {
  const html = await readPage('gift.html');
  assert.match(html, /<title>送一份真正懂孩子的禮物[^<]*<\/title>/);
  assert.match(html, /<h1\b[^>]*>送一份真正懂孩子的禮物<\/h1>/);
  for (const item of [
    '簡短的送禮申請，以及附有邀請碼和街口支付 TWQR 付款說明的確認信',
    '給收禮家長填寫製作資料的連結',
    '資料到齊後約 14 天內完成的客製指南',
    '指南寄給收禮家長，並通知送禮人；發票開給送禮人',
  ]) assert.ok(html.includes(item), `${item} must be disclosed`);
});

test('presents the purchaser as a 點星者 and explains the recipient journey', async () => {
  const html = await readPage('gift.html');
  for (const phrase of [
    '點星者',
    '你送出的不只是一份指南，而是為一個家庭點亮理解的起點。',
    '選擇送禮方案',
    '完成付款並轉出填表連結',
    '收禮家長提供製作資料',
    '取得專屬的客製指南',
    '五個生命中的牽絆，都能擁有一份專屬指南。',
    '點進申請說明並填寫簡短送禮申請',
    '再把付款截圖和邀請碼回覆確認信或傳到官方 LINE，方便我們核對。',
  ]) assert.ok(html.includes(phrase), `${phrase} must be disclosed`);
  assert.equal(html.includes('都有擁有'), false);
});
test('explains purchase, delivery, privacy, paper invoices, and support without internal operations', async () => {
  const html = await readPage('refund.html');
  for (const phrase of [
    '購買前說明',
    '服務流程與資料保護原則',
    '星學會有限公司',
    '目前開立紙本統一發票',
    '只有聯絡資料（Email、LINE 暱稱、發票寄送地址、統編）會在指南交付後 90 天刪除。孩子和照顧者的暱稱與出生資料會保存、不設到期日，用於製作與去識別化研究。',
    '付款前',
    '付款後',
    'astrokidsguide@gmail.com',
    '官方 LINE',
  ]) assert.ok(html.includes(phrase), `${phrase} must be disclosed`);
  for (const phrase of [
    '購買前的清楚說明',
    '從洽詢、資料確認到客製指南交付，我們以清楚的服務流程與資料保護原則，讓每一步都能安心進行。',
    '若對方案、申請資料或指南交付有任何疑問',
    '這些資料用於確認申請、製作內容、交付檔案與提供客服。',
    '孩子的出生資料將僅用於確認申請、製作內容與交付指南。',
    '指南交付後如另行邀請參與回饋或研究',
  ]) assert.equal(html.includes(phrase), false, `${phrase} must be removed`);
  const privacy = html.match(/<section\b[^>]*id=["']privacy-title["'][\s\S]*?<\/section>/i)?.[0]
    ?? html.match(/<section\b[^>]*aria-labelledby=["']privacy-title["'][\s\S]*?<\/section>/i)?.[0]
    ?? '';
  assert.match(privacy, /你隨時可以要求查詢、複製、更正、停止使用或刪除資料/);
  assert.equal((privacy.match(/你隨時可以/g) ?? []).length, 1, 'privacy rights must be stated once');
  assert.doesNotMatch(privacy, /你隨時可以查詢、更正或申請刪除/);
  assert.match(privacy, /去識別化後的資料不再是個人資料，可能保留統計/);
  assert.match(privacy, /本平台得將去識別化後之統計數據用於公開行銷或商業報告/);
  assert.match(privacy, /依法應保存的訂單、付款與發票資料不在此限/);
  assert.match(privacy, /mailto:astrokidsguide@gmail\.com/);
  assert.match(privacy, /https:\/\/lin\.ee\/gMMpzNy/);
  const contactSection = html.match(/<section\b[^>]*class=["'][^"']*\bservice-contact\b[^"']*["'][\s\S]*?<\/section>/i)?.[0] ?? '';
  assert.match(contactSection, /<h2\b[^>]*>需要協助時，請直接聯絡我們<\/h2>/i);
  assert.doesNotMatch(contactSection, /<p\b/i);
  for (const pattern of forbiddenPublicOperations) assert.doesNotMatch(html, pattern);
});

test('uses three local testimonial screenshots with approved trust copy', async () => {
  const html = await readPage('index.html');
  for (const asset of ['testimonial-1.jpg', 'testimonial-2.jpg', 'testimonial-3.jpg']) {
    assert.ok(existsSync(new URL(`assets/images/${asset}`, root)));
    assert.match(html, new RegExp(`assets/images/${asset}`));
  }
  assert.ok(html.includes('家長們的真實心聲'));
  assert.ok(html.includes('經同意分享'));
  assert.match(html, /<figure\b[^>]*>\s*<img\b[^>]*loading=["']lazy["'][^>]*width=["']\d+["'][^>]*height=["']\d+["']/i);
});

test('routes navigator interest directly to the approved public form', async () => {
  const html = await readPage('navigator.html');
  const formAnchor = anchors(html).find((anchor) => anchor.includes(navigatorFormUrl)) ?? '';
  assert.match(formAnchor, /\btarget=["']_blank["']/i);
  assert.match(formAnchor, /\brel=["'][^"']*\bnoopener\b[^"']*\bnoreferrer\b[^"']*["']/i);
  assert.match(html, new RegExp(`<a\\b[^>]*class=["'][^"']*button-primary[^"']*["'][^>]*href=["']${navigatorFormUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>加入導航者同行名單<\\/a>`, 'i'));
});

test('presents the navigator page as a concise vision call without publishing a curriculum', async () => {
  const html = await readPage('navigator.html');
  for (const phrase of [
    '領航者的獲利，來自幫助他人提高幸福能力',
    '我們想改變的，不只是一段親子關係',
    '在重要的關係裡被理解，獲得的將是一生感受幸福與好好愛人的能力。',
    '身邊幾個重要的人，就是我們的全世界',
    '對平凡的我們而言，世界和平就是少一些誤解與傷害，多一些理解與修復，社會將更安康與和諧。',
    '我們還不知道這條路最後會長成什麼模樣。但我們知道，理解值得被學習，也值得被帶進更多家庭。如果你也相信，邀請你留下同行意願。',
    '加入導航者同行名單',
  ]) assert.ok(html.includes(phrase), `${phrase} must appear on the navigator page`);
  for (const phrase of [
    '世界，從身邊開始',
    '把願景變成日常',
    '願景要成真，理解就必須被學習',
    '先為自己的家庭而學',
    '願意走得更遠',
    '一起把它做出來',
    '這條路還在形成，方向已經很清楚',
    '我們以占星的象徵語言協助理解差異',
  ]) assert.equal(html.includes(phrase), false, `${phrase} must be removed`);
  assert.doesNotMatch(html, /\brole-contrast\b/i);
  assert.doesNotMatch(html, /\bcapability-grid\b/i);
  assert.doesNotMatch(html, /四階|NT\$|認證|收入|保證|填寫導航者申請表|申請了解導航者計畫/i);
});

test('defines the navigator role and service boundaries without unsupported claims', async () => {
  const html = await readPage('navigator.html');
  for (const phrase of [
    '領航者',
    '導航者',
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
  assert.doesNotMatch(corpus, /<script\b(?![^>]*type=["']application\/ld\+json["'])/i);
  for (const [page, html] of htmlByPage) {
    const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
    if (page === 'index.html') {
      assert.equal(scripts.length, 1, 'the homepage may publish one JSON-LD block');
      assert.match(scripts[0], /^<script\s+type=["']application\/ld\+json["']>/i);
      assert.doesNotMatch(scripts[0], /\bsrc\s*=|javascript:/i);
    } else {
      assert.equal(scripts.length, 0, `${page} must not include a script`);
    }
  }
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
