import Phaser from 'phaser';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/pixelify-sans/latin-500.css';
import './style.css';
import { GameScene } from './scenes/GameScene';
new Phaser.Game({
  type: Phaser.CANVAS,
  width: 640,
  height: 360,
  parent: 'game-container',
  backgroundColor: '#10101c',
  pixelArt: true,
  roundPixels: true,
  scene: [GameScene],
  audio: { noAudio: true },
});
