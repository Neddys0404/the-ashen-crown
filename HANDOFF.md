# THE ASHEN CROWN — PROJECT HANDOFF DOCUMENT
# (Paste this into a new chat to continue development)

## PROJECT LOCATION
`the-ashen-crown/` — browser-based 2D action RPG (TypeScript + Phaser 3 + Vite)

## TECH STACK
- TypeScript (strict), Phaser 3, Vite, Puppeteer (dev, e2e tests)
- Commands: `npm install`, `npm run dev` (localhost:3000), `npm run build`
- Tests (run all 3, expect 0 failures):
  - `node scripts/e2e-test.cjs` — 23 checks
  - `node scripts/playtest.cjs` — 20 checks (simulated real play)
  - `node scripts/edge-test.cjs` — 15 checks (dodge into walls, stamina floors, restart persistence, etc.)

## CURRENT STATUS
Engine complete + Phase 1 (visual assets) PARTIALLY DONE.
All 58 tests pass (23+20+15), no console errors, build succeeds.
User feedback: game is "cleaner than before but not rich enough" — single map only, visuals need more work. User will attach a REFERENCE IMAGE in the next chat — match its 16-bit SNES-era pixel-art style (spec section 3).

## WHAT'S BUILT & WORKING (verified by tests)
- Player: 8-dir movement, sprint (Shift), attack (J), heavy attack (K, costs stamina), dodge (Space, velocity-based), interact (E), consumable (F), Q/R/1-4 placeholders
- Pause menu (Esc): Resume / Save & Exit / Quit — dialogue blocks all menus
- Overlays: I=inventory, Tab=journal, M=map — all independent; player frozen while open
- Quest system: "A Day in the Dirt" (3 unique villagers: henrik 250,300 / maria 500,500 / tomas 850,350); progress survives scene restart
- Enemy AI: idle/patrol/alert/pursue/attack/recover/stunned/defeated; contact damage 5dmg/800ms; knockback decays
- Enemy types: generic 'enemy', 'wolf' (fast 120spd/30hp), 'bandit' (70spd/70hp) — Enemy.setType() + anim() prefix pattern
- Dialogue (DOM-based singleton), Save system (3 slots localStorage), Main menu (all 6 buttons)
- Player death -> YOU DIED (R restart / Esc menu)
- HUD: pixel hearts (20HP each), stamina/shadow bars, location + tracked quest top-right
- Textures (canvas-generated in PreloadScene): grass/path/wall tiles, player/enemy/npc/wolf/bandit 3-frame sheets, house, tree, water, fence, item icons (icon_rusted_knife, icon_potion, icon_material)
- Map: single 2000x2000 grass field, dirt path, 1 house (700,250), walls, trees (collision, depth=y), fences, water pond; 6 mixed enemies; 3 NPCs
- Main menu: animated dusk background (stars, mountains, Sunspire Palace silhouette, embers)

## CRITICAL GOTCHAS (past bugs — do NOT reintroduce)
1. **OVERLAY RENDERING (most important)**: Camera zoom=2 breaks scrollFactor(0) positioning. A scrollFactor-0 object at world (wx,wy) renders at screen (wx*Z + cx*(1-Z), wy*Z + cy*(1-Z)). Phaser CONTAINERS with scrollFactor(0) children render Rectangles/Images INVISIBLE. RULE: never use containers for overlays. Add objects directly to scene: setScrollFactor(0).setDepth(10000), track in arrays (pauseObjects/journalObjects/mapObjects/inventoryObjects), destroy on close. Use GameScene helpers uiX(sx)/uiY(sy)/uiScale() to convert screen coords to world coords.
2. pauseMenu/journalMenu/mapMenu/inventoryMenu are SENTINELS (true/null), not containers. Tests check the *_objects arrays for content.
3. Tree depth = setDepth(y) can reach 2000 — overlays must use depth 10000+.
4. Phaser Sprite base has `scene`/`state`/`type` props — never declare fields with those names (use aiState, enemyType).
5. Canvas textures need explicit `tex.add(frameIndex, 0, x, y, w, h)` per frame.
6. Dodge must use VELOCITY not tween (tween bypasses physics collisions).
7. UIScene must not hold stale refs across GameScene restarts — re-fetch player each tick, filter destroyed hearts, stop on GameScene shutdown ('shutdown' event).
8. Tab key: kb.addCapture('TAB') + preventDefault.
9. Esc priority: pause -> inventory -> journal -> map; dialogue blocks everything.
10. Static bodies: this.physics.add.existing(img, true) then collider.
11. Knockback needs velocity decay; gravity {x:0,y:0}; TextStyle uses `color` not `fill`.
12. Test flakiness: close dialogue before menu tests; small waits between overlay toggles.

## KEY FILES
- src/scenes/: BootScene, PreloadScene (ALL textures+anims), MainMenuScene, GameScene (main logic + uiX/uiY helpers), UIScene
- src/entities/: Player, Enemy (EnemyType + setType), NPC
- src/systems/: combat/AbilitySystem, inventory/InventorySystem, quests/QuestSystem, dialogue/DialogueSystem, companion/CompanionSystem, buildings/BuildingSystem (EXISTS BUT UNUSED), persistence/SaveSystem
- src/data/: quests/chapter1Quests, dialogue/chapter1Dialogues, items/items
- scripts/: e2e-test.cjs, playtest.cjs, edge-test.cjs

## PHASE 1 PROGRESS THIS SESSION (DONE)
- Zoom reduced 2 -> 1.5 (GameConfig.ZOOM_LEVEL) for wider view + crisper tiles.
- NEW src/world/regions/RegionManager.ts: rectangular region tracking over the
  single 2000x2000 map. Two regions: Turnip Fields (x<1120) and Blackthorn Woods
  (x>=1120). Fires onEnter callback; GameScene.onRegionEnter flashes camera +
  shows "— Region Name —" notification; UIScene reads regionManager.getCurrent()
  every HUD tick to update the location text.
- GameScene.createMap rewritten:
  * Varied grass (grass/grass_b/grass_c deterministic patchwork).
  * North-south river at x=960..1024 with ANIMATED water (water_anim 4-frame
    sprite, 'water_anim' anim), dirt banks, reeds, and a wooden bridge on the
    main road (y 384..416).
  * East-west dirt road spans the whole map; secondary farm path north.
  * Second cottage (380,140) added to wallCollisions. NOTE: spawn walk path
    (100,100 -> south -> east to Henrik 250,300) must stay clear; a tree at
    (120,150) and cottage at (300,180) previously broke playtest movement.
  * Turnip crop field (crop_turnip sprites) + fence at y~596-724.
  * Decor: flowers/bush/rock/stump/sign props scattered (setDepth(y)).
  * Blackthorn Woods (east): 20 pine_tree sprites (48x80), denser decor,
    stone ruins landmark at (1750..1814, 1500..1564).
  * Y-depth sorting: player/npcs/enemies setDepth(y) every frame in update().
- PreloadScene new textures: grass_b, grass_c, flowers, bush, rock, stump,
  crop_turnip, reed, sign, pine_tree, bridge, water_anim (4-frame sheet).
- scripts/screenshot.cjs added: serves dist/ on :8901, teleports player, saves
  PNGs to screenshots/ (shot_village, shot_river_bridge, shot_woods, shot_crops,
  shot_ruins). Verified visually — matches reference-image richness direction.
- All 58 tests still pass (23+20+15), no console errors, build OK.

## NEXT SESSION WORK — PHASE 1 CONTINUATION (user priority: RICHNESS)
User says: only ONE map, not rich enough. Priorities:
1. **MORE MAPS/REGIONS**: At minimum split into multiple connected areas (Turnip Fields village + Blackthorn Woods entrance) with transitions. Spec section 5 lists 11 regions. Build a simple region/transition system (src/world/ exists but empty).
2. **VISUAL RICHNESS** (match user's reference image when attached): denser environment detail — flowers, bushes, rocks, crops/turnip fields, more trees, varied grass tiles, decorative props, richer house/building art, better water animation. Spec section 3: muted fantasy palette, 32px tiles, nearest-neighbor, NO flat geometric placeholders.
3. **BUILDING INTERIORS**: BuildingSystem exists unused — wire roof reveal/hide + interior scenes (spec section 4).
4. **MORE ENEMY TYPES**: spec section 10 lists 13; only 3 exist.
5. Dialogue portraits, more NPC variety, audio.
Then Phase 2: Chapter 1 narrative (intro cutscene missing), Chapters 2-5.

## HOW TO VERIFY
```bash
cd the-ashen-crown && npm run build
node scripts/e2e-test.cjs    # 23 passed, 0 failed
node scripts/playtest.cjs    # 20 passed, 0 failed
node scripts/edge-test.cjs   # 15 passed, 0 failed
```
User runs `npm run dev` (localhost:3000) and can open it in the browser panel for visual checks. Puppeteer against `dist/` (static server on a free port, see existing test scripts) works for automated checks + screenshots.

## FULL SPEC
In ".unsloth_attachments/88e02999cf65/# THE ASHEN CROWN.txt" — 5 chapters, Spiral of Endings abilities (5 tiers), Lyssara companion, building roof system, day/night, weather, 3 difficulties, accessibility.

## SESSION UPDATE (2026-12-18) — REFERENCE-ART PASS DONE
User attached the reference image (SNES-era pixel scene: cobble paths with stone
edging, patterned pale-blue water, sand beach, brick buildings, round trees,
palms, stone pillars, chests, hearts, gems). Matched its style:

NEW textures in PreloadScene (all canvas-generated, deterministic prand()):
- cobble_path / cobble_path_edge (edge = stone border top+bottom)
- sand / sand_b, water_pattern + water_pattern_anim (4-frame, 'water_pattern_anim' anim)
- brick_wall, cottage (160x128 brick+timber+shingle roof), tree_round (56x72),
  palm_tree, stone_pillar, ruin_wall, ruin_column, stone_path, soil_tilled,
  plank_bridge, chest, heart_pickup, gem, shell, broken_planks, book, arrow_prop
- OLD 'house', 'tree', 'water_anim' textures/anim KEPT (e2e test checks
  houseCollision.texture.key === 'house'; main house at 700,250 still uses it)

GameScene changes:
- Main road + village paths now cobble; beach path (x 432..480, y 448..1440)
- River uses water_pattern_anim + plank_bridge on the road crossing; bush fringe banks
- Sand beach area (rounded, x 64..800, y 1280..1920) with palms (collision via
  treeCollisions, small body), rocks/shells/gems
- Cottage (380,160) + new Cottage2 (560,640) use 'cottage' texture (wallCollisions)
- Brick garden wall row at y=160 x 620..812 (wallCollisions)
- Crop field on soil_tilled; stone courtyard (1696..1920, 1440..1632) with
  stone_pillars + ruin_wall + ruin_column at the old ruins spot
- heartPickups array: bobbing heart images; touching one (<24px, hp<max) heals +20
  and destroys it. Reset in create(). NOTE: pickups are NOT saved — respawning on
  reload is acceptable for now (could persist via saveSystem if desired).
- Trees use tree_round with small trunk collision body (20x14 @ offset 18,54)

All 58 tests pass (23+20+15), build OK, screenshots in screenshots/ verified.

STILL PENDING (next session):
1. Building interiors (BuildingSystem unused; spec section 4 roof reveal)
2. More enemy types (spec section 10 lists 13)
3. Chapter 1 intro cutscene + narrative quests
4. Dialogue portraits, audio, day/night
