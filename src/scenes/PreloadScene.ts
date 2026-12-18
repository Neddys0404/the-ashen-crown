import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    // Ground tiles with more detail
    this.makeGrassTile();
    this.makePathTile();
    this.makeWallTile();
    this.makeReferenceArt();

    // Character spritesheets (3 frames each: idle, step, action)
    this.makePlayerSheet();
    this.makeEnemySheet();
    this.makeNPCSheet();

    this.makeItemIcons();
    this.makeWolfSheet();
    this.makeBanditSheet();
    this.makeHouseTexture();
    this.makeTreeTexture();
    this.makeWaterTexture();
    this.makeFenceTexture();
    this.makeNatureProps();
    this.makePineTree();
    this.makeBridgeTexture();
    this.makeGrassVariants();
    this.createAnimations();
  }

  // ------------------------------------------------------------------
  // Reference-image art pack (SNES-era pixel style, spec section 3)
  // ------------------------------------------------------------------

  /** Deterministic pseudo-random in [0,1) so textures stay stable. */
  private prand(seed: number): number {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  private makeReferenceArt(): void {
    this.makeCobblePath();
    this.makeCobblePathEdge();
    this.makeSandTiles();
    this.makePatternedWater();
    this.makeBrickWall();
    this.makeCottage();
    this.makeRoundTree();
    this.makePalmTree();
    this.makeProps();
    this.makeStonePillar();
    this.makeHeartPickup();
    this.makeTilledSoil();
    this.makePlankBridge();
    this.makeStonePath();
    this.makeRuins();
  }

  /** Light cobble path tile with stone edging (reference road style). */
  private makeCobblePath(): void {
    const tex = this.textures.createCanvas('cobble_path', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = '#cfc0a0';
    ctx.fillRect(0, 0, 32, 32);
    // cobbles
    const shades = ['#ddd0b2', '#c4b494', '#d6c8a8', '#bfae8e'];
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(this.prand(i * 3 + 1) * 28);
      const y = Math.floor(this.prand(i * 7 + 2) * 28);
      ctx.fillStyle = shades[i % shades.length];
      ctx.fillRect(x, y, 4, 3);
      ctx.fillStyle = 'rgba(120,105,80,0.35)';
      ctx.fillRect(x, y + 3, 4, 1);
    }
    tex.refresh();
  }

  /** Cobble path variant with stone edging on top+bottom (row edges). */
  private makeCobblePathEdge(): void {
    const tex = this.textures.createCanvas('cobble_path_edge', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.drawImage(this.textures.get('cobble_path').getSourceImage() as HTMLCanvasElement, 0, 0);
    // stone edging top and bottom
    ctx.fillStyle = '#9a9a92';
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillRect(0, 29, 32, 3);
    ctx.fillStyle = '#b5b5ac';
    for (let x = 0; x < 32; x += 8) {
      ctx.fillRect(x + 1, 0, 5, 2);
      ctx.fillRect(x + 4, 29, 5, 2);
    }
    tex.refresh();
  }

  /** Sand ground tiles (beach / desert areas in the reference). */
  private makeSandTiles(): void {
    const variants = [
      { key: 'sand', base: '#e3cf96', speck: '#d4bd82', light: '#eedcae' },
      { key: 'sand_b', base: '#dcc78c', speck: '#ccb478', light: '#e8d6a2' }
    ];
    variants.forEach((v, vi) => {
      const tex = this.textures.createCanvas(v.key, 32, 32);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.fillStyle = v.base;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = v.speck;
      for (let i = 0; i < 10; i++) {
        const x = Math.floor(this.prand(i * 5 + vi * 40) * 30);
        const y = Math.floor(this.prand(i * 11 + vi * 40 + 3) * 30);
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.fillStyle = v.light;
      for (let i = 0; i < 5; i++) {
        const x = Math.floor(this.prand(i * 13 + vi * 80 + 7) * 28);
        const y = Math.floor(this.prand(i * 17 + vi * 80 + 9) * 28);
        ctx.fillRect(x, y, 3, 1);
      }
      tex.refresh();
    });
  }

  /** Reference-style water: pale blue with white pebble pattern + 4 anim frames. */
  private makePatternedWater(): void {
    // static tile
    const tex = this.textures.createCanvas('water_pattern', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#a8c8dc';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#c2dae8';
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(this.prand(i * 3 + 21) * 26);
        const y = Math.floor(this.prand(i * 9 + 33) * 26);
        ctx.fillRect(x, y, 6, 5);
        ctx.fillStyle = '#d8e8f2';
        ctx.fillRect(x + 1, y + 1, 4, 3);
        ctx.fillStyle = '#c2dae8';
      }
      tex.refresh();
    }
    // 4-frame animated sheet (128x32)
    const sheet = this.textures.createCanvas('water_pattern_anim', 128, 32);
    if (!sheet) return;
    const ctx = sheet.getContext();
    for (let f = 0; f < 4; f++) {
      sheet.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;
      ctx.fillStyle = '#a8c8dc';
      ctx.fillRect(ox, 0, 32, 32);
      const phase = f * 3;
      for (let i = 0; i < 8; i++) {
        const bx = Math.floor(this.prand(i * 3 + 21) * 24);
        const by = Math.floor(this.prand(i * 9 + 33) * 26);
        const x = ox + ((bx + phase) % 26);
        ctx.fillStyle = '#c2dae8';
        ctx.fillRect(x, by, 6, 5);
        ctx.fillStyle = '#d8e8f2';
        ctx.fillRect(x + 1, by + 1, 4, 3);
      }
    }
    sheet.refresh();
  }

  /** Brick wall tile (reference brick structures). */
  private makeBrickWall(): void {
    const tex = this.textures.createCanvas('brick_wall', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = '#8a4a32';
    ctx.fillRect(0, 0, 32, 32);
    const brick = '#a05a3c';
    const brickHi = '#b06a48';
    const mortar = '#6a3626';
    // courses of bricks, offset every other row
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      ctx.fillStyle = mortar;
      ctx.fillRect(0, y + 7, 32, 1);
      const off = row % 2 === 0 ? 0 : 8;
      for (let bx = -8; bx < 32; bx += 16) {
        ctx.fillStyle = brick;
        ctx.fillRect(bx + off + 1, y + 1, 14, 6);
        ctx.fillStyle = brickHi;
        ctx.fillRect(bx + off + 1, y + 1, 14, 1);
      }
    }
    tex.refresh();
  }

  /** Detailed cottage with brick base, timber upper wall and shingle roof. */
  private makeCottage(): void {
    const w = 160, h = 128;
    const tex = this.textures.createCanvas('cottage', w, h);
    if (!tex) return;
    const ctx = tex.getContext();

    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(2, h - 5, w - 4, 4);

    // brick lower wall
    for (let row = 0; row < 5; row++) {
      const y = 64 + row * 12;
      ctx.fillStyle = '#8a4a32';
      ctx.fillRect(6, y, w - 12, 12);
      ctx.fillStyle = '#6a3626';
      ctx.fillRect(6, y + 11, w - 12, 1);
      const off = row % 2 === 0 ? 0 : 10;
      for (let bx = 6; bx < w - 6; bx += 20) {
        ctx.fillStyle = '#a05a3c';
        ctx.fillRect(Math.min(bx + off, w - 22), y + 1, Math.min(18, w - 12 - (bx + off)), 10);
      }
    }

    // timber upper wall
    ctx.fillStyle = '#c8b088';
    ctx.fillRect(6, 40, w - 12, 26);
    ctx.fillStyle = '#7a5d3b';
    ctx.fillRect(6, 40, w - 12, 3);
    ctx.fillRect(6, 63, w - 12, 3);
    for (let bx = 14; bx < w - 10; bx += 24) {
      ctx.fillRect(bx, 40, 3, 26);
    }

    // roof (shingle rows, dark red-brown)
    ctx.fillStyle = '#7a3428';
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(w / 2, 2);
    ctx.lineTo(w, 42);
    ctx.closePath();
    ctx.fill();
    // shingle texture
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(w / 2, 2);
    ctx.lineTo(w, 42);
    ctx.closePath();
    ctx.clip();
    for (let ry = 6; ry < 42; ry += 7) {
      ctx.fillStyle = '#5f2820';
      ctx.fillRect(0, ry + 6, w, 1);
      const off = (ry / 7) % 2 === 0 ? 0 : 6;
      for (let sx = 0; sx < w; sx += 12) {
        ctx.fillRect(sx + off, ry, 1, 6);
      }
    }
    ctx.restore();
    // roof ridge
    ctx.fillStyle = '#8f4232';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 8, 8);
    ctx.lineTo(w / 2, 2);
    ctx.lineTo(w / 2 + 8, 8);
    ctx.closePath();
    ctx.fill();

    // door (arched, wooden)
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(w / 2 - 13, h - 40, 26, 35);
    ctx.fillStyle = '#5f452c';
    ctx.fillRect(w / 2 - 11, h - 38, 22, 33);
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(w / 2 - 4, h - 38, 2, 33);
    ctx.fillRect(w / 2 + 3, h - 38, 2, 33);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(w / 2 + 7, h - 24, 3, 4);
    // door step
    ctx.fillStyle = '#9a9a92';
    ctx.fillRect(w / 2 - 15, h - 5, 30, 4);

    // windows with shutters
    const winY = 74;
    [22, w - 44].forEach(wx => {
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(wx - 2, winY - 2, 24, 22);
      ctx.fillStyle = '#a8d8ea';
      ctx.fillRect(wx, winY, 20, 18);
      ctx.fillStyle = '#c8e8f5';
      ctx.fillRect(wx + 2, winY + 2, 5, 7);
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(wx + 9, winY, 2, 18);
      ctx.fillRect(wx, winY + 8, 20, 2);
    });

    // chimney
    ctx.fillStyle = '#6a5a4a';
    ctx.fillRect(w - 34, 8, 14, 24);
    ctx.fillStyle = '#57493c';
    ctx.fillRect(w - 36, 6, 18, 4);
    ctx.fillStyle = '#7a6a58';
    ctx.fillRect(w - 32, 12, 10, 3);
    ctx.fillRect(w - 32, 19, 10, 3);

    tex.refresh();
  }

  /** Round-canopy tree with visible trunk (reference tree style). */
  private makeRoundTree(): void {
    const tex = this.textures.createCanvas('tree_round', 56, 72);
    if (!tex) return;
    const ctx = tex.getContext();

    // trunk
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(24, 44, 9, 24);
    ctx.fillStyle = '#573d26';
    ctx.fillRect(27, 46, 3, 22);
    // roots
    ctx.fillRect(20, 64, 5, 5);
    ctx.fillRect(32, 64, 5, 5);

    // canopy: dark base blob then lighter lobes
    const blob = (cx: number, cy: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    blob(28, 28, 24, '#2e6b34');
    blob(16, 32, 13, '#357a3c');
    blob(40, 32, 13, '#357a3c');
    blob(28, 16, 14, '#3f8a46');
    blob(20, 22, 9, '#4a9a50');
    blob(37, 20, 8, '#4a9a50');
    // leafy highlights
    ctx.fillStyle = '#58aa5c';
    ctx.fillRect(18, 14, 4, 3);
    ctx.fillRect(32, 12, 3, 3);
    ctx.fillRect(12, 28, 3, 3);
    ctx.fillRect(40, 26, 3, 3);
    // dark underside
    ctx.fillStyle = '#245428';
    ctx.fillRect(14, 40, 28, 4);

    tex.refresh();
  }

  /** Palm tree for sandy areas (reference style). */
  private makePalmTree(): void {
    const tex = this.textures.createCanvas('palm_tree', 56, 72);
    if (!tex) return;
    const ctx = tex.getContext();

    // curved trunk
    ctx.fillStyle = '#8a6a42';
    for (let i = 0; i < 10; i++) {
      const y = 66 - i * 5;
      const x = 26 + Math.round(Math.sin(i * 0.35) * 4);
      ctx.fillRect(x, y, 6, 5);
    }
    ctx.fillStyle = '#74562f';
    for (let i = 0; i < 10; i += 2) {
      const y = 66 - i * 5;
      const x = 26 + Math.round(Math.sin(i * 0.35) * 4);
      ctx.fillRect(x, y, 6, 1);
    }

    // fronds radiating from top
    const topX = 26 + Math.round(Math.sin(9 * 0.35) * 4) + 3;
    const topY = 18;
    const frond = (angle: number, len: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      const ex = topX + Math.cos(angle) * len;
      const ey = topY + Math.sin(angle) * len;
      ctx.quadraticCurveTo(
        topX + Math.cos(angle) * len * 0.6,
        topY + Math.sin(angle) * len * 0.6 - 6,
        ex, ey
      );
      ctx.stroke();
    };
    frond(Math.PI * 0.95, 22, '#2e7d3e');
    frond(Math.PI * 0.05, 22, '#2e7d3e');
    frond(Math.PI * 1.25, 20, '#38944a');
    frond(-Math.PI * 0.25, 20, '#38944a');
    frond(Math.PI * 0.65, 18, '#2e7d3e');
    frond(Math.PI * 0.35, 18, '#45a854');
    frond(-Math.PI * 0.5, 14, '#45a854');
    // coconuts
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(topX - 4, topY - 2, 4, 4);
    ctx.fillRect(topX + 2, topY, 4, 4);

    tex.refresh();
  }

  /** Chest, heart pickup, treasure gem, broken planks, book, arrow. */
  private makeProps(): void {
    // Wooden treasure chest (32x32)
    let tex = this.textures.createCanvas('chest', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(4, 27, 24, 3);
      // body
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(3, 14, 26, 14);
      ctx.fillStyle = '#5f3f24';
      ctx.fillRect(3, 20, 26, 2);
      // lid
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(3, 8, 26, 7);
      ctx.fillStyle = '#9c7444';
      ctx.fillRect(4, 8, 24, 2);
      // metal bands + lock
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(14, 8, 4, 20);
      ctx.fillRect(13, 15, 6, 5);
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(15, 17, 2, 2);
      // outline
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = 1;
      ctx.strokeRect(3.5, 8.5, 25, 19);
      tex.refresh();
    }

    // Heart pickup (16x16)
    tex = this.textures.createCanvas('heart_pickup', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#d93a4a';
      ctx.fillRect(2, 3, 5, 4);
      ctx.fillRect(9, 3, 5, 4);
      ctx.fillRect(2, 6, 12, 3);
      ctx.fillRect(3, 9, 10, 2);
      ctx.fillRect(5, 11, 6, 2);
      ctx.fillRect(7, 13, 2, 1);
      ctx.fillStyle = '#f07a86';
      ctx.fillRect(3, 4, 2, 2);
      tex.refresh();
    }

    // Gem / crystal (16x16)
    tex = this.textures.createCanvas('gem', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#5ab8d9';
      ctx.beginPath();
      ctx.moveTo(8, 1); ctx.lineTo(14, 6); ctx.lineTo(8, 15); ctx.lineTo(2, 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8ad4ec';
      ctx.beginPath();
      ctx.moveTo(8, 1); ctx.lineTo(11, 6); ctx.lineTo(8, 10); ctx.lineTo(5, 6);
      ctx.closePath(); ctx.fill();
      tex.refresh();
    }

    // Purple shell / flower (16x16)
    tex = this.textures.createCanvas('shell', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#9a5ab8';
      ctx.beginPath();
      ctx.arc(8, 10, 6, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b87ad4';
      ctx.fillRect(7, 4, 2, 6);
      ctx.fillStyle = '#7a3a98';
      ctx.fillRect(3, 10, 10, 2);
      tex.refresh();
    }

    // Broken wooden planks (32x16)
    tex = this.textures.createCanvas('broken_planks', 32, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(2, 2, 12, 4);
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(16, 6, 14, 4);
      ctx.fillStyle = '#9c7444';
      ctx.fillRect(6, 9, 10, 3);
      ctx.fillStyle = '#5f3f24';
      ctx.fillRect(2, 5, 12, 1);
      ctx.fillRect(16, 9, 14, 1);
      tex.refresh();
    }

    // Small book / tome (16x16)
    tex = this.textures.createCanvas('book', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#7a2a4a';
      ctx.fillRect(3, 2, 10, 12);
      ctx.fillStyle = '#9a3a5e';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(7, 5, 2, 6);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(13, 3, 2, 10);
      tex.refresh();
    }

    // Arrow stuck in ground (16x24)
    tex = this.textures.createCanvas('arrow_prop', 16, 24);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#8a6d4b';
      ctx.fillRect(7, 4, 2, 16);
      ctx.fillStyle = '#b0b0b8';
      ctx.fillRect(6, 2, 4, 4);
      ctx.fillStyle = '#d96a6a';
      ctx.fillRect(5, 18, 3, 4);
      ctx.fillRect(9, 18, 3, 4);
      tex.refresh();
    }
  }

  /** Grey stone pillar with capital (ruins decor). */
  private makeStonePillar(): void {
    const tex = this.textures.createCanvas('stone_pillar', 32, 64);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(4, 58, 24, 4);
    // shaft
    ctx.fillStyle = '#8f8f98';
    ctx.fillRect(8, 10, 16, 48);
    ctx.fillStyle = '#a5a5ae';
    ctx.fillRect(10, 10, 4, 48);
    ctx.fillStyle = '#75757e';
    ctx.fillRect(20, 10, 4, 48);
    // fluting
    ctx.fillStyle = '#7d7d86';
    ctx.fillRect(14, 12, 1, 44);
    ctx.fillRect(17, 12, 1, 44);
    // capital + base
    ctx.fillStyle = '#9a9aa3';
    ctx.fillRect(4, 4, 24, 8);
    ctx.fillStyle = '#b0b0b9';
    ctx.fillRect(5, 4, 22, 2);
    ctx.fillStyle = '#85858e';
    ctx.fillRect(4, 56, 24, 6);
    // crack
    ctx.fillStyle = '#6a6a73';
    ctx.fillRect(13, 22, 1, 8);
    ctx.fillRect(14, 30, 1, 5);
    tex.refresh();
  }

  /** Heart container that adds +1 max health when touched. */
  private makeHeartPickup(): void {
    // (texture already made in makeProps; this is a no-op placeholder to keep
    //  the naming clear — the pickup logic lives in GameScene.)
  }

  /** Tilled soil row for crop fields. */
  private makeTilledSoil(): void {
    const tex = this.textures.createCanvas('soil_tilled', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#5a3d26';
    for (let y = 4; y < 32; y += 8) {
      ctx.fillRect(0, y, 32, 3);
    }
    ctx.fillStyle = '#7d5a3a';
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(this.prand(i * 19 + 5) * 30);
      const y = Math.floor(this.prand(i * 23 + 9) * 30);
      ctx.fillRect(x, y, 2, 2);
    }
    tex.refresh();
  }

  /** Simple plank bridge (vertical river crossing). */
  private makePlankBridge(): void {
    const tex = this.textures.createCanvas('plank_bridge', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    // planks run vertically (crossing a N-S river means walking E-W)
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(0, 2, 32, 28);
    ctx.fillStyle = '#7a5230';
    for (let x = 0; x < 32; x += 6) {
      ctx.fillRect(x, 2, 1, 28);
    }
    ctx.fillStyle = '#9c7444';
    ctx.fillRect(0, 4, 32, 1);
    ctx.fillRect(0, 26, 32, 1);
    // rails
    ctx.fillStyle = '#5f3f24';
    ctx.fillRect(0, 0, 32, 3);
    ctx.fillRect(0, 29, 32, 3);
    tex.refresh();
  }

  /** Grey stone-tile path (courtyards / temple floors). */
  private makeStonePath(): void {
    const tex = this.textures.createCanvas('stone_path', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.fillStyle = '#9a9a92';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#aaaaa2';
    ctx.fillRect(1, 1, 13, 13);
    ctx.fillRect(17, 17, 13, 13);
    ctx.fillStyle = '#8a8a82';
    ctx.fillRect(17, 1, 13, 13);
    ctx.fillRect(1, 17, 13, 13);
    ctx.fillStyle = '#75756e';
    ctx.fillRect(0, 15, 32, 2);
    ctx.fillRect(15, 0, 2, 32);
    tex.refresh();
  }

  /** Ruin pieces: cracked wall block + fallen column. */
  private makeRuins(): void {
    let tex = this.textures.createCanvas('ruin_wall', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#8f8f98';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#a0a0a9';
      ctx.fillRect(2, 2, 12, 8);
      ctx.fillRect(18, 12, 12, 8);
      ctx.fillRect(2, 22, 12, 8);
      ctx.fillStyle = '#75757e';
      ctx.fillRect(0, 10, 32, 2);
      ctx.fillRect(0, 20, 32, 2);
      ctx.fillRect(15, 0, 2, 32);
      // moss
      ctx.fillStyle = '#4a7a4a';
      ctx.fillRect(4, 28, 6, 3);
      ctx.fillRect(24, 4, 4, 2);
      tex.refresh();
    }

    tex = this.textures.createCanvas('ruin_column', 32, 24);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(2, 19, 28, 3);
      ctx.fillStyle = '#9a9aa3';
      ctx.fillRect(2, 8, 28, 11);
      ctx.fillStyle = '#b0b0b9';
      ctx.fillRect(2, 8, 28, 2);
      ctx.fillStyle = '#7d7d86';
      ctx.fillRect(10, 10, 1, 9);
      ctx.fillRect(20, 10, 1, 9);
      tex.refresh();
    }
  }

  private makeGrassTile(): void {
    const tex = this.textures.createCanvas('grass', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // Base grass color
    ctx.fillStyle = '#3a7d2c';
    ctx.fillRect(0, 0, 32, 32);

    // Grass blades (varying shades)
    ctx.fillStyle = '#45923a';
    for (let i = 0; i < 12; i++) {
      const x = Phaser.Math.Between(0, 29);
      const y = Phaser.Math.Between(0, 29);
      ctx.fillRect(x, y, 2, 3);
    }

    // Darker patches
    ctx.fillStyle = '#2d6322';
    for (let i = 0; i < 4; i++) {
      const x = Phaser.Math.Between(0, 28);
      const y = Phaser.Math.Between(0, 28);
      ctx.fillRect(x, y, 3, 3);
    }

    // Occasional small flowers
    ctx.fillStyle = '#f4d03f';
    if (Math.random() > 0.7) {
      ctx.fillRect(Phaser.Math.Between(4, 24), Phaser.Math.Between(4, 24), 2, 2);
    }

    tex.refresh();
  }

  private makePathTile(): void {
    const tex = this.textures.createCanvas('path', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // Dirt base
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(0, 0, 32, 32);

    // Texture variation
    ctx.fillStyle = '#9c7c46';
    for (let i = 0; i < 8; i++) {
      const x = Phaser.Math.Between(0, 28);
      const y = Phaser.Math.Between(0, 28);
      ctx.fillRect(x, y, 4, 3);
    }

    // Small stones
    ctx.fillStyle = '#6b5335';
    for (let i = 0; i < 3; i++) {
      const x = Phaser.Math.Between(2, 26);
      const y = Phaser.Math.Between(2, 26);
      ctx.fillRect(x, y, 3, 2);
    }

    // Edge wear
    ctx.fillStyle = '#7a5d3b';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 30, 32, 2);

    tex.refresh();
  }

  private makeWallTile(): void {
    const tex = this.textures.createCanvas('wall', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // Stone base
    ctx.fillStyle = '#6b5335';
    ctx.fillRect(0, 0, 32, 32);

    // Stone blocks
    ctx.fillStyle = '#7d6440';
    ctx.fillRect(2, 2, 12, 10);
    ctx.fillRect(18, 2, 12, 10);
    ctx.fillRect(2, 16, 28, 12);

    // Mortar lines
    ctx.fillStyle = '#54402a';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(15, 2, 2, 12);
    ctx.fillRect(0, 14, 32, 2);

    // Highlights
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(3, 3, 10, 2);
    ctx.fillRect(19, 3, 10, 2);
    ctx.fillRect(3, 17, 26, 2);

    tex.refresh();
  }

  private makePlayerSheet(): void {
    const frames = 3;
    const tex = this.textures.createCanvas('player', 32 * frames, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < frames; f++) {
      tex.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(ox + 9, 28, 14, 3);

      // Legs (walk cycle)
      ctx.fillStyle = '#3d2e1e';
      if (f === 1) {
        ctx.fillRect(ox + 11, 23, 4, 7);
        ctx.fillRect(ox + 18, 25, 4, 5);
      } else if (f === 2) {
        ctx.fillRect(ox + 11, 25, 4, 5);
        ctx.fillRect(ox + 18, 23, 4, 7);
      } else {
        ctx.fillRect(ox + 11, 23, 4, 7);
        ctx.fillRect(ox + 18, 23, 4, 7);
      }

      // Boots
      ctx.fillStyle = '#2a1f14';
      ctx.fillRect(ox + 10, 29, 5, 2);
      ctx.fillRect(ox + 17, 29, 5, 2);

      // Torso (torn brown tunic)
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(ox + 9, 13, 14, 10);

      // Tunic detail (torn edges)
      ctx.fillStyle = '#6a4220';
      ctx.fillRect(ox + 9, 21, 3, 2);
      ctx.fillRect(ox + 20, 21, 3, 2);

      // Belt
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(ox + 9, 18, 14, 2);

      // Head
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(ox + 10, 3, 12, 9);

      // Messy dark hair
      ctx.fillStyle = '#2a1f14';
      ctx.fillRect(ox + 10, 3, 12, 4);
      ctx.fillRect(ox + 10, 6, 3, 3);
      ctx.fillRect(ox + 19, 6, 3, 3);
      ctx.fillRect(ox + 12, 2, 8, 2);

      // Tired eyes (dark circles)
      ctx.fillStyle = '#1a1410';
      ctx.fillRect(ox + 13, 7, 2, 2);
      ctx.fillRect(ox + 18, 7, 2, 2);

      // Arms
      ctx.fillStyle = '#7a5230';
      if (f === 2) {
        // Attack frame - arm extended with knife
        ctx.fillRect(ox + 23, 12, 6, 3);
        ctx.fillStyle = '#d9a066';
        ctx.fillRect(ox + 27, 12, 3, 3);
        // Rusted knife
        ctx.fillStyle = '#8b7355';
        ctx.fillRect(ox + 29, 11, 2, 5);
        ctx.fillStyle = '#6b5335';
        ctx.fillRect(ox + 30, 10, 1, 2);
      } else {
        ctx.fillRect(ox + 6, 14, 4, 7);
        ctx.fillRect(ox + 22, 14, 4, 7);
      }
    }

    tex.refresh();
  }

  private makeEnemySheet(): void {
    const frames = 3;
    const tex = this.textures.createCanvas('enemy', 32 * frames, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < frames; f++) {
      tex.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(ox + 8, 28, 16, 3);

      // Legs
      ctx.fillStyle = '#1a0d0d';
      if (f === 1) {
        ctx.fillRect(ox + 10, 23, 4, 7);
        ctx.fillRect(ox + 18, 25, 4, 5);
      } else {
        ctx.fillRect(ox + 10, 23, 4, 7);
        ctx.fillRect(ox + 18, 23, 4, 7);
      }

      // Torso (dark red bandages/armor)
      ctx.fillStyle = '#8a2222';
      ctx.fillRect(ox + 8, 12, 16, 11);

      // Armor plates
      ctx.fillStyle = '#6a1818';
      ctx.fillRect(ox + 10, 14, 12, 2);
      ctx.fillRect(ox + 10, 18, 12, 2);

      // Head (hooded/masked)
      ctx.fillStyle = '#4a1010';
      ctx.fillRect(ox + 9, 2, 14, 10);

      // Glowing eyes
      ctx.fillStyle = '#ff4444';
      ctx.fillRect(ox + 12, 6, 3, 2);
      ctx.fillRect(ox + 18, 6, 3, 2);

      // Arms
      ctx.fillStyle = '#8a2222';
      if (f === 2) {
        // Attack pose
        ctx.fillRect(ox + 24, 11, 7, 4);
        ctx.fillStyle = '#c96a4a';
        ctx.fillRect(ox + 29, 10, 3, 6);
      } else {
        ctx.fillRect(ox + 5, 13, 4, 8);
        ctx.fillRect(ox + 23, 13, 4, 8);
      }
    }

    tex.refresh();
  }

  private makeNPCSheet(): void {
    const frames = 3;
    const tex = this.textures.createCanvas('npc', 32 * frames, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < frames; f++) {
      tex.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(ox + 9, 28, 14, 3);

      // Legs
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(ox + 11, 23, 4, 7);
      ctx.fillRect(ox + 18, 23, 4, 7);

      // Torso (green/brown farmer clothes)
      ctx.fillStyle = '#2f6e3a';
      ctx.fillRect(ox + 9, 13, 14, 10);

      // Vest/apron detail
      ctx.fillStyle = '#8a6d4b';
      ctx.fillRect(ox + 12, 15, 8, 6);

      // Head
      ctx.fillStyle = '#d9a066';
      ctx.fillRect(ox + 10, 3, 12, 9);

      // Hair (varied)
      ctx.fillStyle = f === 0 ? '#4a3520' : (f === 1 ? '#6b5335' : '#2a1f14');
      ctx.fillRect(ox + 10, 3, 12, 3);
      ctx.fillRect(ox + 10, 5, 2, 3);
      ctx.fillRect(ox + 20, 5, 2, 3);

      // Eyes
      ctx.fillStyle = '#1a1410';
      ctx.fillRect(ox + 13, 7, 2, 2);
      ctx.fillRect(ox + 18, 7, 2, 2);

      // Arms
      ctx.fillStyle = '#2f6e3a';
      ctx.fillRect(ox + 6, 14, 4, 7);
      ctx.fillRect(ox + 22, 14, 4, 7);
    }

    tex.refresh();
  }

  private makeWolfSheet(): void {
    const frames = 3;
    const tex = this.textures.createCanvas('wolf', 40 * frames, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < frames; f++) {
      tex.add(f, 0, f * 40, 0, 40, 32);
      const ox = f * 40;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(ox + 8, 27, 24, 3);

      // Body (grey wolf, low and long)
      ctx.fillStyle = '#5a5a66';
      ctx.fillRect(ox + 8, 14, 24, 10);

      // Darker fur on top
      ctx.fillStyle = '#45454f';
      ctx.fillRect(ox + 8, 14, 24, 4);

      // Head
      ctx.fillStyle = '#5a5a66';
      ctx.fillRect(ox + 28, 10, 10, 10);

      // Snout
      ctx.fillStyle = '#45454f';
      ctx.fillRect(ox + 36, 14, 4, 4);

      // Ears
      ctx.fillStyle = '#35353d';
      ctx.fillRect(ox + 29, 7, 3, 4);
      ctx.fillRect(ox + 34, 7, 3, 4);

      // Eye (yellow)
      ctx.fillStyle = '#e8c33a';
      ctx.fillRect(ox + 32, 12, 2, 2);

      // Legs (run cycle)
      ctx.fillStyle = '#45454f';
      if (f === 1) {
        ctx.fillRect(ox + 10, 24, 4, 4);
        ctx.fillRect(ox + 18, 22, 4, 6);
        ctx.fillRect(ox + 26, 24, 4, 4);
      } else if (f === 2) {
        // Lunge pose - legs extended
        ctx.fillRect(ox + 8, 22, 5, 6);
        ctx.fillRect(ox + 24, 22, 5, 6);
      } else {
        ctx.fillRect(ox + 12, 24, 4, 4);
        ctx.fillRect(ox + 22, 24, 4, 4);
      }

      // Tail
      ctx.fillStyle = '#5a5a66';
      ctx.fillRect(ox + 4, 12, 6, 4);
      ctx.fillStyle = '#6a6a78';
      ctx.fillRect(ox + 2, 10, 4, 3);
    }

    tex.refresh();
  }

  private makeBanditSheet(): void {
    const frames = 3;
    const tex = this.textures.createCanvas('bandit', 32 * frames, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < frames; f++) {
      tex.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(ox + 9, 28, 14, 3);

      // Legs
      ctx.fillStyle = '#2a2a33';
      if (f === 1) {
        ctx.fillRect(ox + 11, 23, 4, 7);
        ctx.fillRect(ox + 18, 25, 4, 5);
      } else {
        ctx.fillRect(ox + 11, 23, 4, 7);
        ctx.fillRect(ox + 18, 23, 4, 7);
      }

      // Torso (dark leather)
      ctx.fillStyle = '#3d3d47';
      ctx.fillRect(ox + 9, 13, 14, 10);

      // Leather straps
      ctx.fillStyle = '#5a4a3a';
      ctx.fillRect(ox + 9, 16, 14, 2);
      ctx.fillRect(ox + 14, 13, 2, 10);

      // Head
      ctx.fillStyle = '#c99a6a';
      ctx.fillRect(ox + 10, 3, 12, 9);

      // Bandana (covers lower face)
      ctx.fillStyle = '#7a2222';
      ctx.fillRect(ox + 10, 8, 12, 4);

      // Hood/hair
      ctx.fillStyle = '#2a2a33';
      ctx.fillRect(ox + 10, 3, 12, 4);
      ctx.fillRect(ox + 9, 5, 2, 5);
      ctx.fillRect(ox + 21, 5, 2, 5);

      // Eyes
      ctx.fillStyle = '#111111';
      ctx.fillRect(ox + 13, 7, 2, 2);
      ctx.fillRect(ox + 18, 7, 2, 2);

      // Arms + dagger
      ctx.fillStyle = '#3d3d47';
      if (f === 2) {
        ctx.fillRect(ox + 23, 12, 6, 3);
        ctx.fillStyle = '#c99a6a';
        ctx.fillRect(ox + 27, 12, 3, 3);
        ctx.fillStyle = '#b0b0b8';
        ctx.fillRect(ox + 29, 10, 2, 6);
      } else {
        ctx.fillRect(ox + 6, 14, 4, 7);
        ctx.fillRect(ox + 22, 14, 4, 7);
      }
    }

    tex.refresh();
  }

  private makeItemIcons(): void {
    // Rusted knife icon (16x16)
    let tex = this.textures.createCanvas('icon_rusted_knife', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      // Blade
      ctx.fillStyle = '#9a8a7a';
      ctx.fillRect(7, 2, 3, 8);
      ctx.fillStyle = '#7a6a5a';
      ctx.fillRect(9, 3, 1, 6);
      // Rust spots
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(7, 4, 1, 2);
      ctx.fillRect(8, 7, 1, 1);
      // Guard
      ctx.fillStyle = '#5a4a3a';
      ctx.fillRect(5, 10, 7, 2);
      // Handle
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(7, 12, 3, 3);
      tex.refresh();
    }

    // Generic consumable icon (potion)
    tex = this.textures.createCanvas('icon_potion', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#c94a4a';
      ctx.fillRect(5, 6, 6, 8);
      ctx.fillRect(6, 5, 4, 1);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(6, 2, 4, 3);
      ctx.fillStyle = '#ff8a8a';
      ctx.fillRect(6, 7, 2, 2);
      tex.refresh();
    }

    // Generic material icon
    tex = this.textures.createCanvas('icon_material', 16, 16);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(3, 8, 10, 5);
      ctx.fillStyle = '#a88d5b';
      ctx.fillRect(4, 6, 8, 3);
      tex.refresh();
    }
  }

  private makeHouseTexture(): void {
    // A 4x3 tile house (128x96) with detailed roof, walls, door, windows
    const w = 128, h = 96;
    const tex = this.textures.createCanvas('house', w, h);
    if (!tex) return;
    const ctx = tex.getContext();

    // Foundation shadow
    ctx.fillStyle = '#2a1f14';
    ctx.fillRect(0, h - 6, w, 6);

    // Walls (stone/wood mix)
    ctx.fillStyle = '#8a6d4b';
    ctx.fillRect(4, 32, w - 8, h - 38);

    // Wall texture (horizontal planks)
    ctx.fillStyle = '#7a5d3b';
    for (let y = 38; y < h - 8; y += 8) {
      ctx.fillRect(4, y, w - 8, 2);
    }

    // Vertical beam supports
    ctx.fillStyle = '#6b5335';
    ctx.fillRect(20, 32, 3, h - 38);
    ctx.fillRect(w - 23, 32, 3, h - 38);

    // Roof (triangular, dark red/brown tiles)
    ctx.fillStyle = '#6b2e2e';
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w, 36);
    ctx.closePath();
    ctx.fill();

    // Roof tile pattern
    ctx.strokeStyle = '#5a2424';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = i * 6;
      const spread = (w / 2) * (1 - y / 36);
      ctx.beginPath();
      ctx.moveTo(w / 2 - spread, y);
      ctx.lineTo(w / 2 + spread, y);
      ctx.stroke();
    }

    // Roof ridge highlight
    ctx.fillStyle = '#7d3a3a';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 6, 6);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 + 6, 6);
    ctx.closePath();
    ctx.fill();

    // Roof edge shadow
    ctx.fillStyle = '#4a1e1e';
    ctx.fillRect(0, 34, w, 3);

    // Door (center bottom)
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(w / 2 - 14, h - 38, 28, 32);
    
    // Door frame
    ctx.strokeStyle = '#3a2810';
    ctx.lineWidth = 2;
    ctx.strokeRect(w / 2 - 14, h - 38, 28, 32);
    
    // Door planks
    ctx.fillStyle = '#3a2810';
    ctx.fillRect(w / 2 - 8, h - 36, 2, 28);
    ctx.fillRect(w / 2 + 6, h - 36, 2, 28);
    
    // Door handle
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(w / 2 + 8, h - 24, 3, 4);

    // Windows (two, on either side of door)
    const windowY = 44;
    const windowW = 22;
    const windowH = 20;
    
    // Left window
    ctx.fillStyle = '#a8d8ea';
    ctx.fillRect(14, windowY, windowW, windowH);
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, windowY, windowW, windowH);
    // Window cross
    ctx.beginPath();
    ctx.moveTo(25, windowY);
    ctx.lineTo(25, windowY + windowH);
    ctx.moveTo(14, windowY + 10);
    ctx.lineTo(36, windowY + 10);
    ctx.stroke();
    // Window shine
    ctx.fillStyle = '#c8e8f5';
    ctx.fillRect(16, windowY + 2, 4, 6);

    // Right window
    ctx.fillStyle = '#a8d8ea';
    ctx.fillRect(w - 36, windowY, windowW, windowH);
    ctx.strokeStyle = '#4a3520';
    ctx.strokeRect(w - 36, windowY, windowW, windowH);
    ctx.beginPath();
    ctx.moveTo(w - 25, windowY);
    ctx.lineTo(w - 25, windowY + windowH);
    ctx.moveTo(w - 36, windowY + 10);
    ctx.lineTo(w - 14, windowY + 10);
    ctx.stroke();
    ctx.fillStyle = '#c8e8f5';
    ctx.fillRect(w - 34, windowY + 2, 4, 6);

    // Chimney
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(w - 28, 8, 14, 22);
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(w - 30, 6, 18, 4);
    // Chimney bricks
    ctx.fillStyle = '#6a5a4a';
    ctx.fillRect(w - 26, 12, 10, 3);
    ctx.fillRect(w - 26, 18, 10, 3);

    tex.refresh();
  }

  private makeTreeTexture(): void {
    const tex = this.textures.createCanvas('tree', 48, 64);
    if (!tex) return;
    const ctx = tex.getContext();

    // Trunk
    ctx.fillStyle = '#5a4230';
    ctx.fillRect(20, 40, 8, 24);
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(22, 42, 2, 20);

    // Foliage (layered circles)
    ctx.fillStyle = '#2d5a1f';
    ctx.beginPath();
    ctx.arc(24, 28, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3a7028';
    ctx.beginPath();
    ctx.arc(18, 24, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#458530';
    ctx.beginPath();
    ctx.arc(30, 22, 10, 0, Math.PI * 2);
    ctx.fill();

    // Highlights
    ctx.fillStyle = '#50953a';
    ctx.fillRect(16, 18, 4, 4);
    ctx.fillRect(28, 16, 3, 3);

    tex.refresh();
  }

  private makeWaterTexture(): void {
    const tex = this.textures.createCanvas('water', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // Base water color
    ctx.fillStyle = '#4a90c8';
    ctx.fillRect(0, 0, 32, 32);

    // Wave pattern
    ctx.fillStyle = '#5aa0d8';
    for (let i = 0; i < 4; i++) {
      const y = 4 + i * 8;
      ctx.fillRect(2, y, 12, 2);
      ctx.fillRect(18, y + 3, 10, 2);
    }

    // Sparkles
    ctx.fillStyle = '#7ab8e8';
    ctx.fillRect(6, 8, 2, 2);
    ctx.fillRect(22, 20, 2, 2);

    tex.refresh();
  }

  private makeFenceTexture(): void {
    const tex = this.textures.createCanvas('fence', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // Posts
    ctx.fillStyle = '#6b5335';
    ctx.fillRect(4, 8, 4, 24);
    ctx.fillRect(24, 8, 4, 24);

    // Horizontal rails
    ctx.fillStyle = '#7d6440';
    ctx.fillRect(0, 12, 32, 3);
    ctx.fillRect(0, 22, 32, 3);

    // Highlights
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(5, 9, 2, 22);
    ctx.fillRect(25, 9, 2, 22);

    tex.refresh();
  }

  // ------------------------------------------------------------------
  // Phase 1 richness: decorative props, pine trees, bridge, grass variants
  // ------------------------------------------------------------------

  private makeGrassVariants(): void {
    // Two extra grass shades + a flower-speckled variant for ground variety
    const variants: { key: string; base: string; blade: string; dark: string }[] = [
      { key: 'grass_b', base: '#357226', blade: '#408a33', dark: '#295c1e' },
      { key: 'grass_c', base: '#3f8531', blade: '#4c9c3e', dark: '#316a24' }
    ];
    variants.forEach(v => {
      const tex = this.textures.createCanvas(v.key, 32, 32);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.fillStyle = v.base;
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = v.blade;
      for (let i = 0; i < 14; i++) {
        ctx.fillRect(Phaser.Math.Between(0, 29), Phaser.Math.Between(0, 29), 2, 3);
      }
      ctx.fillStyle = v.dark;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(Phaser.Math.Between(0, 28), Phaser.Math.Between(0, 28), 3, 3);
      }
      tex.refresh();
    });

    // Flower patch decoration (transparent background, 32x32)
    const tex = this.textures.createCanvas('flowers', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      const colors = ['#e8c33a', '#d96a6a', '#c9a2e8', '#ffffff'];
      for (let i = 0; i < 6; i++) {
        const x = Phaser.Math.Between(2, 26);
        const y = Phaser.Math.Between(2, 26);
        const c = colors[Phaser.Math.Between(0, colors.length - 1)];
        // stem
        ctx.fillStyle = '#3a7d2c';
        ctx.fillRect(x + 1, y + 2, 1, 3);
        // petals
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 3, 2);
        ctx.fillRect(x + 1, y - 1, 1, 1);
      }
      tex.refresh();
    }
  }

  private makeNatureProps(): void {
    // Bush (round leafy clump, 32x32)
    let tex = this.textures.createCanvas('bush', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(6, 26, 20, 3);
      ctx.fillStyle = '#2d5a1f';
      ctx.beginPath(); ctx.arc(16, 18, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a7028';
      ctx.beginPath(); ctx.arc(11, 15, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#458530';
      ctx.beginPath(); ctx.arc(21, 14, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#50953a';
      ctx.fillRect(10, 11, 3, 3);
      ctx.fillRect(20, 10, 2, 2);
      // berries
      ctx.fillStyle = '#c94a4a';
      ctx.fillRect(14, 18, 2, 2);
      ctx.fillRect(20, 20, 2, 2);
      tex.refresh();
    }

    // Rock cluster (32x32)
    tex = this.textures.createCanvas('rock', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(5, 26, 22, 3);
      ctx.fillStyle = '#7a7a85';
      ctx.beginPath();
      ctx.moveTo(5, 26); ctx.lineTo(9, 14); ctx.lineTo(18, 10); ctx.lineTo(27, 16); ctx.lineTo(28, 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8f8f9c';
      ctx.beginPath();
      ctx.moveTo(9, 14); ctx.lineTo(18, 10); ctx.lineTo(22, 15); ctx.lineTo(12, 19);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5f5f6a';
      ctx.fillRect(10, 22, 14, 4);
      // small companion stone
      ctx.fillStyle = '#6a6a75';
      ctx.fillRect(24, 22, 6, 4);
      ctx.fillStyle = '#7a7a85';
      ctx.fillRect(25, 21, 4, 2);
      tex.refresh();
    }

    // Tree stump (32x32)
    tex = this.textures.createCanvas('stump', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(8, 26, 16, 3);
      ctx.fillStyle = '#5a4230';
      ctx.fillRect(9, 14, 14, 14);
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(11, 16, 2, 12);
      ctx.fillStyle = '#8a6d4b';
      ctx.beginPath(); ctx.ellipse(16, 14, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b5335';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(16, 14, 5, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(16, 14, 2, 1, 0, 0, Math.PI * 2); ctx.stroke();
      tex.refresh();
    }

    // Turnip crop (16x24, small farm prop)
    tex = this.textures.createCanvas('crop_turnip', 16, 24);
    if (tex) {
      const ctx = tex.getContext();
      // leaves
      ctx.fillStyle = '#3a7d2c';
      ctx.fillRect(6, 4, 4, 8);
      ctx.fillRect(3, 6, 3, 5);
      ctx.fillRect(10, 6, 3, 5);
      ctx.fillStyle = '#4c9c3e';
      ctx.fillRect(7, 3, 2, 6);
      // turnip bulb peeking out
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(5, 14, 6, 5);
      ctx.fillStyle = '#c9a2c9';
      ctx.fillRect(5, 17, 6, 2);
      // soil
      ctx.fillStyle = '#6b5335';
      ctx.fillRect(3, 20, 10, 3);
      tex.refresh();
    }

    // Reed / tall grass (16x24, waterside decoration)
    tex = this.textures.createCanvas('reed', 16, 24);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#4c8a3a';
      ctx.fillRect(3, 8, 2, 14);
      ctx.fillRect(7, 4, 2, 18);
      ctx.fillRect(11, 9, 2, 13);
      ctx.fillStyle = '#6aa84c';
      ctx.fillRect(7, 4, 1, 10);
      // cattail head
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(6, 2, 4, 5);
      tex.refresh();
    }

    // Wooden sign (32x32)
    tex = this.textures.createCanvas('sign', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#5a4230';
      ctx.fillRect(14, 14, 4, 16);
      ctx.fillStyle = '#8a6d4b';
      ctx.fillRect(4, 4, 24, 12);
      ctx.strokeStyle = '#6b5335';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, 24, 12);
      ctx.fillStyle = '#6b5335';
      ctx.fillRect(7, 8, 18, 1);
      ctx.fillRect(7, 11, 14, 1);
      tex.refresh();
    }
  }

  private makePineTree(): void {
    // Tall conifer for Blackthorn Woods (48x80)
    const tex = this.textures.createCanvas('pine_tree', 48, 80);
    if (!tex) return;
    const ctx = tex.getContext();

    // trunk
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(21, 58, 7, 22);
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(23, 60, 2, 18);

    // layered dark foliage triangles
    const layers = [
      { y: 4, halfW: 10, color: '#1e4218' },
      { y: 18, halfW: 15, color: '#25501d' },
      { y: 34, halfW: 20, color: '#1e4218' },
      { y: 50, halfW: 24, color: '#25501d' }
    ];
    layers.forEach((l, i) => {
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.moveTo(24, l.y);
      ctx.lineTo(24 - l.halfW, l.y + 22);
      ctx.lineTo(24 + l.halfW, l.y + 22);
      ctx.closePath();
      ctx.fill();
      // snow-free highlight edge
      ctx.fillStyle = '#2f6224';
      ctx.beginPath();
      ctx.moveTo(24, l.y);
      ctx.lineTo(24 - l.halfW * 0.5, l.y + 11);
      ctx.lineTo(24, l.y + 14);
      ctx.closePath();
      ctx.fill();
    });

    tex.refresh();
  }

  private makeBridgeTexture(): void {
    // Wooden bridge plank section (32x32, tiling horizontally)
    const tex = this.textures.createCanvas('bridge', 32, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    // water underneath at edges
    ctx.fillStyle = '#4a90c8';
    ctx.fillRect(0, 0, 32, 4);
    ctx.fillRect(0, 28, 32, 4);

    // planks
    ctx.fillStyle = '#8a6d4b';
    ctx.fillRect(0, 4, 32, 24);
    ctx.fillStyle = '#7a5d3b';
    for (let x = 0; x < 32; x += 8) {
      ctx.fillRect(x, 4, 1, 24);
    }
    ctx.fillStyle = '#9c7c56';
    ctx.fillRect(0, 6, 32, 1);
    ctx.fillRect(0, 18, 32, 1);

    // side rails
    ctx.fillStyle = '#5a4230';
    ctx.fillRect(0, 2, 32, 3);
    ctx.fillRect(0, 27, 32, 3);
    ctx.fillStyle = '#6b5335';
    ctx.fillRect(2, 0, 3, 6);
    ctx.fillRect(2, 26, 3, 6);

    tex.refresh();
  }

  private createAnimations(): void {
    const frames = (key: string, from: number, to: number) => {
      const out: { key: string; frame: number }[] = [];
      for (let i = from; i <= to; i++) out.push({ key, frame: i });
      return out;
    };

    // Player animations
    this.anims.create({ key: 'player_idle', frames: frames('player', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'player_walk', frames: frames('player', 0, 1), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'player_run', frames: frames('player', 0, 2), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'player_attack', frames: frames('player', 1, 2), frameRate: 10 });
    this.anims.create({ key: 'player_dodge', frames: frames('player', 2, 2), frameRate: 8 });

    // Enemy animations
    this.anims.create({ key: 'enemy_idle', frames: frames('enemy', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'enemy_walk', frames: frames('enemy', 0, 1), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'enemy_attack', frames: frames('enemy', 1, 2), frameRate: 8 });
    this.anims.create({ key: 'enemy_alert', frames: frames('enemy', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'enemy_defeat', frames: frames('enemy', 2, 2), frameRate: 4 });

    // Wolf animations
    this.anims.create({ key: 'wolf_idle', frames: frames('wolf', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'wolf_walk', frames: frames('wolf', 0, 1), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'wolf_attack', frames: frames('wolf', 2, 2), frameRate: 8 });
    this.anims.create({ key: 'wolf_alert', frames: frames('wolf', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'wolf_defeat', frames: frames('wolf', 2, 2), frameRate: 4 });

    // Bandit animations
    this.anims.create({ key: 'bandit_idle', frames: frames('bandit', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'bandit_walk', frames: frames('bandit', 0, 1), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'bandit_attack', frames: frames('bandit', 1, 2), frameRate: 8 });
    this.anims.create({ key: 'bandit_alert', frames: frames('bandit', 0, 0), frameRate: 1 });
    this.anims.create({ key: 'bandit_defeat', frames: frames('bandit', 2, 2), frameRate: 4 });

    // NPC animations
    this.anims.create({ key: 'npc_idle', frames: frames('npc', 0, 0), frameRate: 1 });

    // Water shimmer (uses the 4 water frames created below)
    this.makeWaterFrames();
    this.anims.create({
      key: 'water_anim',
      frames: [0, 1, 2, 3].map(i => ({ key: 'water_anim', frame: i })),
      frameRate: 4,
      repeat: -1
    });

    // Reference-style patterned water animation
    this.anims.create({
      key: 'water_pattern_anim',
      frames: [0, 1, 2, 3].map(i => ({ key: 'water_pattern_anim', frame: i })),
      frameRate: 3,
      repeat: -1
    });
  }

  /** 4-frame animated water tile sheet (128x32). */
  private makeWaterFrames(): void {
    const tex = this.textures.createCanvas('water_anim', 128, 32);
    if (!tex) return;
    const ctx = tex.getContext();

    for (let f = 0; f < 4; f++) {
      tex.add(f, 0, f * 32, 0, 32, 32);
      const ox = f * 32;
      const phase = f * 4;

      ctx.fillStyle = '#4a90c8';
      ctx.fillRect(ox, 0, 32, 32);

      // drifting wave lines
      ctx.fillStyle = '#5aa0d8';
      for (let i = 0; i < 4; i++) {
        const y = 4 + i * 8;
        const xOff = (phase + i * 5) % 24;
        ctx.fillRect(ox + xOff, y, 8, 2);
        ctx.fillRect(ox + ((xOff + 14) % 26), y + 3, 6, 2);
      }

      // sparkles that blink per frame
      ctx.fillStyle = '#7ab8e8';
      if (f % 2 === 0) {
        ctx.fillRect(ox + 6, 8, 2, 2);
        ctx.fillRect(ox + 22, 22, 2, 2);
      } else {
        ctx.fillRect(ox + 14, 14, 2, 2);
        ctx.fillRect(ox + 26, 6, 2, 2);
      }
    }

    tex.refresh();
  }

  create(): void {
    this.scene.start('MainMenuScene');
  }
}
