// Black-box regression checks for input isolation, collisions, settings, persistence and restart.
require('./browser.cjs')(async ({ page, shot, press, click, wait, state, modal, close, delay, assert }) => {
  const hold = async (k, ms) => {
    await page.keyboard.down(k);
    await delay(ms);
    await page.keyboard.up(k);
  };
  const snapshot = async () => {
    await press('Escape');
    await click('open/save');
    await click('slot/3');
    return page.evaluate(() => JSON.parse(localStorage.getItem('ashen-crown-save-slot-3')));
  };
  const walk = async (id) => {
    await press('m');
    await click('open/local');
    await click('walk/' + id);
    await wait(
      (id) =>
        document.querySelector('#hud').dataset.near === id &&
        document.querySelector('#hud').dataset.walking === 'false',
      id,
    );
  };
  await click('open/settings');
  await click('option/0.55');
  await shot('settings');
  await press('Escape');
  await click('open/controls');
  await shot('controls');
  await press('Escape');
  await click('new');
  await press('Escape');
  await press('m');
  assert.equal(await modal(), 'dialogue');
  await close();
  assert.equal((await state()).difficulty, 0.55);
  await hold('d', 420);
  const a = await snapshot();
  assert.ok(a.x > 18.8, 'movement');
  await press('Tab');
  await hold('w', 350);
  await press('Escape');
  const b = await snapshot();
  assert.equal(a.x, b.x);
  assert.equal(a.y, b.y);
  await walk('door-farm');
  await page.keyboard.down('w');
  await delay(280);
  await press('Space');
  await delay(390);
  await page.keyboard.up('w');
  const blocked = await snapshot();
  assert.ok(blocked.y >= 15.5, 'cannot dodge through cottage');
  await walk('door-hall');
  await press('e');
  assert.equal(await modal(), 'dialogue');
  await close();
  assert.equal((await state()).map, 'fields');
  await walk('road1');
  await press('e');
  await close();
  assert.equal((await state()).map, 'fields', 'cannot skip the opening');
  await press('m');
  await click('open/local');
  for (const id of ['crop', 'cart', 'stitch', 'tale-0-2', 'well'])
    assert.equal(await page.$('[data-act="walk/' + id + '"]'), null);
  await press('Escape');
  await walk('henrik');
  await press('e');
  await close();
  await walk('crop');
  await press('e');
  await close();
  assert.equal((await state()).flags.crop, true);
  await press('m');
  await click('open/local');
  assert.equal(await page.$('[data-act="walk/crop"]'), null);
  await press('Escape');
  await press('Escape');
  await click('quit');
  await click('open/load');
  await shot('slots');
  await click('slot/0');
  assert.equal((await state()).gold, 25);
  await press('Escape');
  await click('title');
  await click('new');
  await close();
  assert.deepEqual((await state()).flags, {});
  await press('Tab');
  assert.equal(await modal(), 'journal');
  await press('Tab');
  assert.equal(await modal(), '');
  console.log('Input, collision, locked routes, settings, autosave, manual slots and clean restart passed.');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
