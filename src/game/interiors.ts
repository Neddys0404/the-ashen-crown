import { solid, type Area } from './world';

const T = 24;
type C = CanvasRenderingContext2D;

// Only south-facing walls show their full face. The other three sides are
// cut at the capstone, so the player can see their feet at the near edge.
export function interiorWalls(c: C, m: Area, random: () => number) {
  const timber = m.room && !['royal', 'temple', 'cavern'].includes(m.room);
  const cave = m.room === 'cavern' || m.boss;
  const [ink, shadow, mid, lit, rim] = timber
    ? ['#27192a', '#512e32', '#82503b', '#ba7850', '#f1b871']
    : !cave || m.region === 9
      ? ['#292235', '#564859', '#90776c', '#bda58a', '#ffe1a8']
      : [
          ['#101524', '#233343', '#395163', '#66858b', '#91beb6'],
          ['#101a24', '#213035', '#414a44', '#698457', '#b0be70'],
          ['#201629', '#41323b', '#67534b', '#a26c4b', '#deb574'],
          ['#201422', '#432639', '#694248', '#b1633b', '#ffbc66'],
          ['#101726', '#17353b', '#335d59', '#549383', '#90d59a'],
          [],
          ['#101a39', '#233657', '#496596', '#7baadd', '#d3f6ff'],
          ['#190f20', '#3c2333', '#634048', '#a65345', '#ff9253'],
          ['#110e22', '#2c1d48', '#493871', '#7360ad', '#99bbf8'],
        ][m.region];
  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const each = (fn: (x: number, y: number, a: number, b: number) => void) => {
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (solid(m, x, y)) fn(x, y, x * T, y * T);
  };
  each((_x, _y, a, b) => fill(a, b, T, T, '#000'));
  each((x, y, a, b) => {
    const left = !solid(m, x - 1, y),
      right = !solid(m, x + 1, y);
    const top = !solid(m, x, y - 1),
      bottom = !solid(m, x, y + 1);
    // Where a second row of solid tiles is available the facade rises into it.
    if (bottom) {
      const tall = y > 0 && solid(m, x, y - 1) && solid(m, x, y - 2);
      const h = tall ? 40 : 24,
        base = b + T,
        up = base - h;
      fill(a, up, T, h, ink);
      for (let j = up + 5; j < base - 3; j += 8) {
        const split = ((j - up - 5) / 8 + x * 2) % 2 ? 7 : 17;
        for (const [offset, w] of [
          [0, split],
          [split, T - split],
        ]) {
          const u = a + offset;
          fill(u, j, w - 1, 7, random() < 0.35 ? shadow : mid);
          fill(u, j, w - 2, 1, lit);
          fill(u, j + 1, 1, 4, lit + '77');
          fill(u + 2, j + 6, w - 3, 1, shadow);
          fill(u + 2 + Math.floor(random() * (w - 5)), j + 3, 2, 1, ink + '60');
        }
      }
      if (timber) {
        fill(a, base - 12, T, 11, shadow);
        for (let k = 0; k < T; k += 6) {
          fill(a + k, base - 11, 5, 9, mid);
          fill(a + k, base - 11, 1, 8, lit);
        }
        fill(a, base - 13, T, 3, ink);
        fill(a, base - 13, T, 1, rim);
      }
      if (left || right || x % 4 === 0) {
        const p = a + (right ? 16 : left ? 0 : 8);
        fill(p, up, 8, h, ink);
        fill(p + 1, up + 1, 6, h - 2, shadow);
        fill(p + 2, up + 1, 3, h - 2, mid);
        fill(p + 1, up, 1, h - 1, lit);
        for (const j of [up + 4, base - 6]) {
          fill(p - 1, j, 10, 5, ink);
          fill(p, j + 1, 8, 3, mid);
          fill(p, j + 1, 8, 1, rim);
        }
      }
      fill(a, up, T, 5, ink);
      fill(a, up + 1, T - 1, 3, lit);
      fill(a, up + 1, T - 2, 1, rim);
      fill(a, base - 3, T, 3, ink);
      fill(a, base - 3, T, 1, lit);
      for (let d = 0; d < 3; d++) fill(a, base + d * 3, T, 3, ['#0b071b66', '#0b071b38', '#0b071b1c'][d]);
    }
    if (top) {
      fill(a, b, T, 6, ink);
      fill(a, b + 1, T - 1, 3, mid);
      fill(a, b + 1, T - 1, 1, rim);
      fill(a, b - 3, T, 3, '#0a061b45');
    }
    for (const dx of [-1, 1]) {
      if (dx === -1 ? !left : !right) continue;
      const e = dx === -1 ? a : a + T - 6;
      fill(e, b, 6, T, ink);
      fill(e + 1, b, 4, T - 1, mid);
      fill(e + 1, b, 1, T - 1, rim);
      fill(e + 2, b, 2, T - 1, lit);
      fill(dx === -1 ? a - 4 : a + T, b, 4, T, '#0a061b45');
    }
    // Close inside corners without filling the unplayable space.
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        if (solid(m, x + dx, y + dy) || !solid(m, x + dx, y) || !solid(m, x, y + dy)) continue;
        const u = a + (dx === 1 ? T - 6 : 0),
          v = b + (dy === 1 ? T - 6 : 0);
        fill(u, v, 6, 6, ink);
        fill(u + 1, v + 1, 4, 4, lit);
        fill(u + 1, v + 1, 3, 1, rim);
      }
  });
}
