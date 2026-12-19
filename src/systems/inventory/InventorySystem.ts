export interface Item {
  id: string;
  name: string;
  description: string;
  type:
    | 'weapon'
    | 'armor'
    | 'consumable'
    | 'material'
    | 'quest'
    | 'relic'
    | 'key'
    | 'accessory'
    | 'headgear'
    | 'gloves'
    | 'boots'
    | 'cloak';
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
  gloves?: Item;
  chestArmor?: Item;
  boots?: Item;
  cloak?: Item;
  accessory?: Item;
  relic?: Item;
}
