const puppeteer = require('puppeteer');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = async (run) => {
  const { preview } = await import('vite');
  const server = await preview({
    preview: { port: Number(process.env.PORT || 8917), host: '127.0.0.1', open: false },
  });
  const browser = await puppeteer.launch({
    userDataDir: process.env.PROFILE,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (err) => {
    console.error(err);
    errors.push(err.message);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
      console.error(msg.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.setViewport({ width: 1280, height: 720 });
  // Scale only the browser clock for long CI traversals. Game state and
  // production input handlers remain untouched. Default runs use real time.
  if (process.env.FAST)
    await page.evaluateOnNewDocument(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let last = 0,
        clock = 0;
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          const fight = document.querySelector('#hud')?.dataset.place?.endsWith('-vault');
          if (t !== last) clock += fight ? t - last : Math.min(90, (t - last) * 5);
          last = t;
          fn(clock);
        });
    });
  const dir = process.env.SHOTS || 'screenshots';
  fs.mkdirSync(dir, { recursive: true });
  const shot = async (name) => {
    await delay(150);
    await page.screenshot({ path: dir + '/' + name + '.png' });
  };
  const press = async (k) => {
    await page.keyboard.press(k);
    await delay(95);
  };
  const click = async (action) => {
    await page.click('[data-act="' + action + '"]');
    await delay(90);
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('ashen-crown-save-slot-0')));
  const modal = () => page.$eval('#overlay', (el) => el.className);
  const prompt = () => page.evaluate(() => document.querySelector('.prompt')?.textContent || '');
  const close = async () => {
    if ((await modal()) === 'dialogue') await press('e');
  };
  const wait = async (fn, ...args) => page.waitForFunction(fn, { timeout: 18000 }, ...args);
  try {
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle0' });
    await page.waitForSelector('.start');
    await run({ page, shot, press, click, wait, state, modal, close, prompt, delay, assert });
    assert.deepEqual(errors, []);
  } catch (e) {
    await shot('failure');
    console.log(await state(), await prompt());
    throw e;
  } finally {
    await browser.close();
    server.httpServer.close();
  }
};
