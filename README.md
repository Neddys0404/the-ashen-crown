# The Ashen Crown

A browser-based 2D Action RPG inspired by classic Zelda games, set in the dark fantasy kingdom of Eldoria.

## Overview

**The Ashen Crown** is a complete, playable, single-player, top-down 2D action RPG that captures the exploration, combat, environmental puzzles, dungeon design, and sense of adventure associated with classic 2D Zelda games while establishing its own original world, characters, storyline, mechanics, and visual identity.

## Features

- **Five Complete Chapters**: Experience a full narrative campaign from peasant to revolutionary
- **Real-time Combat**: Responsive action combat with dodging, blocking, and magical abilities
- **Open World Exploration**: Multiple distinct regions to explore
- **Environmental Puzzles**: Zelda-inspired puzzle mechanics
- **Companion System**: Active AI companion with cooperative abilities
- **Ability Progression**: Unlock and upgrade shadow and ember magic
- **Rich Dialogue System**: Branching conversations with meaningful choices
- **Quest System**: Main story quests and optional side content
- **Inventory & Equipment**: Deep item system with crafting and upgrades
- **Save System**: Multiple save slots with automatic and manual saving
- **Day/Night Cycle**: Dynamic environmental simulation
- **Boss Encounters**: Memorable boss fights with unique mechanics

## Technology Stack

- **TypeScript**: Type-safe development
- **Phaser 3**: Game engine
- **Vite**: Fast build tool and dev server
- **HTML5 Canvas/WebGL**: Rendering
- **Web Audio API**: Sound and music
- **LocalStorage**: Save data persistence

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd the-ashen-crown

# Install dependencies
npm install

# Start development server
npm run dev
```

The game will be available at `http://localhost:3000`

### Building for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

## Project Structure

```
the-ashen-crown/
├── public/
│   └── assets/          # Game assets (sprites, audio, etc.)
├── src/
│   ├── main.ts          # Entry point
│   ├── config/          # Game configuration
│   ├── scenes/          # Phaser scenes
│   ├── entities/        # Game entities (Player, Enemy, NPC)
│   ├── systems/         # Game systems (combat, inventory, quests, etc.)
│   ├── data/            # Game data (dialogue, quests, items)
│   ├── ui/              # UI components
│   └── utils/           # Utility functions
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Controls

### Movement
- **WASD / Arrow Keys**: Move
- **Shift**: Sprint

### Combat
- **J / Left Mouse**: Primary attack
- **K**: Secondary attack
- **Space**: Dodge/Roll

### Interaction
- **E**: Interact with objects/NPCs
- **F**: Use equipped consumable

### Abilities
- **Q**: Equipped magical ability
- **R**: Companion ability
- **1-4**: Quick ability slots

### Menus
- **I**: Inventory
- **M**: World map
- **Tab**: Quest journal
- **Esc**: Pause menu

## Game Systems

### Combat System
Real-time action combat with:
- Directional melee attacks
- Dodge invulnerability windows
- Enemy knockback and attack telegraphs
- Magical projectiles and AoE attacks
- Status effects and boss mechanics

### Ability Progression
The Spiral of Endings - a five-tier ability system:
1. **Awakening**: Basic shadow magic
2. **Survival**: Enhanced mobility and ranged attacks
3. **Mastery**: Advanced combat and utility abilities
4. **Shadow and Ember**: Combined magic with Lyssara
5. **Final Awakening**: Narrative-specific ultimate ability

### Companion System
Lyssara acts as an active companion:
- Follows and fights alongside the player
- Context-sensitive dialogue and reactions
- Cooperative puzzle-solving and combat
- Combined abilities unlocked through story progression

### Quest System
- Main story quests across five chapters
- Optional side quests with meaningful rewards
- Multi-stage objectives with automatic tracking
- Context-sensitive dialogue based on quest progress

### Building & Interior System
- Buildings display complete roofs when outside
- Smooth transitions to interior spaces
- Interactive furniture and NPCs
- Consistent collision and rendering

## Development

### Running Tests

```bash
npm test
```

### Code Structure

The codebase is organized into reusable modules with clear separation of concerns:

- **Scenes**: Game states and level management
- **Entities**: Player, enemies, NPCs, and interactive objects
- **Systems**: Core gameplay systems (combat, inventory, quests, etc.)
- **Data**: Game content (dialogue, quests, items, abilities)
- **UI**: User interface components

## Story

### Setting

Eldoria, a dark fantasy kingdom suffering under a corrupt monarchy and the religious organization known as the Order of the Hollow Crown.

### Protagonist

Kael, a nameless peasant who discovers forbidden powers and gradually transforms from a powerless commoner into someone capable of changing the fate of the kingdom.

### Themes

- Oppression and resistance
- Betrayal and revenge
- Companionship and trust
- Prejudice and redemption
- The consequences of power

## Credits

### Development

Built with:
- [Phaser 3](https://phaser.io/) - Game engine
- [TypeScript](https://www.typescriptlang.org/) - Programming language
- [Vite](https://vitejs.dev/) - Build tool

### Assets

All game assets are original or appropriately licensed for this project.

## License

This project is provided as-is for educational and demonstration purposes.

## Support

For issues, questions, or contributions, please open an issue in the repository.

---

**The Ashen Crown** - From the ashes, something better rises.
