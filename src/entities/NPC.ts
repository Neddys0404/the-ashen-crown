import Phaser from 'phaser';

export interface NPCDialogue {
  id: string;
  text: string;
  choices?: DialogueChoice[];
  nextDialogueId?: string;
  questId?: string;
  questAction?: 'start' | 'complete' | 'update';
}

export interface DialogueChoice {
  text: string;
  nextDialogueId?: string;
  condition?: () => boolean;
  action?: () => void;
}

export interface NPCConfig {
  id: string;
  name: string;
  dialogues: { [key: string]: NPCDialogue };
  defaultDialogueId: string;
  portrait?: string;
  interactive: boolean;
}

export class NPC extends Phaser.Physics.Arcade.Sprite {
  private config: NPCConfig;
  private currentDialogueId: string;
  public isPlayerNear: boolean = false;
  private interactionPrompt: Phaser.GameObjects.Text | null = null;
  private nameTag: Phaser.GameObjects.Text | null = null;
  private proximityTimer: Phaser.Time.TimerEvent | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, config: NPCConfig) {
    super(scene, x, y, texture);
    this.config = config;
    this.currentDialogueId = config.defaultDialogueId;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setImmovable(true);
    this.play('npc_idle');

    this.setupInteraction();
  }

  private setupInteraction(): void {
    // Name tag above the NPC
    this.nameTag = this.scene.add.text(this.x, this.y - 40, this.config.name, {
      fontSize: '11px',
      fontFamily: 'Courier New',
      color: '#e8dcc8',
      backgroundColor: '#00000099',
      padding: { x: 4, y: 2 }
    });
    this.nameTag.setOrigin(0.5);
    this.nameTag.setDepth(99);

    // Interaction prompt (only shown when player is close)
    this.interactionPrompt = this.scene.add.text(this.x, this.y - 26, '[E] Talk', {
      fontSize: '11px',
      fontFamily: 'Courier New',
      color: '#ffffff',
      backgroundColor: '#000000cc',
      padding: { x: 4, y: 2 }
    });
    this.interactionPrompt.setOrigin(0.5);
    this.interactionPrompt.setVisible(false);
    this.interactionPrompt.setDepth(100);
  }

  /**
   * Called by GameScene each frame with the current player reference.
   * This is the single source of truth for proximity.
   */
  updateProximity(player: Phaser.Physics.Arcade.Sprite | null): void {
    if (!player || !player.active || !this.config.interactive) {
      this.isPlayerNear = false;
      if (this.interactionPrompt) this.interactionPrompt.setVisible(false);
      return;
    }

    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    this.isPlayerNear = distance < 60;

    if (this.interactionPrompt) {
      this.interactionPrompt.setVisible(this.isPlayerNear);
      this.interactionPrompt.setPosition(this.x, this.y - 26);
    }
  }

  public getDialogue(): NPCDialogue | null {
    return this.config.dialogues[this.currentDialogueId] || null;
  }

  public setDialogue(id: string): void {
    if (this.config.dialogues[id]) {
      this.currentDialogueId = id;
    }
  }

  public getConfig(): NPCConfig {
    return this.config;
  }

  public getName(): string {
    return this.config.name;
  }

  public getId(): string {
    return this.config.id;
  }

  destroy(fromScene?: boolean): void {
    if (this.nameTag) this.nameTag.destroy();
    if (this.interactionPrompt) this.interactionPrompt.destroy();
    super.destroy(fromScene);
  }
}
