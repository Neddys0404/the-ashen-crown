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
  await new Promise(r => server.listen(8898, r));
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader']
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push('PAGE ERROR: ' + err.message));

  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:8898', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  const R = {};
  const gs = () => page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g;
  });

  await page.evaluate(() => window.__game.scene.start('GameScene'));
  await new Promise(r => setTimeout(r, 2000));

  const closeDialogue = async () => {
    await page.evaluate(() => {
      const box = document.getElementById('dialogue-box');
      if (box) box.click();
    });
    await new Promise(r => setTimeout(r, 250));
  };

  // ---- E1: DASH THROUGH HOUSE (should be blocked) ----
  // House body: x 640..760, y 238..298 (image at 700,250, offset 4,36, size 120x60)
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(600, 260);
    g.player.facing.set(1, 0);
  });
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('Space'); // dodge right ~80px -> 700
  await new Promise(r => setTimeout(r, 500));
  await page.keyboard.press('Space'); // dodge right again -> 780 (INSIDE house!)
  await new Promise(r => setTimeout(r, 600));
  R.dodgeBlockedByHouse = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    // Player body left edge should not pass house left edge (640); sprite x = body.x + 16 - 7
    return g.player.x < 640;
  });

  // ---- E2: WALK THROUGH WALL OBSTACLE (walls at 500,200 etc. have NO collision) ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(440, 200);
    g.player.facing.set(1, 0);
  });
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 1200));
  await page.keyboard.up('d');
  R.wallBlocksPlayer = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    // Wall at x=500 (32px tile). Player should stop before ~490
    return g.player.x < 495;
  });

  // ---- E3: DASH OFF WORLD EDGE (should clamp) ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(1980, 1000);
    g.player.facing.set(1, 0);
  });
  await new Promise(r => setTimeout(r, 200));
  await page.keyboard.press('Space');
  await new Promise(r => setTimeout(r, 600));
  R.dodgeClampedToWorld = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.player.x <= 2000 && g.player.x >= 0;
  });

  // ---- E4: INVENTORY SHOWS STARTING WEAPON ----
  R.inventoryHasKnife = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    const items = g.inventorySystem.getItems();
    return items.some(i => i.id === 'rusted_knife');
  });
  await page.keyboard.press('i');
  await new Promise(r => setTimeout(r, 300));
  R.inventoryUIShowsKnife = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    if (!g.inventoryMenu) return false;
    let found = false;
    g.inventoryObjects.forEach(c => {
      if (c.text && c.text.includes('Rusted Knife')) found = true;
    });
    return found;
  });
  await page.keyboard.press('i');
  await new Promise(r => setTimeout(r, 200));

  // ---- E5: INTERACT FAR FROM NPC DOES NOTHING ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(100, 1200);
  });
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 400));
  R.interactFarFromNpc = await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    return !box || box.style.display !== 'block';
  });

  // ---- E6: SPRINT STAMINA DRAINS AND BLOCKS AT ZERO ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(200, 900);
    g.player.stamina = 10;
  });
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.up('d');
  await page.keyboard.up('Shift');
  R.sprintStaminaFloor = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    // Stamina must never go negative; sprinting must have stopped at 0
    // (regen may have started by the time we check, so just verify floor >= 0
    //  and that it drained from 10 towards 0)
    return g.player.stamina >= 0 && g.player.stamina < 10;
  });

  // ---- E7: RESTART PRESERVES VILLAGER PROGRESS (no double counting) ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(260, 310);
  });
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 400));
  await closeDialogue();
  const progressBefore = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    const q = g.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });
  // Kill player -> YOU DIED -> R restart
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.invulnerable = false;
    g.player.takeDamage(999);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.keyboard.press('r');
  await new Promise(r => setTimeout(r, 2000));
  // Talk to SAME villager again after restart
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(260, 310);
  });
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 400));
  await closeDialogue();
  const progressAfter = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    const q = g.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });
  R.restartPreservesProgress = progressBefore === 1 && progressAfter === 1;

  // ---- E8: NO DUPLICATE KEY LISTENERS AFTER RESTARTS (Tab toggles once) ----
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 300));
  R.tabTogglesOnce = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.journalMenu !== null;
  });
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 200));

  // ---- E9: PLAYER FROZEN WHILE OVERLAY OPEN ----
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 300));
  const frozenBefore = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return { x: g.player.x, y: g.player.y };
  });
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 600));
  await page.keyboard.up('d');
  const frozenAfter = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return { x: g.player.x, y: g.player.y };
  });
  R.frozenWhileOverlayOpen = Math.abs(frozenAfter.x - frozenBefore.x) < 1;
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 200));

  // ---- E10: PAUSE BLOCKED WHILE DIALOGUE OPEN ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(260, 310);
  });
  await new Promise(r => setTimeout(r, 300));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));
  R.noPauseDuringDialogue = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.pauseMenu === null;
  });
  await closeDialogue();

  // ---- E11: USE CONSUMABLE WITH NONE DOESN'T CRASH ----
  const hpBefore = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.health);
  await page.keyboard.press('f');
  await new Promise(r => setTimeout(r, 300));
  R.consumableNoCrash = await page.evaluate((hp) => {
    const g = window.__game.scene.getScene('GameScene');
    return g.player.health === hp && g.player.active;
  }, hpBefore);

  // ---- E12: HEAVY ATTACK SPAM - NO NEGATIVE STAMINA ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.stamina = 30;
    g.player.isAttacking = false;
  });
  await page.keyboard.press('k');
  await new Promise(r => setTimeout(r, 100));
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.isAttacking = false;
  });
  await page.keyboard.press('k');
  await new Promise(r => setTimeout(r, 300));
  R.noNegativeStamina = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.player.stamina >= 0;
  });

  // ---- E13: ENEMY ATTACK DAMAGES PLAYER IN RANGE ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    const enemy = g.enemies.find(e => e.active);
    g.player.setPosition(enemy.x - 30, enemy.y);
    g.player.health = 100;
    g.player.invulnerable = false;
  });
  await new Promise(r => setTimeout(r, 3000));
  R.enemyAttackDamages = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.player.health < 100;
  });

  // ---- E14: DODGE DURING DODGE IS BLOCKED ----
  await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    g.player.setPosition(300, 1500);
    g.player.stamina = 100;
  });
  await page.keyboard.press('Space');
  await new Promise(r => setTimeout(r, 50));
  const midDodge = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.isDodging);
  await page.keyboard.press('Space');
  await new Promise(r => setTimeout(r, 100));
  R.dodgeNotSpammable = await page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return g.player.stamina >= 60; // second dodge (20) should be blocked mid-dodge
  });

  console.log('\n=== EDGE TEST RESULTS ===');
  const checks = [
    ['E1: Dodge blocked by house', R.dodgeBlockedByHouse],
    ['E2: Wall blocks player', R.wallBlocksPlayer],
    ['E3: Dodge clamped to world bounds', R.dodgeClampedToWorld],
    ['E4a: Inventory has rusted knife', R.inventoryHasKnife],
    ['E4b: Inventory UI shows knife', R.inventoryUIShowsKnife],
    ['E5: Interact far from NPC does nothing', R.interactFarFromNpc],
    ['E6: Sprint stamina floors at 0', R.sprintStaminaFloor],
    ['E7: Restart preserves villager progress', R.restartPreservesProgress],
    ['E8: Tab toggles once after restarts', R.tabTogglesOnce],
    ['E9: Player frozen while overlay open', R.frozenWhileOverlayOpen],
    ['E10: No pause during dialogue', R.noPauseDuringDialogue],
    ['E11: Consumable with none no crash', R.consumableNoCrash],
    ['E12: No negative stamina', R.noNegativeStamina],
    ['E13: Enemy attack damages player', R.enemyAttackDamages],
    ['E14: Dodge not spammable', R.dodgeNotSpammable]
  ];
  let pass = 0, fail = 0;
  checks.forEach(([name, ok]) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`);
    if (ok) pass++; else fail++;
  });
  console.log(`\n${pass} passed, ${fail} failed`);

  if (errors.length > 0) {
    console.log('\n=== CONSOLE ERRORS ===');
    errors.forEach(e => console.log('  ' + e));
  } else {
    console.log('\nNo console errors.');
  }

  await browser.close();
  server.close();
  process.exit(fail > 0 ? 1 : 0);
})().catch(e => { console.error('Edge test error:', e); process.exit(1); });
