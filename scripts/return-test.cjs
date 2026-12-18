// Run against the isolated Puppeteer profile created by the full campaign test.
require('./browser.cjs')(async ({ page, shot, press, click, wait, state, modal, close, delay, assert }) => {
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
  const use = async (id) => {
    await walk(id);
    await press('e');
    await close();
    console.log(id, (await state()).map);
  };
  await click('open/load');
  await click('slot/1');
  await use('exit');
  await walk('door-priest');
  await shot('sunspire');
  await press('b');
  await shot('arts');
  await press('Escape');
  await press('i');
  await shot('equipment');
  await click('equip/ember_amulet');
  await press('Escape');
  await use('stone9');
  await shot('travel');
  await click('travel/ice');
  await close();
  assert.equal((await state()).map, 'ice');
  await use('stone6');
  await click('travel/palace');
  await close();
  assert.equal((await state()).map, 'palace');
  for (const id of ['deep', 'lava', 'ice', 'desert', 'jungle', 'works', 'autumn', 'woods']) {
    await use('to-' + id);
    assert.equal((await state()).map, id);
    if (id === 'jungle') {
      await walk('door-coil');
      await shot('temple');
    }
    if (id === 'woods') await shot('reverse');
  }
  await use('ranger');
  for (const [k, ms] of [
    ['s', 1200],
    ['d', 215],
    ['s', 1220],
  ]) {
    await page.keyboard.down(k);
    await delay(ms);
    await page.keyboard.up(k);
    if (ms === 1200) await press('3');
  }
  await shot('trail');
  await use('root-door');
  await shot('passage');
  await use('winch');
  await use('sluice');
  assert.equal((await state()).map, 'autumn');
  await use('copper-door');
  await use('exit');
  assert.equal((await state()).map, 'woods');
  await use('to-fields');
  assert.equal((await state()).map, 'fields');
  console.log('Every reverse connection, both waystone trips and hidden passage verified');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
