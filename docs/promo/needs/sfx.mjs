// 영상 이벤트에 맞춘 효과음 트랙 → sfx.wav (배경음악과 따로 믹스)
import { writeFile } from 'node:fs/promises';
const SR = 44100, DUR = 45.5, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const TAU = Math.PI * 2;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const lpA = (fc) => 1 - Math.exp(-TAU * fc / SR);
const add = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
const at = (t) => Math.floor(t * SR);

function pop(t0, g = 1, f0 = 900) { // 카드/칩 등장
  const s0 = at(t0); let ph = 0;
  for (let i = 0; i < .14 * SR; i++) { const t = i / SR; const f = f0 * (1 + 1.2 * Math.exp(-t * 60)); ph += TAU * f / SR; const v = Math.sin(ph) * Math.exp(-t * 32) * .5 * g + (i < 60 ? rnd() * .3 * (1 - i / 60) * g : 0); add(s0 + i, v, v); }
}
function click(t0, g = 1) { // UI 클릭
  const s0 = at(t0); let lp = 0;
  for (let i = 0; i < .07 * SR; i++) { const t = i / SR; const n = rnd(); lp += lpA(5000) * (n - lp); const v = (Math.sin(TAU * 2200 * t) * .6 + lp * .8) * Math.exp(-t * 90) * .6 * g; add(s0 + i, v, v); }
  pop(t0 + .005, .5 * g, 1400);
}
function swoosh(t0, dur = .45, g = 1, dir = 1) { // 장면 전환 / 이동
  const s0 = at(t0), n = dur * SR; let lp = 0, bp = 0;
  for (let i = 0; i < n; i++) { const k = i / n; const env = Math.sin(Math.PI * k) ** 1.6; const fc = 400 + 5000 * (dir > 0 ? k : 1 - k); const x = rnd(); lp += lpA(fc) * (x - lp); bp += lpA(fc * .4) * (lp - bp); const v = (lp - bp) * env * 1.3 * g; const pan = dir > 0 ? k : 1 - k; add(s0 + i, v * (1.2 - pan * .8), v * (.4 + pan * .8)); }
}
function whooshIn(t0, g = 1) { swoosh(t0 - .22, .38, g, 1); }
function thump(t0, g = 1) { const s0 = at(t0); let ph = 0; for (let i = 0; i < .3 * SR; i++) { const t = i / SR; ph += TAU * (60 + 140 * Math.exp(-t * 30)) / SR; add(s0 + i, Math.sin(ph) * Math.exp(-t * 12) * .8 * g); } }
function impact(t0, g = 1) { thump(t0, 1.2 * g); const s0 = at(t0); let lp = 0; for (let i = 0; i < 1.2 * SR; i++) { const t = i / SR; const x = rnd(); lp += lpA(1800) * (x - lp); const v = lp * Math.exp(-t * 5) * .7 * g; add(s0 + i, v, v * .9); } }
function shimmer(t0, g = 1, dur = .6) { // 반짝임
  for (let k = 0; k < 9; k++) { const tt = t0 + k * dur / 9 + (rnd() * .02); const f = 2600 + ((k * 397) % 2400); const s0 = at(tt); const pan = .5 + .45 * Math.sin(k * 1.7); for (let i = 0; i < .18 * SR; i++) { const t = i / SR; const v = Math.sin(TAU * f * t) * Math.exp(-t * 22) * .18 * g; add(s0 + i, v * (1.3 - pan), v * (.3 + pan)); } }
}
function tickRoll(t0, t1, g = 1, f0 = 1500, f1 = 2600) { // 숫자 카운트
  for (let t = t0, n = 0; t < t1; t += .045, n++) { const k = (t - t0) / (t1 - t0); const f = f0 + (f1 - f0) * k; const s0 = at(t); for (let i = 0; i < .025 * SR; i++) { const tt = i / SR; add(s0 + i, Math.sin(TAU * f * tt) * Math.exp(-tt * 200) * .3 * g); } }
}
function typeTicks(t0, count, step, g = 1) { for (let i = 0; i < count; i++) { const s0 = at(t0 + i * step); const f = 3000 + (i % 3) * 300; for (let j = 0; j < .015 * SR; j++) { const tt = j / SR; add(s0 + j, (Math.sin(TAU * f * tt) * .5 + rnd() * .5) * Math.exp(-tt * 300) * .18 * g); } } }
function ding(t0, g = 1) { const s0 = at(t0); for (let i = 0; i < .9 * SR; i++) { const t = i / SR; const v = (Math.sin(TAU * 1760 * t) + .5 * Math.sin(TAU * 2640 * t)) * Math.exp(-t * 5) * .22 * g; add(s0 + i, v, v); } }
function chime(t0, g = 1) { [0, .11].forEach((d, j) => { const s0 = at(t0 + d); const f = j ? 1975.5 : 1318.5; for (let i = 0; i < 1.1 * SR; i++) { const t = i / SR; const v = (Math.sin(TAU * f * t) + .35 * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * 3.5) * .25 * g; add(s0 + i, v, v); } }); }
function sweepTone(t0, t1, g = 1) { const s0 = at(t0), n = (t1 - t0) * SR; let ph = 0; for (let i = 0; i < n; i++) { const k = i / n; ph += TAU * (300 + 900 * k * k) / SR; const v = (Math.sin(ph) + .3 * Math.sin(ph * 2)) * Math.sin(Math.PI * k) * .09 * g; add(s0 + i, v, v); } }

// ── 이벤트 배치 (영상 render(t) 타임라인과 동일) ─────────────
[1.0, 1.8, 2.6, 3.4, 4.2].forEach((t, i) => { whooshIn(t, 1 + i * .08); thump(t, .5); typeTicks(t, 10, .018, .7); });
impact(5.2, 1); shimmer(5.3, .9);
impact(6.0, 1.1); shimmer(6.1, 1); swoosh(5.8, .4, .8, -1);
const QA = [7.5, 14, 20.5, 27, 33.5];
const QLEN = [11, 11, 13, 16, 10];
QA.forEach((qa, i) => { swoosh(qa - .2, .45, 1.1, 1); thump(qa, .7); typeTicks(qa + .05, QLEN[i], .028, .9); swoosh(qa + 1.0, .5, .5, -1); pop(qa + 3.2, .7, 700); });
// Q1 가성비
[8.9, 9.05, 9.2].forEach((t) => pop(t, 1));
click(10.1, 1.2); shimmer(10.15, 1);
for (let i = 0; i < 8; i++) pop(11.3 + i * .12, .6, 1000 + i * 60);
// Q2 게임
swoosh(15.2, .4, .7); pop(15.6, .8); pop(15.8, .8);
[16.4, 17.4, 18.4].forEach((t) => { click(t, 1.2); swoosh(t + .02, .3, .4); tickRoll(t + .05, t + .55, .8); });
// Q3 업그레이드
pop(21.7, 1); pop(21.85, 1);
click(23.1, 1.2); swoosh(23.2, .4, .8, 1); tickRoll(23.3, 24.5, 1, 1400, 2800); pop(24.4, 1.1, 1100); shimmer(24.45, 1.1);
// Q4 파워
pop(28.2, 1); swoosh(28.3, .5, .6); tickRoll(28.4, 29.1, .7, 1200, 1800);
click(30.1, 1.2); swoosh(30.15, .35, .6, 1); tickRoll(30.3, 31.0, 1, 1500, 2500); ding(31.4, 1.1); shimmer(31.42, .9); pop(31.6, .8);
// Q5 가격
swoosh(34.7, .45, .8); sweepTone(35.2, 36.6, 1); chime(36.8, 1.3); shimmer(36.85, 1);
[37.4, 37.65, 37.9].forEach((t) => pop(t, .8, 950));
// 아웃트로
impact(40, 1.1); swoosh(39.8, .4, .8, -1); shimmer(40.65, 1.1, .8); swoosh(40.55, .5, .6);
for (let i = 0; i < 6; i++) pop(41.4 + i * .15, .7, 900 + i * 70);

let peak = 0; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i]); R[i] = Math.tanh(R[i]); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const g = .95 / peak;
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
await writeFile('sfx.wav', buf);
console.log('sfx.wav peak', peak.toFixed(2));
