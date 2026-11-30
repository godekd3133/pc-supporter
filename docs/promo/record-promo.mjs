// PC Supporter 홍보 시연 영상 녹화
// 1920×1080 무대 페이지 안에 실제 앱(iframe, 같은 origin)을 브라우저 창처럼 띄우고,
// 커서·자막·타이틀 카드는 무대에 그린다. CDP screencast 프레임을 모아 ffconcat으로 내보낸다.
import { chromium } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const B = process.env.BASE ?? 'http://127.0.0.1:5173';
const OUT = process.argv[2] ?? 'frames';
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// 앱 창: 1280×720 CSS px 를 1.25배 → 1600×900
const APP_W = 1280, APP_H = 720, SCALE = 1.25;
const WIN_X = 160, WIN_Y = 34, BAR = 40;

const STAGE = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>stage</title>
<link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1920px;height:1080px;overflow:hidden;background:#0a1020;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif}
#bg{position:fixed;inset:0;background:radial-gradient(1100px 620px at 20% 10%,rgba(49,130,246,.35),transparent 60%),radial-gradient(900px 600px at 90% 100%,rgba(140,110,255,.28),transparent 60%),linear-gradient(180deg,#0d1526,#070b16)}
#win{position:absolute;left:${WIN_X}px;top:${WIN_Y}px;width:${APP_W * SCALE}px;height:${APP_H * SCALE + BAR}px;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 40px 120px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08);transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .9s}
#win.hidden{transform:translateY(40px) scale(.97);opacity:0}
#bar{height:${BAR}px;background:#eef1f5;display:flex;align-items:center;padding:0 16px;gap:8px;border-bottom:1px solid #e1e5eb}
#bar i{width:13px;height:13px;border-radius:50%;display:block}
#url{margin-left:22px;flex:0 0 560px;height:26px;border-radius:8px;background:#fff;color:#4b5563;font-size:14px;display:flex;align-items:center;padding:0 12px;gap:8px}
#url b{color:#111827;font-weight:600}
#app{border:0;width:${APP_W}px;height:${APP_H}px;transform:scale(${SCALE});transform-origin:0 0;display:block;background:#f7f8fa}
#cursor{position:fixed;left:0;top:0;width:30px;height:30px;transform:translate(var(--x,960px),var(--y,600px));transition:transform var(--d,700ms) cubic-bezier(.65,0,.25,1),opacity .3s;z-index:20;filter:drop-shadow(0 3px 6px rgba(0,0,0,.3))}
.ripple{position:fixed;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid rgba(49,130,246,.9);background:rgba(49,130,246,.18);animation:rip .6s ease-out forwards;z-index:19}
@keyframes rip{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
#cap{position:absolute;left:0;right:0;top:${WIN_Y + APP_H * SCALE + BAR + 22}px;display:flex;justify-content:center}
#cap .in{display:flex;align-items:center;gap:16px;color:#fff;opacity:0;transform:translateY(14px);transition:all .5s cubic-bezier(.2,.8,.2,1)}
#cap .in.on{opacity:1;transform:none}
#cap .k{background:#3182f6;font-weight:800;font-size:17px;padding:7px 12px;border-radius:9px;letter-spacing:.04em}
#cap .t{font-size:30px;font-weight:800;letter-spacing:-.03em}
#cap .s{font-size:22px;color:#9fb0c8;font-weight:500}
#glow{position:fixed;border-radius:14px;box-shadow:0 0 0 4px rgba(49,130,246,.85),0 0 0 16px rgba(49,130,246,.2),0 0 60px rgba(49,130,246,.45);opacity:0;transition:opacity .45s;z-index:18;pointer-events:none}
#glow.on{opacity:1}
#card{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;opacity:0;transition:opacity .8s;z-index:30;background:radial-gradient(1100px 700px at 50% 45%,#16264a 0%,#0a1222 60%,#050912 100%)}
#card.on{opacity:1}
#card .line{opacity:0;transform:translateY(24px);transition:all 1s cubic-bezier(.2,.8,.2,1)}
#card .line.on{opacity:1;transform:none}
.eyebrow{font-size:24px;color:#7fb0ff;font-weight:700;letter-spacing:.16em;margin-bottom:26px}
.h{font-size:76px;font-weight:800;letter-spacing:-.04em;line-height:1.22}
.h b{background:linear-gradient(90deg,#5aa2ff,#a08cff);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{font-size:30px;color:#b6c3d9;margin-top:26px;font-weight:500;letter-spacing:-.01em}
.brandline{display:flex;align-items:center;gap:22px;font-size:72px;font-weight:800;letter-spacing:-.035em;color:#fff}
.brandline img{width:96px;height:96px;border-radius:22px}
.chips{display:flex;gap:16px;margin-top:44px}
.chips span{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);padding:13px 24px;border-radius:999px;font-size:22px;color:#dbe6f7;font-weight:600}
.num{font-size:150px;font-weight:900;letter-spacing:-.05em;line-height:1;background:linear-gradient(90deg,#5aa2ff,#a08cff);-webkit-background-clip:text;background-clip:text;color:transparent}
</style></head><body>
<div id="bg"></div>
<div id="win" class="hidden"><div id="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><div id="url">🔒 <b>pc-supporter</b><span id="path">/</span></div></div>
<iframe id="app" src="about:blank"></iframe></div>
<div id="cap"><div class="in"></div></div>
<div id="glow"></div>
<svg id="cursor" viewBox="0 0 24 24" style="opacity:0"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.5 21.6 L14.4 20.3 L11.6 14.2 L17.8 14.2 Z" fill="#111827" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
<div id="card"></div>
<script>
const $ = (id) => document.getElementById(id);
window.__promo = {
  cursor(x, y, d = 700) { const c = $('cursor'); c.style.setProperty('--d', d + 'ms'); c.style.setProperty('--x', (x - 5) + 'px'); c.style.setProperty('--y', (y - 3) + 'px'); },
  showCursor(v) { $('cursor').style.opacity = v ? '1' : '0'; },
  ripple(x, y) { const r = document.createElement('div'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700); },
  caption(k, t, s) { const box = $('cap').firstElementChild; const show = () => { if (!t) return; box.innerHTML = (k ? '<span class="k">' + k + '</span>' : '') + '<span class="t">' + t + '</span>' + (s ? '<span class="s">' + s + '</span>' : ''); box.classList.add('on'); }; if (box.classList.contains('on')) { box.classList.remove('on'); setTimeout(show, 320); } else show(); },
  card(html) { const c = $('card'); if (!html) { c.classList.remove('on'); return; } c.innerHTML = html; c.classList.add('on'); [...c.querySelectorAll('.line')].forEach((l, i) => setTimeout(() => l.classList.add('on'), 300 + i * 450)); },
  cardOff() { $('card').classList.remove('on'); },
  win(v) { $('win').classList.toggle('hidden', !v); },
  glow(r) { const g = $('glow'); if (r) { Object.assign(g.style, { left: r.x - 8 + 'px', top: r.y - 8 + 'px', width: r.width + 16 + 'px', height: r.height + 16 + 'px' }); g.classList.add('on'); } else g.classList.remove('on'); },
  path(p) { $('path').textContent = p; },
};
</script></body></html>`;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'ko-KR' });
await context.route(B + '/__promo/stage', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: STAGE }));
// 앱의 View Transition이 iframe 안에서 headless Chromium을 크래시시키므로 녹화용 iframe에서만 끈다.
await context.addInitScript(() => { if (window !== window.top) Document.prototype.startViewTransition = undefined; });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

// ── screencast ──────────────────────────────────────────────
const frames = [];
const squeeze = []; // [fromIdx, toIdx, seconds]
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

await page.goto(B + '/__promo/stage');
await page.evaluate(() => document.fonts.ready);
const appEl = page.locator('#app');
const app = page.frameLocator('#app');
const frame = () => page.mainFrame().childFrames()[0];
async function appGoto(path) {
  await page.evaluate((src) => { document.getElementById('app').src = src; }, B + path);
  await page.waitForFunction(() => document.getElementById('app').contentDocument?.readyState === 'complete');
  await frame().waitForLoadState('networkidle');
}
// 주소창 path 동기화
setInterval(() => { const f = frame(); if (f && f.url().startsWith('http')) P('path', new URL(f.url()).pathname).catch(() => {}); }, 300);

let cur = { x: 960, y: 620 };
async function moveTo(x, y, d = 750) { await P('cursor', x, y, d); cur = { x, y }; await wait(d + 60); }
async function center(loc) { await loc.scrollIntoViewIfNeeded(); await wait(120); const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; }
async function click(loc, { d = 800, pause = 220, force = false } = {}) {
  const { x, y } = await center(loc);
  await moveTo(x, y, d);
  await wait(pause);
  await P('ripple', x, y);
  await loc.evaluate((el) => { if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) el.focus(); else el.click(); });
  await wait(250);
}
async function smoothScroll(to, ms = 1400) {
  await frame().evaluate(([to, ms]) => new Promise((res) => {
    const from = window.scrollY, t0 = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const p = Math.min(1, (now - t0) / ms); window.scrollTo(0, from + (to - from) * ease(p)); p < 1 ? requestAnimationFrame(step) : res(); };
    requestAnimationFrame(step);
  }), [to, ms]);
}
async function glowOn(loc) { const b = await loc.boundingBox(); if (b) await P('glow', b); }
const cap = (k, t, s) => { console.log('cap', t, ((Date.now() - T0) / 1000).toFixed(1)); return P('caption', k, t, s); }; const T0 = Date.now();

// 앱 첫 화면을 미리 띄워 둔다 (타이틀 카드 뒤에서 로드)
await appGoto('/');
await P('card', '<div></div>');
await wait(900);

// ── 0. 인트로 ────────────────────────────────────────────────
recording = true;
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await wait(500);
await P('card', `<div class="line eyebrow">PC 견적, 아직도 몇 시간씩 고민하세요?</div>
  <div class="line h">수백 개 부품 · 호환성 · 가격 비교</div>
  <div class="line h"><b>이제 4번만 고르세요.</b></div>`);
await wait(3800);
await P('card', `<div class="line brandline"><img src="${B}/favicon.svg">PC Supporter</div>
  <div class="line sub">용도와 예산만 고르면, 완성된 견적이 바로 나옵니다</div>`);
await wait(3000);
await P('win', true);
await P('cardOff');
await wait(1000);
await P('showCursor', true);

// ── 1. 홈 ────────────────────────────────────────────────────
await cap('START', '용도와 예산 정하기', '부품을 몰라도 바로 시작');
await wait(1200);
await click(app.getByRole('button', { name: /용도와 예산 정하기/ }).first());
await frame().waitForFunction(() => location.pathname === '/start').catch(async (e) => { await page.screenshot({ path: 'fail.png' }); console.log('url', frame().url()); throw e; });
await wait(700);

// ── 2. 견적 종류 ─────────────────────────────────────────────
await cap('1 / 4', '어떤 견적이 필요하세요?', '새 PC 견적');
await wait(800);
await click(app.locator('label').filter({ hasText: '새 PC 견적 보기' }).first());
await frame().waitForFunction(() => document.querySelector('.onboarding-page')?.dataset.onboardingStep === 'usecase');
await wait(700);

// ── 3. 용도 ──────────────────────────────────────────────────
await cap('2 / 4', '어디에 쓰실 건가요?', '게임용');
await wait(800);
await click(app.locator('label').filter({ has: app.locator('input[name="onboarding-usecase"][value="gaming"]') }).first());
await frame().waitForFunction(() => document.querySelector('.onboarding-page')?.dataset.onboardingStep === 'gameTypes');
await wait(700);

// ── 4. 게임 종류 ─────────────────────────────────────────────
await cap('3 / 4', '주로 즐기는 게임', '스팀 · 콘솔 AAA 게임');
await wait(700);
await click(app.locator('.onboarding-page button', { hasText: '모던 워페어' }).first());
await wait(350);
await click(app.locator('.onboarding-cta', { hasText: '다음' }));
await frame().waitForFunction(() => document.querySelectorAll('.onboarding-tier-button').length === 3);
await wait(800);

// ── 5. 해상도·예산 ───────────────────────────────────────────
await cap('4 / 4', '해상도를 고르면', '예산과 그래픽카드가 즉시 맞춰져요');
await wait(700);
const resLabel = (name) => app.locator('.onboarding-page label').filter({ hasText: new RegExp(`^${name}$`) }).first();
await click(resLabel('4K'));
await wait(1100);
await click(resLabel('QHD'));
await wait(900);
await click(app.locator('.onboarding-tier-button', { hasText: '가성비' }), { d: 900, pause: 450 });
await frame().waitForURL('**/build');
await frame().waitForFunction(() => document.querySelectorAll('.build-workspace-parts .component-card.selected').length >= 6, null, { timeout: 30000 });
await wait(700);

// ── 6. 완성된 견적 ───────────────────────────────────────────
await cap('DONE', '4번의 선택으로 견적 완성', '가격 · 성능 · 호환성까지 한 화면에');
const summary = app.locator('.build-workspace-main').locator('section, div').filter({ hasText: '추천 견적' }).first();
await moveTo(1560, 260, 900);
await wait(2600);
await cap('', '모든 부품, 실시간 최저가로', '부품마다 업·다운그레이드 가격 차이까지');
await smoothScroll(470, 2200);
await wait(1300);
await smoothScroll(980, 2400);
await wait(1400);
await smoothScroll(0, 1500);
await wait(400);

// ── 7. 한 등급 위 ────────────────────────────────────────────
const tierUp = app.getByText(/한 등급 위/).first();
await cap('TIER UP', '클릭 한 번으로 한 등급 위로', '추가 비용과 성능 차이를 먼저 보여줘요');
const tc = await center(tierUp);
await moveTo(tc.x, tc.y, 900);
await wait(1600);
await P('ripple', cur.x, cur.y);
await tierUp.evaluate((el) => (el.closest('button') ?? el).click());
await wait(1500);
const totalBox = app.locator('text=부품 합계').first().locator('xpath=ancestor::*[contains(@class,"card") or self::section or self::aside][1]');
await glowOn(totalBox).catch(() => {});
await moveTo(1690, 300, 700);
await cap('TIER UP', 'RTX 5070 → RTX 5070 Ti', '견적 전체가 자동으로 다시 맞춰져요');
await wait(2900);
await P('glow', null);

// ── 8. AI 견적 상담 ──────────────────────────────────────────
await cap('AI', 'AI 견적 상담', '지금 견적을 보고 바로 답해요');
await click(app.getByRole('button', { name: /AI 견적 상담/ }));
await wait(900);
const box = app.locator('.ai-chat-panel textarea');
await click(box, { d: 700 });
await box.pressSequentially('20만원 더 쓰면 뭘 바꾸는 게 좋을까요?', { delay: 65 });
await wait(350);
await app.locator('.ai-chat-panel button[type=submit]').evaluate((el) => el.click());
await moveTo(cur.x + 120, cur.y + 60, 700);
const squeezeFrom = frames.length;
await app.locator('.ai-chat-bubble.assistant:not(.pending)').first().waitFor({ timeout: 120000 });
squeeze.push([squeezeFrom, frames.length, 2.0]);
await wait(1300);
const msgs = app.locator('.ai-chat-messages');
await msgs.evaluate((el) => { const a = [...el.querySelectorAll('.ai-chat-bubble.assistant')].at(-1); el.scrollTo({ top: Math.max(0, a.offsetTop - 60), behavior: 'smooth' }); });
await wait(3000);
await msgs.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
await wait(3000);
await click(app.getByRole('button', { name: '상담 창 닫기' }), { d: 700 });
await wait(600);

// ── 9. 견적 완성 / 호환성 검사 ───────────────────────────────
await cap('CHECK', '견적 완성하기', '구매 전 호환성을 자동으로 검사해요');
await click(app.getByRole('button', { name: /견적 완성하기/ }));
await frame().waitForURL(/\/result/, { timeout: 30000 }).catch(() => {});
const squeeze2 = frames.length;
await app.locator('[data-testid="result-findings"]').first().waitFor({ timeout: 60000 }).catch(() => {});
await frame().waitForFunction(() => !(document.body.innerText || '').includes('불러오는 중'), null, { timeout: 30000 }).catch(() => {});
squeeze.push([squeeze2, frames.length, 0.8]);
await smoothScroll(0, 300);
await wait(1200);
const okHead = app.getByText(/호환됩니다|호환 문제가 없어요/).first();
await glowOn(okHead.locator('xpath=ancestor::*[self::section or self::div][1]')).catch(() => {});
await moveTo(700, 330, 900);
await cap('CHECK', '호환성 문제 없음', '소켓 · 전력 · 크기까지 모두 확인 완료');
await wait(2600);
await P('glow', null);
await cap('LIST', '구매 목록까지 바로', '부품별 구매 진행 상황을 체크해요');
await smoothScroll(380, 2200);
await wait(2400);
await P('showCursor', false);

// ── 10. 아웃트로 ─────────────────────────────────────────────
await P('card', `<div class="line brandline"><img src="${B}/favicon.svg">PC Supporter</div>
  <div class="line sub">고민은 짧게, 견적은 똑똑하게</div>
  <div class="line chips"><span>4단계 견적 설정</span><span>실시간 최저가</span><span>원클릭 등급 조정</span><span>AI 견적 상담</span><span>호환성 자동 검사</span></div>`);
await wait(5200);

await cdp.send('Page.stopScreencast');
recording = false;
await wait(300);

const end = frames.at(-1).t + 0.5;
const dur = frames.map((f, i) => (frames[i + 1]?.t ?? end) - f.t);
for (const [a, b, sec] of squeeze) { const tot = dur.slice(a, b).reduce((x, y) => x + y, 0); if (tot > sec) for (let i = a; i < b; i++) dur[i] *= sec / tot; console.log('squeezed', tot.toFixed(1), '->', sec); }
const lines = ['ffconcat version 1.0'];
frames.forEach((f, i) => { lines.push(`file ${f.file}`); lines.push(`duration ${dur[i].toFixed(4)}`); });
lines.push(`file ${frames.at(-1).file}`);
await writeFile(join(OUT, 'list.ffconcat'), lines.join('\n'));
console.log('frames', frames.length, 'duration', dur.reduce((x, y) => x + y, 0).toFixed(1) + 's');
await browser.close();
process.exit(0);
