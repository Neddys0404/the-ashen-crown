require('./browser.cjs')(
  async ({ page, shot, press, click, wait, state, modal, close, prompt, delay, assert }) => {
    await shot('title');
    await click('new');
    await shot('intro');
    await close();
    await shot('fields');
    for (const [k, name] of [
      ['m', 'atlas'],
      ['i', 'bag'],
      ['b', 'spiral'],
      ['Tab', 'journal'],
      ['Escape', 'pause'],
    ]) {
      await press(k);
      await shot(name);
      await press('Escape');
    }
    await press('g');
    await delay(1100);
    console.log(await prompt());
    await shot('farmer');
    await press('e');
    await shot('talk');
    await close();
    assert.ok((await state()).flags.henrik);
  },
).catch((e) => {
  console.error(e);
  process.exit(1);
});
