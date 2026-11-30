// 120BPM 40초 배경음악 합성 (영상 컷 타이밍에 맞춤) → music.wav
import { writeFile } from 'node:fs/promises';
const SR = 44100, DUR = 45.5, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const BEAT = 0.5;
const TAU = Math.PI * 2;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const lpA = (fc) => 1 - Math.exp(-TAU * fc / SR);
const add = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const CUTS = [6, 7.5, 14, 20.5, 27, 33.5, 40];
const GROOVE = [6, 40];
const kicks = [];

// ── 드럼 ──────────────────────────────────────────────────
function kick(t0, g = 1, len = .42) {
  kicks.push(t0);
  const s0 = Math.floor(t0 * SR); let ph = 0;
  for (let i = 0; i < len * SR; i++) { const t = i / SR; const f = 45 + 110 * Math.exp(-t * 28); ph += TAU * f / SR; const env = Math.exp(-t * 7.5); const click = i < 90 ? (1 - i / 90) * .35 : 0; add(s0 + i, (Math.sin(ph) * env + click * rnd()) * .9 * g); }
}
function clap(t0, g = 1) {
  const s0 = Math.floor(t0 * SR); let lp = 0, hp = 0;
  for (let i = 0; i < .22 * SR; i++) { const t = i / SR; const n = rnd(); lp += lpA(2400) * (n - lp); hp = n - lp; const burst = [0, .011, .022].reduce((a, d) => a + (t >= d ? Math.exp(-(t - d) * 90) : 0), 0) * .5 + Math.exp(-t * 18) * .6; const v = hp * burst * .32 * g; add(s0 + i, v * .9, v * 1.1); }
}
function hat(t0, g = 1, open = false) {
  const s0 = Math.floor(t0 * SR); let lp = 0; const dec = open ? 14 : 55;
  for (let i = 0; i < (open ? .25 : .06) * SR; i++) { const n = rnd(); lp += lpA(7000) * (n - lp); const v = (n - lp) * Math.exp(-(i / SR) * dec) * .13 * g; add(s0 + i, v * 1.15, v * .85); }
}
function crash(t0, g = 1) {
  const s0 = Math.floor(t0 * SR); let lp = 0;
  for (let i = 0; i < 2.2 * SR; i++) { const n = rnd(); lp += lpA(5000) * (n - lp); const v = (n - lp) * Math.exp(-(i / SR) * 2.2) * .16 * g; add(s0 + i, v * (1 + .3 * Math.sin(i * .0003)), v * (1 - .3 * Math.sin(i * .0003))); }
}
function boom(t0, g = 1) { // 저음 임팩트
  const s0 = Math.floor(t0 * SR); let ph = 0, lp = 0;
  for (let i = 0; i < 1.8 * SR; i++) { const t = i / SR; const f = 32 + 70 * Math.exp(-t * 9); ph += TAU * f / SR; const n = rnd(); lp += lpA(300) * (n - lp); add(s0 + i, (Math.sin(ph) * Math.exp(-t * 2.2) * .9 + lp * Math.exp(-t * 4) * .5) * g); }
  kicks.push(t0);
}
function riser(t0, t1, g = 1) {
  const s0 = Math.floor(t0 * SR), len = (t1 - t0) * SR; let lp = 0, ph = 0;
  for (let i = 0; i < len; i++) { const k = i / len; const n = rnd(); lp += lpA(300 + 9000 * k * k) * (n - lp); ph += TAU * (200 + 900 * k * k) / SR; const v = (lp * .55 + Math.sin(ph) * .08) * k * k * .5 * g; add(s0 + i, v * (1 - .4 * k), v * (1 + .4 * k) * .9); }
}
function whoosh(t0, g = 1) { // 단어 등장 효과
  const s0 = Math.floor(t0 * SR); let lp = 0;
  for (let i = 0; i < .35 * SR; i++) { const t = i / SR; const n = rnd(); lp += lpA(600 + 3000 * Math.exp(-t * 8)) * (n - lp); const v = lp * Math.exp(-t * 9) * .5 * g; add(s0 + i, v, v * .8); }
}
function chime(t0, g = 1) { const s0 = Math.floor(t0 * SR); for (let i = 0; i < 1.2 * SR; i++) { const t = i / SR; const v = (Math.sin(TAU * 1318.5 * t) + .6 * Math.sin(TAU * 1975.5 * t) * Math.exp(-t * 2) + .4 * Math.sin(TAU * 2637 * t)) * Math.exp(-t * 3.2) * .07 * g; add(s0 + i, v, v); add(s0 + Math.floor(.12 * SR) + i, v * .5, v * .5); } }
function clickfx(t0, g = 1) { const s0 = Math.floor(t0 * SR); for (let i = 0; i < .05 * SR; i++) { const t = i / SR; add(s0 + i, (Math.sin(TAU * 1800 * t) * .5 + rnd() * .5) * Math.exp(-t * 120) * .25 * g); } }
function tick(t0, g = 1) { const s0 = Math.floor(t0 * SR); for (let i = 0; i < .03 * SR; i++) add(s0 + i, Math.sin(TAU * 2400 * i / SR) * Math.exp(-i / SR * 160) * .08 * g); }

// ── 화성 (Am – F – C – G, 마디 = 2초) ─────────────────────
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const ROOTS = [45, 41, 48, 43];
const chordAt = (t) => Math.floor(t / 2) % 4;

// 패드: 디튠 톱니 3개 × 화음, 로우패스 + 느린 어택
function pad(t0, t1, gFn, cutFn) {
  const s0 = Math.floor(t0 * SR), s1 = Math.floor(t1 * SR);
  const phases = new Array(24).fill(0).map(() => Math.random());
  let lpl = 0, lpr = 0;
  for (let i = s0; i < s1; i++) {
    const t = i / SR; const c = CHORDS[chordAt(t)];
    let l = 0, r = 0, k = 0;
    for (const m of [...c, c[0] + 12]) for (const d of [-0.11, 0, 0.12]) { const f = mtof(m) * Math.pow(2, d / 12); phases[k] = (phases[k] + f / SR) % 1; const v = 2 * phases[k] - 1; if (d < 0) l += v; else if (d > 0) r += v; else { l += v * .5; r += v * .5; } k++; }
    const a = lpA(cutFn(t)); lpl += a * (l - lpl); lpr += a * (r - lpr);
    const g = gFn(t) * .045; add(i, lpl * g, lpr * g);
  }
}
// 베이스: 8분음표 펄스
function bass(t0, t1, g = 1) {
  let ph = 0, lp = 0;
  for (let i = Math.floor(t0 * SR); i < t1 * SR; i++) {
    const t = i / SR; const f = mtof(ROOTS[chordAt(t)]);
    ph = (ph + f / SR) % 1; const saw = 2 * ph - 1; const sub = Math.sin(TAU * ph);
    const pos = (t % (BEAT / 2)) / (BEAT / 2); const env = Math.exp(-pos * 3.2);
    lp += lpA(380 + 900 * env) * (saw - lp);
    add(i, (lp * .5 + sub * .5) * env * .32 * g);
  }
}
// 아르페지오 (16분음표, 화음 톤)
function arp(t0, t1, g = 1) {
  const step = BEAT / 4; const pattern = [0, 1, 2, 3, 2, 1, 0, 2];
  for (let t = t0, n = 0; t < t1 - .01; t += step, n++) {
    const c = CHORDS[chordAt(t)]; const m = [...c, c[0] + 12][pattern[n % 8]] + 12;
    const s0 = Math.floor(t * SR), f = mtof(m); let ph = 0;
    const pan = (n % 2 ? .7 : 1.3);
    for (let i = 0; i < .2 * SR; i++) { ph += f / SR; const v = (Math.sin(TAU * ph) + .3 * Math.sin(TAU * ph * 2)) * Math.exp(-(i / SR) * 14) * .06 * g; add(s0 + i, v * pan, v * (2 - pan)); }
  }
}

// ── 배치 ──────────────────────────────────────────────────
// 인트로 (0–6): 어두운 패드 + 틱, 질문마다 whoosh + 저음 펄스
pad(0, 6.2, (t) => Math.min(1, t / 1.0) * .9, (t) => 450 + t * 180);
for (let t = 0; t < 5.2; t += BEAT / 2) tick(t, t % BEAT === 0 ? 1 : .45);
[1.0, 1.8, 2.6, 3.4, 4.2].forEach((t, i) => { whoosh(t, .9 + i * .08); kick(t + .01, .45 + i * .06, .3); });
riser(3.4, 5.2, 1.2);
boom(5.2, 1.0);
for (let t = 5.25; t < 6; t += BEAT / 4) clap(t, .2 + (t - 5.25) * .8);
// 그루브 (6–40)
pad(6, 40.2, () => 1, (t) => 2600 + 900 * Math.sin(t * .4));
bass(6, 40, 1);
arp(14, 40, 1);
for (let t = GROOVE[0]; t < GROOVE[1] - .01; t += BEAT) {
  const pre = CUTS.some((c) => c > t && c - t <= BEAT + .001 && c !== 40 && c !== 7.5);
  kick(t, 1);
  const beatNo = Math.round(t / BEAT) % 4;
  if (beatNo === 1 || beatNo === 3) clap(t, .9);
  hat(t + BEAT / 2, .9, (Math.round(t / BEAT) % 2) === 1);
  hat(t + BEAT / 4, .45); hat(t + BEAT * .75, .45);
  if (pre) for (let k = 0; k < 4; k++) clap(t + k * BEAT / 4, .35 + k * .15);
}
crash(6, 1); boom(6, .6);
for (const c of [7.5, 14, 20.5, 27, 33.5]) { crash(c, .75); whoosh(c - .05, .8); if (c !== 7.5) riser(c - 1.5, c, .7); }
// 클릭 / 알림 효과음
[10.1, 16.4, 17.4, 18.4, 23.1, 30.1].forEach((t) => clickfx(t, 1));
chime(36.8, 1.2);
// 아웃트로 (40–45)
boom(40, 1.2); crash(40, 1);
pad(40, 45.5, (t) => Math.max(0, 1.2 - (t - 40) / 4.8), (t) => 3000 - (t - 40) * 400);
arp(40, 42, .6);

// ── 사이드체인 + 딜레이 + 마스터 ──────────────────────────
kicks.sort((a, b) => a - b);
// 패드/베이스를 따로 분리하지 않았으므로, 전체에 약한 펌핑만 건다
let ki = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR; while (ki + 1 < kicks.length && kicks[ki + 1] <= t) ki++;
  const dt = kicks[ki] !== undefined && kicks[ki] <= t ? t - kicks[ki] : 9;
  const duck = 1 - .18 * Math.exp(-dt / .09) * (dt > .012 ? 1 : 0);
  L[i] *= duck; R[i] *= duck;
}
// 스테레오 딜레이 (3/8박)
const D = Math.floor(SR * BEAT * .75);
for (let i = D; i < N; i++) { const l = L[i - D], r = R[i - D]; L[i] += r * .18; R[i] += l * .18; }
// 페이드 + 소프트 클립 + 노멀라이즈
let peak = 0;
for (let i = 0; i < N; i++) { const t = i / SR; const f = Math.min(1, t / .05) * (t > 44.2 ? Math.max(0, 1 - (t - 44.2) / 0.9) : 1); L[i] = Math.tanh(L[i] * 1.2 * f); R[i] = Math.tanh(R[i] * 1.2 * f); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const g = .89 / peak;
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
await writeFile('music2.wav', buf);
console.log('music.wav', DUR + 's', 'peak', peak.toFixed(2));
