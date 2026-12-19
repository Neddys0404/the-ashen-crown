// Exercise the shipped UI in an isolated profile. Fixture slots stand in for
// a veteran returning to Brin and a cleared guardian vault.
require('./browser.cjs')(async ({ page, press, click, shot, state, modal, close, assert, delay, wait }) => {
  await click('new');
  await close();
  const start = await state();
  await press('m');
  assert.deepEqual(await page.$$eval('#known option', (els) => els.map((e) => e.value)), ['fields']);
  await shot('local-map');
  await click('open/atlas');
  assert.equal(await page.$$eval('.mapgrid button', (els) => els.length), 1);
  await press('Escape');
  await press('p');
  await click('preview/3');
  await shot('class-choice');
  await click('choose');
  assert.equal(await page.$('[data-act="lesson/Ranger-0"]'), null);
  await click('lesson/Paladin-0');
  assert.equal((await state()).hp, 120);
  await press('Escape');
  const fixture = async (data) => {
    await page.evaluate((s) => localStorage.setItem('ashen-crown-save-slot-3', JSON.stringify(s)), {
      ...start,
      ...data,
    });
    await press('Escape');
    await click('open/load');
    await click('slot/3');
  };
  await fixture({
    map: 'smith',
    x: 12,
    y: 5,
    xp: 3300,
    visited: ['fields', 'woods', 'works', 'smith'],
    gold: 220,
    bag: { ...start.bag, iron: 20, part_hart: 1 },
  });
  await press('p');
  await click('preview/1');
  await click('choose');
  for (const key of [0, 2, 1, 3]) await click('lesson/Ranger-' + key);
  await shot('skills');
  assert.equal((await state()).skills.length, 4);
  await press('Escape');
  await press('m');
  await click('walk/smith-host');
  await wait(() => document.querySelector('#hud').dataset.near === 'smith-host');
  await press('e');
  assert.equal(await modal(), 'shop');
  await click('buy/caravan_map');
  await click('open/forge');
  await click('branch/weapons');
  await click('craft/ranger_iron');
  await click('craft/ranger_iron_steel');
  await shot('forge');
  await click('craft/forge_hart');
  assert.equal((await state()).weapon, 'forge_hart');
  assert.equal((await state()).bag.part_hart, 0);
  await click('branch/armor');
  for (const slot of ['headgear', 'armor', 'gloves', 'boots']) await click('craft/ranger_' + slot + '_0');
  await shot('armor');
  await press('Escape');
  await press('c');
  await click('wear/1');
  await shot('equipment');
  await click('equip/ranger_headgear_0');
  assert.equal((await state()).headgear, '');
  await click('equip/ranger_headgear_0');
  assert.equal((await state()).headgear, 'ranger_headgear_0');
  await press('Escape');
  await press('i');
  await click('equip/caravan_map');
  assert.equal(await modal(), 'atlas');
  assert.equal(await page.$('[data-act="plot/ice"]'), null);
  await shot('atlas');
  await page.click('#overlay [data-act="open/local"]');
  await page.select('#known', 'jungle');
  assert.equal(await page.$('.chart i'), null);
  assert.equal(await page.$('.locations [data-act]'), null);
  await shot('charted');
  await page.click('#overlay [data-act="open/local"]');
  assert.ok(await page.$('.chart i'));
  await press('Escape');
  await fixture({ map: 'hart-vault', x: 25, y: 7, flags: { hart: true, 'open-hart-vault': true } });
  await press('e');
  assert.equal((await state()).flags['hart-vault-cache'], true);
  await delay(300);
  await shot('open-chest');
  console.log('Passive branches, discovery, map purchase, forging, equipment and chest passed');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
