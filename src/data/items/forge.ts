import type { Item } from '../../systems/inventory/InventorySystem';

export const paths = ['Swordsman', 'Ranger', 'Rogue', 'Paladin', 'Mage'] as const;
export type Path = (typeof paths)[number];
export const disciplines: Record<Path, string> = {
  Swordsman: 'Sword',
  Ranger: 'Bow',
  Rogue: 'Dagger',
  Paladin: 'Warhammer',
  Mage: 'Staff',
};
export type Recipe = {
  id: string;
  path: Path;
  name: string;
  damage: number;
  parent?: string;
  iron: number;
  price: number;
  material?: string;
  source?: string;
  boss?: string;
};
export const recipes: Record<string, Recipe> = {};
export const supplies: Record<string, Item> = {};
function supply(id: string, name: string, description: string, type: Item['type'] = 'material', value = 0) {
  supplies[id] = { id, name, description, type, value, quantity: 1, stackable: true };
}
supply('iron', 'Iron ore', 'Take ore to Master Brin at the Brass Hammer.');
supply(
  'caravan_map',
  'Caravan map',
  'Read to chart Sparksprocket, the jungle and the desert.',
  'consumable',
  40,
);
supply(
  'pilgrim_map',
  'Pilgrim map',
  'Read to chart the tundra, the volcanic wastes and the Underdark.',
  'consumable',
  80,
);
export const charts: Record<string, string[]> = {
  caravan_map: ['works', 'jungle', 'desert'],
  pilgrim_map: ['ice', 'lava', 'deep'],
};
function register(r: Recipe) {
  recipes[r.id] = r;
  supplies[r.id] = {
    id: r.id,
    name: r.name,
    type: 'weapon',
    description: disciplines[r.path],
    value: 0,
    stackable: false,
    quantity: 1,
    effects: { damage: r.damage },
  };
}
const bases: Record<Path, [string, string]> = {
  Swordsman: ['Iron longsword', 'Folded steel'],
  Ranger: ['Ashwood bow', 'Steel recurve'],
  Rogue: ['Iron dirk', 'Steel stiletto'],
  Paladin: ['Iron maul', 'Cathedral bell'],
  Mage: ['Copper staff', 'Star conductor'],
};
export const root = (path: Path) => path.toLowerCase() + '_iron';
for (const path of paths) {
  const id = root(path);
  register({ id, path, name: bases[path][0], damage: 12, iron: 2, price: 15 });
  register({ id: id + '_steel', path, name: bases[path][1], damage: 19, parent: id, iron: 4, price: 30 });
}
export const drops: Record<string, string> = {};
function trophy(
  key: string,
  source: string,
  material: string,
  name: string,
  path: Path,
  damage: number,
  boss = false,
) {
  const id = 'forge_' + key,
    part = 'part_' + key;
  drops[boss ? key : source] = part;
  supply(part, material, (boss ? 'Legendary' : 'Rare') + ' · ' + source + ' · For ' + name);
  register({
    id,
    path,
    name,
    damage,
    parent: root(path) + (boss ? '_steel' : ''),
    material: part,
    source,
    iron: boss ? 6 : 3,
    price: boss ? 60 : 25,
    boss: boss ? key : undefined,
  });
}
trophy('watch', 'Inquisitor', 'Black seal', 'Edict', 'Paladin', 22);
trophy('wolf', 'Briar wolf', 'Thorn fang', 'Briar knife', 'Rogue', 23);
trophy('spider', 'Root spider', 'Silk gland', 'Silkstring', 'Ranger', 24);
trophy('fox', 'Amber fox', 'Amber whisker', 'Foxfire', 'Mage', 23);
trophy('gear', 'Watchwork', 'Coiled spring', 'Escapement', 'Swordsman', 25);
trophy('adder', 'Marsh adder', 'Venom sac', 'Fen needle', 'Rogue', 25);
trophy('claw', 'Dune scorpion', 'Glass claw', 'Sandglass', 'Swordsman', 26);
trophy('wraith', 'Rime wraith', 'Frozen breath', 'Hoarfrost', 'Mage', 27);
trophy('golem', 'Cinder golem', 'Basalt fist', 'Mountainfall', 'Paladin', 28);
trophy('wing', 'Nightwing', 'Echo feather', 'Silent flight', 'Ranger', 29);
trophy('knight', 'Crown knight', 'Gilt spur', 'Kingsguard', 'Swordsman', 30);
trophy('bow', 'Bowman', 'Yew heart', 'Huntsmaster', 'Ranger', 22);
trophy('sentinel', 'Sentinel', 'Stone pupil', 'Petrichor', 'Mage', 24);
trophy('warden', 'Warden', 'Vault key', 'Turnkey', 'Rogue', 26);
trophy('oath', 'Oathkeeper', 'Vow ring', 'Bell of vows', 'Paladin', 30);
trophy('hart', 'The Blind Hart', 'Moon antler', 'Hartseeker', 'Ranger', 32, true);
trophy('brass', 'Brass Gaoler', 'Gaoler’s chain', 'Chainbreaker', 'Paladin', 33, true);
trophy('coil', 'Guardian of the Flood', 'Tidal pearl', 'Flood tide', 'Mage', 34, true);
trophy('captive', 'Frost jailer', 'Winter heart', 'Rime cleaver', 'Swordsman', 35, true);
trophy('cinder', 'Lord of Cinders', 'Eternal coal', 'Sun hammer', 'Paladin', 37, true);
trophy('shade', 'The Bound Shadow', 'Unbound thread', 'Night thief', 'Rogue', 39, true);
trophy('priest', 'High Priest of the Hollow Crown', 'Hollow diadem', 'Crown of stars', 'Mage', 43, true);

const variants: Record<string, number> = {
  gear: 2,
  claw: 3,
  knight: 4,
  captive: 25,
  spider: 7,
  wing: 8,
  bow: 26,
  hart: 9,
  wolf: 12,
  adder: 13,
  warden: 27,
  shade: 14,
  watch: 28,
  golem: 17,
  oath: 29,
  brass: 18,
  cinder: 19,
  fox: 30,
  wraith: 22,
  sentinel: 31,
  coil: 23,
  priest: 24,
};
for (const r of Object.values(recipes)) {
  const index = variants[r.id.slice(6)] ?? paths.indexOf(r.path) * 5 + Number(!!r.parent);
  supplies[r.id].icon =
    index >= 25 ? '/assets/armory/j' + (index - 25) + '.png' : '/assets/weapons/i' + index + '.png';
}
export const powers: Record<string, string> = {
  forge_hart: 'Arrows fly twice as fast',
  forge_brass: 'Blocks cost no stamina',
  forge_coil: 'Double shadow recovery',
  forge_captive: 'Strikes briefly freeze ordinary foes',
  forge_cinder: 'Strikes ignite foes for 3 seconds',
  forge_shade: 'Dashes cost no stamina',
  forge_priest: 'Spiral casts cost no shadow',
};

export const armorSlots = ['headgear', 'armor', 'gloves', 'boots'] as const;
export const slots = ['weapon', ...armorSlots, 'accessory', 'relic'] as const;
export type Slot = (typeof slots)[number];
export const slotNames: Record<Slot, string> = {
  weapon: 'Weapon',
  headgear: 'Head',
  armor: 'Chest',
  gloves: 'Hands',
  boots: 'Feet',
  accessory: 'Accessory',
  relic: 'Relic',
};
export const starter = (path: Path) => (path === 'Rogue' ? 'rusted_knife' : path.toLowerCase() + '_training');
export const armorRecipes: Record<
  string,
  Omit<Recipe, 'damage'> & { slot: (typeof armorSlots)[number]; defense: number }
> = {};
const sets: Record<Path, string[]> = {
  Swordsman: ['Vanguard', 'Helm', 'Cuirass', 'Gauntlets', 'Sabatons'],
  Ranger: ['Briar', 'Hood', 'Jerkin', 'Bracers', 'Treads'],
  Rogue: ['Night', 'Mask', 'Leathers', 'Wraps', 'Steps'],
  Paladin: ['Dawn', 'Crown', 'Plate', 'Fists', 'Greaves'],
  Mage: ['Astral', 'Hat', 'Robes', 'Cuffs', 'Shoes'],
};
for (const [i, path] of paths.entries()) {
  const id = starter(path);
  if (path !== 'Rogue') {
    supplies[id] = {
      ...supplies[root(path)],
      id,
      name: 'Practice ' + disciplines[path],
      effects: { damage: 5 },
    };
  }
  // Only renewable trophies enter armor patterns. Guardian drops are reserved for weapons.
  const trophies = Object.values(recipes).filter((r) => r.path === path && r.material && !r.boss);
  for (const [j, slot] of armorSlots.entries()) {
    let parent: string | undefined;
    for (let rank = 0; rank < 3; rank++) {
      const id = path.toLowerCase() + '_' + slot + '_' + rank;
      const rare = rank === 2 ? trophies[j % trophies.length] : undefined;
      const name = ['Field', 'Tempered', sets[path][0]][rank] + ' ' + sets[path][j + 1];
      const defense = rank + 1 + (slot === 'armor' ? 3 : 0);
      armorRecipes[id] = {
        id,
        path,
        slot,
        name,
        defense,
        parent,
        iron: rank + 1,
        price: 10 * (rank + 1),
        material: rare?.material,
        source: rare?.source,
      };
      supplies[id] = {
        id,
        name,
        type: slot,
        description: path + ' · ' + slotNames[slot],
        stackable: false,
        quantity: 1,
        value: 0,
        icon: '/assets/armor/g' + (4 * i + j) + '.png',
        effects: { defense },
      };
      parent = id;
    }
  }
}
export function requiredPath(id: string): Path | undefined {
  if (id === 'star_metal_blade') return 'Swordsman';
  return recipes[id]?.path ?? armorRecipes[id]?.path ?? paths.find((p) => starter(p) === id);
}
export function compatible(path: Path | '', id: string) {
  const required = requiredPath(id);
  return !required || required === path || (!path && id === 'rusted_knife');
}
