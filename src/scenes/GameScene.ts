import Phaser from 'phaser';
import { Adventure } from '../game/adventure';
import { Paint } from '../game/paint';
import { Interface } from '../game/ui';
export class GameScene extends Phaser.Scene {
  play = new Adventure();
  ui!: Interface;
  renderer2d!: Paint;
  frame!: Phaser.Textures.CanvasTexture;
  constructor() {
    super('GameScene');
  }
  preload() {
    this.load.image('clouds', '/assets/clouds.png');
    for (const [dir, key, count] of [
      ['buildings', 'b', 12],
      ['flora', 't', 20],
      ['landmarks', 'l', 16],
      ['props', 'p', 30],
      ['cast', 'c', 30],
      ['hero', 'h', 16],
      ['stride', 'vdiag', 16],
      ['diagonal', 'attack', 20],
      ['dagger', 'k', 9],
      ['strike', 'u', 12],
      ['motion', 'd', 15],
      ['hammer', 'f', 9],
      ['opened', 'o', 1],
      ['villagers', 'v', 16],
      ['watch', 'w', 16],
      ['beasts', 'z', 16],
      ['spirits', 's', 16],
      ['sentinels', 'n', 16],
      ['travellers', 'a', 16],
      ['tilesets', 'tile', 10],
    ] as const) {
      for (let i = 0; i < count; i++)
        this.load.image(key + i, '/assets/' + dir + '/' + (dir === 'tilesets' ? '' : key) + i + '.png');
    }
  }
  create() {
    this.frame = this.textures.createCanvas('viewport', 640, 360)!;
    this.add.image(0, 0, 'viewport').setOrigin(0);
    this.renderer2d = new Paint(this.play, (k) => this.textures.get(k).getSourceImage() as HTMLImageElement);
    this.ui = new Interface(this.play, this.renderer2d);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.play.panel || this.ui.keys.has('l') || this.play.attack || this.play.roll) return;
      const s = this.play.s,
        r = this.renderer2d;
      this.play.facing = Math.atan2(p.y + r.top - (s.y + 0.5) * 24, p.x + r.left - (s.x + 0.5) * 24);
      this.play.swing();
    });
  }
  update(_time: number, ms: number) {
    if (!this.ui) return;
    const game = this.play;
    if (game.panel === 'title') return;
    let dt = Math.min(ms / 1000, 0.1);
    while (dt > 0.00001) {
      game.update(Math.min(dt, 1 / 60), this.ui.keys);
      dt -= 1 / 60;
    }
    this.renderer2d.draw(this.frame.context);
    this.ui.update();
  }
}
