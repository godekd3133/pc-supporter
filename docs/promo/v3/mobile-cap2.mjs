// 모바일 화면: 뷰포트 단위 캡처 + 고정 요소 분리 + 탭 위치
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const B='http://127.0.0.1:5173', A='promo5/m/';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR' });
await ctx.addInitScript(() => { Document.prototype.startViewTransition = undefined; });
const p = await ctx.newPage();
const meta = {};
const settle = (ms = 1000) => p.waitForTimeout(ms);
const calm = () => p.addStyleTag({ content: '*{animation-duration:0s!important;transition:none!important} [data-motion]{opacity:1!important;transform:none!important;filter:none!important} .ai-chat-launcher{display:none!important}' }).catch(() => {});
const vrect = async (loc) => { const r = await loc.boundingBox(); return r && { x: r.x, y: r.y, w: r.width, h: r.height }; };
const prect = async (loc) => { const r = await loc.boundingBox(); const sy = await p.evaluate(() => scrollY); return r && { x: r.x, y: r.y + sy, w: r.width, h: r.height }; };
async function view(name, taps = {}) { await calm(); await settle(700); await p.screenshot({ path: A + name + '.png' }); const m = { taps: {} }; for (const [k, l] of Object.entries(taps)) m.taps[k] = await vrect(l).catch(() => null); meta[name] = m; console.log(name, JSON.stringify(m.taps)); }
// 고정 요소를 숨긴 전체 페이지 + 고정 요소만 있는 하단 띠
async function pageWithFixed(name, taps = {}) {
  await calm(); await p.evaluate(() => scrollTo(0, 0)); await settle(800);
  await p.screenshot({ path: A + name + '-view.png' });
  const fixedTop = await p.evaluate(() => { let top = 844; for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if ((cs.position === 'fixed' || cs.position === 'sticky') && cs.display !== 'none') { const r = el.getBoundingClientRect(); if (r.top > 400 && r.height > 0 && r.width > 200) top = Math.min(top, r.top); } } return top; });
  const m = { fixedTop, taps: {} };
  for (const [k, l] of Object.entries(taps)) m.taps[k] = await prect(l).catch(() => null);
  await p.addStyleTag({ content: '.__hidefixed{visibility:hidden!important}' });
  await p.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.position === 'sticky') el.classList.add('__hidefixed'); } });
  await settle(400);
  await p.screenshot({ path: A + name + '-page.png', fullPage: true });
  m.pageH = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.evaluate(() => { for (const el of document.querySelectorAll('.__hidefixed')) el.classList.remove('__hidefixed'); scrollTo(0, 0); });
  meta[name] = m; console.log(name, JSON.stringify(m));
}
await p.goto(B + '/'); await settle(2500);
await view('v01-home', { start: p.getByRole('button', { name: /용도와 예산 정하기/ }).first() });
await p.goto(B + '/start'); await settle(1500);
await view('v02-intent', { neu: p.locator('label').filter({ hasText: '새 PC 견적 보기' }).first() });
await p.click('input[name="onboarding-intent"][value="new"]', { force: true });
await p.waitForFunction(() => document.querySelector('.onboarding-page')?.dataset.onboardingStep === 'usecase');
await view('v03-usecase', { game: p.locator('label').filter({ has: p.locator('input[name="onboarding-usecase"][value="gaming"]') }).first() });
await p.click('input[name="onboarding-usecase"][value="gaming"]', { force: true });
await p.waitForFunction(() => document.querySelector('.onboarding-page')?.dataset.onboardingStep === 'gameTypes');
const aaa = p.locator('.onboarding-page button', { hasText: '모던 워페어' }).first();
await view('v04-games', { aaa });
await aaa.click(); await settle(400);
await view('v05-games-picked', { next: p.locator('.onboarding-cta', { hasText: '다음' }) });
await p.locator('.onboarding-cta', { hasText: '다음' }).click();
await p.waitForFunction(() => document.querySelectorAll('.onboarding-tier-button').length === 3);
await view('v06-budget', { qhd: p.locator('.onboarding-page label').filter({ hasText: /^QHD$/ }).first() });
await p.locator('.onboarding-page label').filter({ hasText: /^QHD$/ }).first().click(); await settle(800);
await view('v07-budget-qhd', { value: p.locator('.onboarding-tier-button', { hasText: '가성비' }) });
await p.locator('.onboarding-tier-button', { hasText: '가성비' }).click();
await p.waitForURL('**/build');
await p.waitForFunction(() => document.querySelectorAll('.build-workspace-parts .component-card.selected').length >= 6, null, { timeout: 30000 });
await settle(2500);
const rows = p.locator('.build-workspace-parts .component-card.selected');
const rt = {}; const n = await rows.count(); for (let i = 0; i < n; i++) rt['row' + i] = rows.nth(i);
await pageWithFixed('b08-build', { ...rt, up: p.getByText(/한 등급 위/).first() });
await p.getByText(/한 등급 위/).first().click(); await settle(2500);
await pageWithFixed('b09-build-up', { up: p.getByText(/한 등급 위/).first() });
meta.finish = await vrect(p.getByRole('button', { name: /견적 완성하기/ }));
await p.getByRole('button', { name: /견적 완성하기/ }).click();
await p.waitForFunction(() => (document.body.innerText || '').includes('호환') && !(document.body.innerText||'').includes('불러오'), null, { timeout: 60000 });
await settle(2000); await p.evaluate(() => scrollTo(0, 0)); await settle(500);
await view('v10-result', { ok: p.getByText(/모든 선택 부품이 호환됩니다/).first() });
await p.getByText('세부 정보', { exact: true }).first().click().catch(() => {}); await settle(2500);
for (const [name, text] of [['v11-trend', '견적 가격 변화'], ['v12-power', '전력/냉각 여유']]) {
  const el = p.getByText(text, { exact: true }).first();
  await el.evaluate((e) => { const r = e.getBoundingClientRect(); scrollTo(0, scrollY + r.top - 150); }); await settle(800);
  await view(name, { head: el });
}
await writeFile('promo5/m/meta.json', JSON.stringify(meta, null, 1));
await b.close();
