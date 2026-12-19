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

// Audit every transparent runtime image. Snow on the fir and ice formation
// has real white highlights along its outer edge. The cabin roof must remain intact.
let inspected = 0;
for (const sheet of fs.readdirSync('public/assets', { withFileTypes: true })) {
  if (!sheet.isDirectory() || sheet.name === 'tilesets') continue;
  const matte = ['props', 'buildings', 'hero'].includes(sheet.name);
  for (const file of fs.readdirSync('public/assets/' + sheet.name)) {
    if (!file.endsWith('.png')) continue;
    const path = sheet.name + '/' + file.slice(0, -4),
      png = read(path);
    const snow = path === 'landmarks/l10' || path === 'landmarks/l11';
    let solid = 0;
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++) {
        if (!alpha(png, x, y)) continue;
        solid++;
        if (
          x &&
          y &&
          x + 1 < png.width &&
          y + 1 < png.height &&
          alpha(png, x - 1, y) &&
          alpha(png, x + 1, y) &&
          alpha(png, x, y - 1) &&
          alpha(png, x, y + 1)
        )
          continue;
        const at = 4 * (y * png.width + x),
          [r, g, b] = png.data.subarray(at, at + 3);
        const min = Math.min(r, g, b),
          spread = Math.max(r, g, b) - min;
        const fringe = matte ? min >= 148 && spread <= 54 : min > 200 && spread < 30;
        assert.ok(!fringe || snow, path + ' has a white edge at ' + x + ',' + y);
      }
    assert.ok(solid > png.width * png.height * (matte ? 0.24 : 0.08), path + ' lost its silhouette');
    inspected++;
  }
}
assert.equal(inspected, 356);
assert.equal(alpha(read('buildings/b10'), 72, 55), 255, 'snow roof must remain intact');
console.log('Checked the edges of all ' + inspected + ' packed images.');
const actionFrames = new Set();
for (const [folder, prefix, count] of [
  ['stride', 'vdiag', 16],
  ['diagonal', 'attack', 20],
  ['strike', 'u', 12],
  ['hammer', 'f', 9],
  ['dagger', 'k', 9],
  ['motion', 'd', 15],
]) {
  for (let i = 0; i < count; i++) {
    const frame = read(folder + '/' + prefix + i);
    assert.equal(frame.height, 64);
    actionFrames.add(frame.data.toString('base64'));
  }
}
assert.equal(actionFrames.size, 81, 'Each combat pose must be distinct');
assert.notDeepEqual(read('opened/o0').data, read('props/p8').data);
console.log('Checked all 81 movement and action poses and the separate opened chest.');
