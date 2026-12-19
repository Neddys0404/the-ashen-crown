# The Ashen Crown

Kael has until sundown to bring in a harvest. By nightfall the Order of the Hollow Crown is looking for him. Follow the stolen years of Eldoria across five chapters, from the Turnip Fields to the Hollow Altar.

![Henrik working beside the turnip beds, village well and waystone](screenshots/turnip-garden.png)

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
| E, G | Interact or advance dialogue, follow the tracked objective |
| 1, 2 during a conversation | Ask a follow-up question or choose a response |
| J or left click, K | Directional attack, heavy attack |
| L, Space | Hold to block, dash |
| Q, 1, 2, 3, 4 | Shadow Blade, Umbral Throw, Fracture, Twin Eclipse, End of the Spiral |
| R | Ember Guard or ask Lyssara to hold a sun seal |
| F, I | Drink a healing draught, open inventory to use items and change equipment |
| B, Tab | Spiral abilities, journal |
| P | Spend level points on passive skills |
| M | Open your location, browse known maps and select World routes |
| Esc | Close a panel or pause to save, load and change settings |

Attune blue waystones with **E** to travel between discovered locations. Watch for an inscription inside each dungeon. The red circles warn where a strike will land. Standing behind a crate lets you push it one step with **E**.

## Finding your way

**M** opens the [local map](screenshots/local-map.png). Kael’s portrait points to your position. The map selector includes areas you have visited and regions charted from conversations or maps. Buy a Caravan map or Pilgrim map at a shop and read it in your pack. A [charted area](screenshots/charted.png) can be inspected before you visit. Travel still requires an open road or an attuned waystone.

Choose [World routes](screenshots/atlas.png) and select an open region to walk to the next crossing, then press **E** at the sign. The road network radiates from Turnip Fields and circles the capital. Once the watch is alerted, either the eastern or northeastern road leads out of the village. New groups of roads open as the story advances. The outlying settlements also have their own footpaths around the kingdom.

Local maps show waterways, roads, buildings and numbered landmarks. Click a marker, its name in the list, or a stretch of terrain to walk there. Some secrets only appear when you are close. South of the Blackthorn ranger, look for a hidden entrance near the lower crossing. The winch inside opens the Rootwater shortcut after the Hart is freed.

**Tab** opens the journal. Choose an objective to follow or switch between the main story and a local story. A blue circle over a resident marks a new commission. Talk to the resident to accept it. Tracking an offer only guides you to that person. Clues appear in order, and the local map updates as you discover them. Each investigation ends with a choice that changes the reward and the epilogue. At four points in the campaign, the journal offers a second investigation to tackle first. You can change your mind until you complete the first objective. Both branches have to be finished before the stories rejoin.

## Skills and the forge

Press **P** to open [Paths of mastery](screenshots/skills.png). Kael starts with one point and earns another every 300 XP until all 20 skills are available. You can mix Swordsman, Ranger, Rogue, Paladin and Mage passives. Both middle skills in a path lead to its final mastery. Spending points is permanent for that save.

In Sparksprocket, visit Master Brin inside the Brass Hammer and choose [Forge weapons](screenshots/forge.png). Each of the five weapon trees starts with an iron pattern. From there you can use an enemy part for a rare weapon or forge steel to unlock guardian weapons. Brin spends your iron, gold and listed parts, keeps earlier weapons in your pack and equips your new weapon. Bows shoot arrows and staves fire magic bolts in the direction you aim.

Ordinary foes award gold, iron and XP, with a 15% chance of a special part. They return after 90 seconds of game time once Kael is at least five tiles from their starting point. Menus pause the clock. The three keepers tied to the final puzzle stay defeated. Each of the seven bosses gives one guaranteed legendary material for a weapon with a unique power. Opened chests stay empty.

## World guide

The five chapters contain 57 main story stages and 10 optional local stories. There are 50 playable maps. Each of the ten main regions spans 88 by 62 tiles. Each has a 64 by 50 tile outlying area. The remaining maps include homes, shops, hidden passages and seven two-floor guardian dungeons.

| Region | Outlying area | Local story | Major destinations |
| --- | --- | --- | --- |
| Turnip Fields | Reedbank Mill | The Last Seed Potato | Henrik’s cottage, The Copper Cup, Pip’s provisions, Royal tax hall, Drowned Cistern |
| Blackthorn Woods | Hartfen Marsh | The Dog at the Ford | Ranger’s lodge, Buried Grove, Thornbarrow Cave, Rootwater Passage |
| Autumn Forest | Copperleaf Heights | The Unfinished Hymn | Copperleaf chapel, Shrine of names, Rootwater sluice |
| Sparksprocket | Spindle Yards | The Spare Minute | Brass Hammer, Clockworks, Governor’s Teeth, Iron Foundry |
| Tropical Wilderness | Hanging Gardens | A Boat of Leaves | Drowned Choir, Temple of Tides |
| Sunfall Desert | Saltpan Crossing | The Water Thief | Blue Caravan, House of Salt |
| Frozen Tundra | Whiteout Pass | Weather for Tomorrow | Last Hearth, Glass Vein, Shattered Peaks Cave |
| Volcanic Wasteland | Red Caldera | An Ember for Home | Breathing Kiln, Ashen Keep |
| Underdark | Hushed Grotto | Someone Else’s Dream | Violet Archive, Mirrorwater, Vault of Years |
| Sunspire Palace | Lantern Ward | A Seat in the Gallery | Hall of Petitions, City Watch, Court of Oaths, Hollow Altar |

## Saves

The game writes an autosave at checkpoints and keeps three separate manual slots in browser local storage. Starting a new game replaces the autosave. Use a manual slot before the last choice to see both epilogues. Different browser profiles and origins have separate saves. Saves from the previous 25-stage campaign resume at their original story milestone, skipping new scenes that take place earlier. To see the entire expanded story, keep a manual copy of your old save before choosing New Game. Original 1.0 saves retain recognized inventory entries and current health, then restart in the redesigned Turnip Fields. The old map and anonymous quest counters cannot be restored. Live projectiles, temporary combat effects and partially damaged enemies reset on load. Skill choices, map knowledge, forged weapons, respawn timers, boss victories and puzzle progress persist. Earlier saves receive points for existing levels and materials for bosses already defeated.

## Build and verify

```sh
npm run assets
npm run build
npm test -- --run
npm run test:browser
npm run preview
```

The checked-in sprites are ready to play. The asset build packs the original sheets under `art/` into `public/assets/`. It checks sprite edges for leftover white backgrounds, checks all 96 NPC and monster movement frames for duplicates, and verifies the 16 landscape sprites. The production build goes to `dist/`. The browser suite launches a local preview and Puppeteer Chromium, so the machine needs the usual Chrome runtime libraries. It plays through the campaign using the visible controls, takes several minutes, and refreshes the [screenshot gallery](screenshots/). Run `node scripts/playtest.cjs` for a shorter smoke test.

Run `node scripts/map-audit.cjs` to render every map, exit and terrace. The audit renders every map overview, checks all 45 combat poses and compares the eight quest entrances before and after discovery. It writes images to `/tmp/ashen-map-audit` by default. Set `SHOTS` to choose a different directory.

The Phaser scene drives a 640 × 360, nearest-neighbor canvas. `src/game/world.ts` defines map geometry, doors, paths and collision. `story.ts`, `chapters.ts`, `tales.ts` and `labyrinth.ts` contain the campaign, local stories and dungeon layouts. `adventure.ts` runs the simulation and `paint.ts`, `ui.ts` and `audio.ts` handle presentation. The original engine reports in this repository describe the earlier prototype.

Artwork created for this project with OpenAI image generation and a custom sprite and terrain pipeline. Music and effects use original Web Audio synthesis. Local typefaces are Cinzel, Alegreya and Pixelify Sans, distributed by Fontsource under the SIL Open Font License.

To repeat the extended test of the return journey, set `PROFILE` to a new, empty temporary directory and use that same directory and port for both commands. The second test loads the manual slot written by the first.

```sh
export PROFILE="$(mktemp -d)"
node scripts/e2e-test.cjs
node scripts/return-test.cjs
```


The browser suite uses normal time by default. For a faster campaign traversal, run `FAST=1 node scripts/e2e-test.cjs`. This scales animation timestamps between guardian fights. Leave it off for checks that time individual key presses. `node scripts/stories-test.cjs` plays both resolutions of the first local story from a clean profile. `node scripts/village-test.cjs` observes the frames actually drawn in the village.
