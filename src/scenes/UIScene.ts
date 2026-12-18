import Phaser from 'phaser';
import { QuestSystem } from '../systems/quests/QuestSystem';

export class UIScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private staminaBar!: Phaser.GameObjects.Rectangle;
  private shadowBar!: Phaser.GameObjects.Rectangle;
  private questText!: Phaser.GameObjects.Text;
  private locationText!: Phaser.GameObjects.Text;
  
  constructor() {
    super({ key: 'UIScene' });
  }
  
  create(): void {
    const gameScene = this.scene.get('GameScene');
    const player = gameScene ? gameScene.children.getByName('player') as Phaser.Physics.Arcade.Sprite : null;
    
    if (!player) return;

    // When GameScene shuts down (restart/exit), tear this HUD down with it
    // so the next launch starts fresh with no stale references.
    const gs = this.scene.get('GameScene');
    if (gs) {
      gs.events.once('shutdown', () => {
        this.hearts = [];
        this.scene.stop();
      });
    }
    
    // Create heart textures if not exist
    if (!this.textures.exists('heart_full')) {
      this.createHeartTexture('heart_full', '#e63946');
      this.createHeartTexture('heart_empty', '#4a4a4a');
    }
    
    // Health hearts (top-left)
    const playerAny = player as any;
    const maxHearts = Math.ceil(playerAny.maxHealth / 20);
    for (let i = 0; i < maxHearts; i++) {
      const heart = this.add.image(20 + i * 28, 20, 'heart_full');
      heart.setOrigin(0, 0);
      heart.setScrollFactor(0);
      heart.setDepth(100);
      this.hearts.push(heart);
    }
    
    // Stamina bar (below hearts)
    this.staminaBar = this.add.rectangle(20, 50, 140, 8, 0xffd700);
    this.staminaBar.setOrigin(0, 0);
    this.staminaBar.setScrollFactor(0);
    this.staminaBar.setDepth(100);
    
    // Stamina bar background
    const staminaBg = this.add.rectangle(20, 50, 140, 8, 0x333333);
    staminaBg.setOrigin(0, 0);
    staminaBg.setScrollFactor(0);
    staminaBg.setDepth(99);
    
    // Shadow bar (below stamina)
    this.shadowBar = this.add.rectangle(20, 62, 140, 8, 0x8b00ff);
    this.shadowBar.setOrigin(0, 0);
    this.shadowBar.setScrollFactor(0);
    this.shadowBar.setDepth(100);
    
    // Shadow bar background
    const shadowBg = this.add.rectangle(20, 62, 140, 8, 0x333333);
    shadowBg.setOrigin(0, 0);
    shadowBg.setScrollFactor(0);
    shadowBg.setDepth(99);
    
    // Location text (top-right)
    this.locationText = this.add.text(this.cameras.main.width - 20, 20, 'Turnip Fields', {
      fontSize: '14px',
      fontFamily: 'Courier New',
      color: '#e8dcc8',
      backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
      align: 'right'
    });
    this.locationText.setOrigin(1, 0);
    this.locationText.setScrollFactor(0);
    this.locationText.setDepth(100);
    
    // Quest text (below location)
    this.questText = this.add.text(this.cameras.main.width - 20, 40, '', {
      fontSize: '13px',
      fontFamily: 'Courier New',
      color: '#e8dcc8',
      align: 'right',
      backgroundColor: '#000000aa',
      padding: { x: 8, y: 4 }
    });
    this.questText.setOrigin(1, 0);
    this.questText.setScrollFactor(0);
    this.questText.setDepth(100);
    
    // Update loop
    this.time.addEvent({
      delay: 100,
      callback: () => {
        // Re-fetch everything each tick; GameScene may have restarted
        const gs = this.scene.get('GameScene');
        if (!gs || !gs.scene.isActive() || !this.scene.isActive()) return;
        const p = gs.children.getByName('player') as Phaser.Physics.Arcade.Sprite;
        if (!p || !p.active) return;
        const player = p;
        
        const playerAny = player as any;
        
        // Update hearts (skip destroyed ones from previous scene instance)
        const currentHealth = playerAny.health;
        const maxHealth = playerAny.maxHealth;

        this.hearts = this.hearts.filter(h => h && h.scene);
        this.hearts.forEach((heart, i) => {
          const heartHealth = (i + 1) * 20;
          if (currentHealth >= heartHealth) {
            heart.setTexture('heart_full');
            heart.setAlpha(1);
          } else if (currentHealth >= heartHealth - 10) {
            heart.setTexture('heart_full');
            heart.setAlpha(0.5);
          } else {
            heart.setTexture('heart_empty');
            heart.setAlpha(1);
          }
        });
        
        // Update bars
        this.staminaBar.width = (playerAny.stamina / playerAny.maxStamina) * 140;
        this.shadowBar.width = (playerAny.shadow / playerAny.maxShadow) * 140;
        
        // Update quest display
        const activeQuests = QuestSystem.getInstance().getActiveQuests();
        if (activeQuests.length > 0) {
          const quest = activeQuests[0];
          let questText = quest.title + '\n';
          quest.objectives.forEach(obj => {
            const status = obj.completed ? '✓' : obj.current + '/' + obj.target;
            questText += obj.description + ' (' + status + ')\n';
          });
          this.questText.setText(questText.trim());
        } else {
          this.questText.setText('');
        }

        // Update location text from region manager
        const regionMgr = (gs as any).regionManager;
        if (regionMgr && regionMgr.getCurrent()) {
          this.locationText.setText(regionMgr.getCurrent().name);
        }
      },
      loop: true
    });
  }
  
  private createHeartTexture(key: string, color: string): void {
    const tex = this.textures.createCanvas(key, 24, 24);
    if (!tex) return;
    const ctx = tex.getContext();
    
    // Pixel art heart shape
    ctx.fillStyle = color;
    
    // Top bumps
    ctx.fillRect(4, 4, 6, 6);
    ctx.fillRect(14, 4, 6, 6);
    
    // Middle
    ctx.fillRect(2, 8, 20, 8);
    
    // Bottom point
    ctx.fillRect(4, 14, 16, 4);
    ctx.fillRect(6, 18, 12, 2);
    ctx.fillRect(8, 20, 8, 2);
    
    // Highlight
    if (color === '#e63946') {
      ctx.fillStyle = '#ff6b7a';
      ctx.fillRect(6, 6, 2, 2);
    }
    
    tex.refresh();
  }
}
