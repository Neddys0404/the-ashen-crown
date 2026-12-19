import { weaponPath } from './skills';
import { interiorWalls } from './interiors';
import { highGround, tunnel, islandRim, clouds, footpaths, headwater } from './terrain';
import { visibleRoads, solid, rand, coast, water, river, bridge, dist, type Area, type Prop } from './world';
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
  roadCount = -1;
  left = 0;
  top = 0;
  ripples: Point[] = [];
  constructor(
    public game: Adventure,
    public image: (key: string) => HTMLImageElement,
  ) {}
  tile(c: C, t: number, x: number, y: number, w = 24, h = 24) {
    c.drawImage(
      this.image('tile' + this.terrainRegion),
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
  private vault(c: C, m: Area, r: () => number) {
    const i = m.region,
      w = m.w * T,
      h = m.h * T;
    const accent = [
      '#75c3ce',
      '#83bb62',
      '#eba050',
      '#f5ac43',
      '#43e5cd',
      '#ddbc83',
      '#8fdcff',
      '#ff712b',
      '#ba77ff',
      '#ffd878',
    ][i];
    const floor = [
      '#193847',
      '#253727',
      '',
      '#452c24',
      '#134b52',
      '',
      '#365782',
      '#411b29',
      '#261550',
      '#472537',
    ][i];
    rect(c, 0, 0, w, h, floor + '90');
    // The masonry under each chamber breaks into material-specific seams.
    for (let n = 0; n < (m.w * m.h) / 6; n++) {
      let x = r() * w,
        y = r() * h;
      const a = r() * pi * 2;
      for (let j = 0; j < 10; j++) {
        x += Math.cos(a) * 2 + r() * 4 - 2;
        y += Math.sin(a) * 2 + r() * 4 - 2;
        rect(c, x, y, 3, 2, '#0a102660');
        rect(c, x, y, 2, 1, accent + (i === 7 ? 'ca' : '60'));
      }
    }
    for (const site of m.sites) {
      const x = (site.x + 0.5) * T,
        y = (site.y + 0.5) * T;
      if (!['mechanism', 'portal', 'bell', 'sun', 'moon'].includes(site.kind || '')) continue;
      glow(c, x, y, 78, accent + '44');
      for (const radius of [19, 24, 29]) ring(c, x, y, radius, accent + '96', 1);
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6;
        rect(c, x + Math.cos(a) * 26 - 1, y + Math.sin(a) * 26 - 1, 3, 3, accent);
      }
    }
  }
  private meadow(c: C, m: Area, r: () => number) {
    const i = m.region;
    const base = [
      '#467b26',
      '#203e31',
      '#8b4020',
      '#623129',
      '#145a32',
      '#b06439',
      '#6c9fd4',
      '#1a1122',
      '#1b1752',
      '#476d37',
    ][i];
    const light = [
      '#f5df65',
      '#afff7e',
      '#ffab38',
      '#ffdf90',
      '#c5ff39',
      '#ffebbd',
      '#ffffff',
      '#ff6236',
      '#64edf3',
      '#ffe6a4',
    ][i];
    for (let n = 0; n < Math.floor((m.w * m.h) / 7); n++) {
      const x = r() * m.w * T,
        y = r() * m.h * T;
      const size = 10 + r() * 53;
      glow(c, x, y, size, base + '54');
      for (let j = 0; j < 32; j++) {
        const a = r() * pi * 2,
          d = r() * size,
          px = x + Math.cos(a) * d,
          py = y + Math.sin(a) * d * 0.62;
        if (i === 5) {
          rect(c, px, py + Math.sin(px * 0.06) * 4, 6 + r() * 11, 1, light + '65');
        } else {
          rect(c, px, py, 3 + r() * 3, 2, base + '66');
          rect(c, px + 1, py - 1, 2 + r() * 2, 1, light + (i === 2 ? 'ce' : '65'));
          if (i === 2 && j % 3 === 0) rect(c, px + 2, py - 2, 3, 2, j % 2 ? '#c14820' : '#e97d25');
        }
      }
    }
  }
  private terrainRegion = 0;
  ground(m: Area) {
    this.terrainRegion = m.region;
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
          '#75c3ce',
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
      if (m.room === 'cavern' || m.boss) this.vault(c, m, r);
      rect(c, 0, 0, width, height, '#150e2225');
      interiorWalls(c, m, r);
      if (m.boss || m.room === 'cavern') {
        const decoration = ['p3', 'l3', '', 'p19', 'l7', '', 't14', 't16', 'l14', 'p28'][m.region];
        for (let y = 0; y < m.h - 1; y++)
          for (let x = 1; x < m.w - 1; x++) {
            if (!solid(m, x, y) || solid(m, x, y + 1)) continue;
            if (x % 4 === 1 && !m.props.some((p) => Math.abs(p.x - x) < 2 && p.y === y))
              this.object(c, decoration, (x + 0.5) * T, (y + 1) * T + 4, y > 0 ? 31 : 20);
          }
      }
      return;
    }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.tile(c, ~~(r() * 4), x * T, y * T);
    this.meadow(c, m, rand(786 + i));
    // Paint the verge and road in layers, following the same authored coordinates as the map.
    const roads = visibleRoads(m, this.game.s);
    const patterns = [4, 5].map((n) => {
      const a = surface(24, 24);
      this.tile(a, n, 0, 0);
      return c.createPattern(a.canvas, 'repeat')!;
    });
    footpaths(c, m, roads, patterns[0]);
    for (let line of roads) {
      const r = rand(761 + m.roads.indexOf(line));
      for (let j = 1; j < line.length; j++) {
        const [ax, ay] = line[j - 1],
          [bx, by] = line[j];
        for (let n = r(); n < Math.hypot(ax - bx, ay - by) * 1.8; n++) {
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
    }
    // Signed distances give the channels, inside bends and pools a continuous bank.
    for (let y = 0; y < height; y += 2)
      for (let x = 0; x < width; x += 2) {
        const gap = water(m, x / T - 0.5, y / T - 0.5) * T + Math.sin(y * 0.25 + x * 0.15) * 1.4 + r() * 2;
        if (gap > 7) continue;
        if (gap < 0) {
          c.fillStyle = patterns[1];
          c.fillRect(x, y, 2, 2);
          if (i === 7) {
            const crack = Math.sin(x * 0.08 + Math.sin(y * 0.09)) + Math.cos(y * 0.12 + x * 0.023);
            if (Math.abs(crack) < 0.14) rect(c, x, y, 2, 2, '#ffb732');
            else if (crack > 0.58) rect(c, x, y, 2, 2, '#a42d26');
          }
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
      if ([3, 7, 8, 9].includes(i)) {
        // The forge crosses molten stone on a basalt causeway. Deep bridges
        // use the same arches capped with cold lamps and pale keystones.
        const lamp = i === 7 ? '#ff952c' : i === 8 ? '#58ebff' : '#ffd990';
        masonry(c, x - 90, cy - 32, 180, 66, false, r);
        for (const edge of [-32, 30]) {
          rect(c, x - 90, cy + edge, 180, 6, '#271b2b');
          rect(c, x - 90, cy + edge, 180, 2, lamp + '99');
          for (let n = -90; n <= 90; n += 45) {
            this.tile(c, 6, x + n - 6, cy + edge - 10, 13, 16);
            rect(c, x + n - 4, cy + edge - 11, 8, 3, lamp);
            glow(c, x + n, cy + edge - 10, 15, lamp + '82');
          }
        }
        for (let n = -54; n <= 54; n += 54) {
          ring(c, x + n, cy, 11, lamp + '69');
          rect(c, x + n - 2, cy - 2, 4, 4, lamp);
        }
        continue;
      }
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
    for (let n = 0; n < m.w * m.h * 0.49; n++) {
      const x = r() * width,
        y = r() * height;
      if (m.ground[~~(y / T) * m.w + ~~(x / T)] || bridge(m, x / T - 0.5, y / T - 0.5)) continue;
      const shore = water(m, x / T - 0.5, y / T - 0.5);
      if ((shore > 0.9 && r() > 0.19) || shore < 0.26) continue;
      if (i === 6 || i === 7 || i === 8)
        this.object(c, i === 6 ? 't14' : i === 7 ? 't16' : 't17', x, y, 7 + ~~(r() * 14));
      else if (i === 5) this.object(c, r() > 0.6 ? 't10' : 'p3', x, y, 8 + ~~(r() * 8));
      else this.object(c, r() < 0.4 ? 'p1' : 'p2', x, y, 7 + ~~(r() * 12));
    }
    for (let n = 0; n < m.w * m.h; n++) {
      const x = ~~(r() * width),
        y = ~~(r() * height);
      if (m.ground[~~(y / T) * m.w + ~~(x / T)] || bridge(m, x / T - 0.5, y / T - 0.5)) continue;
      if (r() < 0.23 && [0, 1, 2, 4, 9].includes(i)) {
        for (let k = 0; k < 3; k++) {
          const a = x + r() * 11,
            b = y + r() * 7;
          rect(c, a, b, 2, 3, '#517c34');
          rect(c, a - 1, b - 1, 3, 2, i === 2 ? '#ec7036' : k === 0 ? '#fff6bb' : '#ffcd58');
        }
      } else rect(c, x, y, i === 5 ? 10 : 3, 1, '#ffffff35');
    }
    highGround(c, m, (k, x, y, h) => this.object(c, k, x, y, h));
    if (m.id === 'fields') {
      // Cut four rounded beds into the meadow, leaving tufts along the margins.
      for (let row = 0; row < 4; row++) {
        const cy = (23.5 + row) * T + 4;
        for (let j = -12; j < 12; j++) {
          const edge = Math.max(0, Math.abs(j) - 6) ** 1.45;
          const start = 14 * T + edge + r() * 4,
            end = 20 * T - edge - r() * 4;
          for (let x = start; x < end; x += 2) {
            const y = cy + j;
            const rim = Math.min(x - start, end - x, 12 - Math.abs(j));
            const band = j + Math.sin(x * 0.14) * 1.2 + r() * 2;
            const color =
              rim < 1.5
                ? '#745332'
                : band < -7
                  ? '#966040'
                  : band < -4
                    ? '#cf9056'
                    : band < 3
                      ? '#b97848'
                      : band < 7
                        ? '#975536'
                        : '#774332';
            rect(c, x, y, 3, 1, color);
            if (r() < 0.13) rect(c, x, y, 1 + r() * 3, 1, r() < 0.48 ? '#ffca7766' : '#48253655');
          }
        }
        for (let n = 0; n < 40; n++) {
          const x = 14 * T + 5 + r() * 134,
            y = cy - 6 + r() * 13;
          rect(c, x - 1, y, 4, 2, '#7d432d');
          rect(c, x, y - 1, 3, 2, '#d9965a');
          rect(c, x, y - 1, 2, 1, '#ebae6d');
        }
        for (let n = 0; n < 28; n++) {
          const x = (n % 2 ? 14 : 20) * T + r() * 9 - 5,
            y = cy - 11 + r() * 23;
          rect(c, x - 1, y, 3, 2, '#536b2e');
          rect(c, x, y - 2, 1, 3, '#b4ce50');
          rect(c, x + 2, y - 1, 1, 2, '#83a334');
        }
      }
    }
    islandRim(c, m);
    this.ripples = this.ripples.filter((p) => coast(m, p.x / T - 0.5, p.y / T - 0.5) > 0.4);
  }
  draw(c: C) {
    const g = this.game,
      s = g.s,
      m = g.map,
      t = s.time;
    const roadCount = visibleRoads(m, s).length;
    if (g.mapVersion !== this.version || roadCount !== this.roadCount) {
      this.roadCount = roadCount;
      this.ground(m);
      this.version = g.mapVersion;
    }
    this.left = Math.round(m.w * T < W ? (m.w * T - W) / 2 : clamp((s.x + 0.5) * T - W / 2, 0, m.w * T - W));
    this.top = Math.round(m.h * T < H ? (m.h * T - H) / 2 : clamp((s.y + 0.5) * T - H / 2, 0, m.h * T - H));
    c.imageSmoothingEnabled = false;
    rect(c, 0, 0, W, H, '#000');
    c.save();
    if (m.coast) {
      clouds(
        c,
        this.image('clouds'),
        -160 - this.left * 0.24 + Math.round(Math.sin(t * 0.04) * 52),
        -108 - this.top * 0.24,
        1350,
        1000,
      );
    }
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
    if (m.water.length && this.top < 300) headwater(c, m, t);
    for (const p of m.hazards ?? []) {
      if (s.flags['clear-' + m.floor]) continue;
      const color = m.region === 6 || m.region === 4 ? '#67eaff' : '#ff7535';
      ring(c, X(p), Y(p), 33, color, 1);
      if (g.hot(p)) {
        glow(c, X(p), Y(p), 49, color + 'cc');
        for (let j = 0; j < 17; j++)
          rect(c, X(p) + Math.sin(j * 3.61) * 27, Y(p) + 10 - ((t * 47 + j * 7) % 40), 2, 8, color);
      }
    }
    const target = g.target;
    for (const o of g.path) oval(c, X(o), Y(o), 2, 2, '#fff3a9bd');
    type Draw = Prop & {
      walking?: boolean;
      left?: boolean;
      id?: string;
      inset?: boolean;
      kind?: string;
      enemy?: (typeof g.enemies)[number];
    };
    const direction =
      Math.abs(Math.sin(g.facing)) > 0.7 ? (Math.sin(g.facing) > 0 ? 0 : 8) : Math.cos(g.facing) < 0 ? 4 : 12;
    const heroFrame = 'h' + (direction + (g.moving ? Math.floor(t * 10) % 4 : 0));
    const actors: Draw[] = [
      ...m.props,
      ...g.objects,
      ...g.enemies
        .filter((e) => e.hp > 0)
        .map((e) => {
          const index = e.skin - 12;
          const cycle = e.moving || e.skin === 21 || e.skin === 19 ? Math.floor(t * 8) % 4 : e.wind ? 2 : 0;
          const sprite =
            index < 12 ? ['z', 's', 'n'][Math.floor(index / 4)] + ((index % 4) * 4 + cycle) : 'c' + e.skin;
          const height = [32, 21, 19, 20, 31, 21, 24, 30, 32, 20, 34, 32][index] ?? 32;
          return { ...e, enemy: e, sprite, size: e.boss ? 68 : height };
        }),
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
        moving = (hero && g.moving) || (ally && g.allyMoving) || a.walking,
        tree = (k.startsWith('t') && k !== 'turnip') || k.startsWith('l'),
        house = k.startsWith('b') && k !== 'block';
      if (
        a.id &&
        a.id === target?.id &&
        (!k || a.id === 'crop' || k === 'stairs' || k === 'sun' || k === 'moon')
      )
        this.diamond(c, x, y - 30 + Math.sin(4 * t) * 2);
      if (k === 'stairs') {
        const threshold = m.room && m.room !== 'cavern';
        const py = threshold ? y + 6 : y - 16;
        rect(c, x - 17, py - 3, 34, 27, '#15111f');
        for (let j = 0; j < 5; j++) {
          rect(
            c,
            x - 14 + j,
            py + 4 * j,
            28 - 2 * j,
            3,
            ['#b39472', '#90725c', '#755847', '#58403d', '#362735'][j],
          );
          rect(
            c,
            x - 14 + j,
            py + 4 * j,
            28 - 2 * j,
            1,
            ['#ffdfa8', '#ceb491', '#ae8d6c', '#775b50', '#54413e'][j],
          );
        }
        for (const dx of [-17, 13]) {
          rect(c, x + dx, py - 3, 4, 23, '#735342');
          rect(c, x + dx, py - 3, 4, 2, '#ffcd80');
        }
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
        const v = (a.x * 7 + a.y * 17) % 11,
          px = x + (v % 5) - 2,
          py = y + (v % 3) - 2;
        if (!s.flags.crop || v < 3) {
          const size = v < 3 ? 3 : 5;
          oval(c, px, py, 8, 3, '#69372b');
          oval(c, px, py - 2, size + 1, 4, '#693041');
          oval(c, px, py - 2, size, 3, '#ffe4ad');
          rect(c, px - size, py - 5, size * 2, 3, '#ce6885');
          rect(c, px - size + 1, py - 4, 3, 2, '#ffa3a2');
          this.object(c, 'p2', px, py - 4, 9 + (v % 6), !!(v % 2));
          rect(c, px - size - 1, py, size + 1, 2, '#a55d3c');
          rect(c, px - 3, py, 2, 1, '#eb9f5d');
        } else {
          oval(c, px, py, 5, 2, '#67372d');
          rect(c, px - 4, py + 2, 7, 1, '#cd8752');
        }
        continue;
      }
      if (a.enemy && !m.region && (!s.flags.listen || s.flags.road1)) continue;
      if (!k || a.id === 'crop' || (a.id === 'frost' && s.flags['open-' + m.id])) continue;
      if (a.inset) {
        tunnel(c, x, y, a.id === 'copper-door' && !s.flags.sluiceOpen, m.region);
        if (m.region === 6) this.object(c, 'l11', x + 48, y + 2, 42);
        if (m.region === 3) this.object(c, 'p18', x - 49, y, 40);
        if (m.region === 9) for (const side of [-1, 1]) this.object(c, 'p28', x + side * 51, y - 8, 54);
      }
      if (!a.flat && !a.inset)
        oval(
          c,
          x + 2,
          y - 2,
          house ? h * 0.52 : tree ? h * 0.36 : h * 0.34,
          house ? 12 : tree ? 8 : 4,
          '#15112e4d',
        );
      if (
        k === 'p11' ||
        k === 'p9' ||
        k === 't17' ||
        k === 't18' ||
        k === 't14' ||
        k === 'l14' ||
        k === 'l15'
      )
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
        !a.inset && (tree || house) && s.y < a.y && s.y > a.y - h / T && Math.abs(s.x - a.x) < (h / T) * 0.53;
      const skin = k === 'c23' ? 12 : Number(k.slice(1));
      const resident =
        k.startsWith('c') &&
        skin > 0 &&
        skin <= 12 &&
        !a.enemy &&
        (ally || ['talk', 'forge', 'inn', 'shop'].includes(a.kind ?? ''));
      const frame = resident
        ? ['v', 'w', 'a'][Math.floor((skin - 1) / 4)] +
          (((skin - 1) % 4) * 4 + (moving ? Math.floor(t * (ally ? 10 : 7)) % 4 : 1))
        : k;
      const breath = resident && !moving && Math.sin(t * 2.7 + a.x) > 0.55 ? 1 : 0;
      const heading = g.attack ? g.swingFacing : g.facing;
      if (hero && Math.round(heading / (pi / 4)) % 2 !== 0) {
        const rear = Math.sin(heading) < 0,
          flip = Math.cos(heading) < 0;
        if (g.attack) {
          const weapon = ['Swordsman', 'Rogue', 'Paladin', 'Ranger', 'Mage'].indexOf(weaponPath(s));
          const progress = 1 - g.attack / g.swingDuration;
          const strike = progress > 0.22 && progress < 0.8;
          const index = 4 * weapon + Number(rear) * 2 + Number(strike);
          const dx = (strike ? [5, 3, 6, 4, 5][weapon] : 1) * (flip ? -1 : 1);
          this.object(c, 'attack' + index, x + dx, y + (strike && !rear ? 2 : 0), 35, flip);
        } else if (g.roll) {
          const frame = g.roll > 0.18 ? 0 : g.roll > 0.115 ? 1 : g.roll > 0.045 ? 2 : 3;
          this.object(
            c,
            'vdiag' + (8 + Number(rear) * 4 + frame),
            x,
            y - [0, 4, 2, 0][frame],
            [28, 29, 31, 32][frame],
            flip,
          );
        } else {
          const frame = moving ? Math.floor(t * 10) % 4 : 0;
          this.object(c, 'vdiag' + (Number(rear) * 4 + frame), x, y - (frame % 2) * 2, 35, flip);
        }
      } else if (hero && (g.roll || g.attack)) {
        const facing = g.roll ? g.facing : g.swingFacing;
        const side = Math.abs(Math.sin(facing)) < 0.707;
        const dir = side ? 0 : Math.sin(facing) > 0 ? 1 : 2;
        const flip = side && Math.cos(facing) < 0;
        const path = weaponPath(s);
        const progress = g.roll ? 0 : 1 - g.attack / g.swingDuration;
        // Anchor each cropped cel at the planted foot, even when the weapon
        // extends far beyond the body or the scarf trails behind Kael.
        if (g.roll) {
          const step = g.roll > 0.18 ? 0 : g.roll > 0.115 ? 1 : g.roll > 0.045 ? 2 : 3;
          const id = step === 2 ? 'u' + (9 + dir) : 'd' + ([0, 3, 0, 6][step] + dir);
          this.object(
            c,
            id,
            x + (side ? (flip ? 1 : -1) * [2, 4, 5, 1][step] : 0),
            y - (step === 1 ? 2 : 0),
            [31, 26, side ? 28 : 32, 31][step],
            flip,
          );
        } else if (path === 'Mage' || path === 'Ranger') {
          this.object(
            c,
            'd' + ((path === 'Mage' ? 12 : 9) + dir),
            x + (side ? (flip ? -1 : 1) * 4 : 0),
            y - Math.round(Math.sin(progress * pi) * 3),
            35,
            flip,
          );
        } else {
          const hammer = path === 'Paladin',
            dagger = path === 'Rogue';
          const stage = progress < 0.29 ? 0 : progress < 0.68 ? 1 : 2;
          const idx = dir * 3 + stage;
          const dx = (
            dagger
              ? [-3, 9, 5, -2, 0, -2, 2, 2, 4]
              : hammer
                ? [-5, 10, 9, 0, 7, 0, -1, 8, 5]
                : [-3, 11, 5, -3, 0, 2, -3, 0, 4]
          )[idx];
          const height = (
            dagger
              ? [35, 32, 29, 35, 35, 35, 35, 38, 35]
              : hammer
                ? [44, 35, 36, 47, 35, 38, 46, 35, 35]
                : [38, 35, 35, 37, 37, 37, 36, 40, 35]
          )[idx];
          this.object(
            c,
            (hammer ? 'f' : dagger ? 'k' : 'u') + idx,
            x + (flip ? -dx : dx),
            y + (dir === 1 && stage !== 0 ? 2 : 0),
            height,
            flip,
          );
        }
      } else if (a.kind === 'loot' && a.id && s.flags[a.id]) {
        this.object(c, 'o0', x, y, 31);
      } else
        this.object(
          c,
          frame,
          x,
          y - (moving ? Math.abs(Math.round(Math.sin(t * 16) * 3)) : 0),
          h + breath,
          ally ? g.allyLeft : !!a.left,
          hidden ? 0.45 : 1,
          tree && !a.inset ? Math.sin(t * 1.5 + x) * 0.012 : moving ? Math.sin(t * 16) * 0.055 : 0,
        );
      if (a.enemy && a.enemy.hp < a.enemy.max) {
        rect(c, x - 15, y - h - 6, 30, 4, '#201528');
        rect(c, x - 14, y - h - 5, (28 * a.enemy.hp) / a.enemy.max, 2, '#ff6857');
      }
      if (k === 'p11') glow(c, x, y - h * 0.75, 9 + Math.sin(t * 9) * 2, '#ffdd61cc');
      if (a.kind === 'mechanism' && a.id && s.flags[a.id]) {
        ring(c, x, y - 6, 20, '#71ffca', 2);
        glow(c, x, y - 16, 33, '#8dffd984');
      }
      if (a.id?.startsWith('tale-') && a.id.endsWith('-0') && !s.flags[a.id]) {
        const py = y - h - 13 + Math.sin(t * 3) * 2;
        ring(c, x, py, 5, '#35203d', 3);
        ring(c, x, py, 5, '#85e8fa', 1.6);
        rect(c, x - 1, py - 1, 2, 2, '#fcf6a7');
      }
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
      const color =
        f.kind === 'fire' ? '#ff9350' : f.kind === 'shadow' || f.kind === 'shield' ? '#d99cff' : '#fff8cf';
      ring(c, x, y, p * r, color, 2);
      for (let i = 0; i < 12; i++)
        rect(c, x + Math.cos(i * 1.57 + i) * p * r, y + Math.sin(i * 2.57) * p * r, 3, 3, color);
    }
    for (let b of g.shots) {
      if (b.arrow) {
        c.save();
        c.translate(X(b), Y(b) - 10);
        c.rotate(Math.atan2(b.dy, b.dx));
        rect(c, -8, -1, 16, 3, '#361f25');
        rect(c, -7, 0, 13, 1, '#e8b46d');
        rect(c, 5, -2, 3, 5, '#c2e2f2');
        rect(c, 8, -1, 2, 3, '#e9faff');
        rect(c, -8, -2, 4, 5, '#bd4742');
        c.restore();
        continue;
      }
      glow(c, X(b), Y(b) - 6, 12, b.enemy ? '#ff3315' : '#e196ff');
      oval(c, X(b), Y(b) - 6, 4, 4, b.enemy ? '#fc4624' : '#c896ff');
      oval(c, X(b), Y(b) - 6, 2, 2, '#fffad2');
    }
    if (g.slow) ring(c, X(s), Y(s), 16, '#aae5ff', 2);
    if (g.guard || g.block) {
      glow(c, X(s), Y(s) - 10, 24, '#b776ff80');
      ring(c, X(s), Y(s) - 10, 22, '#9345f0', 3);
      ring(c, X(s), Y(s) - 10, 21, '#e1b9ff', 1);
    }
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
    vignette.addColorStop(1, m.room || m.boss ? '#00000055' : '#100e2544');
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
