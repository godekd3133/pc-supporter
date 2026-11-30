// 모션그래픽 페이지를 프레임 단위로 렌더 (결정적: render(t) 후 스크린샷)
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
const B = 'http://127.0.0.1:5173';
const ROOT = 'promo';
const [mode = 'preview', arg = ''] = process.argv.slice(2);
const FPS = 30, DUR = 40;
const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png' };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await ctx.route(B + '/__promo/**', async (route) => { const p = new URL(route.request().url()).pathname.replace('/__promo/', '') || 'index.html'; try { route.fulfill({ body: await readFile(join(ROOT, p)), contentType: types[extname(p)] ?? 'application/octet-stream' }); } catch { route.fulfill({ status: 404 }); } });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(B + '/__promo/index.html');
await page.evaluate(() => window.ready);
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
