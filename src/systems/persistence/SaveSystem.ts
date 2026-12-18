import { QuestSystem } from '../quests/QuestSystem';
import { InventorySystem } from '../inventory/InventorySystem';

export interface SaveData {
  version: string;
  timestamp: number;
  playtime: number;
  chapter: number;
  currentMap: string;
  playerPosition: { x: number; y: number };
  playerStats: {
    health: number;
    maxHealth: number;
    stamina: number;
    maxStamina: number;
    shadow: number;
    maxShadow: number;
    ember: number;
    maxEmber: number;
  };
  quests: any;
  inventory: any;
  unlockedAbilities: string[];
  defeatedBosses: string[];
  openedChests: string[];
  completedPuzzles: string[];
  npcProgress: { [key: string]: any };
  worldChanges: { [key: string]: any };
  settings: any;
}

export class SaveSystem {
  private static instance: SaveSystem;
  private saveSlots: number = 3;
  private saveKeyPrefix: string = 'ashen-crown-save-slot-';
  
  private constructor() {}
  
  public static getInstance(): SaveSystem {
    if (!SaveSystem.instance) {
      SaveSystem.instance = new SaveSystem();
    }
    return SaveSystem.instance;
  }
  
  public saveGame(slot: number, data: Partial<SaveData>): boolean {
    if (slot < 1 || slot > this.saveSlots) return false;
    
    const saveData: SaveData = {
      version: '1.0.0',
      timestamp: Date.now(),
      playtime: data.playtime || 0,
      chapter: data.chapter || 1,
      currentMap: data.currentMap || 'turnip_fields',
      playerPosition: data.playerPosition || { x: 0, y: 0 },
      playerStats: data.playerStats || {
        health: 100,
        maxHealth: 100,
        stamina: 100,
        maxStamina: 100,
        shadow: 50,
        maxShadow: 50,
        ember: 0,
        maxEmber: 0
      },
      quests: QuestSystem.getInstance().save(),
      inventory: InventorySystem.getInstance().save(),
      unlockedAbilities: data.unlockedAbilities || [],
      defeatedBosses: data.defeatedBosses || [],
      openedChests: data.openedChests || [],
      completedPuzzles: data.completedPuzzles || [],
      npcProgress: data.npcProgress || {},
      worldChanges: data.worldChanges || {},
      settings: data.settings || {}
    };
    
    try {
      localStorage.setItem(this.saveKeyPrefix + slot, JSON.stringify(saveData));
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }
  
  public loadGame(slot: number): SaveData | null {
    if (slot < 1 || slot > this.saveSlots) return null;
    
    try {
      const data = localStorage.getItem(this.saveKeyPrefix + slot);
      if (!data) return null;
      
      const saveData: SaveData = JSON.parse(data);
      
      // Load quest and inventory data
      QuestSystem.getInstance().load(saveData.quests);
      InventorySystem.getInstance().load(saveData.inventory);
      
      return saveData;
    } catch (error) {
      console.error('Failed to load game:', error);
      return null;
    }
  }
  
  public deleteSave(slot: number): boolean {
    if (slot < 1 || slot > this.saveSlots) return false;
    
    try {
      localStorage.removeItem(this.saveKeyPrefix + slot);
      return true;
    } catch (error) {
      console.error('Failed to delete save:', error);
      return false;
    }
  }
  
  public getSaveInfo(slot: number): SaveData | null {
    if (slot < 1 || slot > this.saveSlots) return null;
    
    try {
      const data = localStorage.getItem(this.saveKeyPrefix + slot);
      if (!data) return null;
      
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }
  
  public exportSave(slot: number): string | null {
    const data = localStorage.getItem(this.saveKeyPrefix + slot);
    return data;
  }
  
  public importSave(slot: number, data: string): boolean {
    if (slot < 1 || slot > this.saveSlots) return false;
    
    try {
      // Validate data
      JSON.parse(data);
      localStorage.setItem(this.saveKeyPrefix + slot, data);
      return true;
    } catch (error) {
      console.error('Failed to import save:', error);
      return false;
    }
  }
  
  public getSaveSlots(): number {
    return this.saveSlots;
  }
}
