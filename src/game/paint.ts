import { rand, water, river, bridge, dist, type Area, type Prop } from './world';
import type { Adventure } from './adventure';
import type { Point } from '../systems/persistence/SaveSystem';
const T = 24,
  W = 640,
  H = 360,
  pi = Math.PI;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
type C = CanvasRenderingContext2D;
function rect(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function oval(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.beginPath();
  c.ellipse(Math.round(x), Math.round(y), w, h, 0, 0, 2 * pi);
  c.fillStyle = color;
  c.fill();
}
function ring(c: C, x: number, y: number, r: number, color: string, width = 1, start = 0, end = pi * 2) {
  c.beginPath();
  c.arc(x, y, r, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function surface(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return c;
}
function masonry(c: C, x: number, y: number, w: number, h: number, wood: boolean, random: () => number) {
  rect(c, x, y, w, h, wood ? '#603a36' : '#282439');
  const size = wood ? 40 : 24;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let j = 0; j < h; j += 12)
    for (let i = j % 24 ? -size / 2 : 0; i < w; i += size) {
      const a = x + i,
        b = y + j;
      rect(
        c,
        a,
        b,
        size - 1,
        11,
        (wood ? ['#a96545', '#aa714c', '#9b6244'] : ['#49445d', '#504e66', '#45455c'])[~~(random() * 3)],
      );
      rect(c, a + 1, b, size - 3, 1, '#ffe8c733');
      for (let k = 0; k < 4; k++)
        rect(c, a + random() * (size - 6), b + 2 + random() * 7, random() * 6, 1, '#190f2325');
    }
  c.restore();
}
export class Paint {
  back!: C;
  version = -1;
  left = 0;
  top = 0;
  ripples: Point[] = [];
  constructor(
    public game: Adventure,
    public image: (key: string) => HTMLImageElement,
  ) {}
  tile(c: C, t: number, x: number, y: number, w = 24, h = 24) {
    c.drawImage(
      this.image('tile' + this.game.map.region),
      t * 24,
      0,
      24,
      24,
      Math.round(x),
      Math.round(y),
      w,
      h,
    );
  }
  object(c: C, k: string, x: number, y: number, h: number, flip = false, opacity = 1, tilt = 0) {
    if (!k || h <= 0) return;
    const a = this.image(k),
      w = Math.round((h * a.width) / a.height);
    c.save();
    c.globalAlpha = opacity;
    c.translate(Math.round(x), Math.round(y));
    if (flip) c.scale(-1, 1);
    if (tilt) c.rotate(tilt);
    c.drawImage(a, -Math.round(w / 2), -h, w, h);
    c.restore();
  }
  ground(m: Area) {
    const width = m.w * T,
      height = m.h * T,
      i = m.region,
      r = rand(i + 123);
    const c = (this.back = surface(width, height));
    this.ripples = [];
    if (m.room || m.boss) {
      const wood = !!m.room && !['royal', 'temple', 'cavern'].includes(m.room);
      masonry(c, 0, 0, width, height, wood, r);
      if (!wood) {
        rect(
          c,
          0,
          0,
          width,
          height,
          [
            '#180d1622',
            '#12423744',
            '#7f401842',
            '#9c4d2633',
            '#077c7055',
            '#95642233',
            '#63b8ff52',
            '#d537132c',
            '#6320ab36',
            '#69325333',
          ][i],
        );
      }
      if ((m.boss && ['priest', 'brass'].includes(m.boss)) || m.room === 'royal' || m.room === 'temple') {
        const x = (m.w / 2 + 0.5) * T;
        rect(c, x - 41, 23, 82, height - 46, '#342535');
        rect(c, x - 39, 23, 78, height - 46, i === 8 ? '#522571' : '#852e45');
        for (let k of [-36, -32, 32, 36]) rect(c, x + k, 23, 1, height - 46, '#dda45f');
        for (let y = 48; y < height - 26; y += 24)
          for (let k of [-28, 28]) {
            rect(c, x + k - 1, y, 3, 3, '#efb560');
          }
        if (m.boss) for (let rad of [76, 80, 93]) ring(c, x, 178, rad, '#ffc67470', 2);
      }
      if (m.boss || m.room === 'cavern') {
        const tint = [
          '',
          '#5e804f',
          '#995433',
          '#dc7f2d',
          '#3eac79',
          '',
          '#85dcf6',
          '#f44422',
          '#ba49fa',
          '#f9c251',
        ][i];
        for (let x = 0; x < m.w; x++)
          for (let y = 0; y < m.h; y++) {
            if (x > 2 && x < m.w - 3 && y > 2 && y < m.h - 3 && r() > 0.13) continue;
            this.tile(c, 6, x * T, y * T);
            rect(c, x * T, y * T, T, T, tint + '38');
          }
        for (let n = 0; n < 85; n++) {
          const x = r() * width,
            y = r() * height;
          if (x > 190 && x < width - 190) continue;
          if (i === 1 || i === 4) this.object(c, n % 2 ? 'p2' : 'p5', x, y, 9 + ~~(r() * 14));
          else if (i === 6 || i === 7 || i === 8)
            this.object(c, i === 6 ? 't14' : i === 7 ? 't16' : 't17', x, y, 9 + ~~(r() * 18));
          else this.object(c, 'p3', x, y, 6 + ~~(r() * 10));
        }
        if (m.boss) for (const rad of [62, 69, 78]) ring(c, 396, 180, rad, tint + 'ad', 2);
      }
      for (let a = 0; a < m.w; a++)
        for (let b = 0; b < m.h; b++)
          if (a === 0 || b === 0 || b === m.h - 1 || a === m.w - 1) this.tile(c, 6, a * T, b * T);
      for (let x = 0; x < width; x += 24) rect(c, x, 0, 24, 3, '#d1af83');
      rect(c, 0, 0, width, height, '#150e2225');
      return;
    }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.tile(c, ~~(r() * 4), x * T, y * T);
    // Paint the verge and road in layers, following the same authored coordinates as the map.
    const patterns = [4, 5].map((n) => {
      const a = surface(24, 24);
      this.tile(a, n, 0, 0);
      return c.createPattern(a.canvas, 'repeat')!;
    });
    for (let pass = 0; pass < 2; pass++)
      for (let line of m.roads) {
        const wide = line === m.roads[0] ? 23 : 14;
        for (let j = 1; j < line.length; j++) {
          const [ax, ay] = line[j - 1],
            [bx, by] = line[j];
          for (let t = 0; t <= 1; t += 0.022) {
            const x = (ax + (bx - ax) * t + 0.5) * T,
              y = (ay + (by - ay) * t + 0.5) * T;
            const rad = wide + (pass ? 0 : 4) + r() * 3;
            c.fillStyle = pass ? patterns[0] : '#563b3529';
            c.beginPath();
            c.arc(~~x, ~~y, rad, 0, pi * 2);
            c.fill();
            if (pass && r() < 0.46) {
              const a = r() * pi * 2,
                dx = x + Math.cos(a) * (rad + r() * 6),
                dy = y + Math.sin(a) * (rad + r() * 6);
              rect(c, dx, dy, 4, 2, '#613b3244');
              rect(c, dx, dy - 1, 3, 1, '#ffe2a1a1');
            }
          }
        }
      }
    for (let line of m.roads)
      for (let j = 1; j < line.length; j++) {
        const [ax, ay] = line[j - 1],
          [bx, by] = line[j];
        for (let n = 0; n < Math.hypot(ax - bx, ay - by) * 3; n++) {
          const t = r(),
            x = (ax + (bx - ax) * t + 0.5) * T + r() * 24 - 12,
            y = (ay + (by - ay) * t + 0.5) * T + r() * 20 - 10,
            w = 4 + ~~(r() * 7);
          rect(c, x, y, w, 5, '#673e364d');
          rect(c, x - 1, y + 1, w + 2, 3, '#794e3644');
          rect(c, x, y - 1, w, 4, '#f8deac99');
          rect(c, x + 1, y - 1, w - 2, 1, '#fff5d3aa');
        }
      }
    // Signed distances give the channels, inside bends and pools a continuous bank.
    for (let y = 0; y < height; y += 2)
      for (let x = 0; x < width; x += 2) {
        const gap = water(m, x / T - 0.5, y / T - 0.5) * T + Math.sin(y * 0.25 + x * 0.15) * 1.4 + r() * 2;
        if (gap > 7) continue;
        if (gap < 0) {
          c.fillStyle = patterns[1];
          c.fillRect(x, y, 2, 2);
          if (gap > -4) rect(c, x, y, 2, 2, i === 7 ? '#ffce49' : '#99ece3');
          else if (gap > -10) rect(c, x, y, 2, 2, '#ffffff24');
          if (r() < 0.009) this.ripples.push({ x, y });
        } else
          rect(c, x, y, 2, 2, gap < 3 ? '#593b39' : gap < 5 ? '#99714a' : i === 6 ? '#fffef2' : '#cfb572');
      }
    for (let y of m.bridges) {
      const x = Math.round((river(m, y) + 0.5) * T),
        cy = (y + 0.5) * T;
      rect(c, x - 90, cy - 32, 180, 71, '#27203280');
      for (let n = -90; n < 90; n += 10) {
        rect(c, x + n, cy - 31, 10, 63, '#5c3530');
        rect(c, x + n, cy - 30, 9, 60, r() > 0.5 ? '#b37345' : '#c38351');
        rect(c, x + n, cy - 30, 1, 60, '#f7c37c');
        for (let k of [-24, 23]) rect(c, x + n + 4, cy + k, 2, 2, '#492936');
      }
      for (let k of [-32, 32]) {
        if (i === 4) {
          for (let n = -90; n < 90; n++) {
            const b = cy + k + Math.round(6 * Math.sin(((n + 90) * pi) / 45)) - 10;
            rect(c, x + n, b, 1, 3, '#583329');
            rect(c, x + n, b, 1, 1, '#ffd68c');
            if (n % 15 === 0) rect(c, x + n, b, 2, 12, '#704329');
          }
        }
        rect(c, x - 90, cy + k - 5, 180, 5, '#512e2a');
        rect(c, x - 90, cy + k - 5, 180, 2, '#f0b86c');
        for (let n = -90; n <= 90; n += 45) {
          rect(c, x + n - 5, cy + k - 11, 10, 17, '#48262a');
          rect(c, x + n - 4, cy + k - 9, 7, 13, '#865039');
          rect(c, x + n - 4, cy + k - 10, 8, 5, '#f3be77');
        }
      }
    }
    // Edge clusters follow the shore and forest canopy instead of a uniform scatter.
    for (let n = 0; n < 1300; n++) {
      const x = r() * width,
        y = r() * height;
      if (m.ground[~~(y / T) * m.w + ~~(x / T)]) continue;
      const shore = water(m, x / T - 0.5, y / T - 0.5);
      if ((shore > 0.9 && r() > 0.19) || shore < 0.26) continue;
      if (i === 6 || i === 7 || i === 8)
        this.object(c, i === 6 ? 't14' : i === 7 ? 't16' : 't17', x, y, 7 + ~~(r() * 14));
      else if (i === 5) this.object(c, r() > 0.6 ? 't10' : 'p3', x, y, 8 + ~~(r() * 8));
      else this.object(c, r() < 0.4 ? 'p1' : 'p2', x, y, 7 + ~~(r() * 12));
    }
    for (let n = 0; n < 3100; n++) {
      const x = ~~(r() * width),
        y = ~~(r() * height);
      if (m.ground[~~(y / T) * m.w + ~~(x / T)]) continue;
      if (r() < 0.23 && [0, 1, 2, 4, 9].includes(i)) {
        for (let k = 0; k < 3; k++) {
          const a = x + r() * 11,
            b = y + r() * 7;
          rect(c, a, b, 2, 3, '#517c34');
          rect(c, a - 1, b - 1, 3, 2, i === 2 ? '#ec7036' : k === 0 ? '#fff6bb' : '#ffcd58');
        }
      } else rect(c, x, y, i === 5 ? 10 : 3, 1, '#ffffff35');
    }
    if (!i)
      for (let y = 23; y <= 26; y++)
        for (let x = 14; x <= 19; x++) {
          rect(c, x * T, y * T, 24, 24, '#9d623f');
          rect(c, x * T, y * T, 24, 3, '#754534');
          rect(c, x * T, y * T + 4, 24, 2, '#d79356');
          for (let k = 0; k < 16; k++) rect(c, x * T + r() * 22, y * T + 6 + r() * 16, 3, 1, '#69373066');
        }
  }
  draw(c: C) {
    const g = this.game,
      s = g.s,
      m = g.map,
      t = s.time;
    if (g.mapVersion !== this.version) {
      this.ground(m);
      this.version = g.mapVersion;
    }
    this.left = Math.round(m.w * T < W ? (m.w * T - W) / 2 : clamp((s.x + 0.5) * T - W / 2, 0, m.w * T - W));
    this.top = Math.round(m.h * T < H ? (m.h * T - H) / 2 : clamp((s.y + 0.5) * T - H / 2, 0, m.h * T - H));
    c.imageSmoothingEnabled = false;
    rect(c, 0, 0, W, H, '#10101c');
    c.save();
    c.translate(-this.left, -this.top);
    c.drawImage(this.back.canvas, 0, 0);
    const X = (p: Point) => Math.round((p.x + 0.5) * T),
      Y = (p: Point) => Math.round((p.y + 0.5) * T);
    for (let { x, y } of this.ripples) {
      if (
        Math.abs(x - this.left - W / 2) > 335 ||
        Math.abs(y - this.top - H / 2) > 190 ||
        bridge(m, x / T - 0.5, y / T - 0.5)
      )
        continue;
      rect(
        c,
        x + 4 * Math.sin(t * 2 + y),
        y + 2 * Math.sin(t + x),
        5 + Math.sin(y + t) * 4,
        1,
        m.region === 7 ? '#ffcb4e' : '#dbfffaaf',
      );
    }
    if ([1, 4, 6, 8].includes(m.region) && m.water.length) {
      const y = (m.region === 4 ? 10 : 6) * T,
        x = (river(m, y / T) + 0.5) * T;
      for (let j = -27; j < 28; j += 2) {
        rect(c, x + j, y - 37, 2, 44, j % 3 ? '#5dc3dc' : '#8cf3ff');
        rect(c, x + j, y - 37 + ((t * 72 + j * j) % 36), 2, 10, '#d9ffff');
        oval(c, x + j, y + 6 + Math.sin(j + t * 5) * 2, 4, 3, '#eaffffbb');
      }
    }
    const target = g.target;
    for (const o of g.path) oval(c, X(o), Y(o), 2, 2, '#fff3a9bd');
    type Draw = Prop & { id?: string; kind?: string; enemy?: (typeof g.enemies)[number] };
    const direction =
      Math.abs(Math.sin(g.facing)) > 0.7 ? (Math.sin(g.facing) > 0 ? 0 : 8) : Math.cos(g.facing) < 0 ? 4 : 12;
    const heroFrame = 'h' + (direction + (g.moving ? Math.floor(t * 10) % 4 : 0));
    const actors: Draw[] = [
      ...m.props,
      ...g.objects,
      ...g.enemies
        .filter((e) => e.hp > 0)
        .map((e) => ({ ...e, enemy: e, sprite: 'c' + e.skin, size: e.boss ? 68 : 32 })),
      { x: s.x, y: s.y, sprite: heroFrame, size: 35, id: 'kael' },
    ];
    if (s.companion) actors.push({ ...s.companion, sprite: 'c1', size: 34, id: 'ally' });
    actors.sort((a, b) => (a.flat ? -1 : a.y) - (b.flat ? -1 : b.y));
    for (let a of actors) {
      const x = X(a),
        y = Y(a) + 6,
        k = a.sprite,
        h = a.size;
      if (x < this.left - 130 || y < this.top - 20 || x > this.left + 770 || y > this.top + 550) continue;
      const hero = a.id === 'kael',
        ally = a.id === 'ally',
        moving = (hero && g.moving) || (ally && g.moving && !g.held),
        tree = k.startsWith('t') && k !== 'turnip',
        house = k.startsWith('b') && k !== 'block';
      if (k === 'cliff' || k === 'wall' || k === 'stairs') {
        this.tile(c, k === 'stairs' ? 7 : 6, x - 12, y - h + 6, 24, h);
        continue;
      }
      if (a.kind === 'winch') {
        this.object(c, 'p27', x, y, 29);
        ring(c, x, y - 24, 10, '#302131', 5);
        ring(c, x, y - 24, 10, '#db9c58', 2);
        for (let i = 0; i < 4; i++) {
          const angle = (i * pi) / 2 + (s.flags.sluiceOpen ? 0.75 : 0);
          for (let j = 0; j < 14; j++)
            rect(c, x + Math.cos(angle) * j, y - 24 + Math.sin(angle) * j, 2, 2, '#f2b45d');
        }
        oval(c, x, y - 24, 3, 3, '#654332');
        continue;
      }
      if (k === 'gate') {
        if (!s.flags['open-' + m.id])
          for (let j = -36; j < 36; j += 8) {
            rect(c, x + j, y - 40, 6, 46, '#161627');
            rect(c, x + j + 1, y - 40, 2, 46, '#ada4bb');
            rect(c, x - 36, y - 17, 72, 4, '#725561');
          }
        continue;
      }
      if (['plate', 'sun', 'moon'].includes(k)) {
        oval(c, x, y - 6, 16, 10, '#292334');
        oval(c, x, y - 8, 14, 9, k === 'moon' ? '#7ecffa' : '#f3ba50');
        oval(c, x, y - 8, 11, 7, '#665176');
        ring(c, x, y - 8, 5, '#fffdb5');
        continue;
      }
      if (k === 'turnip') {
        if (!s.flags.crop) {
          oval(c, x, y - 1, 8, 3, '#643931');
          oval(c, x, y - 4, 5, 4, '#f6d7ae');
          rect(c, x - 4, y - 7, 8, 3, '#c16e89');
          rect(c, x - 3, y - 7, 3, 1, '#fff4cf');
          this.object(c, 'p2', x, y - 6, 12);
        }
        continue;
      }
      if (a.enemy && !m.region && (!s.flags.listen || s.flags.road1)) continue;
      if (!k || a.id === 'crop' || (a.id === 'frost' && s.flags['open-' + m.id])) continue;
      if (!a.flat)
        oval(
          c,
          x + 2,
          y - 2,
          house ? h * 0.52 : tree ? h * 0.36 : h * 0.34,
          house ? 12 : tree ? 8 : 4,
          '#15112e4d',
        );
      if (k === 'p11' || k === 'p9' || k === 't17' || k === 't18' || k === 't14')
        glow(c, x, y - h * 0.6, h * 0.95, k === 'p11' ? '#ff8d38a8' : '#58dfff85');
      if (hero) oval(c, x, y - 1, 13, 4, '#ffdb6e88');
      if (a.enemy?.burn) glow(c, x, y - h / 2, 32, '#ff612bb0');
      if (a.enemy?.stun) ring(c, x, y - h, 6, '#dca2ff', 2);
      if (a.enemy?.wind) {
        const e = a.enemy;
        ring(c, x, y - 5, 19 + e.wind * 15, '#ff543a', 2);
        if (e.boss) ring(c, X(e.aim), Y(e.aim), 46, '#ff7553', 2);
      }
      const hidden =
        (tree || house) && s.y < a.y && s.y > a.y - h / T && Math.abs(s.x - a.x) < (h / T) * 0.53;
      this.object(
        c,
        k,
        x,
        y - (moving ? Math.abs(Math.round(Math.sin(t * 16) * 3)) : 0),
        h,
        ally && Math.cos(g.facing) < -0.1,
        hidden ? 0.45 : a.kind === 'loot' && a.id && s.flags[a.id] ? 0.45 : 1,
        hero && g.roll
          ? g.roll * 29
          : hero && g.attack
            ? Math.sin(g.attack * 13) * 0.18
            : tree
              ? Math.sin(t * 1.5 + x) * 0.012
              : moving
                ? Math.sin(t * 16) * 0.055
                : 0,
      );
      if (a.enemy && a.enemy.hp < a.enemy.max) {
        rect(c, x - 15, y - h - 6, 30, 4, '#201528');
        rect(c, x - 14, y - h - 5, (28 * a.enemy.hp) / a.enemy.max, 2, '#ff6857');
      }
      if (k === 'p11') glow(c, x, y - h * 0.75, 9 + Math.sin(t * 9) * 2, '#ffdd61cc');
      if (a.kind === 'loot' && a.id && !s.flags[a.id]) {
        const pulse = Math.sin(t * 5);
        rect(c, x - 3, y - h - 4, 7, 1, '#fff5b5');
        rect(c, x, y - h - 7, 1, 7, '#fff5b5');
        glow(c, x, y - h - 4, 8 + pulse * 3, '#ffdc6899');
      }
      if (a.id && a.id === target?.id) {
        const b = y - h - 11 + Math.sin(4 * t) * 2;
        this.diamond(c, x, b);
      }
    }
    for (const f of g.effects) {
      const x = X(f),
        y = Y(f) - 9,
        p = 1 - f.life / f.duration,
        r = f.r * T;
      if (f.kind === 'slash' || f.kind === 'heavy') {
        const a = f.angle - 1.3 + p * 2.6;
        ring(c, x, y, r * 0.79, '#fff7ba', 4, a - 0.8, a + 0.45);
        ring(c, x, y, r * 0.93, '#ffeeaf', 2, a - 0.55, a + 0.3);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88);
        c.strokeStyle = '#eefaff';
        c.lineWidth = 3;
        c.stroke();
      } else {
        const color = f.kind === 'fire' ? '#ff9350' : f.kind === 'shadow' ? '#d99cff' : '#fff8cf';
        ring(c, x, y, p * r, color, 2);
        for (let i = 0; i < 12; i++)
          rect(c, x + Math.cos(i * 1.57 + i) * p * r, y + Math.sin(i * 2.57) * p * r, 3, 3, color);
      }
    }
    for (let b of g.shots) {
      glow(c, X(b), Y(b) - 6, 12, b.enemy ? '#ff3315' : '#e196ff');
      oval(c, X(b), Y(b) - 6, 4, 4, b.enemy ? '#fc4624' : '#c896ff');
      oval(c, X(b), Y(b) - 6, 2, 2, '#fffad2');
    }
    if (g.slow) ring(c, X(s), Y(s), 16, '#aae5ff', 2);
    if (g.guard || g.block) ring(c, X(s), Y(s) - 10, 22, '#82f4fb', 2);
    c.restore();
    if (!m.room && !m.boss) {
      const night = (1 - Math.cos(t / 52)) * 0.14;
      rect(c, 0, 0, W, H, 'rgba(24,17,79,' + night + ')');
      for (let n = 0; n < 60; n++) {
        const a = (n * 281.3 + Math.sin(t + n) * 8 + t * 5) % W,
          b = (((n * 91.3 + (m.region === 7 ? -1 : 1) * t * (9 + (n % 14))) % H) + H) % H;
        rect(
          c,
          a,
          b,
          m.region === 2 ? 4 : 2,
          2,
          [
            '#fff6af99',
            '#aefcae88',
            '#fa8d35',
            '#eee49e99',
            '#c9ff8999',
            '#fcdf97aa',
            '#ffffff',
            '#ff8d42',
            '#71fbff',
            '#ffdf9888',
          ][m.region],
        );
      }
    }
    const vignette = c.createRadialGradient(320, 180, 120, 320, 180, 380);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, '#100e2544');
    c.fillStyle = vignette;
    c.fillRect(0, 0, W, H);
    if (g.flash) rect(c, 0, 0, W, H, '#ed3e3e33');
    if (target) {
      const x = X(target) - this.left,
        y = Y(target) - this.top;
      if (x < 18 || x > 622 || y < 45 || y > 342) this.diamond(c, clamp(x, 16, 624), clamp(y, 64, 312));
    }
  }
  diamond(c: C, x: number, y: number) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(pi / 4);
    rect(c, -6, -6, 12, 12, '#422436');
    rect(c, -5, -5, 10, 10, '#ffd069');
    rect(c, -3, -3, 6, 6, '#a46226');
    rect(c, -1, -1, 2, 2, '#fffdd9');
    c.restore();
  }
}
