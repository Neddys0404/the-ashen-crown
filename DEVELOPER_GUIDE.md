# The Ashen Crown - Developer Guide

## Overview

This guide provides comprehensive information for developers working on The Ashen Crown project. It covers the architecture, systems, coding standards, and development workflows.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Core Systems](#core-systems)
4. [Coding Standards](#coding-standards)
5. [Adding Content](#adding-content)
6. [Testing](#testing)
7. [Build & Deploy](#build--deploy)

## Architecture Overview

### Design Principles

1. **Separation of Concerns**: Each system has a single, well-defined responsibility
2. **Modularity**: Systems are loosely coupled and independently testable
3. **Type Safety**: Full TypeScript implementation with strict mode
4. **Data-Driven**: Game content defined in data files, not hardcoded
5. **Extensibility**: Easy to add new features without modifying existing code

### Technology Stack

- **Language**: TypeScript (strict mode)
- **Game Engine**: Phaser 3
- **Build Tool**: Vite
- **Rendering**: HTML5 Canvas/WebGL
- **Audio**: Web Audio API
- **Storage**: LocalStorage

### Game Loop

```
Boot Scene → Preload Scene → Main Menu Scene → Game Scene ↔ UI Scene
```

## Project Structure

```
the-ashen-crown/
├── src/
│   ├── main.ts                 # Entry point
│   ├── config/
│   │   └── GameConfig.ts       # Game configuration constants
│   ├── scenes/
│   │   ├── BootScene.ts        # Loading screen
│   │   ├── PreloadScene.ts     # Asset loading
│   │   ├── MainMenuScene.ts    # Main menu
│   │   ├── GameScene.ts        # Main gameplay
│   │   └── UIScene.ts          # HUD overlay
│   ├── entities/
│   │   ├── Player.ts           # Player controller
│   │   ├── Enemy.ts            # Enemy AI
│   │   └── NPC.ts              # NPC interactions
│   ├── systems/
│   │   ├── combat/
│   │   │   └── AbilitySystem.ts
│   │   ├── inventory/
│   │   │   └── InventorySystem.ts
│   │   ├── quests/
│   │   │   └── QuestSystem.ts
│   │   ├── dialogue/
│   │   │   └── DialogueSystem.ts
│   │   ├── companion/
│   │   │   └── CompanionSystem.ts
│   │   ├── buildings/
│   │   │   └── BuildingSystem.ts
│   │   └── persistence/
│   │       └── SaveSystem.ts
│   ├── data/
│   │   ├── chapters/
│   │   ├── quests/
│   │   ├── dialogue/
│   │   ├── enemies/
│   │   ├── items/
│   │   └── abilities/
│   ├── ui/
│   └── utils/
│       ├── math.ts
│       └── constants.ts
├── public/
│   └── assets/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Core Systems

### Player System (`src/entities/Player.ts`)

The Player class extends Phaser.Physics.Arcade.Sprite and handles:

- **Movement**: 8-directional with diagonal normalization
- **Resources**: Health, stamina, shadow, ember
- **Combat**: Attack, dodge, damage
- **Animation**: Idle, walk, run, attack states

**Key Methods**:
```typescript
update(time: number, delta: number): void
takeDamage(amount: number): void
heal(amount: number): void
dodge(): void
```

### Enemy System (`src/entities/Enemy.ts`)

The Enemy class implements AI behavior with multiple states:

- **States**: IDLE, PATROL, INVESTIGATE, ALERT, PURSUE, ATTACK, RECOVER, RETREAT, STUNNED, DEFEATED
- **Behavior**: Detection, pursuit, attack patterns
- **Configuration**: Health, damage, speed, ranges

**Key Methods**:
```typescript
update(time: number, delta: number): void
setPlayer(player: Phaser.Physics.Arcade.Sprite): void
setPatrolPoints(points: Phaser.Math.Vector2[]): void
takeDamage(amount: number): void
```

### Quest System (`src/systems/quests/QuestSystem.ts`)

Singleton system for quest management:

- **Quests**: Multi-objective with progress tracking
- **Objectives**: Automatic completion detection
- **Rewards**: Experience, items, gold

**Usage**:
```typescript
const questSystem = QuestSystem.getInstance();
questSystem.addQuest(quest);
questSystem.updateObjective(questId, objectiveId, amount);
```

### Inventory System (`src/systems/inventory/InventorySystem.ts`)

Singleton system for item management:

- **Items**: Weapons, armor, consumables, materials, quest items
- **Equipment**: 7 slots (weapon, headgear, chest, boots, cloak, accessory, relic)
- **Operations**: Add, remove, equip, unequip, use

**Usage**:
```typescript
const inventory = InventorySystem.getInstance();
inventory.addItem(item);
inventory.equipItem(itemId, 'weapon');
inventory.useItem(itemId);
```

### Ability System (`src/systems/combat/AbilitySystem.ts`)

Singleton system for ability progression:

- **Tiers**: 5 tiers (Awakening, Survival, Mastery, Shadow & Ember, Final Awakening)
- **Abilities**: 13 abilities with costs and cooldowns
- **Unlocking**: Story-driven progression

**Usage**:
```typescript
const abilitySystem = AbilitySystem.getInstance();
abilitySystem.unlockAbility('shadow_blade');
abilitySystem.useAbility('shadow_blade');
```

### Dialogue System (`src/systems/dialogue/DialogueSystem.ts`)

Singleton system for NPC conversations:

- **Features**: Branching dialogues, choices, quest integration
- **UI**: HTML-based dialogue box
- **Flow**: Sequential dialogue with branching paths

**Usage**:
```typescript
const dialogueSystem = DialogueSystem.getInstance();
dialogueSystem.startDialogue(dialogue, onComplete);
```

### Save System (`src/systems/persistence/SaveSystem.ts`)

Singleton system for game persistence:

- **Slots**: 3 save slots
- **Data**: Complete game state serialization
- **Operations**: Save, load, delete, export, import

**Usage**:
```typescript
const saveSystem = SaveSystem.getInstance();
saveSystem.saveGame(slot, gameData);
saveSystem.loadGame(slot);
```

## Coding Standards

### TypeScript Guidelines

1. **Strict Mode**: Always enabled, no implicit any
2. **Type Annotations**: Explicit types for public APIs
3. **Interfaces**: Define interfaces for complex objects
4. **Enums**: Use for fixed sets of values
5. **Null Safety**: Handle null/undefined explicitly

**Example**:
```typescript
interface PlayerStats {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
}

class Player extends Phaser.Physics.Arcade.Sprite {
  private health: number;
  private maxHealth: number;
  
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');
    this.health = 100;
    this.maxHealth = 100;
  }
}
```

### Naming Conventions

- **Classes**: PascalCase (`PlayerController`)
- **Interfaces**: PascalCase (`IPlayerStats`)
- **Variables**: camelCase (`playerHealth`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_HEALTH`)
- **Methods**: camelCase (`takeDamage`)
- **Private Members**: Prefix with underscore (`_health`)

### File Organization

1. **One Class Per File**: Each class in its own file
2. **Related Files**: Group in directories by feature
3. **Index Files**: Use for cleaner imports when needed
4. **Data Files**: Separate from logic

### Code Style

```typescript
// Good
public calculateDamage(baseDamage: number, multiplier: number): number {
  return baseDamage * multiplier;
}

// Bad
public calcDmg(b: number, m: number): number {
  return b * m;
}
```

## Adding Content

### Adding a New Enemy

1. **Define enemy data** in `src/data/enemies/`:
```typescript
export const wolfEnemy = {
  health: 50,
  damage: 15,
  speed: 120,
  detectionRange: 250,
  attackRange: 40,
  attackCooldown: 1500,
  experienceValue: 20
};
```

2. **Create enemy sprite** in `public/assets/enemies/`

3. **Add to game scene**:
```typescript
const enemy = new Enemy(this, x, y, 'wolf', wolfEnemy);
enemy.setPlayer(this.player);
this.enemies.push(enemy);
```

### Adding a New Quest

1. **Define quest** in `src/data/quests/`:
```typescript
export const newQuest: Quest = {
  id: 'side_quest_example',
  title: 'Example Side Quest',
  description: 'Help the villager...',
  objectives: [
    {
      id: 'objective_1',
      description: 'Find the lost item',
      current: 0,
      target: 1,
      completed: false
    }
  ],
  chapter: 1,
  active: false,
  completed: false
};
```

2. **Add quest to game**:
```typescript
questSystem.addQuest(newQuest);
```

### Adding a New Item

1. **Define item** in `src/data/items/`:
```typescript
export const newSword: Item = {
  id: 'iron_sword',
  name: 'Iron Sword',
  description: 'A sturdy iron blade.',
  type: 'weapon',
  value: 100,
  stackable: false,
  quantity: 1,
  effects: {
    damage: 15
  }
};
```

2. **Add to inventory**:
```typescript
inventorySystem.addItem(newSword);
```

### Adding a New Ability

1. **Define ability** in `src/data/abilities/`:
```typescript
export const newAbility: Ability = {
  id: 'shadow_bolt',
  name: 'Shadow Bolt',
  description: 'Fire a bolt of dark energy.',
  tier: AbilityTier.MASTERY,
  shadowCost: 25,
  cooldown: 3000,
  unlocked: false
};
```

2. **Register in AbilitySystem**:
```typescript
abilitySystem.addAbility(newAbility);
```

### Adding Dialogue

1. **Create dialogue data** in `src/data/dialogue/`:
```typescript
export const npcDialogue: NPCDialogue = {
  id: 'merchant_greeting',
  text: 'Welcome, traveler! Browse my wares.',
  choices: [
    {
      text: 'Show me your goods.',
      action: () => openShop()
    },
    {
      text: 'Just looking.',
      nextDialogueId: 'merchant_farewell'
    }
  ]
};
```

2. **Add to NPC**:
```typescript
const npc = new NPC(this, x, y, 'merchant', npcConfig);
```

## Testing

### Running Tests

```bash
npm test
```

### Writing Tests

Create test files in `tests/` directory:

```typescript
import { describe, it, expect } from 'vitest';
import { QuestSystem } from '../src/systems/quests/QuestSystem';

describe('QuestSystem', () => {
  it('should add a quest', () => {
    const questSystem = QuestSystem.getInstance();
    const quest = { /* quest data */ };
    
    questSystem.addQuest(quest);
    
    expect(questSystem.getActiveQuests().length).toBe(1);
  });
});
```

### Manual Testing Checklist

- [ ] Player movement works in all directions
- [ ] Combat system responds correctly
- [ ] Enemies behave properly
- [ ] Dialogue displays correctly
- [ ] Quests track progress
- [ ] Inventory manages items
- [ ] Save/load works
- [ ] UI updates correctly

## Build & Deploy

### Development Build

```bash
npm run dev
```

Starts development server with hot reload at `http://localhost:3000`

### Production Build

```bash
npm run build
```

Creates optimized production build in `dist/` directory

### Preview Production Build

```bash
npm run preview
```

Serves production build locally for testing

### Deployment

The `dist/` directory contains a static website that can be deployed to:
- Netlify
- Vercel
- GitHub Pages
- Any static hosting service

## Performance Optimization

### Current Optimizations

- Pixel-perfect rendering
- Object pooling (ready for implementation)
- Culling framework (ready for implementation)
- Efficient update loops

### Recommended Optimizations

1. **Asset Loading**: Implement lazy loading for large assets
2. **Sprite Batching**: Group similar sprites for batch rendering
3. **Collision Optimization**: Use spatial partitioning
4. **Audio Optimization**: Compress and preload audio strategically

## Debugging

### Phaser Dev Tools

Enable debug mode in `GameConfig.ts`:
```typescript
physics: {
  arcade: {
    debug: true
  }
}
```

### Console Logging

Use Phaser's built-in logging:
```typescript
console.log('Debug info', data);
```

### Browser Dev Tools

- **Performance**: Profile frame rates and memory
- **Console**: Check for errors and warnings
- **Network**: Monitor asset loading
- **Application**: Inspect LocalStorage for saves

## Common Issues & Solutions

### Issue: Player not moving

**Solution**: Check input setup and collision boundaries

### Issue: Enemies not detecting player

**Solution**: Verify detection range and player reference

### Issue: Save not persisting

**Solution**: Check LocalStorage permissions and data serialization

### Issue: Dialogue not displaying

**Solution**: Verify dialogue data structure and UI initialization

## Resources

### Documentation

- [Phaser 3 Docs](https://photonstorm.github.io/phaser3-docs/)
- [TypeScript Docs](https://www.typescriptlang.org/docs/)
- [Vite Docs](https://vitejs.dev/)

### Tools

- [Tiled Map Editor](https://www.mapeditor.org/)
- [Aseprite](https://www.aseprite.org/) - Pixel art creation
- [BFXR](https://www.bfxr.net/) - Sound effect generation

### Community

- [Phaser Discord](https://discord.gg/phaser)
- [Reddit r/phaser](https://reddit.com/r/phaser)

## Contributing

### Code Review Checklist

- [ ] Code follows style guidelines
- [ ] TypeScript types are correct
- [ ] No console errors or warnings
- [ ] Tests pass
- [ ] Documentation updated
- [ ] Performance impact considered

### Git Workflow

1. Create feature branch
2. Make changes
3. Test thoroughly
4. Submit pull request
5. Code review
6. Merge to main

## License

This project is provided as-is for educational and demonstration purposes.

---

**The Ashen Crown** - From the ashes, something better rises.

*Developer Guide - Version 1.0.0*
