// 영상 이벤트에 맞춘 효과음 트랙 → sfx.wav (배경음악과 따로 믹스)
import { writeFile } from 'node:fs/promises';
const SR = 44100, DUR = 30.5, N = Math.floor(SR * DUR);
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

// ── 이벤트 배치 (promo5 render(t)와 동일) ─────────────
for (let i = 0; i < 12; i++) pop(.05 + i * .17, .75, 700 + (i % 4) * 140);
thump(.7, .9); swoosh(.5, .3, .6);
swoosh(2.5, .7, 1.2, -1); impact(2.85, 1); shimmer(2.9, .7);
swoosh(3.55, .55, 1, 1); pop(4.1, .6);
const TAPS = [4.8, 5.8, 6.8, 7.7, 8.3, 9.2, 9.9, 16.3, 18.2];
TAPS.forEach((t) => click(t, 1.3));
[5.15, 6.15, 7.15, 8.65, 11.3, 19.0].forEach((t) => swoosh(t - .03, .32, .75, 1));
[7.78, 9.28, 16.45].forEach((t) => pop(t, .6, 1200));
[5.8, 6.8, 7.7, 9.2, 9.9].forEach((t, i) => { swoosh(t + .05, .35, .5, -1); pop(t + .6, .9, 800 + i * 90); });
sweepTone(10.3, 10.85, 1.2); ding(10.85, 1.2);
impact(11.3, .8); for (let i = 0; i < 14; i++) pop(11.4 + i * .045, .35, 1500 + (i * 173) % 900); shimmer(11.4, 1.3, .9);
tickRoll(11.5, 12.7, 1, 1300, 2700);
swoosh(12.6, 2.2, .5, 1); swoosh(15.25, .7, .5, -1);
tickRoll(16.5, 17.5, 1, 1400, 2900); shimmer(17.45, 1);
sweepTone(18.45, 18.95, 1); ding(18.95, .9);
pop(19.3, 1, 900); pop(21.0, 1, 950); chime(22.6, 1.3); pop(22.6, .8, 1000);
swoosh(20.65, .45, .7, -1); swoosh(22.25, .45, .7, -1);
impact(24, .9); swoosh(23.95, .8, .9, -1);
pop(24.5, .9, 800); shimmer(24.55, 1); pop(25.0, .8, 900); pop(25.5, 1.1, 1000); click(26.2, .6);

let peak = 0; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i]); R[i] = Math.tanh(R[i]); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const g = .95 / peak;
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
await writeFile('sfx5.wav', buf);
console.log('sfx.wav peak', peak.toFixed(2));
