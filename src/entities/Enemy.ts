import Phaser from 'phaser';

export enum EnemyState {
  IDLE = 'idle',
  PATROL = 'patrol',
  INVESTIGATE = 'investigate',
  ALERT = 'alert',
  PURSUE = 'pursue',
  ATTACK = 'attack',
  RECOVER = 'recover',
  RETREAT = 'retreat',
  STUNNED = 'stunned',
  DEFEATED = 'defeated'
}

export interface EnemyConfig {
  health: number;
  damage: number;
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldown: number;
  experienceValue: number;
}

export type EnemyType = 'enemy' | 'wolf' | 'bandit';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private player: Phaser.Physics.Arcade.Sprite | null = null;
  private aiState: EnemyState = EnemyState.IDLE;
  private enemyType: EnemyType = 'enemy';
  private patrolPoints: Phaser.Math.Vector2[] = [];
  private currentPatrolIndex: number = 0;
  private lastAttackTime: number = 0;
  private health: number;
  private maxHealth: number;
  private damage: number;
  private speed: number;
  private detectionRange: number;
  private attackRange: number;
  private attackCooldown: number;
  private homeX: number;
  private homeY: number;
  private patrolTimer: number = 0;
  private knockbackUntil: number = 0;
  private lastContactDamage: number = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, config: EnemyConfig) {
    super(scene, x, y, texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.homeX = x;
    this.homeY = y;
    this.health = config.health;
    this.maxHealth = config.health;
    this.damage = config.damage;
    this.speed = config.speed;
    this.detectionRange = config.detectionRange;
    this.attackRange = config.attackRange;
    this.attackCooldown = config.attackCooldown;

    this.setCollideWorldBounds(true);
    this.setSize(18, 14);
    this.setOffset(7, 17);

    this.play(this.anim('idle'));
  }

  setPlayer(player: Phaser.Physics.Arcade.Sprite): void {
    this.player = player;
  }

  public setType(type: EnemyType): void {
    this.enemyType = type;
    this.setTexture(type);
    this.play(type + '_idle');
  }

  private anim(name: string): string {
    return this.enemyType + '_' + name;
  }

  setPatrolPoints(points: Phaser.Math.Vector2[]): void {
    this.patrolPoints = points;
  }

  update(time: number, delta: number): void {
    if (this.aiState === EnemyState.DEFEATED) return;
    if (!this.player || !this.player.active) return;

    const distanceToPlayer = Phaser.Math.Distance.Between(
      this.x, this.y,
      this.player.x, this.player.y
    );

    // Decay knockback velocity so enemies don't slide forever
    if (time < this.knockbackUntil) {
      this.body!.velocity.scale(0.85);
      return; // Skip AI while being knocked back
    } else if (this.body!.velocity.length() > 0 && this.aiState !== EnemyState.PURSUE && this.aiState !== EnemyState.PATROL) {
      this.body!.velocity.set(0, 0);
    }

    // Contact damage: bumping into an enemy hurts the player
    if (distanceToPlayer < 26 && time - this.lastContactDamage > 800) {
      this.lastContactDamage = time;
      if (this.player && 'takeDamage' in this.player) {
        (this.player as any).takeDamage(5);
      }
    }

    switch (this.aiState) {
      case EnemyState.IDLE:
        this.idle(time);
        if (distanceToPlayer < this.detectionRange) {
          this.aiState = EnemyState.ALERT;
        }
        break;

      case EnemyState.PATROL:
        this.patrol(time, delta);
        if (distanceToPlayer < this.detectionRange) {
          this.aiState = EnemyState.ALERT;
        }
        break;

      case EnemyState.ALERT:
        this.handleAlert();
        break;

      case EnemyState.PURSUE:
        this.pursuePlayer();
        if (distanceToPlayer < this.attackRange) {
          this.aiState = EnemyState.ATTACK;
        }
        break;

      case EnemyState.ATTACK:
        this.attackPlayer(time);
        break;

      case EnemyState.RECOVER:
        this.setVelocity(0, 0);
        if (time - this.lastAttackTime > this.attackCooldown) {
          this.aiState = distanceToPlayer < this.attackRange * 1.5
            ? EnemyState.ATTACK
            : EnemyState.PURSUE;
        }
        break;

      case EnemyState.STUNNED:
        this.setVelocity(0, 0);
        break;
    }
  }

  private idle(time: number): void {
    this.setVelocity(0, 0);
    this.play(this.anim('idle'), true);
    // Occasionally wander near home position
    this.patrolTimer += 1;
    if (this.patrolTimer > 200) {
      this.patrolTimer = 0;
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 40;
      const target = new Phaser.Math.Vector2(
        Phaser.Math.Clamp(this.homeX + Math.cos(angle) * dist, 0, this.scene.physics.world.bounds.width),
        Phaser.Math.Clamp(this.homeY + Math.sin(angle) * dist, 0, this.scene.physics.world.bounds.height)
      );
      this.patrolPoints = [target];
      this.currentPatrolIndex = 0;
      this.aiState = EnemyState.PATROL;
    }
  }

  private patrol(time: number, delta: number): void {
    if (this.patrolPoints.length === 0) {
      this.aiState = EnemyState.IDLE;
      return;
    }

    const target = this.patrolPoints[this.currentPatrolIndex];
    const distance = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);

    if (distance < 10) {
      this.setVelocity(0, 0);
      this.patrolPoints = [];
      this.aiState = EnemyState.IDLE;
    } else {
      this.scene.physics.moveToObject(this, target, this.speed * 0.5);
      this.play(this.anim('walk'), true);
    }
  }

  private handleAlert(): void {
    this.setVelocity(0, 0);
    this.play(this.anim('alert'), true);

    this.scene.time.delayedCall(500, () => {
      if (this.aiState === EnemyState.ALERT) {
        this.aiState = EnemyState.PURSUE;
      }
    });
  }

  private pursuePlayer(): void {
    if (!this.player) return;

    this.scene.physics.moveToObject(this, this.player, this.speed);
    this.play(this.anim('walk'), true);
  }

  private attackPlayer(time: number): void {
    this.setVelocity(0, 0);
    this.play(this.anim('attack'), true);

    if (time - this.lastAttackTime > this.attackCooldown) {
      this.lastAttackTime = time;

      // Only deal damage if still in range
      if (this.player && 'takeDamage' in this.player) {
        const distance = Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
        if (distance < this.attackRange * 1.3) {
          (this.player as any).takeDamage(this.damage);
        }
      }

      this.aiState = EnemyState.RECOVER;
    }
  }

  public takeDamage(amount: number): void {
    if (this.aiState === EnemyState.DEFEATED) return;

    this.health -= amount;

    // Knockback away from player (decays over time, doesn't slide forever)
    if (this.player) {
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.x, this.y);
      this.scene.physics.velocityFromRotation(angle, 250, this.body!.velocity);
      this.knockbackUntil = this.scene.time.now + 200;
    }

    this.scene.tweens.add({
      targets: this,
      alpha: 0.5,
      duration: 100,
      yoyo: true
    });

    if (this.health <= 0) {
      this.defeat();
    } else {
      this.aiState = EnemyState.STUNNED;
      this.scene.time.delayedCall(300, () => {
        if (this.aiState === EnemyState.STUNNED) {
          this.aiState = EnemyState.PURSUE;
        }
      });
    }
  }

  private defeat(): void {
    this.aiState = EnemyState.DEFEATED;
    this.setVelocity(0, 0);
    this.play(this.anim('defeat'), true);

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 500,
      onComplete: () => {
        this.destroy();
      }
    });
  }
}
