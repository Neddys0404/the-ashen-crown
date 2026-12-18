// Listen to the browser's output graph without requiring a physical sound card.
require('./browser.cjs')(async ({ page, click, press, close, delay, assert }) => {
  await page.evaluate(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination, ...args) {
      if (destination === this.context.destination) {
        const meter = this.context.createAnalyser();
        connect.call(this, meter);
        window.outputLevel = () => {
          const signal = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(signal);
          return signal.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
        };
      }
      return connect.call(this, destination, ...args);
    };
  });
  await click('new');
  await close();
  await delay(380);
  assert.ok(await page.evaluate(() => window.outputLevel() > 0), 'audible score');
  await press('Escape');
  await click('open/settings');
  const volume = await page.$('#volume');
  const box = await volume.boundingBox();
  await page.mouse.click(box.x + 1, box.y + box.height / 2);
  await delay(200);
  assert.equal(await page.evaluate(() => window.outputLevel()), 0);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2);
  await press('Escape');
  await click('resume');
  await press('j');
  assert.ok(await page.evaluate(() => window.outputLevel() > 0), 'unmuted sword effect');
  console.log('Detected score, silence at zero volume and resumed audio.');
}).catch((e) => {
  console.error(e);
  process.exit(1);
});
