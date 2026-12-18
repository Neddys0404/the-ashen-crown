// Render the same world, packed images and Canvas painter used by GameScene.
// No changes to the user's saves or production debug hooks are needed.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
async function run() {
  const { createServer } = await import('vite');
  const server = await createServer({
    server: { host: '127.0.0.1', open: false, port: Number(process.env.PORT || 8943) },
  });
  await server.listen();
  const dir = process.env.SHOTS || '/tmp/ashen-map-audit';
  fs.mkdirSync(dir, { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls.local[0] + 'assets/props/p0.png');
    await page.exposeFunction('capture', (name, data) =>
      fs.writeFileSync(dir + '/' + name + '.png', Buffer.from(data.split(',')[1], 'base64')),
    );
    const result = await page.evaluate(async () => {
      const { world, visibleRoads } = await import('/src/game/world.ts');
      const { Paint } = await import('/src/game/paint.ts');
      const { Adventure } = await import('/src/game/adventure.ts');
      const { story } = await import('/src/game/story.ts');
      const images = {};
      await Promise.all(
        Object.entries({
          buildings: ['b', 12],
          flora: ['t', 20],
          props: ['p', 30],
          cast: ['c', 30],
          landmarks: ['l', 16],
          hero: ['h', 16],
          villagers: ['v', 16],
          watch: ['w', 16],
          travellers: ['a', 16],
          beasts: ['z', 16],
          spirits: ['s', 16],
          sentinels: ['n', 16],
          tilesets: ['tile', 10],
        }).flatMap(([dir, [prefix, count]]) =>
          Array.from({ length: count }, (_, n) => {
            const img = (images[prefix + n] = new Image());
            img.src = '/assets/' + dir + '/' + (prefix === 'tile' ? '' : prefix) + n + '.png';
            return img.decode();
          }),
        ),
      );
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const c = canvas.getContext('2d', { willReadFrequently: true });
      let exits = 0,
        shelves = 0,
        rooms = 0;
      for (const m of Object.values(world)) {
        const game = new Adventure(),
          s = game.s;
        s.map = m.id;
        s.step = story.findIndex((q) => q.targets.includes(m.boss || m.floor || 'henrik'));

        s.x = m.entry[0];
        s.y = m.entry[1];
        game.resetMap();
        const paint = new Paint(game, (key) => images[key]);
        const capture = async (name, x, y) => {
          s.x = x;
          s.y = y;
          paint.draw(c);
          await window.capture(name, canvas.toDataURL());
        };
        await capture(m.id, s.x, s.y);
        if (m.room || m.boss) {
          rooms++;
          if (paint.back.getImageData(0, 0, 1, 1).data.slice(0, 3).some(Boolean))
            throw Error('Expected black cutaway at ' + m.id);
        }
        for (const o of m.sites.filter((o) => o.to)) {
          if (o.inset && o.kind === 'door') {
            if (game.objects.some((a) => a.id === o.id) || visibleRoads(m, s).includes(o.approach))
              throw Error('Early entrance on ' + m.id);
            await capture(m.id + '--sealed', o.x, o.y + 1);
            const closed = canvas.toDataURL();
            if (o.id === 'mill-stair') s.flags.oldkey = true;
            else s.step = story.findIndex((q) => q.targets.includes(world[o.to].floor));
            paint.draw(c);
            if (closed === canvas.toDataURL() || !visibleRoads(m, s).includes(o.approach))
              throw Error('Entrance or approach did not appear on ' + m.id);
          }
          if (!game.objects.some((a) => a.id === o.id)) throw Error('Missing exit ' + m.id + ' ' + o.id);
          await capture(m.id + '--' + o.id, o.x, o.y + 1);
          exits++;
        }
        for (const [i, t] of m.terraces.entries()) {
          await capture(m.id + '--shelf' + i, t.stair, t.y + 6);
          shelves++;
        }
      }
      return { maps: Object.keys(world).length, rooms, exits, shelves, sprites: Object.keys(images).length };
    });
    console.log(result);
    assert.equal(result.maps, 50);
    assert.equal(result.rooms, 30);
    assert.equal(result.exits, 136);
  } finally {
    await browser.close();
    await server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
