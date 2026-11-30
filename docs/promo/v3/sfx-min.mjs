// Kenney CC0 녹음 효과음으로 영상 이벤트 트랙 만들기 → sfx6.wav
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
const K = process.env.KENNEY;
const SR = 44100, DUR = 30.5, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const cache = {};
function load(name) {
  if (cache[name]) return cache[name];
  const file = name.startsWith('ui/') ? `${K}/kenney_ui-audio/Audio/${name.slice(3)}.ogg` : `${K}/kenney_interface-sounds/Audio/${name}.ogg`;
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 64 << 20 });
  const f = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  return (cache[name] = f);
}
// t초에 name을 db 크기, pan(-1~1)으로 배치
function put(t, name, db = 0, pan = 0) {
  const s = load(name), g = Math.pow(10, db / 20), s0 = Math.floor(t * SR);
  const gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan);
  for (let i = 0; i < s.length / 2; i++) { const j = s0 + i; if (j < 0 || j >= N) continue; L[j] += s[2 * i] * gl; R[j] += s[2 * i + 1] * gr; }
}
const ticks = (a, b, step, name, db0, db1) => { for (let t = a, i = 0; t < b; t += step, i++) put(t, name, db0 + (db1 - db0) * ((t - a) / (b - a)), i % 2 ? .25 : -.25); };

// 최소 효과음: 터치 · 완료 체크 · 견적 완성 · 호환 OK · CTA
[4.8, 5.8, 6.8, 7.7, 8.3, 9.2, 9.9, 16.3, 18.2].forEach((t) => put(t - .01, 'click_001', -14, .1));
put(10.85, 'confirmation_001', -12);
put(11.3, 'confirmation_003', -10);
put(18.95, 'confirmation_002', -13);
put(25.5, 'confirmation_004', -12);
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = peak > .95 ? .95 / peak : 1;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4); }
await writeFile('sfx7.wav', buf);
console.log('sfx7.wav peak', peak.toFixed(2), 'samples', Object.keys(cache).length);
