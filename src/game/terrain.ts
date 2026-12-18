import { rand, type Area } from './world';

// Shadow, fracture, rock, facet, highlight, sod edge, ground, tuft.
const palettes = [
  '241f30 3e3437 655049 8a6954 b39768 465d29 81ad43 c8d558',
  '161d29 2d3234 494541 686250 929264 20422b 468049 95b55e',
  '292031 473441 6a4740 916045 c28653 704325 b38535 f8bb4a',
  '221e2d 403039 644c44 906854 c99869 685044 937560 e0ba88',
  '122330 223538 40514a 586c55 869361 255723 65ae35 c3e450',
  '412435 68333a a35336 c97240 ec9954 b96d3e edb560 ffe194',
  '15243f 283756 435d80 6483ab 91bade 729bcc c9e1fa f4fcff',
  '170f20 2c1c2d 49303b 694349 965044 502533 75505a ff7629',
  '100f29 25204b 353565 504b8c 7058a1 203674 34798e 71ece3',
  '272233 483844 69504c 856e5a b4936c 586631 89a954 e9d380',
].map((row) => row.split(' ').map((color) => '#' + color));
type C = CanvasRenderingContext2D;
const T = 24;
function block(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// The cliff top is a continuous shelf. Vertical joints belong to individual
// rocks and run down from its rim, never through the grass or stair opening.
function shelf(
  c: C,
  m: Area,
  x: number,
  y: number,
  width: number,
  drop: number,
  depth: number,
  stair?: number,
) {
  const p = palettes[m.region],
    r = rand(203 + x * 31 + y),
    roll = (v: number) => Math.floor(r() * v);
  const fill = (a: number, b: number, w: number, h: number, i: number) => block(c, a, b, w, h, p[i]);
  const left = x + 4,
    right = x + width - 4,
    base = y + depth + drop;
  const cut = (j: number) => Math.max(0, Math.min(24, Math.min(j - left, right - j)));
  for (let j = left; j < right; j += 2) {
    const edge = 24 - cut(j);
    const start =
      y + Math.floor((edge * edge) / 31) + roll(2) + Math.floor(3 * Math.sin(j / 17) + 2 * Math.sin(j / 9));
    const foot = base - Math.floor((edge * edge) / 24) + roll(3);
    block(c, j, start, 2, foot - start + 10 + roll(5), '#21152552');
    block(c, j, foot - 5, 2, 10 + roll(3), '#150d2666');
    fill(j, start, 2, foot - start, 0);
    fill(j, start + 2, 2, foot - start - 5, 5);
    if (edge < 22) fill(j, start + 5, 2, foot - start - 12, 6);
    if (edge < 20) fill(j, start + 4, 2, 2, 7);
  }
  for (let n = 0; n < (width * depth) / 76; n++) {
    const a = left + 7 + roll(width - 25),
      b = y + 10 + roll(depth - 13);
    if (b - y < 24 - cut(a)) continue;
    fill(a, b, 1 + roll(5), 1 + r(), r() < 0.66 ? 5 : 7);
    if (r() < 0.15) {
      fill(a + 1, b - 2, 2, 3, 5);
      fill(a + 3, b - 4, 1, 3, 7);
    }
  }
  // Build overlapping basalt columns. Each has a sunward bevel, a dark
  // crevice on the right, and a short run of loose stone at the foot.
  for (let a = left; a < right;) {
    const size = Math.min(right - a, 10 + roll(15));
    const step = roll(7),
      slope = roll(4) - 2,
      rise = roll(6);
    for (let j = 0; j < size; j += 2) {
      const u = a + j,
        edge = 24 - cut(u);
      const foot = base - Math.floor((edge * edge) / 24) - roll(3) - Math.max(0, 4 - j, j - size + 5);
      const top = y + depth + Math.floor(4 * Math.sin(u / 19)) + roll(2) - rise;
      const bevel = j < 2 ? 1 : j < size * 0.28 ? 3 : j < size * 0.7 ? 2 : j >= size - 2 ? 0 : 1;
      fill(u, top, 2, foot - top, bevel);
      const fracture = top + Math.floor((foot - top) * 0.35) + step + Math.floor((j * slope) / 5);
      fill(u, fracture, 2, Math.max(1, foot - fracture), Math.max(0, bevel - 1));
      fill(u, fracture + 2, 2, Math.max(1, foot - fracture - 6), bevel);
      fill(u, fracture + 2, 2, 2, Math.min(4, bevel + 1));
      fill(u, top, 2, roll(9) + 6, Math.max(0, bevel - 1));
      if (r() < 0.6) fill(u, top + 7 + roll(12), 2, roll(7) + 2, Math.min(4, bevel + 1));
      if (foot > top + 12) {
        fill(u, foot - 4, 2, 5, 0);
        if (j < size * 0.65) fill(u, foot - 9 + roll(4), 2, 4, Math.max(1, bevel - 1));
        if (r() < 0.5) fill(u, foot - 12 - roll(6), 2, 3, Math.min(4, bevel + 1));
      }
      fill(u, top - 4, 2, 7 + roll(5), 5);
      fill(u, top - 5, 2, 6 + roll(4), 6);
      if (r() < 0.73) fill(u, top - 3 + roll(4), 2, 2, 7);
      if (r() < 0.15) fill(u, top + 2, 1, 4 + roll(9), 7);
    }
    if (size > 8) {
      const by = base - 3 + roll(5) - Math.floor((24 - cut(a + 4)) ** 2 / 24);
      fill(a, by, 9, 4, 0);
      fill(a + 1, by - 2, 6, 4, 2);
      fill(a + 2, by - 2, 3, 1, 4);
    }
    a += size;
  }
  if (stair === undefined) return;
  const start = base - drop - 6;
  block(c, stair - 4, start, 56, drop + 10, p[0]);
  for (let k = 0; k < 9; k++) {
    const a = stair + 3 - Math.floor(k / 2),
      b = start + 6 * k,
      w = 42 + 2 * Math.floor(k / 2);
    fill(a, b, w, 6, 1);
    fill(a, b, w, 4, 3);
    fill(a + 1, b, w - 2, 1, 4);
    fill(a + roll(w - 5), b + 2, 4, 1, 2);
    for (const dx of [-3, w]) {
      fill(a + dx, b, 3, 5, 2);
      fill(a + dx, b, 3, 1, 4);
    }
  }
}

type Detail = (key: string, x: number, y: number, h: number) => void;
export function highGround(c: C, m: Area, detail: Detail) {
  for (const o of m.terraces) shelf(c, m, o.x * T, o.y * T, o.w * T, 48, 96, o.stair * T);
  const i = m.region;
  const rubble = ['p3', 'p3', 'p3', 'p3', 'l7', 't11', 'l11', 't16', 't17', 'p3'][i];
  const foliage = ['l3', 'l3', 't6', 'p2', 'l7', 'l9', 't14', 't16', 'l14', 'p1'][i];
  const crown = ['t4', 'l0', 'l4', 'p20', 'l6', 't11', 'l10', 't16', 'l14', 't19'][i];
  for (const o of m.terraces) {
    const r = rand(o.x * 31 + o.y);
    for (let k = 0; k < o.w; k++) {
      const x = (o.x + k + 0.5) * T;
      if (Math.abs(x - (o.stair + 1) * T) > 38 && r() < 0.72)
        detail(r() < 0.5 ? rubble : foliage, x, (o.y + 6) * T + 4, 10 + Math.floor(r() * 16));
      if (k % 3 === 0) detail(foliage, x, (o.y + 4) * T - 4, 10 + Math.floor(r() * 13));
    }
  }
  for (const o of m.sites)
    if (o.inset) {
      const x = (o.x + 0.5) * T,
        y = o.y * T;
      shelf(c, m, x - 84, y - 96, 168, 70, 32);
      // Layer the shoulders and crest with local rock and plants, including
      // while the passage is hidden. No decorative arch doubles as a door.
      detail(crown, x - 38, y - 73, 52);
      detail(foliage, x + 23, y - 69, 32);
      detail(rubble, x + 55, y - 68, 25);
      for (const sign of [-1, 1]) {
        detail(rubble, x + sign * 73, y - 5, sign < 0 ? 38 : 47);
        detail(foliage, x + sign * 56, y + 6, 24);
        detail(rubble, x + sign * 39, y + 9, 15);
      }
    }
}

// This layer is drawn only when the doorway itself is available. The dark
// tunnel and receding steps sit behind the transparent stone arch.
export function tunnel(c: C, x: number, y: number, barred: boolean, region: number) {
  const p = palettes[region];
  for (let j = 0; j < 54; j++) {
    const half = j >= 21 ? 18 : Math.round(18 * Math.sqrt(1 - ((j - 21) / 21) ** 2));
    block(c, x - half, y - 59 + j, half * 2, 1, '#080713');
  }
  for (let j = 0; j < 4; j++) {
    const w = 12 + j * 3;
    block(c, x - w, y - 19 + 4 * j, 2 * w, 4, p[1]);
    block(c, x - w, y - 19 + 4 * j, 2 * w, 1, p[2 + (j % 2)]);
  }
  if (barred) {
    for (let j = -12; j <= 12; j += 6) block(c, x + j, y - 45, 2, 34, p[3]);
  }
}
