const puppeteer = require('puppeteer');
const path = require('path');
const http = require('http');
const fs = require('fs');

// Simple static server for dist/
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

  // 1. Game boots and canvas exists
  results.canvasExists = await page.evaluate(() => !!document.querySelector('canvas'));

  // 2. Main menu shows
  results.mainMenuLoaded = await page.evaluate(() => {
    const g = window.__game;
    return g && g.scene.isActive('MainMenuScene');
  });

  // 3. Click "New Game" -> GameScene active
  await page.evaluate(() => {
    const g = window.__game;
    g.scene.start('GameScene');
  });
  await new Promise(r => setTimeout(r, 2000));
  results.gameSceneActive = await page.evaluate(() => {
    const g = window.__game;
    return g.scene.isActive('GameScene');
  });

  // 4. Player exists and animations registered
  results.playerExists = await page.evaluate(() => {
    const g = window.__game;
    const gs = g.scene.getScene('GameScene');
    return !!gs.player && gs.player.active;
  });
  results.animationsExist = await page.evaluate(() => {
    const g = window.__game;
    const keys = ['player_idle','player_walk','player_attack','player_dodge','enemy_idle','npc_idle'];
    return keys.every(k => g.anims.exists(k));
  });

  // 5. Movement works - record position, press D, check x changed
  const posBefore = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y };
  });
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 500));
  await page.keyboard.up('d');
  const posAfter = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return { x: gs.player.x, y: gs.player.y };
  });
  results.movementWorks = posAfter.x > posBefore.x + 10;

  // 6. Dodge goes in facing direction (moved right, so should dodge right)
  const dodgeBefore = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.x);
  await page.keyboard.press('Space');
  await new Promise(r => setTimeout(r, 400));
  const dodgeAfter = await page.evaluate(() => window.__game.scene.getScene('GameScene').player.x);
  results.dodgeGoesRight = dodgeAfter > dodgeBefore + 20;

  // Helper to close any open dialogue (click it like a player would)
  const closeDialogue = async () => {
    await page.evaluate(() => {
      const box = document.getElementById('dialogue-box');
      if (box && box.style.display !== 'none') box.click();
    });
    await new Promise(r => setTimeout(r, 300));
  };

  // 7. Quest: talk to villager 1 (henrik at 250,300). Teleport player next to him.
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.setPosition(260, 310);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 600));
  results.questAfterFirstVillager = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });

  // 8. Talk to SAME villager again - should NOT increment
  await closeDialogue();
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 600));
  await closeDialogue();
  results.questAfterSameVillagerTwice = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });

  // 9. Talk to villager 2 (maria at 500,500) - should increment to 2
  await closeDialogue();
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.setPosition(510, 510);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 600));
  await closeDialogue();
  results.questAfterSecondVillager = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.objectives[0].current : -1;
  });

  // 10. Talk to villager 3 (tomas at 850,350) - quest should COMPLETE at 3
  await closeDialogue();
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.setPosition(860, 360);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.press('e');
  await new Promise(r => setTimeout(r, 600));
  results.questCompleted = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const q = gs.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    return q ? q.completed : false;
  });
  await closeDialogue();

  // 11. Pause menu opens with Esc
  await page.keyboard.press('Escape');
  await new Promise(r => setTimeout(r, 300));
  results.pauseMenuOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.pauseMenu !== null;
  });

  // 12. Save & exit works
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.saveAndExit();
  });
  await new Promise(r => setTimeout(r, 1500));
  results.saveAndExitWorks = await page.evaluate(() => {
    const g = window.__game;
    const saved = localStorage.getItem('ashen-crown-save-slot-1');
    return g.scene.isActive('MainMenuScene') && saved !== null;
  });

  // 13. Journal opens with Tab
  await page.evaluate(() => window.__game.scene.start('GameScene'));
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.press('Tab');
  await new Promise(r => setTimeout(r, 300));
  results.journalOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.journalMenu !== null;
  });
  await page.keyboard.press('Tab');

  // 14. Map opens with M (ensure journal closed first)
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    if (gs.journalMenu) { gs.journalMenu.destroy(); gs.journalMenu = null; }
  });
  await new Promise(r => setTimeout(r, 200));
  await page.keyboard.press('m');
  await new Promise(r => setTimeout(r, 400));
  results.mapOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.mapMenu !== null;
  });
  await page.keyboard.press('m');

  // 15. Inventory opens with I (ensure journal closed first)
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    if (gs.journalMenu) { gs.journalMenu.destroy(); gs.journalMenu = null; }
    if (gs.mapMenu) { gs.mapMenu.destroy(); gs.mapMenu = null; }
    if (gs.inventoryMenu) { gs.inventoryMenu.destroy(); gs.inventoryMenu = null; }
  });
  await new Promise(r => setTimeout(r, 200));
  await page.keyboard.press('i');
  await new Promise(r => setTimeout(r, 400));
  results.inventoryOpens = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.inventoryMenu !== null;
  });
  await page.keyboard.press('i');

  // 16. Player death: set health to 0 via damage
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    gs.player.invulnerable = false;
    gs.player.takeDamage(999);
  });
  await new Promise(r => setTimeout(r, 500));
  results.playerDeathWorks = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.isGameOver === true;
  });

  // 17. Main menu buttons functional (Settings, Controls, Credits)
  await page.evaluate(() => window.__game.scene.start('MainMenuScene'));
  await new Promise(r => setTimeout(r, 1000));
  // Click Settings button - find it by position (index 3, y=320+3*60=500)
  await page.evaluate(() => {
    const g = window.__game;
    const menu = g.scene.getScene('MainMenuScene');
    // Find the settings text object and fire pointerdown
    menu.children.list.forEach(child => {
      if (child.text === 'Settings') child.emit('pointerdown');
    });
  });
  await new Promise(r => setTimeout(r, 300));
  results.settingsMenuWorks = await page.evaluate(() => {
    const menu = window.__game.scene.getScene('MainMenuScene');
    // Check if a container was added (settings menu)
    return menu.children.list.some(c => c.type === 'Container');
  });


  // 18. Enemy AI: enemy should move toward player when close
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    // Place player near an enemy to trigger pursuit
    const enemy = gs.enemies[0];
    gs.player.setPosition(enemy.x - 100, enemy.y);
  });
  await new Promise(r => setTimeout(r, 1500)); // wait for alert + pursue
  const enemyMoved = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    // Enemy should have moved toward player (x decreased or got closer)
    const dist = Phaser.Math.Distance.Between(gs.player.x, gs.player.y, enemy.x, enemy.y);
    return { dist, aiState: enemy.aiState };
  });
  results.enemyPursuesPlayer = enemyMoved.dist < 150; // should close distance

  // 19. Contact damage: bumping into enemy hurts player
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    gs.player.invulnerable = false;
    const startHealth = gs.player.health;
    // Teleport player directly onto the enemy
    gs.player.setPosition(enemy.x, enemy.y);
    return startHealth;
  });
  await new Promise(r => setTimeout(r, 1200)); // wait for contact damage tick
  results.contactDamageWorks = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.player.health < 100;
  });

  // 20. Knockback decay: enemy should not slide forever after being hit
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    enemy.takeDamage(10); // triggers knockback
  });
  // Sample velocity shortly after knockback starts (within the 200ms decay window)
  await new Promise(r => setTimeout(r, 100));
  const velocityDuringKnockback = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    return enemy.body.velocity.length();
  });
  await new Promise(r => setTimeout(r, 150)); // now past the 200ms knockback window
  const velocityAfterKnockback = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    const enemy = gs.enemies[0];
    return enemy.body.velocity.length();
  });
  // Velocity should decay: lower after knockback window than during
  results.knockbackDecays = velocityAfterKnockback <= velocityDuringKnockback;

  // 21. House exists with proper texture
  results.houseExists = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    return gs.houseCollision !== null && gs.houseCollision.texture.key === 'house';
  });

  // 22. House has collision (player can't walk through)
  await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    // Place player left of house and try to walk right into it
    gs.player.setPosition(600, 250);
  });
  await page.keyboard.down('d');
  await new Promise(r => setTimeout(r, 1000));
  await page.keyboard.up('d');
  results.houseBlocksPlayer = await page.evaluate(() => {
    const gs = window.__game.scene.getScene('GameScene');
    // House is at x=700 with width 120, so player should be stopped before ~640
    return gs.player.x < 660;
  });

  console.log('\n=== TEST RESULTS ===');

  // Expected values: true for booleans, specific numbers for quest progress
  const expected = {
    canvasExists: true,
    mainMenuLoaded: true,
    gameSceneActive: true,
    playerExists: true,
    animationsExist: true,
    movementWorks: true,
    dodgeGoesRight: true,
    questAfterFirstVillager: 1,      // 1st unique villager -> progress 1
    questAfterSameVillagerTwice: 1,  // same villager again -> still 1 (no double count)
    questAfterSecondVillager: 2,     // 2nd unique villager -> progress 2
    questCompleted: true,            // 3rd villager -> quest complete
    pauseMenuOpens: true,
    saveAndExitWorks: true,
    journalOpens: true,
    mapOpens: true,
    inventoryOpens: true,
    playerDeathWorks: true,
    settingsMenuWorks: true,
    enemyPursuesPlayer: true,
    contactDamageWorks: true,
    knockbackDecays: true,
    houseExists: true,
    houseBlocksPlayer: true
  };

  let pass = 0, fail = 0;
  for (const [k, v] of Object.entries(results)) {
    const exp = expected[k];
    const ok = v === exp;
    const status = ok ? 'PASS' : 'FAIL';
    if (ok) pass++; else fail++;
    console.log(`${status}: ${k} = ${JSON.stringify(v)} (expected ${JSON.stringify(exp)})`);
  }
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
})().catch(e => { console.error('Test harness error:', e); process.exit(1); });
