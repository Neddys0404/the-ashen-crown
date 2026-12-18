import Phaser from 'phaser';

export enum CompanionState {
  FOLLOW = 'follow',
  HOLD = 'hold',
  ASSIST = 'assist',
  PROTECT = 'protect',
  INTERACT = 'interact'
}

export interface Companion {
  id: string;
  name: string;
  sprite: Phaser.Physics.Arcade.Sprite;
  state: CompanionState;
  isActive: boolean;
  health: number;
  maxHealth: number;
  ember: number;
  maxEmber: number;
}

export class CompanionSystem {
  private static instance: CompanionSystem;
  private companion: Companion | null = null;
  private player: Phaser.Physics.Arcade.Sprite | null = null;
  private scene: Phaser.Scene | null = null;
  
  private constructor() {}
  
  public static getInstance(): CompanionSystem {
    if (!CompanionSystem.instance) {
      CompanionSystem.instance = new CompanionSystem();
    }
    return CompanionSystem.instance;
  }
  
  public setScene(scene: Phaser.Scene): void {
    this.scene = scene;
  }
  
  public setPlayer(player: Phaser.Physics.Arcade.Sprite): void {
    this.player = player;
  }
  
  public initializeCompanion(sprite: Phaser.Physics.Arcade.Sprite): void {
    if (!this.scene || !this.player) return;
    
    this.companion = {
      id: 'lyssara',
      name: 'Lyssara',
      sprite: sprite,
      state: CompanionState.FOLLOW,
      isActive: true,
      health: 150,
      maxHealth: 150,
      ember: 100,
      maxEmber: 100
    };
    
    this.setupCompanionMovement();
  }
  
  private setupCompanionMovement(): void {
    if (!this.companion || !this.player || !this.scene) return;
    
    // Update companion position to follow player
    this.scene.time.addEvent({
      delay: 100,
      callback: () => {
        if (!this.companion || !this.player || !this.scene) return;
        if (this.companion.state !== CompanionState.FOLLOW) return;
        
        const distance = Phaser.Math.Distance.Between(
          this.companion.sprite.x, this.companion.sprite.y,
          this.player.x, this.player.y
        );
        
        // If too far, move toward player
        if (distance > 100) {
          this.scene.physics.moveToObject(
            this.companion.sprite,
            this.player,
            120
          );
        } else {
          this.companion.sprite.setVelocity(0, 0);
        }
      },
      loop: true
    });
  }
  
  public setCompanionState(state: CompanionState): void {
    if (!this.companion) return;
    
    this.companion.state = state;
    
    if (state === CompanionState.HOLD) {
      this.companion.sprite.setVelocity(0, 0);
    }
  }
  
  public companionAttack(target: Phaser.Physics.Arcade.Sprite): void {
    if (!this.companion || !this.scene) return;
    
    // Companion attacks target
    // This would involve creating projectiles or melee attacks
    console.log('Companion attacking', target);
  }
  
  public getCompanion(): Companion | null {
    return this.companion;
  }
  
  public isCompanionActive(): boolean {
    return this.companion !== null && this.companion.isActive;
  }
  
  public save(): any {
    if (!this.companion) return null;
    
    return {
      id: this.companion.id,
      state: this.companion.state,
      health: this.companion.health,
      ember: this.companion.ember
    };
  }
  
  public load(data: any): void {
    // Would restore companion state
  }
}
