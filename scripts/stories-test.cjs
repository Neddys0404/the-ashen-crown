// Play a full optional investigation from a clean profile and check both resolutions.
require('./browser.cjs')(async ({ page, click, press, wait, shot, state, modal, close, assert, delay }) => {
  const arrive = async () => {
    await wait(() => document.querySelector('#hud').dataset.walking === 'false');
    const h = await page.$eval('#hud', (el) => ({ ...el.dataset }));
    assert.equal(h.near, h.goal, 'reached ' + h.goal);
    return h;
  };
  await click('new');
  await close();
  await press('m');
  await click('open/local');
  assert.equal(await page.$('[data-act="walk/tale-0-2"]'), null);
  await shot('local-map');
  await press('Escape');
  await press('Tab');
  await click('track/0');
  for (let n = 0; n < 6; n++) {
    if (n) await press('g');
    const h = await arrive();
    if (n === 5) {
      await press('Escape');
      await click('open/save');
      await click('slot/3');
    }
    await press('e');
    if (h.goal === 'path-reedbank') await shot('reedbank');
    if (n !== 5) await close();
    if (n === 1 || n === 3) {
      await press('m');
      await click('open/local');
      const next = n === 1 ? 'tale-0-1' : 'tale-0-2';
      assert.ok(await page.$('[data-act="walk/' + next + '"]'), 'revealed ' + next);
      if (n === 1) assert.equal(await page.$('[data-act="walk/mill-stair"]'), null);
      await press('Escape');
    }
  }
  assert.equal(await modal(), 'dialogue');
  await shot('seed-choice');
  await press('1');
  await close();
  assert.equal((await state()).bag.healing_draught, 5);
  await press('Escape');
  await click('open/load');
  await click('slot/3');
  await press('g');
  await arrive();
  await press('e');
  await click('answer/1');
  await close();
  assert.equal((await state()).gold, 95);
  assert.equal((await state()).tracking, -1);
  assert.equal((await state()).step, 0);
  await press('Tab');
  await shot('local-tales');
  await press('Escape');
  console.log('Both branches, rewards and return to the main story passed.');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
