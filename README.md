# The Ashen Crown

Kael has until sundown to bring in a harvest. By nightfall the Order of the Hollow Crown is looking for him. Follow the stolen years of Eldoria across five chapters, from the Turnip Fields to the Hollow Altar.

![The Turnip Fields](screenshots/fields.png)

## Play locally

Use Node.js 22.22 or later in the 22.x series and npm. This is a keyboard and mouse game for desktop browsers.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). Choose **New Game**, then press **E** to dismiss the introduction. Talk to Henrik and help with the turnips. The gold diamond marks the next objective. You can walk there yourself or press **G** to follow a route. You still have to interact, solve puzzles and fight. Movement keys cancel a guided walk.

| Input | Action |
| --- | --- |
| WASD or arrow keys, Shift | Walk, sprint |
| E, G | Interact or advance dialogue, follow the quest marker |
| J or left click, K | Directional attack, heavy attack |
| L, Space | Hold to block, dodge |
| Q, 1, 2, 3, 4 | Shadow Blade, Umbral Throw, Fracture, Twin Eclipse, End of the Spiral |
| R | Ember Guard or ask Lyssara to hold a sun seal |
| F, I | Drink a healing draught, open inventory to use items and change equipment |
| B, Tab | Spiral abilities, journal |
| M | View the kingdom or choose a destination under Local paths |
| Esc | Close a panel or pause to save, load and change settings |

Attune blue waystones with **E** to travel between discovered locations. Watch for an inscription inside each dungeon. The red circles warn where a strike will land. Standing behind a crate lets you push it one step with **E**.

## World guide

| Region | Buildings and other destinations |
| --- | --- |
| Turnip Fields | Henrik’s cottage, The Copper Cup, Pip’s provisions, Royal tax hall |
| Blackthorn Woods | The ranger’s lodge, Thornbarrow Cave, Rootwater Passage |
| Autumn Forest | Copperleaf chapel, the other end of Rootwater Passage |
| Sparksprocket | The Brass Hammer, Clockworks, The Iron Foundry |
| Tropical Wilderness | Temple of Tides |
| Sunfall Desert | The Blue Caravan, House of Salt |
| Frozen Tundra | Last Hearth, Shattered Peaks Cave |
| Volcanic Wasteland | Ashen Keep |
| Underdark | The Violet Archive, Vault of Years |
| Sunspire Palace | Hall of Petitions, The City Watch, Hollow Altar |

The kingdom has 32 maps. The ten regions are linked by two-way roads. The seven trials guard progression. The optional Rootwater shortcut opens from inside with the winch after freeing the Hart. Explore south of the ranger, near the lower bridge. The chapter one quest titles and objectives come from the original quest data. Chapters two through five expand the plot from the repository’s character, item and ability descriptions.

## Saves

The game writes an autosave at checkpoints and keeps three separate manual slots in browser local storage. Starting a new game replaces the autosave. Use a manual slot before the last choice to see both epilogues. Different browser profiles and origins have separate saves. Original 1.0 saves retain recognized inventory entries and current health, then restart in the redesigned Turnip Fields. The old map and anonymous quest counters cannot be restored. Live projectiles, temporary combat effects and partially damaged enemies reset on load. Defeated enemies, bosses and puzzle progress persist.

## Build and verify

```sh
npm run assets
npm run build
npm test -- --run
npm run test:browser
npm run preview
```

The checked-in sprites are ready to play. The optional asset build splits the original sheets under `art/` and writes trimmed sprites and biome tiles to `public/assets/`. The production build goes to `dist/`. The browser suite launches a local preview and Puppeteer Chromium, so the machine needs the usual Chrome runtime libraries. It plays through the campaign using the visible controls, takes several minutes, and refreshes the [screenshot gallery](screenshots/). Run `node scripts/playtest.cjs` for a shorter smoke test.

The Phaser scene drives a 640 × 360, nearest-neighbor canvas. `src/game/world.ts` defines map geometry, doors, paths and collision. `story.ts` contains the campaign, `adventure.ts` runs the simulation, and `paint.ts`, `ui.ts` and `audio.ts` handle presentation. The original engine reports in this repository describe the earlier prototype.

Artwork created for this project with OpenAI image generation and a custom sprite and terrain pipeline. Music and effects use original Web Audio synthesis. Local typefaces are Cinzel, Alegreya and Pixelify Sans, distributed by Fontsource under the SIL Open Font License.

To repeat the extended test of the return journey, set `PROFILE` to a new, empty temporary directory and use that same directory and port for both commands. The second test loads the manual slot written by the first.

```sh
export PROFILE="$(mktemp -d)"
node scripts/e2e-test.cjs
node scripts/return-test.cjs
```
