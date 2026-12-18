// Check the actual packed PNGs. Alpha in the source sheet alone is insufficient.
const { PNG } = require('pngjs');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = (path) => PNG.sync.read(fs.readFileSync('public/assets/' + path + '.png'));
const alpha = (png, x, y) => png.data[4 * (png.width * y + x) + 3];

for (const n of [6, 9, 26]) {
  const image = read('props/p' + n);
  for (const x of [0, image.width - 1])
    for (const y of [0, image.height - 1]) assert.equal(alpha(image, x, y), 0);
  for (let i = 0; i < image.data.length; i += 4) {
    const [r, g, b, a] = image.data.subarray(i, i + 4);
    const white = Math.min(r, g, b);
    assert.ok(!a || white <= 199 || Math.max(r, g, b) - white >= 23, 'white matte on p' + n);
  }
  if (n === 6)
    for (const x of [18, 39]) assert.equal(alpha(image, x, 29), 0, 'clear space under the well roof');
  if (n === 26)
    for (const x of [27, 53, 76]) assert.equal(alpha(image, x, 39), 0, 'clear space between pickets');
}
const frames = new Set();
for (const [sheet, prefix] of Object.entries({
  villagers: 'v',
  watch: 'w',
  travellers: 'a',
  spirits: 's',
  beasts: 'z',
  sentinels: 'n',
})) {
  for (let i = 0; i < 16; i++) {
    const path = sheet + '/' + prefix + i,
      frame = read(path);
    assert.equal(frame.height, 48, path);
    assert.ok(frame.width >= 18 && frame.width <= 125, path + ' has invalid bounds');
    const pixels = frame.data.filter((a, j) => j % 4 === 3 && a === 255).length;
    assert.ok(pixels > 320 && pixels < frame.width * frame.height * 0.95, path + ' has invalid alpha');
    frames.add(frame.data.toString('base64'));
  }
}
assert.equal(frames.size, 96, 'every walk frame must be distinct');
for (let i = 0; i < 16; i++) {
  const png = read('landmarks/l' + i);
  assert.equal(png.height, 112);
  assert.ok(png.width > 65 && png.width < 180, 'landmark bounds ' + i);
}
console.log('Checked prop transparency, 96 distinct character frames and 16 landmarks.');
