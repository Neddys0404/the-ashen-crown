import Phaser from 'phaser';
import { SaveSystem } from '../systems/persistence/SaveSystem';

export class MainMenuScene extends Phaser.Scene {
  private saveSystem: SaveSystem;
  
  constructor() {
    super({ key: 'MainMenuScene' });
    this.saveSystem = SaveSystem.getInstance();
  }
  
  create(): void {
    // Create background: dark sky gradient bands + distant landscape silhouette
    const graphics = this.add.graphics();
    graphics.fillStyle(0x1a1410);
    graphics.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);

    // Sky bands (subtle dusk gradient)
    const bands = [0x241a12, 0x2a1e14, 0x33241a, 0x3d2c1e];
    bands.forEach((col, i) => {
      graphics.fillStyle(col);
      graphics.fillRect(0, 80 + i * 60, this.cameras.main.width, 60);
    });

    // Stars
    graphics.fillStyle(0x8a7a5a);
    for (let i = 0; i < 40; i++) {
      const sx = Phaser.Math.Between(0, this.cameras.main.width);
      const sy = Phaser.Math.Between(0, 200);
      graphics.fillRect(sx, sy, 2, 2);
    }

    // Distant mountains
    graphics.fillStyle(0x241c14);
    graphics.beginPath();
    graphics.moveTo(0, 480);
    for (let x = 0; x <= this.cameras.main.width; x += 80) {
      graphics.lineTo(x + 40, 400 + Math.sin(x * 0.01) * 40);
      graphics.lineTo(x + 80, 480);
    }
    graphics.lineTo(this.cameras.main.width, this.cameras.main.height);
    graphics.lineTo(0, this.cameras.main.height);
    graphics.closePath();
    graphics.fillPath();

    // Sunspire Palace silhouette (right side)
    graphics.fillStyle(0x1a140e);
    const px = this.cameras.main.width - 220;
    graphics.fillRect(px, 340, 40, 140);       // tower 1
    graphics.fillRect(px + 60, 300, 50, 180);  // main tower
    graphics.fillRect(px + 130, 360, 36, 120); // tower 2
    // Spires
    graphics.fillTriangle(px, 340, px + 20, 300, px + 40, 340);
    graphics.fillTriangle(px + 60, 300, px + 85, 250, px + 110, 300);
    graphics.fillTriangle(px + 130, 360, px + 148, 325, px + 166, 360);

    // Lit windows on palace
    graphics.fillStyle(0xc9822a);
    graphics.fillRect(px + 78, 330, 6, 8);
    graphics.fillRect(px + 92, 350, 6, 8);
    graphics.fillRect(px + 12, 380, 5, 7);
    graphics.fillRect(px + 142, 390, 5, 7);

    // Ground
    graphics.fillStyle(0x14100a);
    graphics.fillRect(0, 480, this.cameras.main.width, this.cameras.main.height - 480);

    // Twinkling stars (animated)
    for (let i = 0; i < 12; i++) {
      const star = this.add.rectangle(
        Phaser.Math.Between(0, this.cameras.main.width),
        Phaser.Math.Between(0, 180), 2, 2, 0xc9b88a
      );
      this.tweens.add({
        targets: star,
        alpha: 0.1,
        duration: Phaser.Math.Between(800, 2000),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 1500)
      });
    }

    // Drifting embers
    for (let i = 0; i < 8; i++) {
      const ember = this.add.rectangle(
        Phaser.Math.Between(0, this.cameras.main.width),
        Phaser.Math.Between(400, 680), 3, 3, 0xe8722a
      ).setAlpha(0.7);
      this.tweens.add({
        targets: ember,
        y: ember.y - Phaser.Math.Between(60, 140),
        x: ember.x + Phaser.Math.Between(-40, 40),
        alpha: 0,
        duration: Phaser.Math.Between(3000, 6000),
        repeat: -1,
        delay: Phaser.Math.Between(0, 3000)
      });
    }

    // Title
    const title = this.add.text(this.cameras.main.width / 2, 150, 'THE ASHEN CROWN', {
      fontSize: '48px',
      fontFamily: 'Courier New',
      color: '#8b7355',
      fontStyle: 'bold'
    });
    title.setOrigin(0.5);
    
    const subtitle = this.add.text(this.cameras.main.width / 2, 220, 'A Tale of Shadows and Ember', {
      fontSize: '20px',
      fontFamily: 'Courier New',
      color: '#6b5335'
    });
    subtitle.setOrigin(0.5);
    
    // Menu buttons
    const menuItems = [
      { text: 'New Game', action: () => this.startNewGame() },
      { text: 'Continue', action: () => this.continueGame() },
      { text: 'Load Game', action: () => this.loadGame() },
      { text: 'Settings', action: () => this.showSettings() },
      { text: 'Controls', action: () => this.showControls() },
      { text: 'Credits', action: () => this.showCredits() }
    ];
    
    menuItems.forEach((item, index) => {
      const button = this.add.text(this.cameras.main.width / 2, 320 + index * 60, item.text, {
        fontSize: '24px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#3d2f1f',
        padding: { x: 20, y: 10 }
      });
      button.setOrigin(0.5);
      button.setInteractive();
      
      button.on('pointerover', () => {
        button.setColor('#8b7355');
      });
      
      button.on('pointerout', () => {
        button.setColor('#e8dcc8');
      });
      
      button.on('pointerdown', item.action);
    });
  }
  
  private startNewGame(): void {
    this.scene.start('GameScene');
  }
  
  private continueGame(): void {
    // Try to load the most recent save (slot 1)
    const saveData = this.saveSystem.loadGame(1);
    if (saveData) {
      this.scene.start('GameScene');
    } else {
      this.showMessage('No save file found. Starting new game...');
      setTimeout(() => this.startNewGame(), 1500);
    }
  }
  
  private loadGame(): void {
    // Show load game menu with save slots
    const loadMenu = this.add.container(0, 0);
    loadMenu.setDepth(100);
    
    // Background overlay
    const overlay = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2,
      600,
      400,
      0x000000,
      0.9
    );
    loadMenu.add(overlay);
    
    // Title
    const title = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 150,
      'LOAD GAME',
      {
        fontSize: '32px',
        fontFamily: 'Courier New',
        color: '#8b7355',
        fontStyle: 'bold'
      }
    );
    title.setOrigin(0.5);
    loadMenu.add(title);
    
    // Save slots
    for (let i = 1; i <= 3; i++) {
      const saveInfo = this.saveSystem.getSaveInfo(i);
      const slotText = saveInfo 
        ? `Slot ${i}: Chapter ${saveInfo.chapter} - ${new Date(saveInfo.timestamp).toLocaleDateString()}`
        : `Slot ${i}: Empty`;
      
      const slotButton = this.add.text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2 - 50 + (i - 1) * 60,
        slotText,
        {
          fontSize: '18px',
          fontFamily: 'Courier New',
          color: saveInfo ? '#e8dcc8' : '#666666',
          backgroundColor: '#3d2f1f',
          padding: { x: 15, y: 8 }
        }
      );
      slotButton.setOrigin(0.5);
      
      if (saveInfo) {
        slotButton.setInteractive();
        slotButton.on('pointerdown', () => {
          this.saveSystem.loadGame(i);
          loadMenu.destroy();
          this.scene.start('GameScene');
        });
        
        slotButton.on('pointerover', () => {
          slotButton.setColor('#8b7355');
        });
        
        slotButton.on('pointerout', () => {
          slotButton.setColor('#e8dcc8');
        });
      }
      
      loadMenu.add(slotButton);
    }
    
    // Close button
    const closeButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 150,
      'Close',
      {
        fontSize: '20px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#3d2f1f',
        padding: { x: 15, y: 8 }
      }
    );
    closeButton.setOrigin(0.5);
    closeButton.setInteractive();
    closeButton.on('pointerdown', () => {
      loadMenu.destroy();
    });
    loadMenu.add(closeButton);
  }
  
  private showSettings(): void {
    const settingsMenu = this.add.container(0, 0);
    settingsMenu.setDepth(100);
    
    // Background overlay
    const overlay = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2,
      600,
      500,
      0x000000,
      0.9
    );
    settingsMenu.add(overlay);
    
    // Title
    const title = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 200,
      'SETTINGS',
      {
        fontSize: '32px',
        fontFamily: 'Courier New',
        color: '#8b7355',
        fontStyle: 'bold'
      }
    );
    title.setOrigin(0.5);
    settingsMenu.add(title);
    
    // Settings options
    const settings = [
      { label: 'Master Volume', value: '100%' },
      { label: 'Music Volume', value: '80%' },
      { label: 'Sound Effects', value: '90%' },
      { label: 'Screen Shake', value: 'On' },
      { label: 'Particles', value: 'High' },
      { label: 'Fullscreen', value: 'Off' }
    ];
    
    settings.forEach((setting, index) => {
      const settingText = this.add.text(
        this.cameras.main.width / 2 - 150,
        this.cameras.main.height / 2 - 100 + index * 50,
        `${setting.label}: ${setting.value}`,
        {
          fontSize: '18px',
          fontFamily: 'Courier New',
          color: '#e8dcc8'
        }
      );
      settingsMenu.add(settingText);
    });
    
    // Note
    const note = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 180,
      'Settings will be fully configurable in a future update',
      {
        fontSize: '14px',
        fontFamily: 'Courier New',
        color: '#8b7355',
        align: 'center'
      }
    );
    note.setOrigin(0.5);
    settingsMenu.add(note);
    
    // Close button
    const closeButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 220,
      'Close',
      {
        fontSize: '20px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#3d2f1f',
        padding: { x: 15, y: 8 }
      }
    );
    closeButton.setOrigin(0.5);
    closeButton.setInteractive();
    closeButton.on('pointerdown', () => {
      settingsMenu.destroy();
    });
    settingsMenu.add(closeButton);
  }
  
  private showControls(): void {
    const controlsMenu = this.add.container(0, 0);
    controlsMenu.setDepth(100);
    
    // Background overlay
    const overlay = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2,
      700,
      600,
      0x000000,
      0.9
    );
    controlsMenu.add(overlay);
    
    // Title
    const title = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 250,
      'CONTROLS',
      {
        fontSize: '32px',
        fontFamily: 'Courier New',
        color: '#8b7355',
        fontStyle: 'bold'
      }
    );
    title.setOrigin(0.5);
    controlsMenu.add(title);
    
    // Control listings
    const controls = [
      'MOVEMENT',
      'WASD / Arrow Keys - Move',
      'Shift - Sprint',
      '',
      'COMBAT',
      'J / Left Mouse - Attack',
      'Space - Dodge/Roll',
      '',
      'INTERACTION',
      'E - Interact/Talk',
      'F - Use Consumable',
      '',
      'MENUS',
      'I - Inventory',
      'M - Map',
      'Tab - Quest Journal',
      'Esc - Pause'
    ];
    
    controls.forEach((control, index) => {
      const isHeader = control === control.toUpperCase() && control !== '';
      const controlText = this.add.text(
        this.cameras.main.width / 2 - 200,
        this.cameras.main.height / 2 - 180 + index * 25,
        control,
        {
          fontSize: isHeader ? '18px' : '16px',
          fontFamily: 'Courier New',
          color: isHeader ? '#8b7355' : '#e8dcc8',
          fontStyle: isHeader ? 'bold' : 'normal'
        }
      );
      controlsMenu.add(controlText);
    });
    
    // Close button
    const closeButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 250,
      'Close',
      {
        fontSize: '20px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#3d2f1f',
        padding: { x: 15, y: 8 }
      }
    );
    closeButton.setOrigin(0.5);
    closeButton.setInteractive();
    closeButton.on('pointerdown', () => {
      controlsMenu.destroy();
    });
    controlsMenu.add(closeButton);
  }
  
  private showCredits(): void {
    const creditsMenu = this.add.container(0, 0);
    creditsMenu.setDepth(100);
    
    // Background overlay
    const overlay = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2,
      600,
      500,
      0x000000,
      0.9
    );
    creditsMenu.add(overlay);
    
    // Title
    const title = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 200,
      'CREDITS',
      {
        fontSize: '32px',
        fontFamily: 'Courier New',
        color: '#8b7355',
        fontStyle: 'bold'
      }
    );
    title.setOrigin(0.5);
    creditsMenu.add(title);
    
    // Credits content
    const credits = [
      'THE ASHEN CROWN',
      '',
      'A Browser-Based 2D Action RPG',
      '',
      'Built With:',
      '• Phaser 3 - Game Engine',
      '• TypeScript - Programming Language',
      '• Vite - Build Tool',
      '',
      'Version 1.0.0-alpha',
      '',
      'From the ashes, something better rises.'
    ];
    
    credits.forEach((line, index) => {
      const isTitle = line === 'THE ASHEN CROWN';
      const isHeader = line === 'Built With:';
      const creditText = this.add.text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2 - 120 + index * 30,
        line,
        {
          fontSize: isTitle ? '24px' : '16px',
          fontFamily: 'Courier New',
          color: isTitle ? '#8b7355' : (isHeader ? '#6b5335' : '#e8dcc8'),
          fontStyle: isTitle ? 'bold' : (isHeader ? 'bold' : 'normal')
        }
      );
      creditText.setOrigin(0.5);
      creditsMenu.add(creditText);
    });
    
    // Close button
    const closeButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 220,
      'Close',
      {
        fontSize: '20px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#3d2f1f',
        padding: { x: 15, y: 8 }
      }
    );
    closeButton.setOrigin(0.5);
    closeButton.setInteractive();
    closeButton.on('pointerdown', () => {
      creditsMenu.destroy();
    });
    creditsMenu.add(closeButton);
  }
  
  private showMessage(message: string): void {
    const messageText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height - 100,
      message,
      {
        fontSize: '18px',
        fontFamily: 'Courier New',
        color: '#e8dcc8',
        backgroundColor: '#000000cc',
        padding: { x: 15, y: 8 }
      }
    );
    messageText.setOrigin(0.5);
    messageText.setDepth(200);
    
    this.tweens.add({
      targets: messageText,
      alpha: 0,
      duration: 2000,
      onComplete: () => {
        messageText.destroy();
      }
    });
  }
}
