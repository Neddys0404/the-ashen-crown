export interface Item {
  id: string;
  name: string;
  description: string;
  type: 'weapon' | 'armor' | 'consumable' | 'material' | 'quest' | 'relic' | 'key' | 'accessory' | 'headgear' | 'boots' | 'cloak';
  value: number;
  stackable: boolean;
  quantity: number;
  icon?: string;
  effects?: {
    health?: number;
    stamina?: number;
    shadow?: number;
    ember?: number;
    damage?: number;
    defense?: number;
  };
}

export interface Equipment {
  weapon?: Item;
  headgear?: Item;
  chestArmor?: Item;
  boots?: Item;
  cloak?: Item;
  accessory?: Item;
  relic?: Item;
}

export class InventorySystem {
  private static instance: InventorySystem;
  private items: Map<string, Item> = new Map();
  private equipment: Equipment = {};
  private maxSlots: number = 30;
  private onInventoryUpdate: (() => void) | null = null;
  
  private constructor() {}
  
  public static getInstance(): InventorySystem {
    if (!InventorySystem.instance) {
      InventorySystem.instance = new InventorySystem();
    }
    return InventorySystem.instance;
  }
  
  public addItem(item: Item): boolean {
    // Check if stackable item already exists
    if (item.stackable) {
      const existing = this.items.get(item.id);
      if (existing) {
        existing.quantity += item.quantity;
        this.notifyUpdate();
        return true;
      }
    }
    
    // Check if inventory is full
    if (this.items.size >= this.maxSlots) {
      return false;
    }
    
    this.items.set(item.id, item);
    this.notifyUpdate();
    return true;
  }
  
  public removeItem(itemId: string, quantity: number = 1): boolean {
    const item = this.items.get(itemId);
    if (!item) return false;
    
    // Prevent removing quest items
    if (item.type === 'quest') {
      return false;
    }
    
    item.quantity -= quantity;
    
    if (item.quantity <= 0) {
      this.items.delete(itemId);
    }
    
    this.notifyUpdate();
    return true;
  }
  
  public equipItem(itemId: string, slot: keyof Equipment): boolean {
    const item = this.items.get(itemId);
    if (!item) return false;
    
    // Check if item can be equipped in this slot
    if (item.type === 'weapon' && slot !== 'weapon') return false;
    if (item.type === 'armor' && slot !== 'chestArmor' && slot !== 'headgear' && slot !== 'boots') return false;
    
    // Unequip current item in slot
    if (this.equipment[slot]) {
      this.addItem(this.equipment[slot]!);
    }
    
    this.equipment[slot] = item;
    this.items.delete(itemId);
    
    this.notifyUpdate();
    return true;
  }
  
  public unequipItem(slot: keyof Equipment): boolean {
    const item = this.equipment[slot];
    if (!item) return false;
    
    if (this.addItem(item)) {
      delete this.equipment[slot];
      this.notifyUpdate();
      return true;
    }
    
    return false;
  }
  
  public useItem(itemId: string): boolean {
    const item = this.items.get(itemId);
    if (!item || item.type !== 'consumable') return false;
    
    // Apply effects (would be handled by game systems)
    if (item.effects) {
      // Effects would be applied here
    }
    
    // Remove item
    this.removeItem(itemId);
    this.notifyUpdate();
    return true;
  }
  
  public getItems(): Item[] {
    return Array.from(this.items.values());
  }
  
  public getEquipment(): Equipment {
    return this.equipment;
  }
  
  public setInventoryUpdateCallback(callback: () => void): void {
    this.onInventoryUpdate = callback;
  }
  
  private notifyUpdate(): void {
    if (this.onInventoryUpdate) {
      this.onInventoryUpdate();
    }
  }
  
  public save(): any {
    return {
      items: Array.from(this.items.entries()),
      equipment: this.equipment
    };
  }
  
  public load(data: any): void {
    if (data.items) {
      this.items = new Map(data.items);
    }
    if (data.equipment) {
      this.equipment = data.equipment;
    }
  }
}
