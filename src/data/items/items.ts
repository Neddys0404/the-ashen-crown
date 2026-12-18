import { Item } from '../../systems/inventory/InventorySystem';

export const items: { [key: string]: Item } = {
  'rusted_knife': {
    id: 'rusted_knife',
    name: 'Rusted Knife',
    description: 'A worn, dull blade. Better than nothing.',
    type: 'weapon',
    value: 5,
    stackable: false,
    quantity: 1,
    effects: {
      damage: 5
    }
  },
  
  'hooded_cloak': {
    id: 'hooded_cloak',
    name: 'Hooded Cloak',
    description: 'A simple cloak that helps conceal your presence.',
    type: 'armor',
    value: 50,
    stackable: false,
    quantity: 1,
    effects: {
      defense: 5
    }
  },
  
  'glow_root': {
    id: 'glow_root',
    name: 'Glow-Root',
    description: 'A magical herb that prevents magical tracking temporarily.',
    type: 'consumable',
    value: 25,
    stackable: true,
    quantity: 1,
    effects: {}
  },
  
  'healing_draught': {
    id: 'healing_draught',
    name: 'Healing Draught',
    description: 'Restores health.',
    type: 'consumable',
    value: 30,
    stackable: true,
    quantity: 1,
    effects: {
      health: 50
    }
  },
  
  'stamina_tonic': {
    id: 'stamina_tonic',
    name: 'Stamina Tonic',
    description: 'Restores stamina.',
    type: 'consumable',
    value: 20,
    stackable: true,
    quantity: 1,
    effects: {
      stamina: 50
    }
  },
  
  'shadow_crystal': {
    id: 'shadow_crystal',
    name: 'Shadow Crystal',
    description: 'Restores shadow energy.',
    type: 'consumable',
    value: 40,
    stackable: true,
    quantity: 1,
    effects: {
      shadow: 30
    }
  },
  
  'star_metal_blade': {
    id: 'star_metal_blade',
    name: 'Star-Metal Blade',
    description: 'A powerful weapon forged from fallen star-metal.',
    type: 'weapon',
    value: 500,
    stackable: false,
    quantity: 1,
    effects: {
      damage: 25
    }
  },
  
  'ember_amulet': {
    id: 'ember_amulet',
    name: 'Ember Amulet',
    description: 'Improves ember magic capabilities.',
    type: 'relic',
    value: 300,
    stackable: false,
    quantity: 1,
    effects: {
      ember: 20
    }
  },
  
  'nixs_lucky_cog': {
    id: 'nixs_lucky_cog',
    name: 'Nix\'s Lucky Cog',
    description: 'A peculiar goblin trinket that seems to bring good fortune.',
    type: 'accessory',
    value: 100,
    stackable: false,
    quantity: 1,
    effects: {}
  },
  
  'heart_of_ember': {
    id: 'heart_of_ember',
    name: 'Heart of Ember',
    description: 'The stolen relic of Lyssara. Pulsing with ancient power.',
    type: 'quest',
    value: 0,
    stackable: false,
    quantity: 1,
    effects: {}
  }
};
