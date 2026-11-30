// 모션그래픽 페이지를 프레임 단위로 렌더 (결정적: render(t) 후 스크린샷)
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
const B = 'http://127.0.0.1:5173';
const ROOT = process.env.ROOT ?? 'promo';
const [mode = 'preview', arg = ''] = process.argv.slice(2);
const FPS = 30, DUR = Number(process.env.DUR ?? 40);
const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png' };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const PUB = '/Users/kimminkyu/Bagelcode/Repository_Personal/pc-supporter/public';
const types2 = { ...types, '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
// dev 서버 없이도 렌더되도록 페이지·폰트·로고를 모두 로컬 파일에서 응답한다.
await ctx.route(B + '/**', async (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  const file = path.startsWith('/__promo/') ? join(ROOT, path.replace('/__promo/', '') || 'index.html') : join(PUB, path);
  try { await route.fulfill({ body: await readFile(file), contentType: types2[extname(file)] ?? 'application/octet-stream' }); } catch { await route.fulfill({ status: 404, body: '' }); }
});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(B + '/__promo/index.html');
await page.evaluate(() => window.ready);
const fontOk = await page.evaluate(() => document.fonts.check('900 40px "Pretendard Variable"') && [...document.images].every((i) => i.complete && i.naturalWidth > 0));
if (!fontOk) throw new Error('폰트 또는 이미지가 로드되지 않았습니다.');
await page.waitForTimeout(500);
if (mode === 'preview') {
  await mkdir('pv', { recursive: true });
  for (const t of arg.split(',').map(Number)) { await page.evaluate((t) => render(t), t); await page.screenshot({ path: `pv/t${t}.jpg`, type: 'jpeg', quality: 80 }); }
} else {
  await mkdir(arg, { recursive: true });
  const N = FPS * DUR;
  const [from, to] = (process.argv[4] ?? `0-${N}`).split('-').map(Number);
  for (let i = from; i < Math.min(N, to); i++) { await page.evaluate((t) => render(t), i / FPS); await page.screenshot({ path: join(arg, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 }); if (i % 150 === 0) console.log('frame', i); }
}
await b.close();
