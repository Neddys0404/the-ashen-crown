require('./browser.cjs')(async ({ page, shot, press, click, wait, close, assert, delay }) => {
  // Observe actual draws. Fetching the sprite atlas alone doesn't prove a walk cycle is playing.
  await page.evaluate(async () => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    window.drawnFrames = new Set();
    const surface = document.createElement('canvas');
    const ctx = surface.getContext('2d');
    const signature = (image) => {
      surface.width = image.width;
      surface.height = image.height;
      original.call(ctx, image, 0, 0);
      return surface.toDataURL();
    };
    const expected = new Map();
    const ids = new WeakMap();
    for (const id of ['v4', 'v5', 'v6', 'v7']) {
      const image = new Image();
      image.src = '/assets/villagers/' + id + '.png';
      await image.decode();
      expected.set(signature(image), id);
    }
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (image instanceof HTMLImageElement && image.height === 48) {
        if (!ids.has(image)) ids.set(image, expected.get(signature(image)));
        const pose = ids.get(image);
        if (pose) window.drawnFrames.add(pose);
      }
      return original.call(this, image, ...args);
    };
  });
  await click('new');
  await close();
  await press('m');
  await click('open/local');
  await click('walk/stone0');
  await wait(() => document.querySelector('#hud').dataset.walking === 'false');
  assert.equal(await page.$eval('#hud', (el) => el.dataset.near), 'stone0');
  await page.keyboard.down('s');
  await delay(520);
  await page.keyboard.up('s');
  await shot('turnip-garden');
  await delay(560);
  await shot('village-walk');
  await wait(() => ['v4', 'v5', 'v6', 'v7'].every((id) => window.drawnFrames.has(id)));
  console.log('The renderer drew all four of Henrik’s walking poses.');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
