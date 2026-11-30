// PC Supporter 홍보 영상 — 40초 숏컷 버전
// 실제 앱(같은 origin iframe)을 전체 화면으로 띄우고, 카메라 줌·자막·커서를 무대에 그린 뒤
// CDP screencast 프레임을 ffconcat으로 내보낸다. 로딩 대기 구간은 squeeze로 압축한다.
import { chromium } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const B = process.env.BASE ?? 'http://127.0.0.1:5173';
const OUT = process.argv[2] ?? 'frames-fast';
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const APP_W = 1536, APP_H = 864, SCALE = 1.25; // → 1920×1080

const STAGE = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1920px;height:1080px;overflow:hidden;background:#0a1020;font-family:"Pretendard Variable",Pretendard,-apple-system,sans-serif}
#win{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;transition:transform var(--cd,900ms) cubic-bezier(.6,0,.2,1)}
#app{border:0;width:${APP_W}px;height:${APP_H}px;transform:scale(${SCALE});transform-origin:0 0;display:block;background:#f7f8fa}
#cursor{position:fixed;left:0;top:0;width:34px;height:34px;transform:translate(var(--x,960px),var(--y,700px));transition:transform var(--d,400ms) cubic-bezier(.65,0,.25,1),opacity .25s;z-index:20;filter:drop-shadow(0 3px 6px rgba(0,0,0,.3))}
.ripple{position:fixed;width:80px;height:80px;margin:-40px 0 0 -40px;border-radius:50%;border:4px solid rgba(49,130,246,.95);background:rgba(49,130,246,.2);animation:rip .5s ease-out forwards;z-index:19}
@keyframes rip{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
#cap{position:fixed;left:0;right:0;bottom:56px;display:flex;justify-content:center;z-index:25;pointer-events:none}
#cap .in{display:flex;align-items:center;gap:18px;color:#fff;background:rgba(10,16,32,.92);padding:20px 34px;border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.35);opacity:0;transform:translateY(18px) scale(.96);transition:all .32s cubic-bezier(.2,.8,.2,1)}
#cap .in.on{opacity:1;transform:none}
#cap .k{background:#3182f6;font-weight:800;font-size:22px;padding:8px 14px;border-radius:11px;letter-spacing:.03em}
#cap .t{font-size:40px;font-weight:800;letter-spacing:-.035em}
#cap .s{font-size:26px;color:#a9bad2;font-weight:600}
#glow{position:fixed;border-radius:16px;box-shadow:0 0 0 5px rgba(49,130,246,.9),0 0 0 18px rgba(49,130,246,.2),0 0 70px rgba(49,130,246,.5);opacity:0;transition:opacity .3s;z-index:18;pointer-events:none}
#glow.on{opacity:1}
#card{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;opacity:0;transition:opacity .4s;z-index:30;background:radial-gradient(1100px 700px at 50% 45%,#17284e 0%,#0a1222 60%,#050912 100%)}
#card.on{opacity:1}
#card .line{opacity:0;transform:translateY(26px) scale(.98);transition:all .55s cubic-bezier(.2,.8,.2,1)}
#card .line.on{opacity:1;transform:none}
.h{font-size:92px;font-weight:900;letter-spacing:-.045em;line-height:1.18}
.h b{background:linear-gradient(90deg,#5aa2ff,#a08cff);-webkit-background-clip:text;background-clip:text;color:transparent}
.eyebrow{font-size:30px;color:#8fb8ff;font-weight:700;margin-bottom:22px;letter-spacing:-.01em}
.sub{font-size:32px;color:#b6c3d9;margin-top:26px;font-weight:600}
.brandline{display:flex;align-items:center;gap:24px;font-size:84px;font-weight:900;letter-spacing:-.04em}
.brandline img{width:108px;height:108px}
.chips{display:flex;gap:14px;margin-top:40px}
.chips span{border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);padding:13px 24px;border-radius:999px;font-size:24px;color:#e1eaf8;font-weight:700}
</style></head><body>
<div id="win"><iframe id="app" src="about:blank"></iframe></div>
<div id="cap"><div class="in"></div></div>
<div id="glow"></div>
<svg id="cursor" viewBox="0 0 24 24" style="opacity:0"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.5 21.6 L14.4 20.3 L11.6 14.2 L17.8 14.2 Z" fill="#111827" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
<div id="card"></div>
<script>
const $ = (id) => document.getElementById(id);
window.__promo = {
  cursor(x, y, d) { const c = $('cursor'); c.style.setProperty('--d', d + 'ms'); c.style.setProperty('--x', (x - 6) + 'px'); c.style.setProperty('--y', (y - 4) + 'px'); },
  showCursor(v) { $('cursor').style.opacity = v ? '1' : '0'; },
  ripple(x, y) { const r = document.createElement('div'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 600); },
  caption(k, t, s) { const box = $('cap').firstElementChild; const show = () => { if (!t) return; box.innerHTML = (k ? '<span class="k">' + k + '</span>' : '') + '<span class="t">' + t + '</span>' + (s ? '<span class="s">' + s + '</span>' : ''); box.classList.add('on'); }; if (box.classList.contains('on')) { box.classList.remove('on'); setTimeout(show, 200); } else show(); },
  card(html) { const c = $('card'); if (!html) { c.classList.remove('on'); return; } c.innerHTML = html; c.classList.add('on'); [...c.querySelectorAll('.line')].forEach((l, i) => setTimeout(() => l.classList.add('on'), 120 + i * 260)); },
  // 화면 좌표 (cx, cy)를 중앙에 두고 s배 확대. 가장자리가 비지 않게 clamp.
  camera(cx, cy, s, d) { const w = $('win'); w.style.setProperty('--cd', d + 'ms'); let tx = 960 - s * cx, ty = 540 - s * cy; tx = Math.min(0, Math.max(1920 - 1920 * s, tx)); ty = Math.min(0, Math.max(1080 - 1080 * s, ty)); w.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; window.__cam = { tx, ty, s }; },
  glow(r) { const g = $('glow'); if (r) { Object.assign(g.style, { left: r.x - 8 + 'px', top: r.y - 8 + 'px', width: r.width + 16 + 'px', height: r.height + 16 + 'px' }); g.classList.add('on'); } else g.classList.remove('on'); },
};
</script></body></html>`;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'ko-KR' });
await context.route(B + '/__promo/stage', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: STAGE }));
// 앱의 View Transition이 iframe 안에서 headless Chromium을 크래시시키므로 녹화용 iframe에서만 끈다.
await context.addInitScript(() => { if (window !== window.top) Document.prototype.startViewTransition = undefined; });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

const frames = [];
const squeeze = [];
let recording = false;
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  if (!recording) return;
  const file = `f${String(frames.length).padStart(6, '0')}.jpg`;
  frames.push({ file, t: metadata.timestamp });
  await writeFile(join(OUT, file), Buffer.from(data, 'base64'));
});
const wait = (ms) => page.waitForTimeout(ms);
const P = (fn, ...args) => page.evaluate(([f, a]) => window.__promo[f](...a), [fn, args]);
const T0 = Date.now();
const cap = (k, t, s) => { console.log('cap', t, ((Date.now() - T0) / 1000).toFixed(1)); return P('caption', k, t, s); };
// 로딩 대기처럼 화면 변화가 지루한 구간을 sec초로 압축
async function fast(sec, fn) { const a = frames.length; await fn(); squeeze.push([a, frames.length, sec]); }

await page.goto(B + '/__promo/stage');
await page.evaluate(() => document.fonts.ready);
const app = page.frameLocator('#app');
const frame = () => page.mainFrame().childFrames()[0];
await page.evaluate((src) => { document.getElementById('app').src = src; }, B + '/');
await page.waitForFunction(() => document.getElementById('app').contentDocument?.readyState === 'complete');
await frame().waitForLoadState('networkidle');

// 무대 좌표(카메라 줌 전, 1920×1080 기준) — 카메라는 #win에만 걸리므로 줌 전 좌표 = 앱 좌표 × SCALE
async function stageRect(loc) {
  const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; });
  return { x: r.x * SCALE, y: r.y * SCALE, width: r.width * SCALE, height: r.height * SCALE };
}
// 줌 후 실제 화면 좌표
async function screenRect(loc) {
  const r = await stageRect(loc);
  const c = await page.evaluate(() => window.__cam ?? { tx: 0, ty: 0, s: 1 });
  return { x: r.x * c.s + c.tx, y: r.y * c.s + c.ty, width: r.width * c.s, height: r.height * c.s };
}
async function cam(loc, s, d = 700, dy = 0) { const r = await stageRect(loc); await P('camera', r.x + r.width / 2, r.y + r.height / 2 + dy, s, d); }
const camXY = (x, y, s, d = 700) => P('camera', x, y, s, d);

let cur = { x: 960, y: 760 };
async function moveTo(x, y, d = 380) { await P('cursor', x, y, d); cur = { x, y }; await wait(d + 30); }
async function click(loc, { d = 380, pause = 90 } = {}) {
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await wait(60);
  const r = await screenRect(loc);
  const x = r.x + r.width / 2, y = r.y + r.height / 2;
  await moveTo(x, y, d);
  await wait(pause);
  await P('ripple', x, y);
  await loc.evaluate((el) => { if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) el.focus(); else (el.closest('button,label,a') ?? el).click(); });
  await wait(120);
}
async function smoothScroll(to, ms) {
  await frame().evaluate(([to, ms]) => new Promise((res) => {
    const from = window.scrollY, t0 = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const p = Math.min(1, (now - t0) / ms); window.scrollTo(0, from + (to - from) * ease(p)); p < 1 ? requestAnimationFrame(step) : res(); };
    requestAnimationFrame(step);
  }), [to, ms]);
}
const step = (name) => frame().waitForFunction((n) => document.querySelector('.onboarding-page')?.dataset.onboardingStep === n, name);

await P('card', '<div></div>');
await wait(500);

// ── 인트로 (≈2.6s) ──────────────────────────────────────────
recording = true;
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await wait(150);
await P('card', `<div class="line eyebrow">부품 몰라도 괜찮아요</div><div class="line h">PC 견적, <b>4번 고르면 끝.</b></div>`);
await wait(2100);

// ── 홈 → 시작 ───────────────────────────────────────────────
const startBtn = app.getByRole('button', { name: /용도와 예산 정하기/ }).first();
await cam(startBtn, 1.5, 0, -60);
await P('card', '');
await P('showCursor', true);
await cap('', '용도와 예산만 고르면', '견적이 알아서 완성돼요');
await wait(500);
await click(startBtn);
await fast(0.2, async () => { await frame().waitForFunction(() => location.pathname === '/start' && document.querySelector('.onboarding-title')); await wait(700); });

// 온보딩 영역 확대 (가운데 컬럼)
const onb = app.locator('.onboarding-page');
await cam(app.locator('.onboarding-title').first(), 1.45, 450, 150);

// ── 1/4 견적 종류 ───────────────────────────────────────────
await cap('1', '새 PC 견적');
await wait(250);
await click(app.locator('label').filter({ hasText: '새 PC 견적 보기' }).first());
await fast(0.2, () => step('usecase'));
// ── 2/4 용도 ────────────────────────────────────────────────
await cap('2', '게임용');
await wait(250);
await click(app.locator('label').filter({ has: app.locator('input[name="onboarding-usecase"][value="gaming"]') }).first());
await fast(0.2, () => step('gameTypes'));
// ── 3/4 게임 ────────────────────────────────────────────────
await cap('3', '즐기는 게임', 'AAA 대작');
await wait(200);
await click(app.locator('.onboarding-page button', { hasText: '모던 워페어' }).first());
await click(app.locator('.onboarding-cta', { hasText: '다음' }));
await fast(0.2, () => frame().waitForFunction(() => document.querySelectorAll('.onboarding-tier-button').length === 3));
// ── 4/4 해상도·예산 ─────────────────────────────────────────
await frame().evaluate(() => window.scrollTo(0, 0));
await cam(app.locator('.onboarding-page label').filter({ hasText: /^QHD$/ }).first(), 1.3, 450, 190);
await cap('4', '해상도만 바꿔도', '예산·그래픽카드가 즉시 바뀌어요');
const resLabel = (name) => app.locator('.onboarding-page label').filter({ hasText: new RegExp(`^${name}$`) }).first();
await click(resLabel('4K'));
await wait(650);
await click(resLabel('QHD'));
await wait(550);
await click(app.locator('.onboarding-tier-button', { hasText: '가성비' }), { pause: 200 });
await fast(0.3, async () => {
  await frame().waitForURL('**/build');
  await frame().waitForFunction(() => document.querySelectorAll('.build-workspace-parts .component-card.selected').length >= 6, null, { timeout: 30000 });
});

// ── 완성된 견적 ─────────────────────────────────────────────
await camXY(960, 540, 1, 0);
await P('showCursor', false);
await cap('DONE', '견적 완성!', '가격 · 성능 · 호환성까지 한 번에');
await wait(900);
const summaryCard = app.getByText('추천 견적').first().locator('xpath=ancestor::*[contains(@class,"card") or self::section][1]');
await cam(summaryCard, 1.35, 900);
await wait(1800);
// 오른쪽 합계·성능
const totalCard = app.getByText('부품 합계').first().locator('xpath=ancestor::*[self::aside or self::section or contains(@class,"card")][1]');
await cam(totalCard, 1.5, 700);
await cap('', '게임 성능 · 프레임 안정성', '숫자로 바로 확인');
await wait(1500);
// 부품 리스트 빠르게
await camXY(960, 540, 1, 500);
await cap('', '모든 부품 실시간 최저가', '부품별 업·다운그레이드 가격 차이까지');
await smoothScroll(620, 1300);
await wait(700);
await smoothScroll(0, 700);
await wait(100);

// ── 한 등급 위 ──────────────────────────────────────────────
const tierUp = app.getByText(/한 등급 위/).first();
const tierCard = tierUp.locator('xpath=ancestor::*[self::button or self::a or contains(@class,"card")][1]');
await cam(summaryCard, 1.35, 500);
await wait(250);
await P('showCursor', true);
await cap('UP', '클릭 한 번에 한 등급 위로', '추가 비용 · 성능 차이 미리보기');
await wait(200);
await click(tierUp, { d: 450, pause: 400 });
await wait(900);
await cap('UP', 'RTX 5070 → 5070 Ti', '견적 전체가 다시 맞춰져요');
await wait(1900);

// ── AI 견적 상담 ────────────────────────────────────────────
await camXY(960, 540, 1, 450);
await cap('AI', 'AI 견적 상담', '지금 견적을 보고 바로 답해요');
await click(app.getByRole('button', { name: /AI 견적 상담/ }), { d: 450 });
await wait(350);
const panel = app.locator('.ai-chat-panel');
await cam(panel, 1.45, 550);
const box = app.locator('.ai-chat-panel textarea');
await click(box);
await box.pressSequentially('20만원 더 쓰면 뭘 바꾸면 좋을까요?', { delay: 28 });
await click(app.locator('.ai-chat-panel button[type=submit]'), { d: 250, pause: 60 });
await fast(0.7, () => app.locator('.ai-chat-bubble.assistant:not(.pending)').first().waitFor({ timeout: 120000 }));
await P('showCursor', false);
const msgs = app.locator('.ai-chat-messages');
await msgs.evaluate((el) => { const a = [...el.querySelectorAll('.ai-chat-bubble.assistant')].at(-1); el.scrollTo({ top: Math.max(0, a.offsetTop - 50), behavior: 'instant' }); });
await wait(2200);
await msgs.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
await wait(1100);
await app.getByRole('button', { name: '상담 창 닫기' }).evaluate((el) => el.click());

// ── 호환성 검사 ─────────────────────────────────────────────
await camXY(960, 540, 1, 400);
await P('showCursor', true);
await cap('CHECK', '견적 완성하기', '호환성 자동 검사');
await click(app.getByRole('button', { name: /견적 완성하기/ }), { d: 450 });
await fast(0.3, async () => {
  await frame().waitForURL(/\/result/, { timeout: 30000 }).catch(() => {});
  await frame().waitForFunction(() => (document.body.innerText || '').includes('모든 선택 부품이 호환됩니다') && !(document.body.innerText || '').includes('불러오'), null, { timeout: 60000 });
  await frame().evaluate(() => window.scrollTo(0, 0));
  await wait(400);
});
await P('showCursor', false);
const okHead = app.getByText('모든 선택 부품이 호환됩니다.', { exact: true }).first();
const oh = await stageRect(okHead);
await camXY(oh.x + 520, oh.y + 170, 1.45, 600);
await cap('CHECK', '호환성 문제 없음', '소켓 · 전력 · 크기 모두 확인');
await wait(2700);

// ── 아웃트로 ────────────────────────────────────────────────
await P('caption', '', '');
await P('card', `<div class="line brandline"><img src="${B}/favicon.svg">PC Supporter</div>
  <div class="line sub">고민은 짧게, 견적은 똑똑하게</div>
  <div class="line chips"><span>4번 선택</span><span>실시간 최저가</span><span>원클릭 등급 조정</span><span>AI 상담</span><span>호환성 검사</span></div>`);
await wait(3400);

await cdp.send('Page.stopScreencast');
recording = false;
await wait(200);

const end = frames.at(-1).t + 0.4;
const dur = frames.map((f, i) => (frames[i + 1]?.t ?? end) - f.t);
for (const [a, b, sec] of squeeze) { const tot = dur.slice(a, b).reduce((x, y) => x + y, 0); if (tot > sec) for (let i = a; i < b; i++) dur[i] *= sec / tot; console.log('squeezed', tot.toFixed(1), '->', sec); }
const lines = ['ffconcat version 1.0'];
frames.forEach((f, i) => { lines.push(`file ${f.file}`); lines.push(`duration ${dur[i].toFixed(4)}`); });
lines.push(`file ${frames.at(-1).file}`);
await writeFile(join(OUT, 'list.ffconcat'), lines.join('\n'));
console.log('frames', frames.length, 'duration', dur.reduce((x, y) => x + y, 0).toFixed(1) + 's');
await browser.close();
process.exit(0);
