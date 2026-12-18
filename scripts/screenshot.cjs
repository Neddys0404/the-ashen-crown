const puppeteer = require('puppeteer');
const path = require('path');
const http = require('http');
const fs = require('fs');

const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, '..', 'dist', req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  const ext = path.extname(filePath);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

(async () => {
  await new Promise(r => server.listen(8901, r));
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:8901', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  await page.evaluate(() => window.__game.scene.start('GameScene'));
  await new Promise(r => setTimeout(r, 2500));

  const shots = [
    { name: 'shot_village.png', x: 500, y: 350 },
    { name: 'shot_river_bridge.png', x: 990, y: 420 },
    { name: 'shot_woods.png', x: 1500, y: 500 },
    { name: 'shot_crops.png', x: 250, y: 650 },
    { name: 'shot_ruins.png', x: 1780, y: 1530 }
  ];

  for (const s of shots) {
    await page.evaluate((x, y) => {
      const gs = window.__game.scene.getScene('GameScene');
      gs.player.setPosition(x, y);
      gs.cameras.main.centerOn(x, y);
    }, s.x, s.y);
    await new Promise(r => setTimeout(r, 900));
    await page.screenshot({ path: path.join(__dirname, '..', 'screenshots', s.name) });
    console.log('captured', s.name);
  }

  await browser.close();
  server.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
