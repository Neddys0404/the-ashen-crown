import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { NPC } from '../entities/NPC';
import { GameConfig, Region } from '../config/GameConfig';
import { QuestSystem } from '../systems/quests/QuestSystem';
import { InventorySystem } from '../systems/inventory/InventorySystem';
import { DialogueSystem } from '../systems/dialogue/DialogueSystem';
import { SaveSystem } from '../systems/persistence/SaveSystem';
import { RegionManager, RegionDef } from '../world/regions/RegionManager';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private enemies: Enemy[] = [];
  private npcs: NPC[] = [];

  private questSystem: QuestSystem;
  private inventorySystem: InventorySystem;
  private dialogueSystem: DialogueSystem;
  private saveSystem: SaveSystem;

  private currentRegion: Region = Region.TURNIP_FIELDS;
  private mapWidth: number = 2000;
  private mapHeight: number = 2000;
  private regionManager!: RegionManager;

  private isGameOver: boolean = false;
  private isPaused: boolean = false;

  // Tracks UNIQUE villagers spoken to (by NPC id)
  private villagersTalkedTo: Set<string> = new Set();

  // Overlay containers
  private pauseMenu: Phaser.GameObjects.Container | null = null;
  private journalMenu: Phaser.GameObjects.Container | null = null;
  private mapMenu: Phaser.GameObjects.Container | null = null;
  private inventoryMenu: Phaser.GameObjects.Container | null = null;
  private houseCollision: Phaser.GameObjects.Image | null = null;
  private wallCollisions: Phaser.GameObjects.Image[] = [];
  private treeCollisions: Phaser.GameObjects.Image[] = [];
  private fenceCollisions: Phaser.GameObjects.Image[] = [];
  private pauseObjects: Phaser.GameObjects.GameObject[] = [];
  private journalObjects: Phaser.GameObjects.GameObject[] = [];
  private mapObjects: Phaser.GameObjects.GameObject[] = [];
  private inventoryObjects: Phaser.GameObjects.GameObject[] = [];

  // Collectible heart pickups scattered in the world
  private heartPickups: Phaser.GameObjects.Image[] = [];

  private startTime: number = 0;

  constructor() {
    super({ key: 'GameScene' });
    this.questSystem = QuestSystem.getInstance();
    this.inventorySystem = InventorySystem.getInstance();
    this.dialogueSystem = DialogueSystem.getInstance();
    this.saveSystem = SaveSystem.getInstance();
  }

  create(): void {
    this.isGameOver = false;
    this.isPaused = false;
    this.villagersTalkedTo = new Set();
    this.enemies = [];
    this.npcs = [];
    this.startTime = Date.now();
    this.pauseObjects = [];
    this.journalObjects = [];
    this.mapObjects = [];
    this.inventoryObjects = [];
    this.wallCollisions = [];
    this.fenceCollisions = [];
    this.treeCollisions = [];
    this.heartPickups = [];

    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);

    this.regionManager = new RegionManager(this.mapWidth, this.mapHeight);

    this.createMap();
    this.createPlayer();
    this.createEnemies();
    this.createNPCs();

    this.cameras.main.startFollow(this.player);
    this.cameras.main.setZoom(GameConfig.ZOOM_LEVEL);

    this.setupInput();
    this.setupEventListeners();

    // Give the player the starting weapon
    this.inventorySystem.addItem({
      id: 'rusted_knife',
      name: 'Rusted Knife',
      description: 'A worn, dull blade. Better than nothing.',
      type: 'weapon',
      value: 5,
      stackable: false,
      quantity: 1,
      effects: { damage: 5 }
    });

    this.scene.launch('UIScene');
    this.startChapter1();
  }

  private createMap(): void {
    // ---- Ground: varied grass tiles (deterministic pseudo-random patchwork) ----
    const grassKeys = ['grass', 'grass', 'grass', 'grass_b', 'grass_c'];
    for (let y = 0; y < this.mapHeight; y += 32) {
      for (let x = 0; x < this.mapWidth; x += 32) {
        const key = grassKeys[((x * 7 + y * 13) >> 4) % grassKeys.length];
        this.add.image(x + 16, y + 16, key).setDepth(0);
      }
    }

    // ---- Sandy beach area (south-west, reference style) ----
    const sandSpots: [number, number][] = [];
    for (let sy = 1280; sy < 1920; sy += 32) {
      for (let sx = 64; sx < 800; sx += 32) {
        // rounded beach shape
        const dx = (sx - 430) / 400;
        const dy = (sy - 1600) / 340;
        if (dx * dx + dy * dy < 1) {
          sandSpots.push([sx, sy]);
        }
      }
    }
    sandSpots.forEach(([sx, sy], i) => {
      this.add.image(sx + 16, sy + 16, i % 3 === 0 ? 'sand_b' : 'sand').setDepth(0);
    });
    // scatter beach decor
    const beachDecor: [string, number, number][] = [
      ['rock', 160, 1560], ['rock', 700, 1700], ['shell', 560, 1480],
      ['gem', 240, 1780], ['gem', 660, 1560], ['arrow_prop', 380, 1420],
      ['broken_planks', 520, 1820], ['flowers', 300, 1620]
    ];
    beachDecor.forEach(([key, x, y]) => this.add.image(x, y, key).setDepth(y));
    // palm trees on the beach
    const palmPositions: [number, number][] = [
      [140, 1440], [320, 1860], [620, 1400], [740, 1820], [460, 1900]
    ];
    palmPositions.forEach(([x, y]) => {
      const palm = this.add.image(x, y, 'palm_tree');
      palm.setDepth(y);
      this.physics.add.existing(palm, true);
      (palm.body as Phaser.Physics.Arcade.StaticBody).setSize(16, 12);
      (palm.body as Phaser.Physics.Arcade.StaticBody).setOffset(20, 56);
      this.treeCollisions.push(palm);
    });

    // ---- River running north-south at x ~ 960-1024 (reference patterned water) ----
    for (let y = 0; y < this.mapHeight; y += 32) {
      // skip the bridge gap (road rows y=384..448)
      const onBridge = y >= 384 && y <= 416;
      for (let x = 960; x < 1024; x += 32) {
        if (onBridge) {
          this.add.image(x + 16, y + 16, 'plank_bridge').setDepth(1);
        } else {
          const w = this.add.sprite(x + 16, y + 16, 'water_pattern_anim');
          w.play('water_pattern_anim');
          w.setDepth(1);
        }
      }
      // river banks (cobble edging)
      this.add.image(944, y + 16, 'cobble_path').setDepth(0);
      this.add.image(1040, y + 16, 'cobble_path').setDepth(0);
      // reeds along the banks (decorative, no collision)
      if ((y / 32) % 3 === 0) {
        this.add.image(936, y + 20, 'reed').setDepth(2);
        this.add.image(1048, y + 12, 'reed').setDepth(2);
      }
      // grass fringe on the outer bank edge
      if ((y / 32) % 2 === 0) {
        this.add.image(928, y + 16, 'bush').setDepth(2).setScale(0.6);
        this.add.image(1056, y + 16, 'bush').setDepth(2).setScale(0.6);
      }
    }

    // ---- Main road: cobble east-west through the village, crossing the bridge ----
    for (let x = 0; x < this.mapWidth; x += 32) {
      this.add.image(x + 16, 400 + 16, 'cobble_path_edge').setDepth(0);
      this.add.image(x + 16, 432 + 16, 'cobble_path_edge').setDepth(0);
    }
    // secondary path north to the houses
    for (let y = 128; y < 400; y += 32) {
      this.add.image(700 + 16, y + 16, 'cobble_path').setDepth(0);
      this.add.image(732, y + 16, 'cobble_path').setDepth(0);
    }
    // path from village down to the beach
    for (let y = 448; y < 1440; y += 32) {
      this.add.image(432 + 16, y + 16, 'cobble_path').setDepth(0);
      this.add.image(464, y + 16, 'cobble_path').setDepth(0);
    }
    // stone courtyard east of the bridge (ruins/shrine area)
    for (let cy = 1440; cy < 1632; cy += 32) {
      for (let cx = 1696; cx < 1920; cx += 32) {
        this.add.image(cx + 16, cy + 16, 'stone_path').setDepth(0);
      }
    }

    // ---- Turnip Fields village (west of the river) ----
    // Main farmhouse at the old test position (tests expect 'house' texture collision)
    const house = this.add.image(700, 250, 'house');
    house.setDepth(250);
    this.physics.add.existing(house, true);
    const houseBody = house.body as Phaser.Physics.Arcade.StaticBody;
    houseBody.setSize(120, 60);
    houseBody.setOffset(4, 36);
    this.houseCollision = house;

    // Detailed brick cottage for village density (wallCollisions for blocking)
    // Moved away from the spawn walk path (player spawns at 100,100 and walks
    // south then east toward Henrik at 250,300).
    const cottage = this.add.image(380, 160, 'cottage');
    cottage.setDepth(160);
    cottage.setFlipX(true);
    this.physics.add.existing(cottage, true);
    const cottageBody = cottage.body as Phaser.Physics.Arcade.StaticBody;
    cottageBody.setSize(140, 56);
    cottageBody.setOffset(10, 66);
    this.wallCollisions.push(cottage);

    // A second detailed cottage south of the road, near the beach path
    const cottage2 = this.add.image(560, 640, 'cottage');
    cottage2.setDepth(640);
    this.physics.add.existing(cottage2, true);
    const cottage2Body = cottage2.body as Phaser.Physics.Arcade.StaticBody;
    cottage2Body.setSize(140, 56);
    cottage2Body.setOffset(10, 66);
    this.wallCollisions.push(cottage2);

    // Brick garden wall north of the main house (reference brick structures)
    const brickWallXs = [620, 652, 684, 716, 748, 780, 812];
    brickWallXs.forEach(bx => {
      const bw = this.add.image(bx, 160, 'brick_wall');
      bw.setDepth(160);
      this.physics.add.existing(bw, true);
      this.wallCollisions.push(bw);
    });

    // Turnip crop field on tilled soil (rows west of the village)
    for (let fy = 0; fy < 5; fy++) {
      for (let fx = 0; fx < 9; fx++) {
        this.add.image(104 + fx * 32, 620 + fy * 32, 'soil_tilled').setDepth(0);
        if ((fx + fy) % 2 === 0) {
          this.add.image(120 + fx * 32, 628 + fy * 32, 'crop_turnip').setDepth(628 + fy * 32);
        }
      }
    }
    // field fence around the crops
    for (let fx = 0; fx < 10; fx++) {
      const f = this.add.image(88 + fx * 32, 596, 'fence');
      this.physics.add.existing(f, true);
      this.fenceCollisions.push(f);
    }

    // Village decoration: flowers, bushes, rocks, stumps, signs, chests, hearts
    const decorSpots: [string, number, number][] = [
      ['flowers', 220, 340], ['flowers', 480, 260], ['flowers', 620, 480],
      ['flowers', 860, 300], ['flowers', 380, 700], ['flowers', 150, 420],
      ['flowers', 250, 950], ['flowers', 880, 780],
      ['bush', 560, 200], ['bush', 820, 480], ['bush', 260, 520], ['bush', 900, 160],
      ['bush', 180, 760], ['bush', 640, 900], ['bush', 420, 1080],
      ['rock', 460, 640], ['rock', 760, 560], ['rock', 180, 260], ['rock', 820, 1200],
      ['stump', 640, 700], ['stump', 340, 420], ['stump', 500, 1240],
      ['sign', 740, 420], ['sign', 940, 340], ['sign', 460, 470],
      ['chest', 880, 560], ['chest', 300, 1120],
      ['heart_pickup', 520, 360], ['heart_pickup', 840, 940], ['heart_pickup', 200, 1300],
      ['book', 700, 780], ['arrow_prop', 920, 620]
    ];
    decorSpots.forEach(([key, x, y]) => {
      const img = this.add.image(x, y, key);
      img.setDepth(key === 'chest' || key === 'heart_pickup' ? y - 1 : y);
      if (key === 'heart_pickup') {
        img.setData('baseY', y);
        this.heartPickups.push(img);
      }
    });

    // Leafy round-canopy trees (west region) - keep original test-relevant positions
    const treePositions: [number, number][] = [
      [150, 500], [400, 800], [900, 200], [1200, 700], [1600, 400], [1800, 900],
      [80, 900], [550, 1000], [850, 850], [300, 1300], [700, 1500],
      [60, 300], [950, 1100], [480, 1600]
    ];
    this.treeCollisions = [];
    treePositions.forEach(([x, y]) => {
      const tree = this.add.image(x, y, 'tree_round');
      tree.setDepth(y);
      this.physics.add.existing(tree, true);
      (tree.body as Phaser.Physics.Arcade.StaticBody).setSize(20, 14);
      (tree.body as Phaser.Physics.Arcade.StaticBody).setOffset(18, 54);
      this.treeCollisions.push(tree);
    });

    // ---- Blackthorn Woods (east of the river): darker, denser, pine forest ----
    const pinePositions: [number, number][] = [
      [1200, 150], [1300, 300], [1150, 550], [1400, 650], [1250, 900],
      [1500, 200], [1650, 350], [1550, 550], [1750, 700], [1450, 1100],
      [1300, 1400], [1600, 1300], [1850, 500], [1900, 900], [1700, 1600],
      [1150, 1700], [1400, 1800], [1900, 1400], [1250, 1150], [1800, 1100]
    ];
    pinePositions.forEach(([x, y]) => {
      const pine = this.add.image(x, y, 'pine_tree');
      pine.setDepth(y);
      this.physics.add.existing(pine, true);
      this.treeCollisions.push(pine);
    });

    // Woods undergrowth
    const woodsDecor: [string, number, number][] = [
      ['bush', 1200, 400], ['bush', 1500, 800], ['bush', 1700, 250], ['bush', 1350, 1250],
      ['rock', 1450, 450], ['rock', 1800, 600], ['rock', 1250, 1550], ['rock', 1950, 1200],
      ['stump', 1600, 950], ['stump', 1350, 700],
      ['flowers', 1200, 1000], ['flowers', 1650, 1450], ['flowers', 1900, 300],
      ['flowers', 1300, 250], ['flowers', 1850, 850],
      ['chest', 1900, 1700], ['heart_pickup', 1450, 1350],
      ['book', 1250, 620], ['broken_planks', 1550, 1150]
    ];
    woodsDecor.forEach(([key, x, y]) => {
      const img = this.add.image(x, y, key);
      img.setDepth(key === 'chest' || key === 'heart_pickup' ? y - 1 : y);
      if (key === 'heart_pickup') {
        img.setData('baseY', y);
        this.heartPickups.push(img);
      }
    });

    // Ancient stone ruins on the courtyard (landmark + cover), reference style
    const ruinPillars: [number, number][] = [
      [1720, 1470], [1880, 1470], [1720, 1600], [1880, 1600]
    ];
    ruinPillars.forEach(([x, y]) => {
      const p = this.add.image(x, y, 'stone_pillar');
      p.setDepth(y);
      this.physics.add.existing(p, true);
      (p.body as Phaser.Physics.Arcade.StaticBody).setSize(20, 12);
      (p.body as Phaser.Physics.Arcade.StaticBody).setOffset(6, 50);
      this.wallCollisions.push(p);
    });
    const ruinWalls: [number, number][] = [
      [1760, 1440], [1792, 1440], [1824, 1440], [1856, 1440]
    ];
    ruinWalls.forEach(([x, y]) => {
      const w = this.add.image(x, y, 'ruin_wall');
      w.setDepth(y);
      this.physics.add.existing(w, true);
      this.wallCollisions.push(w);
    });
    this.add.image(1800, 1530, 'ruin_column').setDepth(1530);
    this.add.image(1770, 1560, 'gem').setDepth(1559);
    const ruinHeart = this.add.image(1830, 1555, 'heart_pickup').setDepth(1554);
    ruinHeart.setData('baseY', 1555);
    this.heartPickups.push(ruinHeart);

    // Water pond (animated, reference pattern) east of the bridge
    for (let py = 0; py < 3; py++) {
      for (let px = 0; px < 5; px++) {
        const w = this.add.sprite(1400 + px * 32, 1000 + py * 32, 'water_pattern_anim');
        w.play('water_pattern_anim');
        w.setDepth(1);
      }
    }

    // Fences (collision)
    const fencePositions = [
      [300, 450], [332, 450], [364, 450], [396, 450],
      [1000, 500], [1032, 500], [1064, 500]
    ];
    fencePositions.forEach(([x, y]) => {
      const fence = this.add.image(x, y, 'fence');
      this.physics.add.existing(fence, true);
      this.fenceCollisions.push(fence);
    });

    // Scattered stone walls (collision)
    const wallPositions = [
      [500, 200], [532, 200], [564, 200],
      [800, 600], [832, 600],
      [1100, 300], [1100, 332], [1100, 364],
      [300, 700], [332, 700], [364, 700]
    ];
    wallPositions.forEach(([x, y]) => {
      const wall = this.add.image(x, y, 'wall');
      wall.setDepth(y);
      this.physics.add.existing(wall, true);
      this.wallCollisions.push(wall);
    });
  }

  private createPlayer(): void {
    this.player = new Player(this, 100, 100, 'player');
    this.player.setName('player');

    // Collide player with the house and walls
    if (this.houseCollision) {
      this.physics.add.collider(this.player, this.houseCollision);
    }
    this.wallCollisions.forEach(wall => {
      this.physics.add.collider(this.player, wall);
    });
    this.treeCollisions.forEach(tree => {
      this.physics.add.collider(this.player, tree);
    });
    this.fenceCollisions.forEach(fence => {
      this.physics.add.collider(this.player, fence);
    });
  }

  private createEnemies(): void {
    const enemyConfig = {
      health: 50,
      damage: 10,
      speed: 80,
      detectionRange: 200,
      attackRange: 40,
      attackCooldown: 1500,
      experienceValue: 10
    };

    // Mixed encounter: generic enemies, wolves (fast, weaker), bandits (tanky melee)
    const wolfConfig = { ...enemyConfig, health: 30, damage: 8, speed: 120 };
    const banditConfig = { ...enemyConfig, health: 70, damage: 12, speed: 70 };

    const spawns: { type: 'enemy' | 'wolf' | 'bandit'; x: number; y: number; cfg: typeof enemyConfig }[] = [
      { type: 'enemy', x: 700, y: 900, cfg: enemyConfig },
      { type: 'enemy', x: 1300, y: 1200, cfg: enemyConfig },
      { type: 'wolf', x: 1500, y: 600, cfg: wolfConfig },
      { type: 'wolf', x: 1700, y: 1400, cfg: wolfConfig },
      { type: 'bandit', x: 1100, y: 460, cfg: banditConfig },
      { type: 'bandit', x: 450, y: 1300, cfg: banditConfig }
    ];

    spawns.forEach(s => {
      const enemy = new Enemy(this, s.x, s.y, s.type, s.cfg);
      enemy.setPlayer(this.player);
      this.enemies.push(enemy);
    });
  }

  private createNPCs(): void {
    const npcConfigs = [
      {
        id: 'villager_henrik',
        name: 'Farmer Henrik',
        x: 250, y: 300,
        defaultDialogueId: 'greeting',
        interactive: true,
        dialogues: {
          'greeting': {
            id: 'greeting',
            text: 'Welcome to the Turnip Fields. Life is hard these days with the King\'s taxes. My turnips barely pay for seed.',
          }
        }
      },
      {
        id: 'villager_maria',
        name: 'Elder Maria',
        x: 500, y: 500,
        defaultDialogueId: 'greeting',
        interactive: true,
        dialogues: {
          'greeting': {
            id: 'greeting',
            text: 'The harvest was poor this year. We may not have enough to eat before winter. Keep your head down, child.',
          }
        }
      },
      {
        id: 'villager_tomas',
        name: 'Young Tomas',
        x: 850, y: 350,
        defaultDialogueId: 'greeting',
        interactive: true,
        dialogues: {
          'greeting': {
            id: 'greeting',
            text: 'Have you seen the royal guards? They\'re collecting taxes again. Took old Ana\'s last coin this morning.',
          }
        }
      }
    ];

    npcConfigs.forEach(config => {
      const npc = new NPC(this, config.x, config.y, 'npc', config);
      this.npcs.push(npc);
    });
  }

  private setupInput(): void {
    const kb = this.input.keyboard!;

    // J - primary attack
    kb.on('keydown-J', () => {
      if (this.canAct()) this.attack();
    });

    // K - secondary attack (heavy strike, costs stamina)
    kb.on('keydown-K', () => {
      if (this.canAct()) this.secondaryAttack();
    });

    // Space - dodge
    kb.on('keydown-SPACE', () => {
      if (this.canAct()) this.player.dodge();
    });

    // E - interact
    kb.on('keydown-E', () => {
      if (this.canAct()) this.handleInteraction();
    });

    // F - use consumable
    kb.on('keydown-F', () => {
      if (this.canAct()) this.useConsumable();
    });

    // Q - equipped ability (placeholder until abilities unlocked in story)
    kb.on('keydown-Q', () => {
      if (this.canAct()) {
        this.showNotification('No ability equipped yet.');
      }
    });

    // R - companion ability (Lyssara joins in Chapter 3)
    kb.on('keydown-R', () => {
      if (this.canAct()) {
        this.showNotification('You have no companion yet.');
      }
    });

    // 1-4 - quick slots
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((keyName, i) => {
      kb.on(`keydown-${keyName}`, () => {
        if (this.canAct()) {
          this.showNotification(`Quick slot ${i + 1}: empty`);
        }
      });
    });

    // I - inventory / quest journal overlay toggle
    kb.on('keydown-I', () => {
      if (!this.isGameOver && !this.dialogueSystem.isActive()) this.toggleInventory();
    });

    // Tab - quest journal
    kb.on('keydown-TAB', () => {
      if (!this.isGameOver && !this.dialogueSystem.isActive()) this.toggleJournal();
    });
    // Prevent the browser from moving focus away from the game on Tab
    kb.addCapture('TAB');
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Tab') e.preventDefault();
    });

    // M - world map
    kb.on('keydown-M', () => {
      if (!this.isGameOver && !this.dialogueSystem.isActive()) this.toggleMap();
    });

    // Esc - pause menu (also closes overlays)
    kb.on('keydown-ESC', () => {
      if (this.isGameOver) return;
      if (this.dialogueSystem.isActive()) return; // Dialogue takes priority
      if (this.pauseMenu) { this.closePause(); return; }
      if (this.inventoryMenu) { this.toggleInventory(); return; }
      if (this.journalMenu) { this.toggleJournal(); return; }
      if (this.mapMenu) { this.toggleMap(); return; }
      this.togglePause();
    });
  }

  /**
   * Convert desired SCREEN coordinates to world coordinates for objects with
   * scrollFactor(0). With camera zoom Z and center (cx, cy), a scrollFactor-0
   * object at world (wx, wy) renders at screen (wx*Z + cx*(1-Z), wy*Z + cy*(1-Z)).
   * These helpers invert that so overlay code can think in screen pixels.
   */
  private uiX(sx: number): number {
    const cam = this.cameras.main;
    return (sx - cam.width / 2 * (1 - cam.zoom)) / cam.zoom;
  }

  private uiY(sy: number): number {
    const cam = this.cameras.main;
    return (sy - cam.height / 2 * (1 - cam.zoom)) / cam.zoom;
  }

  private uiScale(): number {
    return 1 / this.cameras.main.zoom;
  }

  private canAct(): boolean {
    return !this.isGameOver && !this.isPaused && !this.pauseMenu &&
      !this.journalMenu && !this.mapMenu && !this.inventoryMenu && this.player && this.player.active;
  }

  private setupEventListeners(): void {
    this.events.on('player-death', () => {
      this.handlePlayerDeath();
    });
  }

  // ------------------------------------------------------------------
  // Interaction & quests
  // ------------------------------------------------------------------

  private handleInteraction(): void {
    for (const npc of this.npcs) {
      if (!npc.active) continue;
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        npc.x, npc.y
      );

      if (distance < 60) {
        const dialogue = npc.getDialogue();
        if (dialogue) {
          this.handleNPCInteraction(npc, dialogue);
        }
        return;
      }
    }
  }

  private handleNPCInteraction(npc: NPC, dialogue: any): void {
    // Quest progress: only count the FIRST conversation with each unique villager
    if (npc.getId().startsWith('villager_') && !this.villagersTalkedTo.has(npc.getId())) {
      this.villagersTalkedTo.add(npc.getId());
      this.questSystem.updateObjective(
        'chapter1_a_day_in_the_dirt',
        'talk_to_villagers',
        1
      );
      this.showNotification(
        `${npc.getName()} (${this.villagersTalkedTo.size}/3 villagers spoken)`
      );
    }

    this.dialogueSystem.startDialogue(dialogue);
  }

  // ------------------------------------------------------------------
  // Combat
  // ------------------------------------------------------------------

  private attack(): void {
    if (this.player.isAttacking) return;

    this.player.isAttacking = true;
    this.player.play('player_attack', true);

    const attackRange = 50;
    const facing = this.player.facing;

    this.enemies.forEach(enemy => {
      if (!enemy.active) return;
      const toEnemyX = enemy.x - this.player.x;
      const toEnemyY = enemy.y - this.player.y;
      const distance = Math.sqrt(toEnemyX * toEnemyX + toEnemyY * toEnemyY);

      if (distance < attackRange) {
        // Also require the enemy to be roughly in the facing direction
        const dot = (toEnemyX * facing.x + toEnemyY * facing.y) / (distance || 1);
        if (dot > 0.1) {
          enemy.takeDamage(20);
        }
      }
    });

    this.time.delayedCall(300, () => {
      if (this.player && this.player.active) {
        this.player.isAttacking = false;
        this.player.play('player_idle', true);
      }
    });
  }

  private secondaryAttack(): void {
    if (this.player.isAttacking) return;
    if (this.player.stamina < 25) {
      this.showNotification('Not enough stamina.');
      return;
    }

    this.player.isAttacking = true;
    this.player.stamina -= 25;
    this.player.play('player_attack', true);

    // Heavy strike: wider arc, more damage
    const attackRange = 65;
    this.enemies.forEach(enemy => {
      if (!enemy.active) return;
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        enemy.x, enemy.y
      );
      if (distance < attackRange) {
        enemy.takeDamage(35);
      }
    });

    this.cameras.main.shake(100, 0.005);

    this.time.delayedCall(400, () => {
      if (this.player && this.player.active) {
        this.player.isAttacking = false;
        this.player.play('player_idle', true);
      }
    });
  }

  private useConsumable(): void {
    const items = this.inventorySystem.getItems();
    const consumable = items.find(i => i.type === 'consumable');
    if (!consumable) {
      this.showNotification('No consumables in inventory.');
      return;
    }
    if (consumable.effects?.health) {
      this.player.heal(consumable.effects.health);
      this.showNotification(`Used ${consumable.name}. +${consumable.effects.health} HP`);
    }
    this.inventorySystem.removeItem(consumable.id, 1);
  }

  // ------------------------------------------------------------------
  // Overlays: pause, journal, map, inventory
  // ------------------------------------------------------------------

  private togglePause(): void {
    if (this.pauseMenu) {
      this.closePause();
    } else {
      this.openPause();
    }
  }

  private get isPauseOpen(): boolean {
    return this.pauseObjects.length > 0;
  }

  private openPause(): void {
    this.isPaused = true;
    (this as any).pauseMenu = true;
    this.pauseObjects = [];
    const s = this.uiScale();

    const addUI = (obj: Phaser.GameObjects.GameObject) => {
      (obj as any).setScrollFactor(0).setDepth(10000);
      this.pauseObjects.push(obj);
      return obj;
    };

    addUI(this.add.rectangle(
      this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height / 2),
      this.cameras.main.width * s, this.cameras.main.height * s, 0x000000, 0.7
    ));

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(60), 'PAUSED', {
      fontSize: '40px', fontFamily: 'Courier New', color: '#8b7355', fontStyle: 'bold'
    }).setOrigin(0.5).setScale(s));

    const options = [
      { text: 'Resume', action: () => this.closePause() },
      { text: 'Save & Exit to Menu', action: () => this.saveAndExit() },
      { text: 'Quit to Menu (no save)', action: () => this.quitToMenu() }
    ];

    options.forEach((opt, i) => {
      const btn = this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(180 + i * 60), opt.text, {
        fontSize: '22px', fontFamily: 'Courier New', color: '#e8dcc8',
        backgroundColor: '#3d2f1f', padding: { x: 20, y: 10 }
      }).setOrigin(0.5).setScale(s).setInteractive();

      btn.on('pointerover', () => btn.setColor('#8b7355'));
      btn.on('pointerout', () => btn.setColor('#e8dcc8'));
      btn.on('pointerdown', opt.action);
      addUI(btn);
    });

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(460), 'ESC to resume', {
      fontSize: '14px', fontFamily: 'Courier New', color: '#6b5335'
    }).setOrigin(0.5).setScale(s));
  }

  private closePause(): void {
    this.pauseObjects.forEach(o => o.destroy());
    this.pauseObjects = [];
    (this as any).pauseMenu = null;
    this.isPaused = false;
  }

  private saveAndExit(): void {
    const saved = this.saveSystem.saveGame(1, {
      playtime: Math.floor((Date.now() - this.startTime) / 1000),
      chapter: 1,
      currentMap: this.currentRegion,
      playerPosition: { x: this.player.x, y: this.player.y },
      playerStats: {
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        stamina: this.player.stamina,
        maxStamina: this.player.maxStamina,
        shadow: this.player.shadow,
        maxShadow: this.player.maxShadow,
        ember: this.player.ember,
        maxEmber: this.player.maxEmber
      }
    });

    this.closePause();
    if (saved) {
      this.showNotification('Game saved.');
      this.time.delayedCall(800, () => this.scene.start('MainMenuScene'));
    } else {
      this.showNotification('Save failed!');
    }
  }

  private quitToMenu(): void {
    this.closePause();
    this.scene.start('MainMenuScene');
  }

  private toggleJournal(): void {
    if (this.journalMenu) {
      this.closeJournal();
      return;
    }
    this.closePause();
    this.closeInventory();

    this.journalMenu = true as any; // sentinel for "open" state
    this.journalObjects = [];
    const s = this.uiScale();

    const addUI = (obj: Phaser.GameObjects.GameObject) => {
      (obj as any).setScrollFactor(0).setDepth(10000);
      this.journalObjects.push(obj);
      return obj;
    };

    addUI(this.add.rectangle(
      this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height / 2),
      this.cameras.main.width * s, this.cameras.main.height * s, 0x000000, 0.75
    ));

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(40), 'QUEST JOURNAL', {
      fontSize: '28px', fontFamily: 'Courier New', color: '#8b7355', fontStyle: 'bold'
    }).setOrigin(0.5).setScale(s));

    const activeQuests = this.questSystem.getActiveQuests();
    if (activeQuests.length === 0) {
      addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(200), 'No active quests.', {
        fontSize: '18px', fontFamily: 'Courier New', color: '#e8dcc8'
      }).setOrigin(0.5).setScale(s));
    } else {
      activeQuests.forEach((quest, qi) => {
        addUI(this.add.text(this.uiX(100), this.uiY(100 + qi * 160), quest.title, {
          fontSize: '20px', fontFamily: 'Courier New', color: '#8b7355', fontStyle: 'bold'
        }).setScale(s));

        quest.objectives.forEach((obj, oi) => {
          const status = obj.completed ? '[DONE]' : `[${obj.current}/${obj.target}]`;
          addUI(this.add.text(this.uiX(120), this.uiY(135 + qi * 160 + oi * 28), `${status} ${obj.description}`, {
            fontSize: '16px', fontFamily: 'Courier New',
            color: obj.completed ? '#5a8a5a' : '#e8dcc8'
          }).setScale(s));
        });
      });
    }

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height - 40),
      'TAB or ESC to close', {
        fontSize: '14px', fontFamily: 'Courier New', color: '#6b5335'
      }).setOrigin(0.5).setScale(s));
  }

  private toggleMap(): void {
    if (this.mapMenu) {
      this.closeMap();
      return;
    }
    this.closePause();
    this.closeInventory();

    this.mapMenu = true as any;
    this.mapObjects = [];
    const s = this.uiScale();

    const addUI = (obj: Phaser.GameObjects.GameObject) => {
      (obj as any).setScrollFactor(0).setDepth(10000);
      this.mapObjects.push(obj);
      return obj;
    };

    addUI(this.add.rectangle(
      this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height / 2),
      this.cameras.main.width * s, this.cameras.main.height * s, 0x000000, 0.75
    ));

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(40), 'WORLD MAP', {
      fontSize: '28px', fontFamily: 'Courier New', color: '#8b7355', fontStyle: 'bold'
    }).setOrigin(0.5).setScale(s));

    // Schematic region map (screen-space)
    const mapW = 500, mapH = 350;
    const cx = this.cameras.main.width / 2;
    const topY = 90;

    addUI(this.add.rectangle(
      this.uiX(cx), this.uiY(topY + mapH / 2), mapW * s, mapH * s, 0x2a3a2a
    ));

    addUI(this.add.text(this.uiX(cx), this.uiY(topY + 20), 'Turnip Fields', {
      fontSize: '18px', fontFamily: 'Courier New', color: '#e8dcc8'
    }).setOrigin(0.5).setScale(s));

    // Player marker
    const px = this.uiX(cx - mapW / 2 + (this.player.x / this.mapWidth) * mapW);
    const py = this.uiY(topY + (this.player.y / this.mapHeight) * mapH);
    addUI(this.add.circle(px, py, 6 * s, 0xff4500));
    addUI(this.add.text(px + 12 * s, py - 8 * s, 'You', {
      fontSize: '12px', fontFamily: 'Courier New', color: '#ff8c00'
    }).setScale(s));

    addUI(this.add.text(this.uiX(cx), this.uiY(this.cameras.main.height - 40),
      'M or ESC to close', {
        fontSize: '14px', fontFamily: 'Courier New', color: '#6b5335'
      }).setOrigin(0.5).setScale(s));
  }

  private closeMap(): void {
    this.mapObjects.forEach(o => o.destroy());
    this.mapObjects = [];
    (this as any).mapMenu = null;
  }

  private toggleInventory(): void {
    if (this.inventoryMenu) {
      this.closeInventory();
      return;
    }
    this.closePause();
    this.closeJournal();

    this.inventoryMenu = true as any;
    this.inventoryObjects = [];
    const s = this.uiScale();

    const addUI = (obj: Phaser.GameObjects.GameObject) => {
      (obj as any).setScrollFactor(0).setDepth(10000);
      this.inventoryObjects.push(obj);
      return obj;
    };

    addUI(this.add.rectangle(
      this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height / 2),
      this.cameras.main.width * s, this.cameras.main.height * s, 0x000000, 0.75
    ));

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(40), 'INVENTORY', {
      fontSize: '28px', fontFamily: 'Courier New', color: '#8b7355', fontStyle: 'bold'
    }).setOrigin(0.5).setScale(s));

    const items = this.inventorySystem.getItems();
    const listTop = 90;
    if (items.length === 0) {
      addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(200), 'Inventory is empty.', {
        fontSize: '18px', fontFamily: 'Courier New', color: '#e8dcc8'
      }).setOrigin(0.5).setScale(s));
    } else {
      const listH = items.length * 44 + 30;
      const panelCx = this.cameras.main.width / 2;
      addUI(this.add.rectangle(
        this.uiX(panelCx), this.uiY(listTop + listH / 2),
        700 * s, listH * s, 0x2a2015, 0.92
      ));

      items.forEach((item, i) => {
        const rowY = listTop + 20 + i * 44;
        const iconKey = this.textures.exists('icon_' + item.id) ? 'icon_' + item.id : 'icon_material';
        addUI(this.add.image(this.uiX(320), this.uiY(rowY + 12), iconKey).setScale(2 * s));

        addUI(this.add.text(this.uiX(350), this.uiY(rowY), item.name + ' x' + item.quantity, {
          fontSize: '16px', fontFamily: 'Courier New', color: '#e8dcc8'
        }).setScale(s));

        addUI(this.add.text(this.uiX(350), this.uiY(rowY + 20), item.description, {
          fontSize: '11px', fontFamily: 'Courier New', color: '#8b7355'
        }).setScale(s));
      });
    }

    addUI(this.add.text(this.uiX(this.cameras.main.width / 2), this.uiY(this.cameras.main.height - 40),
      'I or ESC to close', {
        fontSize: '14px', fontFamily: 'Courier New', color: '#6b5335'
      }).setOrigin(0.5).setScale(s));
  }

  private closeInventory(): void {
    this.inventoryObjects.forEach(o => o.destroy());
    this.inventoryObjects = [];
    (this as any).inventoryMenu = null;
  }

  private closeJournal(): void {
    this.journalObjects.forEach(o => o.destroy());
    this.journalObjects = [];
    (this as any).journalMenu = null;
  }

  // ------------------------------------------------------------------
  // Notifications & death
  // ------------------------------------------------------------------

  private showNotification(message: string): void {
    const notification = this.add.text(
      this.cameras.main.centerX, 100, message,
      {
        fontSize: '16px', fontFamily: 'Courier New',
        backgroundColor: '#000000cc', color: '#ffffff',
        padding: { x: 10, y: 5 }
      }
    );
    notification.setOrigin(0.5);
    notification.setScrollFactor(0);
    notification.setDepth(1000);

    this.tweens.add({
      targets: notification,
      alpha: 0,
      y: 80,
      duration: 2000,
      onComplete: () => notification.destroy()
    });
  }

  private handlePlayerDeath(): void {
    if (this.isGameOver) return;

    this.isGameOver = true;
    this.player.setVelocity(0, 0);

    const gameOverText = this.add.text(
      this.cameras.main.centerX, this.cameras.main.centerY - 50,
      'YOU DIED',
      { fontSize: '48px', fontFamily: 'Courier New', color: '#ff0000', fontStyle: 'bold' }
    );
    gameOverText.setOrigin(0.5);
    gameOverText.setScrollFactor(0);
    gameOverText.setDepth(1000);

    const restartText = this.add.text(
      this.cameras.main.centerX, this.cameras.main.centerY + 50,
      'Press R to restart or ESC for menu',
      { fontSize: '20px', fontFamily: 'Courier New', color: '#ffffff' }
    );
    restartText.setOrigin(0.5);
    restartText.setScrollFactor(0);
    restartText.setDepth(1000);

    this.input.keyboard!.once('keydown-R', () => {
      this.scene.restart();
    });

    this.input.keyboard!.once('keydown-ESC', () => {
      this.scene.start('MainMenuScene');
    });
  }

  private startChapter1(): void {
    const existing = this.questSystem.getQuest('chapter1_a_day_in_the_dirt');
    if (existing) {
      // Sync villager tracking with persisted quest progress (e.g. after death/restart)
      const obj = existing.objectives.find(o => o.id === 'talk_to_villagers');
      if (obj) {
        // We don't know WHICH villagers were spoken to, so pre-fill with
        // placeholder ids to keep the count correct and prevent double counting.
        const allVillagers = ['villager_henrik', 'villager_maria', 'villager_tomas'];
        for (let i = 0; i < obj.current && i < allVillagers.length; i++) {
          this.villagersTalkedTo.add(allVillagers[i]);
        }
      }
      return;
    }

    const quest = {
      id: 'chapter1_a_day_in_the_dirt',
      title: 'A Day in the Dirt',
      description: 'Complete basic farm activities and speak with villagers.',
      objectives: [
        {
          id: 'talk_to_villagers',
          description: 'Speak with villagers',
          current: 0,
          target: 3,
          completed: false
        }
      ],
      chapter: 1,
      active: true,
      completed: false
    };

    this.questSystem.addQuest(quest);
  }

  update(time: number, delta: number): void {
    if (this.isGameOver) return;

    // Keep NPC prompts in sync with player position
    const playerRef = this.player && this.player.active ? this.player : null;
    this.npcs.forEach(npc => {
      if (npc.active) {
        npc.updateProximity(playerRef);
        npc.setDepth(npc.y);
      }
    });

    // Y-sort the player so they render in front of / behind trees & buildings
    if (this.player && this.player.active) {
      this.player.setDepth(this.player.y);
    }

    if (this.isPaused) return;

    // Freeze player while any overlay or dialogue is open
    const overlayOpen = this.pauseMenu !== null || this.journalMenu !== null ||
      this.mapMenu !== null || this.inventoryMenu !== null ||
      this.dialogueSystem.isActive();
    if (this.player && this.player.active) {
      if (overlayOpen) {
        this.player.setVelocity(0, 0);
      } else {
        this.player.update(time, delta);
      }
    }

    this.enemies.forEach(enemy => {
      if (enemy.active) {
        enemy.update(time, delta);
        enemy.setDepth(enemy.y);
      }
    });

    this.enemies = this.enemies.filter(e => e.active);

    // Heart pickups: gentle bob + collect on touch
    for (let i = this.heartPickups.length - 1; i >= 0; i--) {
      const heart = this.heartPickups[i];
      if (!heart.active) { this.heartPickups.splice(i, 1); continue; }
      heart.y = heart.getData('baseY') + Math.sin(this.time.now / 300 + heart.x) * 2;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, heart.x, heart.y);
      if (d < 24 && this.player.health < this.player.maxHealth) {
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 20);
        this.showNotification('Heart pickup! +20 HP');
        heart.destroy();
        this.heartPickups.splice(i, 1);
      }
    }

    // Region tracking: notify on region changes (camera tint + HUD location)
    if (this.player && this.player.active && this.regionManager) {
      const region = this.regionManager.update(this.player.x, this.player.y, (r, prev) => {
        this.onRegionEnter(r, prev);
      });
      this.currentRegion = region.id as Region;
    }
  }

  private onRegionEnter(region: RegionDef, previous: RegionDef | null): void {
    // Mood flash when crossing into/out of Blackthorn Woods
    const cam = this.cameras.main;
    if (region.id === 'blackthorn_woods') {
      cam.flash(300, 20, 26, 40);
    } else if (previous) {
      cam.flash(300, 60, 50, 30);
    }
    this.showNotification(`— ${region.name} —`);
  }
}
