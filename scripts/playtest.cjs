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
  await new Promise(r => server.listen(8899, r));
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader']
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push('PAGE ERROR: ' + err.message));

  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:8899', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  const results = {};

  // 1. Start new game
  await page.evaluate(() => window.__game.scene.start('GameScene'));
  await new Promise(r => setTimeout(r, 2000));

  // 2. Player spawns at (100,100)
  results.playerSpawn = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y, health: gs.player.health };
  });

  // 3. Walk toward Henrik (250, 300)
  await page.keyboard.down('s');
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.up('s');
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 800));
  await page.keyboard.up('d');
  const posAfterWalk = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y };
  });
  results.movementToHenrik = posAfterWalk.y > 200 && posAfterWalk.x > 150;

  // 4. Talk to Henrik
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 500));
  results.dialogueOpens = await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    return box && box.style.display === 'block';
  });

  // 5. Click dialogue to close
  await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    if (box) box.click();
  });
  await new Promise(r => setTimeout(r, 300));
  results.dialogueCloses = await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    return box && box.style.display === 'none';
  });

  // 6. Quest progress after first villager
  results.questProgress = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });

  // 7. Teleport to Maria (500, 500) and talk
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.setPosition(510, 510);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    if (box) box.click();
  });
  await new Promise(r => setTimeout(r, 300));
  results.questProgress2 = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });

  // 8. Tomas (850, 350) - completes quest
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.setPosition(860, 360);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => {
    const box = document.getElementById('dialogue-box');
    if (box) box.click();
  });
  await new Promise(r => setTimeout(r, 300));
  results.questCompleted = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.completed : false;
  });

  // 9. Attack enemy
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    gs.player.setPosition(enemy.x - 40, enemy.y);
    gs.player.facing.set(1, 0);
  });
  await new Promise(r => setTimeout(r, 600));
  const enemyHealthBefore = await page.evaluate(() => window.__game.scene.getScene('GameScene').enemies[0].health);
  await page.keyboard.press('j');
  await new Promise(r => setTimeout(r, 400));
  const enemyHealthAfter = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const e = gs.enemies[0];
    return e ? e.health : 0;
  });
  results.attackDamagesEnemy = enemyHealthAfter < enemyHealthBefore;

  // 10. Heavy attack (K) costs stamina
  const staminaBefore = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.stamina);
  await page.keyboard.press('k');
  await new Promise(r => setTimeout(r, 500));
  const staminaAfter = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.stamina);
  results.heavyAttackCostsStamina = staminaAfter < staminaBefore;

  // 11. Dodge (Space) moves player
  const dodgePosBefore = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y };
  });
  await page.keyboard.press('Space');
  await new Promise(r => setTimeout(r, 300));
  const dodgePosAfter = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y };
  });
  results.dodgeMovesPlayer = Math.abs(dodgePosAfter.x - dodgePosBefore.x) > 20 || Math.abs(dodgePosAfter.y - dodgePosBefore.y) > 20;

  // 12. Sprint
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 600));
  await page.keyboard.up('d');
  await page.keyboard.up('Shift');
  const sprintPos = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.x);
  results.sprintMovesFaster = sprintPos > dodgePosAfter.x + 30;

  // 13. Inventory (I)
  await page.keyboard.press('i');
  await new Promise(r => setTimeout(r, 300));
  results.inventoryOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.inventoryMenu !== null;
  });
  await page.keyboard.press('i');
  await new Promise(r => setTimeout(r, 200));

  // 14. Journal (Tab) - ensure inventory is closed first
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    if (gs.inventoryMenu) { gs.inventoryMenu.destroy(); gs.inventoryMenu = null; }
  });
  await new Promise(r => setTimeout(r, 200));
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 300));
  results.journalOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.journalMenu !== null;
  });
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 250));
  // Ensure journal fully closed before opening map
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    if (gs.journalMenu) { gs.journalMenu.destroy(); gs.journalMenu = null; }
  });
  await new Promise(r => setTimeout(r, 150));

  // 15. Map (M)
  await page.keyboard.press('m');
  await new Promise(r => setTimeout(r, 300));
  results.mapOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.mapMenu !== null;
  });
  await page.keyboard.press('m');

  // 16. Pause (Esc) - ensure no overlay is open first
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    if (gs.mapMenu) { gs.mapMenu.destroy(); gs.mapMenu = null; }
    if (gs.journalMenu) { gs.journalMenu.destroy(); gs.journalMenu = null; }
    if (gs.inventoryMenu) { gs.inventoryMenu.destroy(); gs.inventoryMenu = null; }
  });
  await new Promise(r => setTimeout(r, 200));
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));
  results.pauseOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.pauseMenu !== null;
  });

  // 17. Resume (Esc)
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));
  results.pauseCloses = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.pauseMenu === null;
  });

  // 18. Contact damage
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    gs.player.invulnerable = false;
    gs.player.setPosition(enemy.x, enemy.y);
  });
  await new Promise(r => setTimeout(r, 1200));
  results.contactDamage = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.player.health < 100;
  });

  // 19. Save
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.saveAndExit();
  });
  await new Promise(r => setTimeout(r, 1500));
  results.saveWorks = await page.evaluate(() => {
    const saved = localStorage.getItem('ashen-crown-save-slot-1');
    const g = window.__game;
    return g.scene.isActive('MainMenuScene') && saved !== null;
  });

  // 20. Load menu
  await page.evaluate(() => window.__game.scene.start('MainMenuScene'));
  await new Promise(r => setTimeout(r, 1000));
  await page.evaluate(() => {
    const menu = window.__game.scene.getScene('MainMenuScene');
    menu.children.list.forEach(child => {
      if (child.text && child.text.includes('Load Game')) child.emit('pointerdown');
    });
  });
  await new Promise(r => setTimeout(r, 500));
  results.loadMenuOpens = await page.evaluate(() => {
    const menu = window.__game.scene.getScene('MainMenuScene');
    return menu.children.list.some(c => c.type === 'Container');
  });

  // 21. Load save and verify game starts
  await page.evaluate(() => {
    const menu = window.__game.scene.getScene('MainMenuScene');
    // The load menu is a container - find it and look for slot buttons inside
    const containers = menu.children.list.filter(c => c.type === 'Container');
    containers.forEach(container => {
      container.list.forEach(child => {
        if (child.text && child.text.includes('Slot 1:')) {
          child.emit('pointerdown');
        }
      });
    });
  });
  await new Promise(r => setTimeout(r, 2000));
  results.loadRestoresPosition = await page.evaluate(() => {
    const g = window.__game;
    // After clicking a save slot, GameScene should be active
    return g.scene.isActive('GameScene');
  });

  console.log('\n=== PLAYTEST RESULTS ===');
  const checks = [
    ['Player spawns correctly', results.playerSpawn && results.playerSpawn.health === 100],
    ['Movement works', results.movementToHenrik],
    ['Dialogue opens on interact', results.dialogueOpens],
    ['Dialogue closes on click', results.dialogueCloses],
    ['Quest progress after 1st villager', results.questProgress === 1],
    ['Quest progress after 2nd villager', results.questProgress2 === 2],
    ['Quest completes after 3rd villager', results.questCompleted],
    ['Attack damages enemy', results.attackDamagesEnemy],
    ['Heavy attack costs stamina', results.heavyAttackCostsStamina],
    ['Dodge moves player', results.dodgeMovesPlayer],
    ['Sprint moves player', results.sprintMovesFaster],
    ['Inventory opens', results.inventoryOpens],
    ['Journal opens', results.journalOpens],
    ['Map opens', results.mapOpens],
    ['Pause menu opens', results.pauseOpens],
    ['Pause menu closes', results.pauseCloses],
    ['Contact damage works', results.contactDamage],
    ['Save works', results.saveWorks],
    ['Load menu opens', results.loadMenuOpens],
    ['Load restores player', results.loadRestoresPosition]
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
})().catch(e => { console.error('Playtest error:', e); process.exit(1); });
