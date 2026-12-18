import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys: { [key: string]: Phaser.Input.Keyboard.Key };
  private shiftKey: Phaser.Input.Keyboard.Key;

  public health: number = 100;
  public maxHealth: number = 100;
  public stamina: number = 100;
  public maxStamina: number = 100;
  public shadow: number = 50;
  public maxShadow: number = 50;
  public ember: number = 0;
  public maxEmber: number = 0;

  public isSprinting: boolean = false;
  public isAttacking: boolean = false;
  public isDodging: boolean = false;
  public invulnerable: boolean = false;

  // Facing direction used for attacks and dodge (default: facing down)
  public facing: Phaser.Math.Vector2 = new Phaser.Math.Vector2(0, 1);

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setSize(18, 14);
    this.setOffset(7, 17);

    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.wasdKeys = {
      W: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
    this.shiftKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

    this.play('player_idle');
  }

  update(time: number, delta: number): void {
    if (this.isDodging) return;
    this.handleMovement();
    this.handleStamina();
  }

  private handleMovement(): void {
    const speed = this.isSprinting
      ? GameConfig.PLAYER_SPEED * GameConfig.SPRINT_MULTIPLIER
      : GameConfig.PLAYER_SPEED;

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.wasdKeys.A.isDown) vx = -1;
    else if (this.cursors.right.isDown || this.wasdKeys.D.isDown) vx = 1;

    if (this.cursors.up.isDown || this.wasdKeys.W.isDown) vy = -1;
    else if (this.cursors.down.isDown || this.wasdKeys.S.isDown) vy = 1;

    // Normalize diagonal movement
    if (vx !== 0 && vy !== 0) {
      const magnitude = Math.sqrt(vx * vx + vy * vy);
      vx /= magnitude;
      vy /= magnitude;
    }

    // Store facing direction for attacks and dodge
    if (vx !== 0 || vy !== 0) {
      this.facing.set(vx, vy);
    }

    this.setVelocity(vx * speed, vy * speed);

    this.isSprinting = this.shiftKey.isDown && this.stamina > 0 && (vx !== 0 || vy !== 0);

    // Animation
    if (vx !== 0 || vy !== 0) {
      if (!this.isAttacking) {
        this.play(this.isSprinting ? 'player_run' : 'player_walk', true);
      }
      if (vx < 0) this.setFlipX(true);
      else if (vx > 0) this.setFlipX(false);
    } else if (!this.isAttacking) {
      this.play('player_idle', true);
    }
  }

  private handleStamina(): void {
    if (this.isSprinting) {
      this.stamina = Math.max(0, this.stamina - 0.5);
    } else if (this.stamina < this.maxStamina) {
      this.stamina = Math.min(this.maxStamina, this.stamina + 0.3);
    }
  }

  public takeDamage(amount: number): void {
    if (this.invulnerable || this.health <= 0) return;

    this.health = Math.max(0, this.health - amount);
    this.invulnerable = true;

    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        this.invulnerable = false;
        this.alpha = 1;
      }
    });

    if (this.health <= 0) {
      this.scene.events.emit('player-death');
    }
  }

  public heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  public dodge(): void {
    if (this.isDodging || this.stamina < 20 || this.health <= 0) return;

    this.isDodging = true;
    this.invulnerable = true;
    this.stamina -= 20;

    // Use velocity burst so dodge respects physics collisions (walls, buildings)
    const dodgeSpeed = 400;
    this.setVelocity(this.facing.x * dodgeSpeed, this.facing.y * dodgeSpeed);

    this.play('player_dodge', true);

    this.scene.time.delayedCall(200, () => {
      this.setVelocity(0, 0);
      this.scene.time.delayedCall(100, () => {
        this.isDodging = false;
        this.invulnerable = false;
        if (this.active) this.play('player_idle', true);
      });
    });
  }
}
