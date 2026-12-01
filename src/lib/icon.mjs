// Pack icon: a stone castle on a green hill at sunset, a blue-and-gold banner flying
// from its tower, and a crossed sword in front. Drawn at 32x32 and scaled up.
import { PNG } from 'pngjs';
import { hex, mix } from './texture.mjs';

export function packIcon(scale = 8) {
  const N = 32;
  const px = Array.from({ length: N }, () => new Array(N));
  const sky = [hex('#2a3a7a'), hex('#c8607a'), hex('#f8b860')];
  for (let y = 0; y < N; y++) {
    const t = y / 22;
    const c = t < 0.55 ? mix(sky[0], sky[1], t / 0.55) : mix(sky[1], sky[2], Math.min(1, (t - 0.55) / 0.45));
    for (let x = 0; x < N; x++) px[y][x] = c;
  }
  const set = (x, y, c) => { if (y >= 0 && y < N && x >= 0 && x < N) px[y][x] = typeof c === 'string' ? hex(c) : c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, typeof c === 'function' ? c(x, y) : c); };
  // The setting sun.
  for (let y = 14; y < 24; y++) for (let x = 20; x < 30; x++) if (Math.hypot(x - 25, y - 21) < 4) set(x, y, '#ffe8a0');
  // The hill.
  for (let y = 20; y < N; y++) for (let x = 0; x < N; x++) {
    const top = 23 + Math.round(2.5 * Math.cos((x - 14) / 7));
    if (y >= top) set(x, y, y === top ? '#6ab04a' : (x + y) % 5 === 0 ? '#3a7a2a' : '#4a8e36');
  }
  // Stone with a little shading in the courses.
  const stone = (x, y) => ((y % 3 === 0) || ((x + (Math.floor(y / 3) % 2) * 2) % 4 === 0) ? '#7e7a72' : (x + y) % 7 === 0 ? '#b8b2a6' : '#a49e92');
  // Curtain wall with crenellations, two towers and a tall keep.
  rect(4, 15, 27, 24, stone);
  for (let x = 4; x <= 27; x += 2) set(x, 14, stone(x, 14));
  rect(2, 10, 8, 24, stone);
  rect(23, 10, 29, 24, stone);
  for (const x0 of [2, 23]) for (let x = x0; x <= x0 + 6; x += 2) set(x, 9, stone(x, 9));
  rect(12, 5, 19, 24, stone);
  for (let x = 12; x <= 19; x += 2) set(x, 4, stone(x, 4));
  // The gate, windows and arrow slits.
  rect(14, 19, 17, 24, '#2a1e16');
  set(14, 18, '#2a1e16'); set(17, 18, '#2a1e16'); set(15, 17, '#2a1e16'); set(16, 17, '#2a1e16');
  for (let y = 19; y <= 24; y += 2) for (let x = 14; x <= 17; x++) set(x, y, '#4a4c52');
  for (const x of [14, 17]) for (let y = 19; y <= 24; y++) set(x, y, '#4a4c52');
  rect(15, 9, 16, 11, '#ffd070');
  for (const x of [5, 26]) rect(x, 13, x, 15, '#2a1e16');
  // The banner on the keep: a pole and a blue flag with a golden cross.
  for (let y = 0; y <= 4; y++) set(15, y, '#5a3a20');
  rect(16, 0, 21, 3, (x, y) => (x === 18 || y === 1 ? '#f0c030' : '#2a48a8'));
  set(22, 1, '#2a48a8'); set(22, 2, '#2a48a8');
  // A sword in front, point up, with a golden guard.
  for (let y = 18; y <= 29; y++) set(9, y, y < 26 ? (y % 2 ? '#e8eef6' : '#c8ced8') : '#4a2e1a');
  rect(7, 26, 11, 26, '#f0c030');
  set(9, 30, '#f0c030');

  const png = new PNG({ width: N * scale, height: N * scale });
  for (let y = 0; y < N * scale; y++) for (let x = 0; x < N * scale; x++) {
    png.data.set(px[Math.floor(y / scale)][Math.floor(x / scale)], (y * N * scale + x) * 4);
  }
  return PNG.sync.write(png);
}
