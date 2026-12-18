import Phaser from 'phaser';

export interface Building {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  interiorMapId: string;
  entranceX: number;
  entranceY: number;
  interiorX: number;
  interiorY: number;
  roof: Phaser.GameObjects.Image | null;
  exterior: Phaser.GameObjects.Image | null;
  interior: Phaser.GameObjects.Container | null;
  isPlayerInside: boolean;
}

export class BuildingSystem {
  private static instance: BuildingSystem;
  private buildings: Map<string, Building> = new Map();
  private currentScene: Phaser.Scene;
  private currentBuilding: Building | null = null;
  
  private constructor(scene: Phaser.Scene) {
    this.currentScene = scene;
  }
  
  public static getInstance(scene?: Phaser.Scene): BuildingSystem {
    if (!BuildingSystem.instance && scene) {
      BuildingSystem.instance = new BuildingSystem(scene);
    }
    return BuildingSystem.instance;
  }
  
  public addBuilding(building: Building): void {
    this.buildings.set(building.id, building);
  }
  
  public checkBuildingInteraction(player: Phaser.Physics.Arcade.Sprite): void {
    // Check each building for player proximity
    this.buildings.forEach((building) => {
      const distance = Phaser.Math.Distance.Between(
        player.x, player.y,
        building.entranceX, building.entranceY
      );
      
      if (distance < 40 && !building.isPlayerInside) {
        // Show interaction prompt
        this.showEntrancePrompt(building);
      }
    });
  }
  
  private showEntrancePrompt(building: Building): void {
    // Create or update interaction prompt
    if (!building.roof) return;
    
    const prompt = this.currentScene.add.text(
      building.entranceX,
      building.entranceY - 40,
      'Press E to enter',
      {
        fontSize: '12px',
        backgroundColor: '#000000aa',
        padding: { x: 8, y: 4 }
      }
    );
    prompt.setOrigin(0.5);
    prompt.setDepth(1000);
    
    // Remove prompt after 2 seconds
    this.currentScene.time.delayedCall(2000, () => {
      prompt.destroy();
    });
  }
  
  public enterBuilding(buildingId: string, player: Phaser.Physics.Arcade.Sprite): void {
    const building = this.buildings.get(buildingId);
    if (!building || building.isPlayerInside) return;
    
    building.isPlayerInside = true;
    this.currentBuilding = building;
    
    // Fade out roof
    if (building.roof) {
      this.currentScene.tweens.add({
        targets: building.roof,
        alpha: 0,
        duration: 250,
        onComplete: () => {
          building.roof?.setVisible(false);
        }
      });
    }
    
    // Show interior
    if (building.interior) {
      building.interior.setVisible(true);
    }
    
    // Move player to interior position
    this.currentScene.tweens.add({
      targets: player,
      x: building.interiorX,
      y: building.interiorY,
      duration: 200,
      onComplete: () => {
        this.currentScene.events.emit('building-entered', building);
      }
    });
  }
  
  public exitBuilding(player: Phaser.Physics.Arcade.Sprite): void {
    if (!this.currentBuilding) return;
    
    const building = this.currentBuilding;
    building.isPlayerInside = false;
    
    // Fade in roof
    if (building.roof) {
      building.roof.setVisible(true);
      this.currentScene.tweens.add({
        targets: building.roof,
        alpha: 1,
        duration: 250
      });
    }
    
    // Hide interior
    if (building.interior) {
      building.interior.setVisible(false);
    }
    
    // Move player to exterior position
    this.currentScene.tweens.add({
      targets: player,
      x: building.entranceX,
      y: building.entranceY + 40,
      duration: 200,
      onComplete: () => {
        this.currentBuilding = null;
        this.currentScene.events.emit('building-exited', building);
      }
    });
  }
  
  public getCurrentBuilding(): Building | null {
    return this.currentBuilding;
  }
  
  public getBuilding(buildingId: string): Building | null {
    return this.buildings.get(buildingId) || null;
  }
}
