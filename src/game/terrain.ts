import { rand, coast, water, river, type Deck, type XY, type Area } from './world';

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

// Accumulate distance to the entire network before shading the verge. Where
// lanes join there is just one worn surface, without a seam or double outline.
export function footpaths(c: C, m: Area, roads: XY[][], dirt: CanvasPattern) {
  const w = (m.w * T) / 2,
    h = (m.h * T) / 2;
  const coverage = new Float32Array(w * h);
  for (const line of roads) {
    const radius = line === m.roads[0] ? 11 : 7;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i];
      const a = (ax + 0.5) * 12,
        b = (ay + 0.5) * 12,
        u = (bx - ax) * 12,
        v = (by - ay) * 12;
      const left = Math.max(0, Math.floor(Math.min(a, a + u) - radius - 7)),
        top = Math.max(0, Math.floor(Math.min(b, b + v) - radius - 7)),
        right = Math.min(w, Math.ceil(Math.max(a, a + u) + radius + 7)),
        bottom = Math.min(h, Math.ceil(Math.max(b, b + v) + radius + 7));
      for (let y = top; y < bottom; y++)
        for (let x = left; x < right; x++) {
          const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
          const k = y * w + x;
          coverage[k] = Math.max(
            coverage[k],
            radius + 5 - Math.sqrt((a + t * u - x) ** 2 + (b + t * v - y) ** 2),
          );
        }
    }
  }
  c.save();
  c.fillStyle = dirt;
  for (let k = 0; k < coverage.length; k++) {
    if (!coverage[k]) continue;
    const x = k % w,
      y = Math.floor(k / w);
    const r = rand(Math.imul(k, 747796405));
    const wear =
      coverage[k] +
      0.9 * Math.sin(x * 0.23 + y * 0.16) +
      0.6 * Math.sin(y * 0.37 - x * 0.43) +
      1.9 * (r() - 0.5);
    if (wear < 1) continue;
    c.globalAlpha = Math.min(1, ((wear - 1) / 6) ** 1.45);
    c.fillRect(x * 2, y * 2, 2, 2);
    if (wear < 6 && r() < 0.08) {
      c.globalAlpha = 0.54;
      c.fillStyle = r() < 0.45 ? '#593b38' : '#fff2b4';
      c.fillRect(x * 2, y * 2, 2 + r() * 3, 1);
      c.fillStyle = dirt;
    }
  }
  c.restore();
}

export function clouds(c: C, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(image, x, y, w, h);
  block(c, x, y, w, h, '#567dc72b');
  c.restore();
}

// Cut the island out of the painted biome. Each exposed southern edge
// extrudes down into fractured rock or a ribbon of falling water.
export function islandRim(c: C, m: Area) {
  const p = palettes[m.region],
    r = rand(17 + m.region),
    w = m.w * T,
    h = m.h * T;
  const cliff = document.createElement('canvas');
  cliff.width = w;
  cliff.height = h;
  const rock = cliff.getContext('2d')!;
  let joint = 0,
    width = 0,
    rise = 0;
  for (let x = 0; x < w; x += 2) {
    if (x >= joint + width) {
      joint = x;
      width = 10 + 2 * Math.floor(r() * 11);
      rise = Math.floor(12 * r());
    }
    const u = (x - joint) / width;
    let start = 0,
      land = false;
    for (let y = 0; y < h; y += 2) {
      const tx = x / T - 0.5,
        ty = y / T - 0.5;
      const gap = coast(m, tx, ty) * T;
      const edge = gap + Math.sin(0.16 * x + 0.2 * y) * 1.5 + Math.sin(0.46 * x - 0.31 * y) + r() * 2;
      if (edge >= 0 && !land) {
        c.clearRect(x, start, 2, y - start);
        land = true;
      } else if (edge < 0 && land) {
        start = y;
        land = false;
        const depth = Math.min(
          h - y - 3,
          Math.floor(
            62 + rise + 10 * Math.sin(x / 81) + 9 * Math.sin(x / 19) - 17 * Math.abs(u - 0.5) + r() * 4,
          ),
        );
        const wet = water(m, tx, ty) < 0;
        if (wet) {
          const lava = m.region === 7;
          const color = (
            lava ? ['#ff5724', '#ff9624', '#ffce38', '#ffe891'] : ['#2a8fbd', '#40bede', '#70dcf4', '#bcf7ff']
          )[Math.floor(r() * 4)];
          const fall = rock.createLinearGradient(0, y, 0, y + depth + 14);
          fall.addColorStop(0, color);
          fall.addColorStop(0.6, color + 'db');
          fall.addColorStop(1, color + '00');
          rock.fillStyle = fall;
          rock.fillRect(x, y, 2, depth + 14);
          block(rock, x, y, 2, 3 + r() * 9, lava ? '#fffba5' : '#dcfeff');
          block(rock, x, y + 8 + r() * 20, 2, r() * 18, '#ffffff80');
        } else {
          const shade = u < 0.1 ? 1 : u < 0.31 ? 3 : u < 0.72 ? 2 : u < 0.9 ? 1 : 0;
          block(rock, x, y, 2, depth, p[0]);
          block(rock, x, y, 2, depth * 0.84, p[Math.max(0, shade - 1)]);
          block(rock, x, y, 2, depth * 0.56 + u * 6, p[shade]);
          block(rock, x, y + depth * 0.48 + u * 6, 2, 3, p[1]);
          block(rock, x, y + depth * 0.48 + u * 6 + 2, 2, 2, p[shade + 1]);
          block(rock, x, y, 2, 5 + Math.floor(r() * 7), p[1]);
          block(rock, x, y - 1, 2, 3 + r() * 5, p[5]);
          if (r() < 0.25) block(rock, x, y + 1, 1, 4 + r() * 15, p[6]);
        }
      }
      if (edge >= 0 && edge < 7 && water(m, tx, ty) > 0) {
        block(c, x, y, 2, 2, edge < 2 ? p[0] : edge < 4 ? p[5] : r() < 0.6 ? p[6] : p[7]);
      }
    }
    if (!land) c.clearRect(x, start, 2, h - start);
  }
  c.save();
  c.globalCompositeOperation = 'destination-over';
  c.drawImage(cliff, 0, 0);
  c.restore();
  for (const d of m.decks) skybridge(c, d);
  if (m.water.length) headwater(c, m);
}

function skybridge(c: C, d: Deck) {
  const r = rand(d.x * 129 + d.y);
  c.save();
  c.translate((d.x + 0.5) * T, (d.y + 0.5) * T);
  const horizontal = Math.abs(d.dx) === 1;
  c.transform(d.dx, d.dy, horizontal ? 0 : 1, horizontal ? 1 : 0, 0, 0);
  // Continue the boards to the exact viewport boundary.
  block(c, -36, -38, 168, 76, '#331e32');
  for (let j = -2; j < 12; j++) {
    const x = -12 + j * 12;
    block(c, x + 1, -35, 11, 70, r() < 0.5 ? '#b56c43' : '#bb7848');
    block(c, x + 1, -35, 2, 70, '#edb570');
    block(c, x + 10, -35, 2, 70, '#854134');
    for (let i = 0; i < 8; i++) block(c, x + 3 + r() * 6, -33 + r() * 54, 1, 4 + r() * 11, '#5b2d303d');
    for (const side of [-1, 1]) {
      block(c, x + 5, side * 30, 3, 3, '#482e35');
      block(c, x + 5, side * 30, 2, 1, '#ffc772');
    }
  }
  for (const side of [-1, 1]) {
    const y = side * 36;
    block(c, -36, y - 3, 168, 6, '#422438');
    block(c, -36, y - 2, 168, 2, '#efbe71');
    for (let x = -12; x <= 132; x += 36) {
      block(c, x - 5, y - 5, 11, 11, '#352438');
      block(c, x - 4, y - 4, 9, 8, '#af6844');
      block(c, x - 3, y - 3, 7, 5, '#ffcc78');
      block(c, x - 2, y - 2, 5, 4, '#fff4af');
    }
  }
  c.restore();
  for (const k of [0, 5])
    for (const side of [-1, 1]) {
      const x = (d.x + 0.5 + k * d.dx) * T + (horizontal ? 0 : side * 38),
        y = (d.y + 0.5 + k * d.dy) * T + (horizontal ? side * 38 : 0);
      block(c, x - 5, y - 28, 10, 31, '#34253e');
      block(c, x - 3, y - 25, 6, 25, '#945844');
      block(c, x - 5, y - 11, 10, 3, '#e6ae62');
      block(c, x - 7, y - 29, 14, 13, '#322436');
      block(c, x - 5, y - 28, 10, 10, '#ffd978');
      block(c, x - 3, y - 27, 6, 8, '#ffffcc');
      block(c, x - 5, y - 32, 10, 3, '#4c3851');
      block(c, x - 2, y - 35, 4, 4, '#e6ae62');
    }
}

// The upper river arrives over the northern rim from off screen. Use the
// actual bank width and the local water palette, including fire and ice.
export function headwater(c: C, m: Area, time?: number) {
  const i = m.region,
    radius = (i === 4 ? 2.1 : 1.55) * T;
  const colors =
    i === 7
      ? ['#b22d26', '#ff5022', '#ff9124', '#fff38e']
      : i === 8
        ? ['#273889', '#2868b7', '#3dd9fc', '#d1ffff']
        : i === 6
          ? ['#5e89ce', '#8bbafe', '#b6eafa', '#ffffff']
          : i === 2
            ? ['#244d63', '#34748b', '#68b0bd', '#e5f7ec']
            : ['#205b74', '#337e96', '#6fc5cb', '#dbffff'];
  let y = 0;
  while (y < m.h - 1 && coast(m, river(m, y), y) < 0.7) y += 0.25;
  const x = (river(m, y) + 0.5) * T,
    base = (y + 0.5) * T;
  const r = rand(342 + i);
  if (time === undefined) {
    for (let j = -radius; j < radius; j += 2) {
      const end = base + Math.floor(r() * 9) - Math.round((j / radius) ** 2 * 6);
      const tint = Math.abs(j) > radius - 3 ? 0 : Math.floor(1 + r() * 1.42);
      block(c, x + j, 0, 2, end, colors[tint]);
      block(c, x + j, 0, 2, end * r(), colors[0] + '57');
      block(c, x + j, end - 6 - r() * 14, 2, 11 + r() * 8, colors[2]);
      block(c, x + j, end - 4, 3, 5 + r() * 3, colors[3]);
    }
    const spray = c.createRadialGradient(x, base, 2, x, base, radius * 1.25);
    spray.addColorStop(0, colors[3] + '7d');
    spray.addColorStop(1, colors[2] + '00');
    c.fillStyle = spray;
    c.fillRect(x - radius * 1.25, base - radius * 1.25, radius * 2.5, radius * 2.5);
    for (let j = 0; j < 50; j++) {
      const a = r() * Math.PI * 2,
        d = r();
      block(
        c,
        x + Math.cos(a) * radius * d,
        base + 6 + Math.sin(a) * 13 * d,
        2 + 5 * r(),
        2,
        colors[3] + '95',
      );
    }
  } else
    for (let j = -radius + 3; j < radius - 2; j += 3) {
      block(c, x + j, ((time * (48 + r() * 33) + r() * base) % base) - 13, 2, 6 + r() * 13, colors[3] + 'b8');
      block(c, x + j, base + Math.sin(time * 4 + j) * 3 + 3, 4, 2, colors[3]);
      const t = (time * 1.7 + r()) % 1;
      block(c, x + j * (1 + t * 0.23), base + 5 - 48 * t * (1 - t), 2, 2, colors[3]);
    }
}

// Miniature relief maps use the surveyed coast. Don't project unexplored
// settlements, quest approaches or treasure into the regional overview.
export function relief(canvas: HTMLCanvasElement, m: Area) {
  const p = palettes[m.region];
  canvas.width = m.w;
  canvas.height = m.h + 14;
  const c = canvas.getContext('2d')!;
  const r = rand(m.region + 120);
  for (let x = 0; x < m.w; x++) {
    const depth = 7 + Math.floor(4 * r() + 4 * Math.cos((x - m.w / 2) * 0.08));
    for (let y = 0; y < m.h; y++) {
      const height = coast(m, x, y);
      if (height < 0) continue;
      const wet = water(m, x, y) < 0;
      const waterColor = m.region === 7 ? '#ff9739' : '#67dcea';
      block(c, x, y, 1, depth, p[0]);
      block(c, x, y, 1, depth - 2, wet ? waterColor : p[1 + Math.floor(2 * r())]);
      block(c, x, y, 1, 1, wet ? waterColor : height < 1.1 ? p[5] : r() < 0.24 ? p[7] : p[6]);
    }
  }
}
