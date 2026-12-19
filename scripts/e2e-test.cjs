// Production playthrough. Use visible buttons, movement, contextual prompts and combat keys.
// Autosave reads check results only. No scene access, teleports or writes to game state.
require('./browser.cjs')(
  async ({ page, shot, press, click, wait, state, modal, close, prompt, delay, assert }) => {
    const hud = () => page.$eval('#hud', (h) => ({ ...h.dataset }));
    const rest = async () => {
      await delay(160);
      await wait(
        () =>
          document.querySelector('#hud').dataset.walking === 'false' ||
          document.querySelector('#overlay').className !== '',
      );
      await delay(130);
      if ((await modal()) === 'dead') throw Error('Died on route');
    };
    async function walk(id) {
      await press('m');
      await click('walk/' + id);
      await rest();
      assert.equal((await hud()).near, id, 'walk to ' + id);
    }
    async function use(id) {
      await walk(id);
      await press('e');
    }
    async function visit(id) {
      const start = (await state()).map;
      await use('door-' + id);
      await close();
      assert.equal((await state()).map, id);
      await shot(id);
      if (['farm', 'smith', 'court'].includes(id)) {
        await press('Escape');
        await click('open/save');
        await click('slot/1');
        await page.reload({ waitUntil: 'networkidle0' });
        await click('open/load');
        await click('slot/1');
        assert.equal((await state()).map, id);
      }
      await use(id + '-host');
      if ((await modal()) === 'shop') {
        await shot('merchant');
        if (id === 'store') {
          await click('buy/stamina_tonic');
          await click('sell/stamina_tonic');
          await click('sell/healing_draught');
          await click('buy/hooded_cloak');
        }
        if (id === 'smith') {
          await click('buy/shadow_crystal');
        }
        await press('Escape');
        if (id === 'store') {
          await press('i');
          await click('equip/hooded_cloak');
          await press('Escape');
        }
      } else if ((await modal()) === 'rest') await click('rest');
      else {
        assert.equal(await modal(), 'dialogue');
        await close();
      }
      await use('exit');
      await close();
      assert.equal((await state()).map, start);
      console.log('Entered and returned', id);
    }
    const houses = {
      fields: ['farm', 'inn', 'store'],
      woods: ['lodge'],
      autumn: ['chapel'],
      works: ['smith', 'clock'],
      desert: ['bazaar', 'sunhouse'],
      ice: ['hearth'],
      deep: ['archive'],
      palace: ['court', 'barracks'],
    };
    const handled = new Set();
    const current = await state();
    if (process.env.RESUME === '1' && current) {
      await click('open/load');
      await click('slot/0');
      handled.add(current.map);
    } else {
      await click('new');
      await close();
      await press('p');
      await click('choose');
      await press('Escape');
    }
    let last = '';
    for (let j = 0; j < 390; j++) {
      await close();
      const s = await state(),
        m = s.map,
        goal = (await hud()).goal;
      if (last !== m) {
        console.log('Map', m);
        last = m;
      }
      if (!handled.has(m)) {
        handled.add(m);
        if (
          [
            'fields',
            'woods',
            'autumn',
            'works',
            'jungle',
            'desert',
            'ice',
            'lava',
            'deep',
            'palace',
          ].includes(m)
        ) {
          if (!process.env.QUICK)
            for (const id of houses[m] || []) if (!s.visited.includes(id)) await visit(id);
          if (!process.env.QUICK) {
            await use(
              'stone' +
                [
                  'fields',
                  'woods',
                  'autumn',
                  'works',
                  'jungle',
                  'desert',
                  'ice',
                  'lava',
                  'deep',
                  'palace',
                ].indexOf(m),
            );
            await press('Escape');
          }
          await shot(m);
        } else {
          await shot(m);
          if (m === 'hart-vault') {
            await press('Escape');
            await click('open/save');
            await click('slot/2');
            await press('Escape');
            await click('open/load');
            await click('slot/2');
            assert.equal((await state()).map, m);
          }
        }
      }
      console.log(s.step, m, goal);
      if (/^priest-keeper-/.test(goal) && !s.flags[goal]) await press('r');
      if (m === 'fields' && goal === 'road1' && !process.env.QUICK && !s.visited.includes('hall'))
        await visit('hall');
      if ((m.endsWith('vault') && goal === m.split('-')[0]) || goal.startsWith('priest-keeper-')) {
        if (s.path === 'Swordsman' && s.skills.length < Math.min(16, 1 + Math.floor(s.xp / 300))) {
          await press('p');
          for (let j = s.skills.length; j < Math.min(16, 1 + Math.floor(s.xp / 300)); j++)
            await click('lesson/Swordsman-' + j);
          await press('Escape');
        }
        await press('g');
        await rest();
        if (m.endsWith('-vault')) await shot('boss-' + goal);
        for (let i = 0; i < 130; i++) {
          if ((await modal()) || (goal.startsWith('priest-keeper-') && (await hud()).goal !== goal)) break;
          await page.keyboard.press('j');
          if (i > 0 && i % 10 === 0) await press('g');
          if (i % 6 === 0 && s.companion) await press('r');
          if (i % 6 === 0 && s.flags.captive) await press('3');
          if (i % 3 === 0 && s.flags.brass) await press('2');

          if (i % 2 === 0) await press('q');
          if (i === 10 || i === 20) await press('f');
          await delay(105);
        }
        if (goal.startsWith('priest-keeper-')) continue;
        assert.ok((await state()).flags[goal], 'boss defeated ' + goal);
        await close();
        if (!process.env.QUICK) {
          if (m.endsWith('-depths')) continue;
          await use(m + '-cache');
          assert.ok((await state()).flags[m + '-cache']);
          if (goal === 'brass') {
            await press('i');
            await click('equip/star_metal_blade');
            await press('Escape');
          }
        }
        continue;
      }
      if (goal === 'hint') {
        for (const n of m === 'brass-vault' ? [1, 0, 2] : [0, 2, 1]) {
          await use('bell' + n);
        }
        assert.ok((await state()).flags['open-' + m]);
        continue;
      }
      await press('g');
      await rest();
      const h = await hud();
      assert.equal(h.near, goal, 'expected ' + goal + ' but saw ' + (await prompt()));
      if (goal === 'altar') {
        await press('Escape');
        await click('open/save');
        await click('slot/3');
      }
      if (
        goal === 'lyssara' ||
        goal === 'well' ||
        goal === 'levy' ||
        goal === 'captain' ||
        goal === 'keeper' ||
        goal === 'names'
      )
        await shot('quest-' + goal);
      if (/^cinder-[abc]$/.test(goal)) await press('r');
      await press(goal === 'sun' ? 'r' : goal === 'frost' || /^captive-[abc]$/.test(goal) ? '2' : 'e');
      if (goal === 'altar') {
        assert.equal(await modal(), 'choice');
        await shot('choice');
        await click('final/free');
        await shot('ending');
        assert.equal((await state()).ending, 'free');
        assert.equal((await state()).step, 57);
        await click('title');
        await click('open/load');
        await click('slot/3');
        await press('4');
        await click('final/bind');
        await shot('watch');
        assert.equal((await state()).ending, 'bind');
        console.log('Reached credits through normal play.', (await state()).visited);
        return;
      }
      await close();
    }
    throw Error('Did not reach the ending');
  },
).catch((e) => {
  console.error(e);
  process.exit(1);
});
