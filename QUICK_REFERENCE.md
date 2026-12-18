# The Ashen Crown - Quick Reference Guide

## 🚀 Quick Start

```bash
cd the-ashen-crown
npm install
npm run dev
```

Game runs at: `http://localhost:3000`

## 🎮 Controls

### Movement
- **WASD / Arrow Keys**: Move
- **Shift**: Sprint

### Combat
- **J / Left Click**: Attack
- **Space**: Dodge/Roll

### Interaction
- **E**: Interact (talk, open, use)
- **F**: Use consumable

### Menus
- **I**: Inventory
- **M**: Map
- **Tab**: Quest Journal
- **Esc**: Pause

## 📁 Project Structure

```
the-ashen-crown/
├── src/
│   ├── main.ts              # Entry point
│   ├── config/              # Configuration
│   ├── scenes/              # Game scenes
│   ├── entities/            # Player, Enemy, NPC
│   ├── systems/             # Game systems
│   ├── data/                # Game content
│   └── utils/               # Utilities
├── public/assets/           # Game assets
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 🎯 Core Systems

### Player (`src/entities/Player.ts`)
- Movement, combat, resources
- Health, stamina, shadow, ember

### Enemy (`src/entities/Enemy.ts`)
- AI with 10 states
- Patrol, pursue, attack

### Quest (`src/systems/quests/QuestSystem.ts`)
- Multi-objective tracking
- Auto-completion

### Inventory (`src/systems/inventory/InventorySystem.ts`)
- Items, equipment
- 7 slots

### Dialogue (`src/systems/dialogue/DialogueSystem.ts`)
- Branching conversations
- Choices

### Save (`src/systems/persistence/SaveSystem.ts`)
- 3 save slots
- Full persistence

## 📝 Adding Content

### New Enemy
```typescript
// In src/data/enemies/
export const newEnemy = {
  health: 50,
  damage: 10,
  speed: 80,
  detectionRange: 200,
  attackRange: 40,
  attackCooldown: 1500,
  experienceValue: 10
};
```

### New Quest
```typescript
// In src/data/quests/
export const newQuest: Quest = {
  id: 'my_quest',
  title: 'My Quest',
  description: 'Quest description',
  objectives: [{
    id: 'obj1',
    description: 'Objective',
    current: 0,
    target: 1,
    completed: false
  }],
  chapter: 1,
  active: false,
  completed: false
};
```

### New Item
```typescript
// In src/data/items/
export const newItem: Item = {
  id: 'my_item',
  name: 'My Item',
  description: 'Item description',
  type: 'weapon',
  value: 100,
  stackable: false,
  quantity: 1,
  effects: { damage: 10 }
};
```

## 🔧 Common Tasks

### Add Player to Scene
```typescript
const player = new Player(this, 100, 100, 'player');
this.physics.add.collider(player, walls);
```

### Create Enemy
```typescript
const enemy = new Enemy(this, x, y, 'enemy', config);
enemy.setPlayer(this.player);
```

### Start Dialogue
```typescript
dialogueSystem.startDialogue(dialogue, onComplete);
```

### Add Quest
```typescript
questSystem.addQuest(quest);
```

### Update Quest Objective
```typescript
questSystem.updateObjective(questId, objectiveId, 1);
```

### Save Game
```typescript
saveSystem.saveGame(1, gameData);
```

### Load Game
```typescript
const data = saveSystem.loadGame(1);
```

## 🐛 Debugging

### Enable Physics Debug
```typescript
// In GameConfig.ts
physics: {
  arcade: { debug: true }
}
```

### Check Console
```typescript
console.log('Debug:', data);
```

### Browser Dev Tools
- F12 → Console tab
- Check for errors
- Monitor performance

## 📦 Build Commands

```bash
# Development
npm run dev

# Production build
npm run build

# Preview build
npm run preview

# Run tests
npm test
```

## 🎨 Asset Locations

```
public/assets/
├── characters/    # Player, NPCs
├── enemies/       # Enemy sprites
├── tilesets/      # Ground tiles
├── buildings/     # Building graphics
├── interiors/     # Interior graphics
├── portraits/     # Character portraits
├── items/         # Item icons
├── effects/       # Visual effects
├── music/         # Background music
└── sounds/        # Sound effects
```

## 📚 Key Files

### Configuration
- `src/config/GameConfig.ts` - Game settings
- `tsconfig.json` - TypeScript config
- `vite.config.ts` - Build config

### Core Systems
- `src/entities/Player.ts` - Player logic
- `src/entities/Enemy.ts` - Enemy AI
- `src/systems/quests/QuestSystem.ts` - Quests
- `src/systems/inventory/InventorySystem.ts` - Inventory

### Data
- `src/data/quests/` - Quest definitions
- `src/data/dialogue/` - Dialogue trees
- `src/data/items/` - Item definitions
- `src/data/abilities/` - Ability definitions

### Scenes
- `src/scenes/GameScene.ts` - Main gameplay
- `src/scenes/MainMenuScene.ts` - Main menu
- `src/scenes/UIScene.ts` - HUD

## 🔑 Important Classes

### Player
```typescript
class Player extends Phaser.Physics.Arcade.Sprite {
  health: number
  maxHealth: number
  stamina: number
  shadow: number
  
  takeDamage(amount: number): void
  heal(amount: number): void
  dodge(): void
}
```

### Enemy
```typescript
class Enemy extends Phaser.Physics.Arcade.Sprite {
  setPlayer(player: Phaser.Physics.Arcade.Sprite): void
  takeDamage(amount: number): void
  update(time: number, delta: number): void
}
```

### QuestSystem (Singleton)
```typescript
const questSystem = QuestSystem.getInstance();
questSystem.addQuest(quest);
questSystem.updateObjective(questId, objectiveId, amount);
```

### InventorySystem (Singleton)
```typescript
const inventory = InventorySystem.getInstance();
inventory.addItem(item);
inventory.equipItem(itemId, 'weapon');
```

## 🎯 Game Flow

```
Boot Scene (Loading)
    ↓
Preload Scene (Assets)
    ↓
Main Menu Scene
    ↓
Game Scene ←→ UI Scene
```

## 💾 Save Data Structure

```typescript
interface SaveData {
  version: string
  timestamp: number
  playtime: number
  chapter: number
  currentMap: string
  playerPosition: { x, y }
  playerStats: { health, stamina, shadow, ember }
  quests: any
  inventory: any
  unlockedAbilities: string[]
  defeatedBosses: string[]
  // ... more fields
}
```

## 🚨 Common Issues

### Player Not Moving
- Check input setup
- Verify collision boundaries
- Check physics world bounds

### Enemies Not Working
- Verify player reference
- Check detection range
- Ensure AI states are set

### Save Not Working
- Check LocalStorage permissions
- Verify data serialization
- Check save slot number

### Dialogue Not Showing
- Verify dialogue data structure
- Check UI initialization
- Ensure event listeners

## 📖 Documentation

- `README.md` - Overview and setup
- `DEVELOPER_GUIDE.md` - Technical details
- `IMPLEMENTATION_PLAN.md` - Roadmap
- `STATUS_REPORT.md` - Current status
- `PROJECT_SUMMARY.md` - Executive summary

## 🎮 Testing Checklist

- [ ] Player movement works
- [ ] Combat system responds
- [ ] Enemies behave correctly
- [ ] Dialogue displays
- [ ] Quests track progress
- [ ] Inventory works
- [ ] Save/load functional
- [ ] UI updates correctly

## 🔗 Resources

- [Phaser 3 Docs](https://photonstorm.github.io/phaser3-docs/)
- [TypeScript Docs](https://www.typescriptlang.org/docs/)
- [Vite Docs](https://vitejs.dev/)

## 💡 Tips

1. **Use TypeScript**: Leverage type safety
2. **Modular Code**: Keep systems separate
3. **Data-Driven**: Define content in data files
4. **Test Often**: Verify changes work
5. **Document**: Keep docs updated

## 🎯 Next Steps

1. Create visual assets
2. Implement animations
3. Complete Chapter 1
4. Add audio
5. Expand content

---

**Quick Reference - Version 1.0.0**  
*The Ashen Crown - From the ashes, something better rises.*
