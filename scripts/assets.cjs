// Pack the original transparent sheets into individual, pixel-aligned runtime sprites.
// Cut lines follow the gutters of each sheet, including the wider final boss.
const { PNG } = require('pngjs'),
  fs = require('node:fs');
function pack(name, prefix, xs, ys, height, threshold) {
  const src = PNG.sync.read(fs.readFileSync('art/' + name + '.png'));
  fs.mkdirSync('public/assets/' + name, { recursive: true });
  let index = 0;
  for (let j = 1; j < ys.length; j++) {
    let cols = name === 'cast' && j === 5 ? [0, 219, 432, 652, 871, 1114, 1374] : xs;
    for (let i = 1; i < cols.length; i++) {
      let x0 = cols[i - 1],
        x1 = cols[i],
        y0 = ys[j - 1],
        y1 = ys[j];
      const pixel = (x, y) => (y * src.width + x) * 4;
      // Flood only from the transparent gutters. Pale highlights inside the
      // outline (snow, paper, glass, hair) must survive removal of the matte.
      const width = x1 - x0,
        heightInSheet = y1 - y0;
      const mask = new Uint8Array(width * heightInSheet);
      const snowRoof = name === 'buildings' && index === 10;
      const matte = ['props', 'hero', 'buildings', 'stride', 'diagonal'].includes(name);
      const pending = [];
      const cut = (n) => {
        if (!mask[n]) return;
        mask[n] = 0;
        pending.push(n);
      };
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const n = (y - y0) * width + x - x0,
            at = pixel(x, y);
          if (src.data[at + 3] < threshold) continue;
          const r = src.data[at],
            g = src.data[at + 1],
            b = src.data[at + 2];
          const lo = Math.min(r, g, b),
            spread = Math.max(r, g, b) - lo;
          const pale = matte && lo > 148 && spread < 53 && !(snowRoof && b > r + 6);
          // Trapped pockets between spokes, roof supports, rails and tool handles.
          if (name === 'props' && [6, 9, 15, 20, 24, 26].includes(index) && lo > 172 && spread < 34) continue;
          mask[n] = pale ? 2 : 1;
        }
      const adjacent = (n, fn) => {
        if (n % width) fn(n - 1);
        if (n % width < width - 1) fn(n + 1);
        if (n >= width) fn(n - width);
        if (n + width < mask.length) fn(n + width);
      };
      if (matte) {
        for (let n = 0; n < mask.length; n++)
          if (mask[n] === 2) {
            if (!(n % width) || n % width === width - 1 || n < width || n >= mask.length - width) cut(n);
            else
              adjacent(n, (k) => {
                if (!mask[k]) cut(n);
              });
          }
        while (pending.length)
          adjacent(pending.pop(), (k) => {
            if (mask[k] === 2) cut(k);
          });
      }
      const visible = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1 && mask[(y - y0) * width + x - x0];
      // Ignore scattered matte noise at the edges.
      let l = x1,
        r = x0,
        t = y1,
        b = y0;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          if (!visible(x, y) || !visible(x + 1, y) || !visible(x, y + 1)) continue;
          l = Math.min(l, x);
          r = Math.max(r, x + 1);
          t = Math.min(t, y);
          b = Math.max(b, y + 1);
        }
      let h = height,
        w = Math.round((h * (r - l + 1)) / (b - t + 1));
      const sprite = new PNG({ width: w, height: h });
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let rgb = [0, 0, 0],
            n = 0;
          for (let u = 0; u < 4; u++)
            for (let v = 0; v < 4; v++) {
              const a = l + Math.floor(((x + u / 4) * (r - l + 1)) / w),
                c = t + Math.floor(((y + v / 4) * (b - t + 1)) / h);
              if (!visible(a, c)) continue;
              n++;
              for (let k = 0; k < 3; k++) rgb[k] += src.data[pixel(a, c) + k];
            }
          if (n >= 7) sprite.data.set([...rgb.map((s) => Math.round(s / n)), 255], (y * w + x) * 4);
        }
      // Resampling can expose isolated light pixels that were behind a
      // subpixel outline in the source. Trim them on the final pixel grid.
      if (matte || name === 'armory' || name === 'armor') {
        const data = sprite.data;
        const visit = (n, fn) => {
          if (n % w) fn(n - 1);
          if (n % w < w - 1) fn(n + 1);
          if (n >= w) fn(n - w);
          if (n + w < w * h) fn(n + w);
        };
        const trim = (n) => {
          const j = 4 * n;
          if (!data[j + 3]) return;
          const low = Math.min(data[j], data[j + 1], data[j + 2]);
          if (low < 148 || Math.max(data[j], data[j + 1], data[j + 2]) - low > 54) return;
          if (snowRoof && data[j + 2] > data[j] + 5) {
            data.set([99, 132, 193], j);
            return;
          }
          data[j + 3] = 0;
          pending.push(n);
        };
        for (let n = 0; n < w * h; n++) {
          if (!data[4 * n + 3]) visit(n, trim);
          else if (!(n % w) || n % w === w - 1 || n < w || n >= w * (h - 1)) trim(n);
        }
        while (pending.length) visit(pending.pop(), trim);
      }
      // Use the same chestnut ramp as Kael's cardinal walk cycle.
      if (name === 'stride' || name === 'diagonal') {
        const ramp = [
          [30, 17, 26],
          [52, 29, 52],
          [83, 48, 58],
          [116, 65, 62],
          [146, 81, 70],
          [177, 108, 83],
        ];
        for (let i = 0; i < Math.floor(h * 0.46) * w * 4; i += 4) {
          const [red, green, blue, alpha] = sprite.data.subarray(i, i + 4);
          if (!alpha || red > 200 || green > 123 || blue > 128 || blue > red + 16 || red > green * 2.9 + 12)
            continue;
          const shade = red - (name === 'stride' ? 12 : 19);
          sprite.data.set(
            ramp.reduce((a, b) => (Math.abs(a[0] - shade) < Math.abs(b[0] - shade) ? a : b)),
            i,
          );
        }
      }
      fs.writeFileSync('public/assets/' + name + '/' + prefix + index++ + '.png', PNG.sync.write(sprite));
    }
  }
}
pack('buildings', 'b', [0, 362, 720, 1090, 1448], [0, 352, 705, 1086], 128, 194);
pack('flora', 't', [0, 286, 565, 837, 1109, 1402], [0, 280, 556, 835, 1122], 96, 128);
pack('props', 'p', [0, 229, 459, 687, 907, 1134, 1374], [0, 221, 466, 702, 940, 1145], 64, 225);
pack('cast', 'c', [0, 234, 453, 681, 904, 1135, 1374], [0, 231, 462, 684, 894, 1145], 80, 145);
pack('hero', 'h', [0, 320, 625, 924, 1254], [0, 318, 618, 925, 1254], 48, 222);
pack('stride', 'vdiag', [0, 297, 594, 890, 1187], [0, 331, 663, 994, 1326], 64, 211);
pack('diagonal', 'attack', [0, 280, 561, 841, 1122], [0, 280, 560, 841, 1121, 1402], 64, 211);
pack('strike', 'u', [0, 400, 842, 1254], [0, 320, 620, 930, 1254], 64, 180);
pack('hammer', 'f', [0, 400, 842, 1254], [0, 392, 828, 1254], 64, 180);
pack('dagger', 'k', [0, 400, 842, 1254], [0, 408, 810, 1254], 64, 180);
pack('weapons', 'i', [0, 245, 489, 748, 1000, 1254], [0, 248, 503, 735, 981, 1254], 48, 200);
pack('armor', 'g', [0, 280, 561, 841, 1122], [0, 280, 560, 841, 1121, 1402], 48, 200);
pack('armory', 'j', [0, 445, 887, 1331, 1774], [0, 439, 887], 48, 200);
pack('motion', 'd', [0, 322, 640, 972], [0, 374, 665, 971, 1285, 1619], 64, 180);
pack('opened', 'o', [0, 1330], [0, 1182], 64, 180);
const quarters = [0, 313, 627, 940, 1254];
pack('landmarks', 'l', quarters, quarters, 112, 210);
for (const [name, prefix] of [
  ['villagers', 'v'],
  ['watch', 'w'],
  ['travellers', 'a'],
])
  pack(name, prefix, quarters, quarters, 48, 205);
pack('beasts', 'z', [0, 319, 639, 958, 1278], [0, 307, 615, 922, 1230], 48, 205);
for (const [name, prefix] of [
  ['spirits', 's'],
  ['sentinels', 'n'],
])
  pack(name, prefix, [0, 328, 656, 984, 1312], [0, 300, 599, 899, 1199], 48, 205);
// Four ground variants, worn road, deep water, cliff and stair treads per biome.
const palettes = [
  ['83b653', 'dfb573', '379cac', '887358'],
  ['457c55', 'b69a62', '267586', '635856'],
  ['b19a49', 'da9853', '447f94', '846759'],
  ['968572', 'cfa573', '438e96', '6d5756'],
  ['53a952', 'c8ab5b', '239eab', '617856'],
  ['edbc71', 'd89756', '37adc1', 'b7694c'],
  ['cce6fa', '90bdd9', '4898ca', '6481aa'],
  ['54424b', '866159', 'ee501b', '483647'],
  ['3e416d', '666295', '176fab', '443558'],
  ['a1b476', 'd7c197', '4d9aac', '968782'],
];
let seed = 22;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
palettes.forEach((colors, index) => {
  const tile = new PNG({ width: 192, height: 24 });
  for (let t = 0; t < 8; t++) {
    const base = colors[Math.min(3, Math.max(0, t - 3))].match(/../g).map((v) => parseInt(v, 16));
    function rect(x, y, w, h, tint) {
      for (let j = Math.max(0, y); j < Math.min(y + h, 24); j++)
        for (let i = Math.max(0, x); i < Math.min(x + w, 24); i++)
          tile.data.set(
            [...base.map((v) => Math.min(255, Math.max(0, v + tint))), 255],
            (j * 192 + t * 24 + i) * 4,
          );
    }
    rect(0, 0, 24, 24, 0);
    for (let i = 0; i < 39; i++)
      rect(
        Math.floor(random() * 24),
        Math.floor(random() * 24),
        1 + random() * 4,
        random() * 2,
        Math.round(random() * 15 - 8),
      );
    if (t < 4)
      for (let i = 0; i < t; i++) {
        let x = ~~(random() * 21),
          y = ~~(random() * 20);
        rect(x, y + 3, 4, 1, -20);
        rect(x + 1, y + 1, 1, 2, -18);
        rect(x + 3, y, 1, 3, 20);
        rect(x, y + 1, 1, 1, 27);
      }
    if (t === 4)
      for (let i = 0; i < 9; i++) {
        let x = ~~(random() * 22),
          y = ~~(random() * 22);
        rect(x, y + 1, 3, 1, -22);
        rect(x, y, 2, 1, 23);
      }
    if (t === 5) for (let i = 0; i < 5; i++) rect(~~(random() * 22), ~~(random() * 22), random() * 9, 1, 21);
    if (t === 6)
      for (let y = 0; y < 24; y += 8)
        for (let x = -(y % 16 ? 6 : 0); x < 24; x += 12) {
          rect(x, y, 12, 8, -35);
          rect(x + 1, y, 11, 7, ~~(random() * 22 - 12));
          rect(x + 1, y, 10, 1, 34);
          rect(x + 2, y + 1, 1, 5, 13);
          rect(x + 3, y + 6, 9, 1, -22);
        }
    if (t === 7)
      for (let y = 0; y < 24; y += 4) {
        rect(0, y, 24, 1, 58);
        rect(0, y + 3, 24, 1, -35);
      }
  }
  fs.writeFileSync('public/assets/tilesets/' + index + '.png', PNG.sync.write(tile));
});
