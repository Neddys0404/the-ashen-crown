import { tales, taleKey, progress } from './tales';
import { floors } from './labyrinth';
import { chapters, type Scene } from './chapters';
import { stage, story, availableTargets } from './story';
import type { Point, Run } from '../systems/persistence/SaveSystem';
export type XY = [number, number];
export type Prop = Point & { sprite: string; size: number; wide?: number; deep?: number; flat?: boolean };
export type Site = Point & {
  walking?: boolean;
  left?: boolean;
  id: string;
  name: string;
  sprite: string;
  size: number;
  to?: string;
  inset?: boolean;
  approach?: XY[];
  deck?: Deck;
  kind?: string;
  text?: string;
};
export type Foe = Point & { id: string; skin: number; name: string };
export type Area = {
  id: string;
  name: string;
  region: number;
  w: number;
  h: number;
  sites: Site[];
  props: Prop[];
  foes: Foe[];
  roads: XY[][];
  water: XY[];
  bridges: number[];
  decks: Deck[];
  ponds: number[][];
  walls: Set<number>;
  structure: Set<number>;
  terraces: { x: number; y: number; w: number; stair: number }[];
  ground: Uint8Array;
  coast?: Float32Array;
  room?: string;
  boss?: string;
  floor?: string;
  hazards?: Point[];
  entry: XY;
};
export const regions = [
  'fields',
  'woods',
  'autumn',
  'works',
  'jungle',
  'desert',
  'ice',
  'lava',
  'deep',
  'palace',
];
export const titles = [
  'Turnip Fields',
  'Blackthorn Woods',
  'Autumn Forest',
  'Sparksprocket',
  'Tropical Wilderness',
  'Sunfall Desert',
  'Frozen Tundra',
  'Volcanic Wasteland',
  'Underdark',
  'Sunspire Palace',
];
// Coordinates on the atlas, also used to orient skybridges on the walkable maps.
export const grid: XY[] = [
  [50, 50],
  [87, 47],
  [76, 22],
  [51, 10],
  [25, 20],
  [12, 47],
  [20, 74],
  [41, 89],
  [66, 86],
  [85, 71],
];
export const roads: XY[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [0, 6],
  [0, 7],
  [0, 8],
  [0, 9],
];
export const gates = [
  '',
  'listen',
  'listen',
  'deserter',
  'deserter',
  'coil',
  'coil',
  'coil',
  'coil',
  'shade',
];
export const world: Record<string, Area> = {};
export const coord = (x: number, y: number) => Math.round(y) * 1000 + Math.round(x);
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const pos = ([x, y]: XY) => ({ x, y });
export function rand(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function area(id: string, name: string, region: number, w = 64, h = 42): Area {
  return (world[id] = {
    id,
    name,
    region,
    w,
    h,
    sites: [],
    props: [],
    foes: [],
    roads: [],
    water: [],
    bridges: [],
    decks: [],
    ponds: [],
    walls: new Set(),
    structure: new Set(),
    terraces: [],
    ground: new Uint8Array(w * h),
    entry: [4, 20],
  });
}
function wall(m: Area, x: number, y: number, w = 1, h = 1) {
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) m.walls.add(coord(x + i, y + j));
}
function partition(m: Area, x: number, y: number) {
  m.structure.add(coord(x, y));
  wall(m, x, y);
}
export function solid(m: Area, x: number, y: number) {
  return x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1 || m.structure.has(coord(x, y));
}
function prop(m: Area, sprite: string, x: number, y: number, size: number, wide = 0, deep = 1, flat = false) {
  m.props.push({ sprite, x, y, size, wide, deep, flat });
  if (wide) wall(m, x - Math.floor(wide / 2), y - deep + 1, wide, deep);
}
function site(
  m: Area,
  id: string,
  name: string,
  x: number,
  y: number,
  sprite: string,
  size = 32,
  kind = '',
  text = '',
  to?: string,
) {
  const s = { id, name, x, y, sprite, size, kind, text, to };
  m.sites.push(s);
  return s;
}
function npc(
  m: Area,
  id: string,
  name: string,
  x: number,
  y: number,
  skin: number,
  text: string,
  kind = 'talk',
) {
  return site(m, id, name, x, y, 'c' + skin, 32, kind, text);
}
function chest(m: Area, x: number, y: number) {
  site(m, m.id + '-cache', 'Treasure', x, y, 'p8', 24, 'loot');
}
function link(m: Area, to: string, x: number, y: number, label: string, id = 'to-' + to) {
  site(m, id, label, x, y, '', 0, 'portal', '', to);
}
function room(
  m: Area,
  id: string,
  name: string,
  x: number,
  y: number,
  b: number,
  role: string,
  host: string,
  skin: number,
  lore: string,
) {
  const r = area(id, name, m.region, 24, 14);
  r.room = role;
  r.entry = [12, 11];
  const size = b === 11 ? 168 : b === 1 || b === 3 ? 132 : 114;
  site(m, 'door-' + id, name, x, y, 'b' + b, size, 'door', '', id);
  wall(m, x - Math.floor(size / 48), y - 3, Math.floor(size / 48) * 2 + 1, 3);
  site(r, 'exit', 'Return to ' + m.name, 12, 12, 'stairs', 32, 'portal', '', m.id);
  for (let x = 1; x < 23; x++) partition(r, x, 1);
  // Recess the corners and the sides of the threshold into the cutaway.
  for (const side of [1, 22]) {
    for (const y of [2, 3, 11, 12]) partition(r, side, y);
    for (let j = 1; j < (role === 'royal' || role === 'temple' ? 5 : 3); j++)
      partition(r, side === 1 ? side + j : side - j, 12);
  }
  for (let x of [2, 21]) {
    prop(r, 'p11', x, 3, 34, 1);
    prop(r, 'p11', x, 11, 34, 1);
  }
  prop(r, 'p16', 12, 10, 72, 0, 1, true);
  const shop = ['shop', 'forge', 'inn'].includes(role),
    temple = role === 'temple',
    royal = role === 'royal';
  if (!royal && !temple) {
    for (let x of [7, 15]) prop(r, 'p28', x, 2, 32);
    prop(r, 'p0', 19, 11, 27, 1);
    prop(r, 'p1', 4, 11, 25);
    if (role === 'inn') for (let y = 2; y < 7; y++) partition(r, 16, y);
  }
  for (let x of [4, 18])
    prop(
      r,
      royal ? 'p28' : temple ? 'p23' : role === 'forge' ? 'p20' : role === 'shop' ? 'p21' : 'p13',
      x,
      3,
      50,
      2,
    );
  if (shop) {
    for (let x of [9, 11, 13, 15]) prop(r, 'p17', x, 6, 41, 2);
    prop(r, role === 'forge' ? 'p18' : role === 'inn' ? 'p27' : 'p21', 6, 5, 48, 2);
    prop(r, role === 'forge' ? 'p19' : 'p25', 20, 8, 35, 2);
  }
  if (role === 'inn' || role === 'home') {
    for (const x of role === 'inn' ? [18, 20] : [6]) prop(r, 'p12', x, 6, 48, 1, 2);
    for (const x of role === 'inn' ? [5, 16] : [15]) {
      prop(r, 'p14', x, 9, 38, 2);
      prop(r, 'p15', x - 2, 9, 27, 1);
      prop(r, 'p15', x + 2, 9, 27, 1);
    }
    prop(r, 'p24', 3, 8, 25, 1);
  } else if (royal || temple) {
    prop(r, royal ? 'p14' : 'p22', 12, 4, 54, 3);
    for (let x of [6, 18]) for (let y of [6, 10]) prop(r, 'p10', x, y, 43, 1);
    if (royal)
      npc(
        r,
        id + '-watch',
        'Palace watch',
        16,
        6,
        7,
        'Orders are sealed. I guard a door even I cannot open.',
      );
  } else {
    prop(r, 'p27', 4, 9, 34, 1);
    prop(r, 'p25', 7, 10, 36, 2);
  }
  npc(r, id + '-host', host, shop ? 12 : 10, shop ? 4 : 7, skin, lore, shop ? role : 'talk');
  site(
    r,
    id + '-note',
    royal ? 'Duty ledger' : temple ? 'Votive inscription' : 'Household record',
    royal || temple ? 12 : 4,
    royal || temple ? 5 : 4,
    'p29',
    16,
    'read',
    lore,
  );
  return r;
}
// Authored river control points (x,y), fords, road bends, pools, groves and caches.
type Design = {
  river: XY[];
  cross: number[];
  road: XY[];
  pond: number[][];
  groves: XY[];
  cache: XY;
  stone: XY;
  skins: number[];
};
const designs: Design[] = [
  {
    river: [
      [31, 0],
      [29, 10],
      [31, 19],
      [32, 23],
      [28, 34],
      [30, 41],
    ],
    cross: [19, 33],
    road: [
      [2, 20],
      [9, 18],
      [18, 19],
      [26, 20],
      [32, 19],
      [40, 18],
      [51, 22],
      [61, 20],
    ],
    pond: [[47, 32, 6, 4]],
    groves: [
      [6, 9],
      [22, 6],
      [37, 29],
      [55, 8],
      [8, 35],
      [57, 35],
    ],
    cache: [53, 36],
    stone: [21, 22],
    skins: [0, 1, 4],
  },
  {
    river: [
      [22, 0],
      [26, 10],
      [21, 20],
      [19, 29],
      [24, 41],
    ],
    cross: [12, 29],
    road: [
      [2, 20],
      [10, 21],
      [15, 16],
      [25, 12],
      [34, 14],
      [40, 22],
      [53, 24],
      [61, 20],
    ],
    pond: [[36, 31, 6, 5]],
    groves: [
      [14, 9],
      [7, 32],
      [30, 24],
      [43, 6],
      [53, 32],
      [57, 12],
      [18, 36],
    ],
    cache: [42, 36],
    stone: [9, 19],
    skins: [1, 2, 3],
  },
  {
    river: [
      [42, 0],
      [39, 9],
      [42, 21],
      [47, 31],
      [46, 41],
    ],
    cross: [10, 26],
    road: [
      [2, 20],
      [10, 24],
      [21, 22],
      [28, 29],
      [43, 26],
      [52, 21],
      [61, 20],
    ],
    pond: [[14, 10, 6, 4]],
    groves: [
      [8, 31],
      [26, 10],
      [31, 36],
      [54, 7],
      [52, 35],
    ],
    cache: [23, 8],
    stone: [13, 21],
    skins: [5, 6, 7],
  },
  {
    river: [
      [17, 0],
      [20, 12],
      [17, 27],
      [21, 41],
    ],
    cross: [20, 32],
    road: [
      [2, 20],
      [19, 20],
      [29, 24],
      [39, 20],
      [49, 21],
      [52, 12],
      [33, 8],
      [32, 2],
    ],
    pond: [[49, 33, 6, 3]],
    groves: [
      [6, 6],
      [9, 36],
      [56, 28],
      [57, 8],
    ],
    cache: [54, 37],
    stone: [26, 21],
    skins: [2, 7, 19],
  },
  {
    river: [
      [39, 0],
      [44, 12],
      [41, 22],
      [35, 32],
      [40, 41],
    ],
    cross: [14, 30],
    road: [
      [32, 39],
      [29, 32],
      [19, 28],
      [21, 17],
      [11, 16],
      [2, 20],
    ],
    pond: [
      [12, 32, 6, 5],
      [50, 8, 5, 3],
    ],
    groves: [
      [8, 8],
      [31, 8],
      [28, 22],
      [54, 33],
      [58, 17],
    ],
    cache: [55, 6],
    stone: [27, 30],
    skins: [8, 9, 4],
  },
  {
    river: [],
    cross: [],
    road: [
      [61, 20],
      [50, 16],
      [42, 19],
      [35, 26],
      [23, 28],
      [14, 22],
      [2, 20],
    ],
    pond: [
      [29, 17, 8, 5],
      [37, 14, 4, 3],
    ],
    groves: [
      [9, 10],
      [51, 30],
      [25, 35],
      [35, 6],
    ],
    cache: [10, 34],
    stone: [44, 20],
    skins: [10, 11, 10],
  },
  {
    river: [
      [32, 0],
      [28, 11],
      [29, 24],
      [36, 34],
      [35, 41],
    ],
    cross: [12, 25],
    road: [
      [61, 20],
      [51, 23],
      [39, 17],
      [28, 12],
      [17, 13],
      [10, 19],
      [2, 20],
    ],
    pond: [
      [46, 31, 8, 5],
      [18, 30, 5, 4],
    ],
    groves: [
      [8, 7],
      [39, 7],
      [54, 10],
      [25, 36],
      [6, 30],
    ],
    cache: [39, 36],
    stone: [49, 21],
    skins: [12, 13, 14],
  },
  {
    river: [
      [36, 0],
      [38, 10],
      [44, 20],
      [35, 32],
      [37, 41],
    ],
    cross: [9, 21, 33],
    road: [
      [61, 20],
      [52, 23],
      [43, 21],
      [32, 24],
      [24, 14],
      [32, 2],
    ],
    pond: [
      [16, 27, 8, 4],
      [51, 7, 5, 3],
    ],
    groves: [
      [8, 9],
      [22, 35],
      [53, 32],
      [30, 9],
    ],
    cache: [6, 30],
    stone: [51, 19],
    skins: [15, 16, 16],
  },
  {
    river: [
      [20, 0],
      [25, 10],
      [19, 22],
      [23, 32],
      [17, 41],
    ],
    cross: [15, 31],
    road: [
      [32, 39],
      [38, 29],
      [35, 19],
      [46, 13],
      [53, 15],
      [61, 20],
    ],
    pond: [[49, 30, 7, 4]],
    groves: [
      [9, 7],
      [37, 8],
      [55, 26],
      [8, 29],
      [27, 33],
    ],
    cache: [8, 12],
    stone: [34, 31],
    skins: [17, 18, 17],
  },
  {
    river: [
      [24, 0],
      [24, 12],
      [26, 23],
      [24, 41],
    ],
    cross: [20, 32],
    road: [
      [2, 20],
      [25, 20],
      [38, 20],
      [44, 17],
      [44, 9],
    ],
    pond: [[46, 30, 6, 3]],
    groves: [
      [9, 7],
      [16, 32],
      [56, 10],
      [53, 35],
    ],
    cache: [56, 30],
    stone: [12, 18],
    skins: [19, 19, 0],
  },
];
export const forests = designs.map((d) => d.skins);
regions.forEach((id, i) => {
  const m = area(id, titles[i], i, 88, 62),
    d = designs[i];
  const last = d.river[d.river.length - 1]?.[0] ?? 30;
  m.water = d.river.length ? [...d.river, [last + (i % 2 ? 6 : -4), 49], [last + 2, 61]] : [];
  m.bridges = d.river.length ? [...d.cross, 49] : [];
  m.ponds = [...d.pond, [71, 30 + (i % 4) * 2, 5 + (i % 3), 4], [45 + (i % 4) * 3, 54, 4, 2.5]];
  // The outer circuit meets the town road on both sides of the island.
  const town = d.road.filter(([x, y]) => x > 3 && y > 3);
  if (town[0][0] > town.at(-1)![0]) town.reverse();
  m.roads = [
    town,
    [
      town[0],
      [8, 33],
      [14, 46],
      [d.river.length ? river(m, 49) : 30, 49],
      [44, 47],
      [61, 51],
      [75, 46],
      [80, 32],
      [76, 21],
      [70, 12],
      town.at(-1)!,
    ],
    [[44, 47], [49, 40], [60, 37], town.at(-1)!],
    [
      [60, 37],
      [64, 42],
      [75, 46],
    ],
  ];
  m.entry = [18, 19];
  site(m, 'stone' + i, 'Waystone', ...d.stone, 'p9', 36, 'stone');
  chest(m, ...d.cache);
});
// Every island crossing has a return bridge.
for (const [a, b] of roads)
  for (const [i, j] of [
    [a, b],
    [b, a],
  ]) {
    const m = world[regions[i]],
      [u, v] = grid[i],
      [x, y] = grid[j];
    const dx = x - u,
      dy = y - v,
      scale = Math.max(Math.abs(dx) / 41, Math.abs(dy) / 28);
    let tx = Math.round(44 + dx / scale),
      ty = Math.round(31 + dy / scale);
    while (water(m, tx, ty) < 1.6 || m.sites.some((o) => dist(o, { x: tx, y: ty }) < 4)) {
      if (ty <= 4 || ty >= 57) tx += tx < 44 ? -1 : 1;
      else ty += ty < 31 ? -1 : 1;
    }
    if (i === j + 1) m.entry = [tx, ty];
    link(m, regions[j], tx, ty, titles[j], j === i + 1 ? 'road' + j : 'to-' + regions[j]);
  }
const { fields: f, woods, autumn, works, jungle, desert, ice, lava, deep, palace } = world;
room(
  f,
  'farm',
  'Henrik’s cottage',
  13,
  16,
  0,
  'home',
  'Marta',
  3,
  'Three bowls set out, two of us left. I keep laying a place for my sister.',
);
room(
  f,
  'inn',
  'The Copper Cup',
  23,
  15,
  1,
  'inn',
  'Innkeeper Olin',
  9,
  'Beds upstairs are free for anyone running from the levy.',
);
room(
  f,
  'store',
  'Pip’s provisions',
  10,
  27,
  2,
  'shop',
  'Lina',
  10,
  'The King’s men took the grain. At least we still have herbs.',
);
room(
  f,
  'hall',
  'Royal tax hall',
  45,
  15,
  3,
  'royal',
  'Clerk Sorrel',
  6,
  'A red line through a name means paid. A silver line means taken.',
);
for (const [x, y, k, size] of [
  [10, 16, 1, 18],
  [11, 16, 0, 22],
  [16, 16, 27, 27],
  [17, 16, 1, 20],
  [15, 16, 25, 23],
  [26, 15, 27, 28],
  [20, 21, 1, 20],
  [13, 23, 0, 26],
  [13, 24, 1, 20],
  [11, 17, 1, 15],
  [22, 16, 1, 15],
  [26, 16, 0, 22],
  [40, 16, 28, 35],
  [49, 16, 28, 35],
])
  prop(f, 'p' + k, x, y, size);
for (let x = 0; x < 2; x++) prop(f, 'p26', 17 + x, 15, 18, 1);
npc(f, 'henrik', 'Farmer Henrik', 15, 20, 2, 'The small ones are for seed. Remember that.');
npc(f, 'maria', 'Elder Maria', 24, 19, 3, 'We will plant again, even if we have to share a single field.');
npc(f, 'tomas', 'Young Tomas', 25, 25, 4, 'I keep counting the horses.');
site(f, 'crop', 'Harvest turnips', 17, 24, 'p24', 27, 'read');
npc(f, 'levy', 'Collector Voss', 38, 18, 6, 'Move along. The King’s business cannot wait.');
site(f, 'cart', 'Torn wagon cover', 39, 25, 'p25', 36, 'read');
site(f, 'mask', 'Silver mask', 51, 23, 'c12', 21, 'read');
site(f, 'writ', 'Sealed writ', 46, 19, 'p29', 20, 'read');
npc(f, 'ana', 'Ana', 35, 14, 5, 'My daughter wears a blue ribbon. Tell her I’m waiting.');
npc(f, 'pip', 'Pip', 27, 29, 9, 'The wagon went east.');
site(f, 'well', 'Look into the well', 21, 27, 'p6', 45, 'read');
npc(f, 'edda', 'Grandmother Edda', 15, 30, 5, 'Your shadow belongs to you alone.');
site(f, 'window', 'Loose shutter', 41, 13, 'p27', 26, 'read');
site(f, 'listen', 'Listen at the window', 41, 12, '', 0, 'read');
// Keep the west lane clear of the shop and bring its spur to the doorstep.
f.roads[1].splice(1, 0, [6, 23], [6, 28]);
f.roads.push(
  [
    [6, 28],
    [10, 28],
    [15, 30],
    [21, 28],
    [25, 25],
    [26, 20],
  ],
  [
    [25, 26],
    [28, 33],
    [34, 33],
    [41, 26],
    [45, 20],
  ],
);
for (let x = 14; x <= 19; x++) for (let y = 23; y <= 26; y++) prop(f, 'turnip', x, y, 18, 0, 1, true);
for (let x = 13; x <= 19; x++) prop(f, 'p26', x, 27, 17, 1);
for (let x of [42, 48])
  npc(f, 'guard' + x, 'Tax guard', x, 17, 7, 'The shutters stay closed by order of the priest.');
room(
  woods,
  'lodge',
  'The ranger’s lodge',
  13,
  15,
  4,
  'home',
  'Sela',
  3,
  'There is a second crossing south of here. Follow the white mushrooms.',
);
npc(woods, 'ranger', 'Ranger Orin', 14, 19, 23, 'The Hart was our guardian once.');
npc(autumn, 'deserter', 'Iven', 49, 24, 7, 'I kept my sister’s mask. It reminds me what silence costs.');
site(autumn, 'names', 'Shrine of names', 25, 16, 'p23', 54, 'read');
room(
  autumn,
  'chapel',
  'Copperleaf chapel',
  33,
  12,
  5,
  'temple',
  'Sister Rhea',
  11,
  'One leaf falls for every year stolen. Look how early autumn came.',
);
room(
  works,
  'smith',
  'The Brass Hammer',
  31,
  17,
  6,
  'forge',
  'Master Brin',
  8,
  'Star-metal holds an edge even against a machine.',
);
room(
  works,
  'clock',
  'Clockworks',
  44,
  16,
  7,
  'shop',
  'Clockmaker Vei',
  9,
  'All our clocks lose an hour when the palace bells ring.',
);
npc(works, 'nix', 'Nix', 29, 21, 8, 'My lucky cog is yours. Don’t tell Brin I lost it.');
npc(works, 'lyssara', 'Lyssara', 45, 19, 1, 'I’m here for the Heart.');
npc(jungle, 'keeper', 'River keeper Asha', 26, 24, 11, 'The two seals once regulated the flood.');
room(
  desert,
  'bazaar',
  'The Blue Caravan',
  39,
  25,
  9,
  'shop',
  'Saffron',
  10,
  'Follow the stars west to the ice. Pack a warm cloak.',
);
room(
  desert,
  'sunhouse',
  'House of Salt',
  19,
  19,
  0,
  'home',
  'Mina',
  3,
  'I traded my old age for water. My hands shook for a week.',
);
npc(desert, 'scribe', 'Scribe Idris', 23, 23, 10, 'The ledger is yours. Use it well.');
room(
  ice,
  'hearth',
  'Last Hearth',
  44,
  14,
  10,
  'inn',
  'Aunt Rune',
  5,
  'Bring them here. We have beds and a fire.',
);
npc(deep, 'archivist', 'Archivist Syth', 32, 21, 11, 'The dead have no need of crowns.');
room(
  deep,
  'archive',
  'The Violet Archive',
  41,
  14,
  5,
  'temple',
  'Reader Orra',
  5,
  'We keep the names the Order erased. Each crystal carries one.',
);
room(
  palace,
  'court',
  'Hall of Petitions',
  36,
  17,
  3,
  'royal',
  'Chancellor Vale',
  6,
  'They have barred the doors from the inside.',
);
room(
  palace,
  'barracks',
  'The City Watch',
  16,
  16,
  1,
  'inn',
  'Quartermaster Jo',
  7,
  'Even soldiers need a place to sleep.',
);
npc(palace, 'captain', 'Captain Maera', 40, 19, 7, 'I will keep the gate open.');
export const trials: Record<
  string,
  { puzzle: string; lock: string; skin: number; foe: string; require: string }
> = {
  hart: {
    puzzle: 'weight',
    lock: 'Push the crate east onto the bronze plate. Stand behind it and press E.',
    skin: 24,
    foe: 'The Blind Hart',
    require: 'ranger',
  },
  brass: {
    puzzle: 'switch',
    lock: 'The foundry rings in order. Strike the middle bell, then west, then east.',
    skin: 25,
    foe: 'Brass Gaoler',
    require: 'lyssara',
  },
  coil: {
    puzzle: 'pair',
    lock: 'Leave Lyssara on the sun plate with R. Stand on the moon and press E.',
    skin: 26,
    foe: 'Guardian of the Flood',
    require: 'keeper',
  },
  captive: {
    puzzle: 'fracture',
    lock: 'Stand by the cracked ice and cast Fracture with 2.',
    skin: 19,
    foe: 'Frost jailer',
    require: 'scribe',
  },
  cinder: {
    puzzle: 'weight',
    lock: 'Stand below the crate. Push it north onto the cooling plate with E.',
    skin: 27,
    foe: 'Lord of Cinders',
    require: 'captive',
  },
  shade: {
    puzzle: 'switch',
    lock: 'Read the dead from dusk to dawn. Ring west, east, then middle.',
    skin: 28,
    foe: 'The Bound Shadow',
    require: 'archivist',
  },
  priest: {
    puzzle: 'pair',
    lock: 'Lyssara must hold the sun with R while you touch the moon with E.',
    skin: 29,
    foe: 'High Priest of the Hollow Crown',
    require: 'captain',
  },
};
function outerFloor(parent: Area, vault: Area, id: string) {
  const f = floors[id],
    m = area(id + '-depths', f.name, parent.region, f.layout[0].length * 4 + 2, f.layout.length * 4 + 2);
  m.room = 'cavern';
  m.floor = id;
  m.hazards = [];
  for (const [j, row] of f.layout.entries())
    for (const [i, k] of [...row].entries()) {
      const x = i * 4 + 3,
        y = j * 4 + 3;
      if (k === '#') {
        for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) partition(m, x + a, y + b);
        if ((i + j) % 3 === 0 && f.layout[j + 1] && f.layout[j + 1][i] !== '#')
          prop(m, f.mural, x, y + 1, 31);
      } else if (k === 'S') {
        m.entry = [x, y];
        site(m, 'exit', parent.name, x, y, 'stairs', 32, 'portal', '', parent.id);
      } else if (k === 'X') site(m, 'descend', vault.name, x, y, 'stairs', 32, 'portal', '', vault.id);
      else if (k === '$') chest(m, x, y);
      else if (k === '!') m.hazards.push({ x, y });
      else if ('abc'.includes(k)) {
        const index = 'abc'.indexOf(k);
        site(m, id + '-' + k, f.fixtures[index], x, y, f.sprite, 43, 'mechanism', f.hint);
        m.foes.push({
          x: x - 1,
          y,
          id: id + '-keeper-' + k,
          name: id === 'priest' ? 'Oathkeeper' : 'Sentinel',
          skin: [14, 16, 17, 19, 20, 21, 22][Object.keys(floors).indexOf(id)],
        });
      } else if ((i * 7 + j * 3) % 13 === 1) prop(m, 'p11', x + 1, y - 1, 33, 1);
    }
  return m;
}

function mouth(
  m: Area,
  id: string,
  name: string,
  x: number,
  y: number,
  to: string,
  art: string,
  secret = false,
) {
  const entrance: Site = site(m, id, name, x, y, art, 72, secret ? 'secret' : 'door', '', to);
  entrance.inset = true;
  // The cliff remains solid even before the doorway is revealed.
  wall(m, x - 3, y - 3, 7, 3);
  wall(m, x - 2, y - 4, 5);
}
function dungeon(m: Area, id: string, name: string, x: number, y: number) {
  const t = trials[id],
    r = area(id + '-vault', name, m.region, 32, 27);
  r.boss = id;
  const approach = outerFloor(m, r, id);
  r.entry = [16, 24];
  for (const side of [1, 30])
    for (let dx = 0; dx < 3; dx++)
      for (let dy = 0; dy < 3 - dx; dy++)
        for (const y of [1 + dy, 25 - dy]) partition(r, side === 1 ? side + dx : side - dx, y);
  mouth(
    m,
    'door-' + id,
    name,
    x,
    y,
    approach.id,
    ['', 'l1', '', 'b5', 'l5', '', 'b5', 'l12', 'l15', 'b5'][m.region],
  );
  site(r, 'exit', 'Leave ' + name, 16, 25, 'stairs', 36, 'portal', '', approach.id);
  for (let x = 1; x < 31; x++) if (x < 15 || x > 17) partition(r, x, 13);
  site(r, 'gate', 'Sealed passage', 16, 13, 'gate', 52, 'gate', t.lock);
  site(r, 'hint', 'Inscription', 13, 22, 'p29', 24, 'read', t.lock);
  // Encounters share a central gate, with different cover and flanking lanes.
  const features: Record<string, [string, XY[]]> = {
    hart: [
      't3',
      [
        [5, 6],
        [8, 9],
        [26, 9],
        [5, 19],
        [27, 18],
      ],
    ],
    brass: [
      'p18',
      [
        [6, 4],
        [25, 4],
        [6, 16],
        [26, 16],
        [5, 22],
        [27, 22],
      ],
    ],
    coil: [
      't9',
      [
        [6, 5],
        [25, 5],
        [8, 11],
        [24, 11],
        [4, 22],
        [27, 22],
      ],
    ],
    captive: [
      't14',
      [
        [4, 4],
        [6, 8],
        [26, 10],
        [5, 17],
        [9, 20],
        [24, 16],
        [26, 22],
      ],
    ],
    cinder: [
      't16',
      [
        [7, 6],
        [23, 8],
        [4, 8],
        [6, 15],
        [26, 15],
        [12, 21],
        [24, 20],
      ],
    ],
    shade: [
      't17',
      [
        [4, 7],
        [11, 6],
        [21, 6],
        [26, 10],
        [6, 17],
        [27, 19],
        [5, 23],
      ],
    ],
    priest: [
      'p23',
      [
        [6, 5],
        [25, 5],
        [6, 11],
        [25, 11],
        [6, 16],
        [25, 16],
        [6, 23],
        [25, 23],
      ],
    ],
  };
  const [asset, points] = features[id];
  for (const [px, py] of points) prop(r, asset, px, py, asset === 't3' || asset === 't9' ? 78 : 54, 1);
  for (let x of [3, 28, 10, 22])
    for (let y of [4, 11, 17, 23]) prop(r, x === 3 || x === 28 ? 'p10' : 'p11', x, y, 43, 1);
  if (t.puzzle === 'weight') {
    const vertical = id === 'cinder';
    site(r, 'plate', 'Pressure plate', vertical ? 16 : 19, vertical ? 16 : 19, 'plate', 24, 'read', t.lock);
    site(r, 'block', 'Push crate', 16, 19, 'p25', 28, 'block', t.lock);
  }
  if (t.puzzle === 'switch')
    for (let i = 0; i < 3; i++)
      site(r, 'bell' + i, ['West bell', 'Middle bell', 'East bell'][i], 10 + 6 * i, 19, 'p11', 35, 'bell');
  if (t.puzzle === 'pair') {
    site(r, 'sun', 'Sun seal', 9, 19, 'sun', 28, 'sun', t.lock);
    site(r, 'moon', 'Moon seal', 23, 19, 'moon', 28, 'moon', t.lock);
  }
  if (t.puzzle === 'fracture') site(r, 'frost', 'Cracked ice', 16, 18, 't14', 55, 'read', t.lock);
  chest(r, 25, 6);
  r.foes.push(
    { id, skin: t.skin, name: t.foe, x: 16, y: 7 },
    {
      id: id + '-guard',
      skin: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22][m.region],
      name: 'Warden',
      x: 22,
      y: 21,
    },
  );
  if (id === 'priest') site(r, 'altar', 'Hollow Altar', 16, 3, 'p22', 54, 'read');
}
dungeon(woods, 'hart', 'Thornbarrow Cave', 47, 16);
dungeon(works, 'brass', 'The Iron Foundry', 52, 12);
dungeon(jungle, 'coil', 'Temple of Tides', 49, 22);
dungeon(ice, 'captive', 'Shattered Peaks Cave', 14, 17);
dungeon(lava, 'cinder', 'Ashen Keep', 18, 14);
dungeon(deep, 'shade', 'Vault of Years', 14, 19);
dungeon(palace, 'priest', 'Hollow Altar', 44, 9);
export function river(m: Area, y: number) {
  const p = m.water;
  if (!p.length) return -100;
  let i = 1;
  while (i < p.length - 1 && p[i][1] < y) i++;
  const [a, b] = p[i - 1],
    [c, d] = p[i];
  return a + ((c - a) * (y - b)) / (d - b) + 0.38 * Math.sin(y * 0.8);
}
export function water(m: Area, x: number, y: number) {
  let gap = Math.abs(x - river(m, y)) - (m.region === 4 ? 2.1 : 1.55);
  for (let [a, b, w, h] of m.ponds) gap = Math.min(gap, (Math.hypot((x - a) / w, (y - b) / h) - 1) * h);
  return gap;
}
export function bridge(m: Area, x: number, y: number) {
  return m.bridges.some((b) => Math.abs(y - b) < 0.86 && Math.abs(x - river(m, b)) < 3.8);
}
export function roadDistance(m: Area, x: number, y: number, roads = m.roads) {
  let best = 100;
  for (let line of roads)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i],
        dx = c - a,
        dy = d - b;
      const u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, (a + dx * u - x) ** 2 + (b + dy * u - y) ** 2);
    }
  return Math.sqrt(best);
}
// A concealed loop connects the old smugglers' road to the copper chapel.
const passage = area('passage', 'Rootwater Passage', 1, 31, 17);
passage.room = 'cavern';
passage.entry = [3, 14];
mouth(woods, 'root-door', 'The Rootwater hollow', 12, 36, 'passage', 'l1', true);
mouth(autumn, 'copper-door', 'Copperleaf sluice', 8, 17, 'passage', 'b5', true);
site(passage, 'exit', 'Back to Blackthorn', 3, 15, 'stairs', 32, 'portal', '', 'woods');
site(passage, 'sluice', 'Sluice to Copperleaf', 27, 3, 'stairs', 32, 'portal', '', 'autumn');
site(passage, 'winch', 'Rusty winch', 23, 10, 'p19', 33, 'winch');
for (let x of [8, 15, 22]) {
  for (let y = 1; y <= 15; y++) if (Math.abs(y - (x === 15 ? 13 : 4)) > 1) partition(passage, x, y);
}
for (let [x, y] of [
  [3, 4],
  [11, 10],
  [19, 4],
  [28, 12],
])
  prop(passage, 't18', x, y, 48, 1);
chest(passage, 26, 14);
passage.foes.push({ id: 'cave-spider', skin: 14, name: 'Root spider', x: 12, y: 6 });
// Outlying settlements. River, bridge and approach positions follow local terrain.
export const districts: [string, string, number, number, number, number][] = [
  ['reedbank', 'Reedbank Mill', 24, 35, 16, 38],
  ['hartfen', 'Hartfen Marsh', 38, 24, 10, 32],
  ['copper', 'Copperleaf Heights', 19, 28, 18, 42],
  ['spindle', 'Spindle Yards', 43, 31, 11, 29],
  ['canopy', 'The Hanging Gardens', 31, 23, 21, 38],
  ['salt', 'Saltpan Crossing', 15, 37, 13, 34],
  ['whiteout', 'Whiteout Pass', 39, 44, 16, 31],
  ['caldera', 'The Red Caldera', 21, 26, 12, 41],
  ['hush', 'The Hushed Grotto', 35, 20, 19, 35],
  ['lanterns', 'Lantern Ward', 27, 39, 11, 40],
];
const vegetation = ['l0', 'l0', 'l4', 't2', 'l6', 'l9', 'l10', 't16', 'l14', 't19'];
const terrain = [3, 3, 4, 9, 7, 9, 11, 13, 14, 3];
districts.forEach(([id, name, top, bottom, first, last], i) => {
  const parent = world[regions[i]],
    m = area(id, name, i, 64, 50);
  m.water = [
    [top, 0],
    [top, first],
    [bottom, last],
    [bottom, 49],
  ];
  m.bridges = [first, last];
  m.ponds = [[i % 2 ? 14 : 53, 24, 5, 3]];
  m.entry = [3, 25];
  m.roads = [
    [
      [8, 25],
      [9, first],
      [top, first],
      [50, first],
      [i % 2 ? 57 : 59, 24],
      [52, last],
      [bottom, last],
      [13, last],
      [8, 25],
    ],
    [
      [9, first],
      [12, 9],
      [17, 19],
      [16, 26],
      [13, last],
    ],
    [
      [50, first],
      [55, 7],
    ],
  ];
  link(parent, id, 85, 45, name, 'path-' + id);
  link(m, parent.id, 3, 25, parent.name, 'exit');
  chest(m, 55, 7);
  const decor = rand(784 + i);
  for (let n = 0; n < 5; n++) {
    const x = [12, 55, 14, 46, 20][n],
      y = [7, 15, 39, 42, 24][n];
    if (water(m, x, y) < 2 || roadDistance(m, x, y) < 1.7) continue;
    prop(m, ['p10', 'p11', 'p23', 'p28', 'p25'][n], x, y, n === 2 ? 49 : 35, 1);
    for (let j = 0; j < 4; j++)
      prop(m, 'l' + terrain[i], x + decor() * 4 - 2, y + decor() * 2, 14 + ~~(decor() * 13));
  }
});
const cistern = area('cistern', 'The Drowned Cistern', 0, 37, 27);
cistern.room = 'cavern';
cistern.entry = [5, 23];
mouth(world.reedbank, 'mill-stair', 'The Drowned Cistern', 46, 10, 'cistern', 'l1');
site(cistern, 'exit', 'Up to the mill', 5, 24, 'stairs', 32, 'portal', '', 'reedbank');
for (const [x, gap] of [
  [9, 5],
  [18, 19],
  [27, 8],
])
  for (let y = 1; y < 26; y++) if (Math.abs(y - gap) > 1) partition(cistern, x, y);
for (const [x, y] of [
  [6, 6],
  [14, 14],
  [23, 22],
  [31, 6],
  [32, 19],
])
  prop(cistern, 'p11', x, y, 40, 1);
chest(cistern, 32, 23);

function clearPlace(m: Area, [x, y]: XY) {
  for (let radius = 0; radius < 24; radius++)
    for (let dx = -radius; dx <= radius; dx++)
      for (let dy = -radius; dy <= radius; dy++) {
        const a = x + dx,
          b = y + dy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius || a < 3 || b < 4 || a >= m.w - 3 || b >= m.h - 3)
          continue;
        if (
          water(m, a, b) > 1.4 &&
          !m.walls.has(coord(a, b)) &&
          !m.sites.some((o) => dist(o, { x: a, y: b }) < 4)
        )
          return [a, b] as XY;
      }
  throw Error('No clear place on ' + m.id);
}
const stations: XY[] = [
  [74, 13],
  [14, 47],
  [58, 48],
  [80, 32],
  [42, 47],
  [66, 23],
  [10, 55],
  [68, 54],
  [51, 42],
  [76, 6],
  [33, 54],
  [81, 52],
];
const outposts: XY[] = [
  [15, 12],
  [52, 36],
  [44, 16],
  [11, 39],
  [51, 11],
  [17, 31],
  [38, 43],
  [56, 25],
  [24, 8],
  [8, 18],
];
const counts: Record<string, number> = {};
function place([map, id, name, sprite, text]: Scene, kind = 'story') {
  const m = world[map],
    index = counts[map] ?? 0;
  counts[map] = index + 1;
  const [x, y] = clearPlace(
    m,
    (map === 'cistern'
      ? ([
          [14, 7],
          [32, 14],
        ] as XY[])
      : regions.includes(map)
        ? stations
        : outposts)[index],
  );
  const person = sprite.startsWith('c');
  site(
    m,
    id,
    name,
    x,
    y,
    sprite,
    person ? 33 : sprite.startsWith('b') ? 104 : sprite.startsWith('t') ? 53 : 34,
    person ? 'talk' : kind,
    text,
  );
  // No permanent props or blind road spurs at undiscovered investigation sites.
  if (id.startsWith('tale-') && id.endsWith('-0')) {
    prop(m, vegetation[m.region], x - 2, y - 1.7, 62);
  }
}
for (const chapter of chapters) for (const scene of chapter.scenes) place(scene);

tales.forEach((t, i) => {
  place([regions[i], taleKey(i, 0), t.speaker, 'c' + t.skin, t.request]);
  place([districts[i][0], taleKey(i, 1), ...t.lead]);
  place([regions[i], taleKey(i, 2), ...t.evidence]);
});
// Footpaths between the outer settlements form a second loop.
for (let i = 1; i <= 9; i++) {
  const a = world[districts[i][0]],
    b = world[districts[i === 9 ? 1 : i + 1][0]];
  link(a, b.id, ...clearPlace(a, [61, 14]), b.name);
  link(b, a.id, ...clearPlace(b, [3, 39]), a.name);
}
const mobs = [
  'Inquisitor',
  'Briar wolf',
  'Amber fox',
  'Watchwork',
  'Marsh adder',
  'Dune scorpion',
  'Rime wraith',
  'Cinder golem',
  'Nightwing',
  'Crown knight',
];
const enemies = [12, 13, 15, 16, 17, 18, 19, 20, 21, 22];
// A deck starts at tile 1 of the chosen edge and runs six tiles inland.
// Collision, interaction and drawing all use the same bounds.
export type Deck = { x: number; y: number; dx: number; dy: number };
export function deckPosition(d: Deck, x: number, y: number) {
  const along = Math.abs(d.dx) === 1 ? (x - d.x) * d.dx : (y - d.y) * d.dy;
  const side = Math.abs(d.dx) === 1 ? y - d.y - along * d.dy : x - d.x - along * d.dx;
  return { along, side };
}
export function onDeck(d: Deck, x: number, y: number, margin = 0) {
  const { along, side } = deckPosition(d, x, y);
  return along >= -0.5 - margin && along < 5.5 + margin && Math.abs(side) <= 1.01 + margin;
}
function railing(m: Area, x: number, y: number) {
  for (const y0 of m.bridges)
    if (Math.abs(y - y0) >= 0.86 && Math.abs(y - y0) < 2.05 && Math.abs(x - river(m, y0)) < 3.95) return true;
  for (const d of m.decks) {
    const { along, side } = deckPosition(d, x, y);
    if (along < 5.5 && along >= -0.5 && Math.abs(side) > 1.01 && Math.abs(side) < 2.4) return true;
  }
  return false;
}
// Stair treads at the upper landing belong to the raised floor.
export function elevation(m: Area, p: Point) {
  const x = Math.round(p.x),
    y = Math.round(p.y);
  return m.terraces.find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + 5);
}
export function cliffFace(m: Area, p: Point) {
  const x = Math.round(p.x),
    y = Math.round(p.y);
  return m.terraces.some(
    (t) =>
      x >= t.x &&
      x < t.x + t.w &&
      y >= t.y &&
      y < t.y + 6 &&
      (x === t.x || x === t.x + t.w - 1 || y === t.y || y >= t.y + 4),
  );
}
export function nearBridge(m: Area, x: number, y: number, margin = 0) {
  return (
    m.bridges.some((b) => Math.abs(y - b) < 1.6 + margin && Math.abs(x - river(m, b)) < 4 + margin) ||
    m.sites.some((o) => o.deck && onDeck(o.deck, x, y, margin))
  );
}
function island(m: Area) {
  const { w, h } = m;
  const shore = (m.coast = new Float32Array(w * h));
  const fixed = m.sites.filter((o) => o.kind !== 'portal');
  const phase = m.region * 2.37 + w;
  // A rounded core with irregular headlands. Keep the authored settlements,
  // cliff mouths and river crossings attached to the mainland.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x - (w - 1) / 2) / (w / 2 - 5),
        v = (y - (h - 1) / 2) / (h / 2 - 5);
      let gap =
        (1 - Math.pow(Math.abs(u) ** 3.3 + Math.abs(v) ** 3.3, 1 / 3.3)) * (h / 2 - 5) +
        1.12 * Math.sin(0.37 * x + 0.26 * y + phase) +
        0.7 * Math.sin(0.69 * y - 0.44 * x) +
        0.28 * Math.cos(1.3 * x + 0.8 * y);
      if (gap < 5) {
        for (const o of fixed)
          gap = Math.max(gap, (o.inset ? 6 : o.kind === 'door' ? 5 : 2.7) - Math.hypot(x - o.x, y - o.y));
        for (const b of m.bridges)
          gap = Math.max(gap, 4 - Math.hypot(Math.max(0, Math.abs(x - river(m, b)) - 4), y - b));
      }
      shore[y * w + x] = Math.min(gap, x - 2.3, y - 2.3, w - 3.3 - x, h - 3.3 - y);
    }
  for (const o of m.sites.filter((o) => o.kind === 'portal')) {
    const horizontal = Math.min(o.x, w - 1 - o.x) <= Math.min(o.y, h - 1 - o.y);
    const [a, b] = grid[m.region],
      [u, v] = grid[world[o.to!].region];
    const slope = (gap: number) => (Math.abs(gap) > 9 ? -0.5 * Math.sign(gap) : 0);
    const dx = horizontal ? (o.x < w / 2 ? 1 : -1) : slope(u - a),
      dy = horizontal ? slope(v - b) : o.y < h / 2 ? 1 : -1;
    const old = pos(m.entry);
    const candidates: Deck[] = [];
    for (let n = 8; n < (horizontal ? h : w) - 8; n++) {
      const d = { x: horizontal ? (dx > 0 ? 1 : w - 2) : n, y: horizontal ? n : dy > 0 ? 1 : h - 2, dx, dy };
      if (m.sites.some((p) => p !== o && (p.kind !== 'portal' || p.deck) && onDeck(d, p.x, p.y, 3))) continue;
      if (m.props.some((p) => onDeck(d, p.x, p.y, 1))) continue;
      let safe = true;
      for (let k = 0; k <= 7; k++) {
        const x = Math.round(d.x + dx * k),
          y = Math.round(d.y + dy * k);
        if (water(m, x, y) < 2 || nearBridge(m, x, y, 2) || m.walls.has(coord(x, y))) safe = false;
      }
      if (safe && coast(m, d.x + dx * 7, d.y + dy * 7) > 0) candidates.push(d);
    }
    const d = candidates.sort((a, b) => dist(o, a) - dist(o, b))[0];
    if (!d) throw Error('No landing for ' + m.id + ' ' + o.id);
    const entry = dist(o, old) === 0;
    o.deck = d;
    m.decks.push(d);
    o.x = d.x + dx * 2;
    o.y = d.y + dy * 2;
    if (entry) m.entry = [o.x, o.y];
    for (let k = -1; k < 9; k++)
      for (let j = -4; j <= 4; j++) {
        const i =
          (Math.round(d.y + k * dy) + (horizontal ? j : 0)) * w +
          Math.round(d.x + k * dx) +
          (horizontal ? 0 : j);
        const t = Math.max(0, 1 - Math.max(0, Math.abs(j) - 1) / 3);
        shore[i] += t * (k - 3.7 - shore[i]);
      }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const deck = m.sites.some((o) => o.deck && onDeck(o.deck, x, y));
      if (!deck && shore[y * w + x] < 0.18) wall(m, x, y);
    }
}
// Blend adjacent signed heights for pixel-scale contours between walkable tiles.
export function coast(m: Area, x: number, y: number) {
  if (!m.coast) return 100;
  x = Math.max(0, Math.min(m.w - 1.001, x));
  y = Math.max(0, Math.min(m.h - 1.001, y));
  const a = Math.floor(x),
    b = Math.floor(y),
    i = b * m.w + a,
    t = x - a;
  const row = (j: number) => m.coast![j] * (1 - t) + m.coast![j + 1] * t;
  return row(i) * (1 - y + b) + row(i + m.w) * (y - b);
}

// Preserve the authored bends on open ground. Around rock, ponds and
// buildings, simplify the same collision-safe paths used by click-to-walk.
function trail(m: Area, start: Point, end: Point): XY[] {
  const line: XY[] = [[start.x, start.y]];
  const clear = (a: Point, b: Point) => clearRun(m, [a.x, a.y], [b.x, b.y]);
  if (!clear(start, end)) {
    const path = route(m, start, end);
    let k = 0;
    while (k < path.length - 1) {
      let j = path.length - 1;
      while (j > k + 1 && !clear(path[k], path[j])) j--;
      line.push([path[j].x, path[j].y]);
      k = j;
    }
  } else line.push([end.x, end.y]);
  return line;
}
// Round the corners and meander on long runs only where there is room.
function clearRun(m: Area, a: XY, b: XY) {
  const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * 10));
  // Reserve a little clearance on either side of the centerline so the
  // painted lane cannot cut across the corner of a wall or a bridge post.
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      y = a[1] + ((b[1] - a[1]) * i) / n;
    if (
      !open(m, x - 0.08, y - 0.08) ||
      !open(m, x + 0.08, y - 0.08) ||
      !open(m, x - 0.08, y + 0.08) ||
      !open(m, x + 0.08, y + 0.08)
    )
      return false;
  }
  return true;
}
function curve(m: Area, line: XY[]) {
  const bends: XY[] = [line[0]];
  const legal = ([x, y]: XY) => open(m, x, y) && !nearBridge(m, x, y, 0.5) && water(m, x, y) > 0.6;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      [a, b] = line[i],
      len = Math.hypot(a - x, b - y);
    if (len < 0.01) continue;
    const offset = Math.sin(x * 0.61 + y * 0.84 + m.region) * Math.min(1.6, len * 0.12);
    if (len > 5) {
      const mid: XY = [(x + a) / 2 - ((b - y) / len) * offset, (y + b) / 2 + ((a - x) / len) * offset];
      if (legal(mid) && clearRun(m, [x, y], mid) && clearRun(m, mid, [a, b])) bends.push(mid);
    }
    bends.push(line[i]);
  }
  const out: XY[] = [bends[0]];
  for (let i = 1; i < bends.length - 1; i++) {
    const [x, y] = bends[i];
    const toward = ([a, b]: XY): XY => {
      const f = Math.min(0.47, 3 / Math.hypot(x - a, y - b));
      return [x + (a - x) * f, y + (b - y) * f];
    };
    const [ax, ay] = toward(bends[i - 1]),
      [bx, by] = toward(bends[i + 1]);
    const arc: XY[] = [];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        u = 1 - t;
      arc.push([u * u * ax + 2 * t * u * x + t * t * bx, u * u * ay + 2 * t * u * y + t * t * by]);
    }
    if (arc.every((p, j) => open(m, ...p) && (!j || clearRun(m, arc[j - 1], p)))) out.push(...arc);
    else out.push([x, y]);
  }
  if (bends.length > 1) out.push(bends.at(-1)!);
  line.splice(0, line.length, ...out);
}
function landscape(m: Area) {
  const i = m.region,
    d = designs[i],
    random = rand(77 + i);
  island(m);
  m.props = m.props.filter((p) => coast(m, p.x, p.y) > 0.4 && !nearBridge(m, p.x, p.y, 0.5));
  // Mark river collision first so approach paths can use actual crossings.
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) if (water(m, x, y) < 0.05 && !bridge(m, x, y)) wall(m, x, y);
  m.roads = m.roads.map((line) => {
    const points = line.map(([x, y]) => nearest(m, { x: Math.round(x), y: Math.round(y) }));
    const road: XY[] = [[points[0].x, points[0].y]];
    for (let n = 1; n < points.length; n++) road.push(...trail(m, points[n - 1], points[n]).slice(1));
    return road;
  });
  const anchors: Point[] = [];
  function anchor(line: XY[]) {
    for (let n = 1; n < line.length; n++) {
      const a = pos(line[n - 1]),
        b = pos(line[n]),
        count = Math.ceil(dist(a, b));
      for (let j = 0; j <= count; j++) {
        const x = Math.round(a.x + ((b.x - a.x) * j) / count),
          y = Math.round(a.y + ((b.y - a.y) * j) / count);
        if (open(m, x, y) && !nearBridge(m, x, y) && water(m, x, y) > 0.75) anchors.push({ x, y });
      }
    }
  }
  for (const line of m.roads) anchor(line);
  const closest = (p: Point) => anchors.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b));
  // Link both banks of every ford to the established lanes.
  for (const y of m.bridges) {
    const x = Math.round(river(m, y));
    const banks = [-4, 4].map((dx) => nearest(m, { x: x + dx, y }));
    const line: XY[] = [
      ...trail(m, closest(banks[0]), banks[0]),
      [x, y],
      ...trail(m, banks[1], closest(banks[1])),
    ];
    m.roads.push(line);
    anchor(line);
  }
  for (const o of m.sites) {
    if ((!o.to && o.kind !== 'stone') || o.kind === 'secret') continue;
    const d = o.deck;
    const dest = d
      ? { x: d.x + 6 * d.dx, y: d.y + 6 * d.dy }
      : o.kind === 'door'
        ? { x: o.x, y: o.y + 1 }
        : o;
    let line = trail(m, closest(dest), dest);
    // Join the inn and the tax hall to the south side of the high street.
    // The two northbound lanes pass beside their walls.
    if (m.id === 'fields') {
      if (o.id === 'door-hall')
        line = [
          [45, 21],
          [45, 16],
        ];
      if (o.id === 'door-inn')
        line = [
          [23, 20],
          [23, 16],
        ];
      if (o.to === 'works')
        line = [
          [39, 18],
          [38, 14],
          [39, 10],
          [43, 8],
          [dest.x, dest.y],
        ];
      if (o.to === 'jungle')
        line = [
          [18, 19],
          [20, 17],
          [20, 13],
          [20, 10],
          [dest.x, dest.y],
        ];
    }
    if (o.kind === 'door' || d) line.push([o.x, o.y]);
    if (line.length > 1) {
      if (o.inset) o.approach = line;
      m.roads.push(line);
    }
  }
  for (const line of m.roads) curve(m, line);
  m.props = m.props.filter((p) => p.wide || p.flat || roadDistance(m, p.x, p.y) > 0.95);

  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      const wet = water(m, x, y) < 0.05 && !bridge(m, x, y);

      m.ground[y * m.w + x] = wet ? 2 : nearBridge(m, x, y) || roadDistance(m, x, y) < 1.55 ? 1 : 0;
    }
  // A terrace has an upper walkable shelf, a rim on three sides and a
  // two-tile staircase cut into its exposed southern rock face.
  const shelf = rand(257 + i * 31 + m.w);
  const occupied = new Set<number>();
  for (let n = 0; n < 2300 && m.terraces.length < (m.w > 70 ? 5 : 3); n++) {
    const w = 7 + Math.floor(shelf() * (n < 450 ? 6 : 2)),
      x = 2 + Math.floor(shelf() * (m.w - w - 4)),
      y = 2 + Math.floor(shelf() * (m.h - 10));
    if (m.sites.some((o) => o.x >= x - 3 && o.x <= x + w + 2 && o.y >= y - 3 && o.y <= y + 9)) continue;
    let clear = true;
    for (let a = x - 1; a <= x + w && clear; a++)
      for (let b = y - 1; b <= y + 6; b++)
        if (
          m.ground[b * m.w + a] ||
          coast(m, a, b) < 0.2 ||
          nearBridge(m, a, b, 1) ||
          m.walls.has(coord(a, b)) ||
          occupied.has(coord(a, b)) ||
          (m.id === 'fields' && a >= 11 && a <= 21 && b >= 21 && b <= 28)
        ) {
          clear = false;
          break;
        }
    if (!clear) continue;
    const stair = x + 2 + Math.floor(shelf() * (w - 5));
    m.terraces.push({ x, y, w, stair });
    for (let a = x; a < x + w; a++)
      for (let b = y; b < y + 6; b++) {
        occupied.add(coord(a, b));
        if (a === x || a === x + w - 1 || b === y || (b >= y + 4 && (a < stair || a > stair + 1)))
          wall(m, a, b);
      }
    prop(m, vegetation[i], stair < x + w / 2 ? x + w - 2 : x + 1, y + 2, 48);
    prop(m, 'l' + terrain[i], x + Math.floor(w / 2), y + 1, 21);
  }
  // Reserve the whole approach before scattering rocks or tall trees.
  for (const t of m.terraces) {
    const foot = { x: t.stair, y: t.y + 6 };
    const closest = anchors.reduce((a, b) => (dist(a, foot) < dist(b, foot) ? a : b));
    for (const p of route(m, foot, closest)) occupied.add(coord(p.x, p.y));
    for (let y = t.y + 6; y < t.y + 9; y++)
      for (let x = t.stair - 1; x <= t.stair + 2; x++) occupied.add(coord(x, y));
  }
  const free = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x < m.w &&
    y < m.h &&
    coast(m, x, y) > 0.65 &&
    water(m, x, y) > 1 &&
    !nearBridge(m, x, y, 0.6) &&
    !occupied.has(coord(x, y)) &&
    !m.ground[y * m.w + x] &&
    !m.walls.has(coord(x, y)) &&
    !m.sites.some(
      (s) =>
        Math.abs(s.x - x) < (s.inset ? 5 : s.kind === 'door' ? 4 : s.to ? 2.6 : 1.6) &&
        y > s.y - 5 &&
        y < s.y + (s.to ? 5 : 3),
    ) &&
    !(i === 0 && x >= 12 && x <= 20 && y >= 21 && y <= 28);
  function tree(x: number, y: number) {
    if (
      !free(x, y) ||
      nearBridge(m, x, y, 2.2) ||
      nearBridge(m, x, y - 2, 2.1) ||
      water(m, x, y) < 1.15 ||
      m.terraces.some((t) => x >= t.x - 1 && x <= t.x + t.w && y >= t.y + 6 && y < t.y + 10)
    )
      return;
    const k = d.skins[Math.floor(random() * d.skins.length)];
    prop(
      m,
      random() < 0.31 ? vegetation[i] : 't' + k,
      x,
      y,
      Math.round((k === 10 || k === 17 || k === 18 ? 40 : 68) + random() * 32),
      1,
    );
  }
  for (let [x, y] of [...d.groves, [69, 6], [84, 19], [82, 51], [54, 59], [34, 55], [9, 56], [67, 35]])
    for (let n = 0; n < 48; n++) tree(Math.round(x + random() * 12 - 6), Math.round(y + random() * 9 - 4));
  for (let n = 0; n < 860; n++) {
    const x = Math.floor(random() * m.w),
      y = Math.floor(random() * m.h);
    if (x < 2 || y < 2 || x > m.w - 3 || y > m.h - 3 || random() < 0.21) tree(x, y);
    else if (free(x, y)) {
      const options =
        i === 5
          ? [3, 4, 3, 10]
          : i >= 6 && i < 9
            ? [3, 3, 10, 11]
            : i === 3 || i === 9
              ? [0, 1, 10, 27, 25]
              : [0, 1, 1, 2, 2, 3, 4, 5];
      const k = options[Math.floor(random() * options.length)];
      const art = k === 3 && i >= 5 && i <= 8 ? ['l9', 'l11', 't16', 't17'][i - 5] : 'p' + k;
      prop(m, art, x, y, Math.round(12 + random() * 15), [3, 10, 27, 25].includes(k) ? 1 : 0);
    }
  }
  // Exclude pockets enclosed by foliage, cliffs or water from spawning
  // and from old save coordinates after the terrain changes.
  const reached = new Set<number>([coord(...m.entry)]),
    queue = [pos(m.entry)];
  for (const { x, y } of queue)
    for (const [a, b] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      if (reached.has(coord(a, b)) || !open(m, a, b)) continue;
      reached.add(coord(a, b));
      queue.push({ x: a, y: b });
    }
  for (let y = 1; y < m.h - 1; y++)
    for (let x = 1; x < m.w - 1; x++) if (!reached.has(coord(x, y)) && open(m, x, y)) wall(m, x, y);
  if (i && regions.includes(m.id))
    for (const [n, [x, y]] of [
      [15, 45],
      [39, 53],
      [57, 48],
      [77, 50],
      [77, 19],
      [68, 12],
      [62, 38],
    ].entries()) {
      m.foes.push({
        ...nearest(m, { x, y }),
        skin: n % 3 ? enemies[i] : 23,
        name: n % 3 ? mobs[i] : 'Bowman',
        id: m.id + '-outrider' + n,
      });
    }
  for (let n = 0; n < 9; n++) {
    const x = [7, 13, 19, 27, 34, 41, 45, 51, 56][n],
      y = i ? Math.round(6 + random() * 30) : n % 2 ? 20 : 23;
    if (!i && x < 34) continue;
    let spawn = nearest(m, { x, y });
    m.foes.push({
      ...spawn,
      skin: n === 4 && i !== 0 ? 23 : enemies[i],
      name: n === 4 && i !== 0 ? 'Bowman' : mobs[i],
      id: m.id + '-mob' + n,
    });
  }
}
export function open(m: Area, x: number, y: number, s?: Run) {
  if (m.coast) {
    if (x < 0.5 || x >= m.w - 1.5 || y < 0.5 || y >= m.h - 1.5 || railing(m, x, y)) return false;
    if (m.decks.some((d) => onDeck(d, x, y))) return true;
  }
  x = Math.round(x);
  y = Math.round(y);
  if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1 || m.walls.has(coord(x, y))) return false;
  if (m.boss && !s?.flags['open-' + m.id]) {
    if (y === 13) return false;
    if (trials[m.boss].puzzle === 'weight') {
      const block = s?.blocks[m.id] ?? { x: 16, y: 19 };
      if (x === block.x && y === block.y) return false;
    }
  }
  return true;
}
export function nearest(m: Area, p: Point, s?: Run): Point {
  for (let r = 0; r < m.w; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) if (open(m, p.x + a, p.y + b, s)) return { x: p.x + a, y: p.y + b };
  throw Error('No passable tile on ' + m.id);
}
regions.forEach((id) => landscape(world[id]));
districts.forEach(([id]) => landscape(world[id]));
// The palace patrol keeps the village watch trophy obtainable after the escape.
palace.foes.push({
  id: 'palace-inquisitor',
  name: 'Inquisitor',
  skin: 12,
  ...nearest(palace, { x: 58, y: 37 }),
});
palace.foes.push({
  id: 'palace-oathkeeper',
  name: 'Oathkeeper',
  skin: 22,
  ...nearest(palace, { x: 62, y: 46 }),
});
export function route(m: Area, start: Point, end: Point, s?: Run, radius = 0) {
  const first = { x: Math.round(start.x), y: Math.round(start.y) };
  const queue = [first],
    parents = new Map<number, Point | null>([[coord(first.x, first.y), null]]);
  for (let head = 0; head < queue.length; head++) {
    const p = queue[head];
    if (dist(p, end) <= radius + 0.01) {
      const path: Point[] = [];
      let t: Point | null = p;
      while (t) {
        path.push(t);
        t = parents.get(coord(t.x, t.y))!;
      }
      return path.reverse();
    }
    for (let [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const x = p.x + a,
        y = p.y + b,
        k = coord(x, y);
      if (parents.has(k) || !open(m, x, y, s) || !open(m, x, p.y, s) || !open(m, p.x, y, s)) continue;
      parents.set(k, p);
      queue.push({ x, y });
    }
  }
  return [];
}
const storyIds = new Set(story.flatMap((q) => q.targets));
const sceneIds = new Set(chapters.flatMap((c) => c.scenes.map((scene) => scene[1])));

export function revealed(o: Site, s: Run, active = availableTargets(stage(s.step, s.flags), s.flags)) {
  if (o.id === 'lyssara' && (s.companion || !active.includes(o.id))) return false;
  if (o.id.startsWith('tale-')) {
    const [, i, n] = o.id.split('-').map(Number);
    return n === 0 || progress(s, i) === n;
  }
  if (o.id === 'mill-stair') return !!s.flags.oldkey;
  if (o.to && world[o.to].floor && o.kind === 'door') {
    const trial = world[o.to].floor!;
    return !!s.flags[trial] || active.includes(trial);
  }
  if (!storyIds.has(o.id) || o.to) return true;
  // Residents can stay in town. A temporary witness appears with their scene.
  if (o.kind === 'talk' && (!sceneIds.has(o.id) || s.flags[o.id])) return true;
  return active.includes(o.id);
}

export function visibleRoads(m: Area, s: Run) {
  const hidden = m.sites.filter((o) => o.approach && !revealed(o, s)).map((o) => o.approach);
  return hidden.length ? m.roads.filter((line) => !hidden.includes(line)) : m.roads;
}

export function sites(m: Area, s: Run, pauses: Record<string, number> = {}) {
  const active = availableTargets(stage(s.step, s.flags), s.flags);
  return m.sites
    .filter((o) => revealed(o, s, active))
    .map((o) => {
      if (o.kind === 'block' && s.blocks[m.id]) return { ...o, ...s.blocks[m.id] };
      if (o.kind === 'talk' || o.kind === 'shop' || o.kind === 'forge' || o.kind === 'inn') {
        const path = rounds.get(o);
        if (!path?.length) return o;
        const duration = path.length - 1;
        const time = ((s.time - (pauses[o.id] ?? 0)) * 1.32 + o.x * 1.7 + o.y) % (duration * 2 + 7);
        const back = time >= duration + 3;
        const step = back ? time - duration - 3 : time;
        const d = Math.min(duration, step);
        const i = Math.min(duration - 1, Math.floor(d));
        const a = path[back ? duration - i : i],
          b = path[back ? duration - i - 1 : i + 1];
        return {
          ...o,
          x: a.x + (b.x - a.x) * (d - i),
          y: a.y + (b.y - a.y) * (d - i),
          walking:
            step < duration &&
            dist(s, { x: a.x + (b.x - a.x) * (d - i), y: a.y + (b.y - a.y) * (d - i) }) > 1.4,
          left: b.x < a.x || (b.x === a.x && back),
        };
      }
      return o;
    });
}

// Each resident walks to a work station, stops, then retraces a clear path.
// Innkeepers, clerks and smiths stay at their counters.
const rounds = new Map<Site, Point[]>();
const errands: Record<string, XY> = {
  henrik: [16, 22],
  maria: [21, 19],
  tomas: [22, 26],
  levy: [40, 20],
  ana: [34, 17],
  pip: [24, 30],
  edda: [18, 30],
  ranger: [17, 20],
  deserter: [51, 22],
  nix: [26, 22],
  lyssara: [46, 21],
  keeper: [27, 21],
  scribe: [25, 22],
  archivist: [29, 22],
  captain: [42, 21],
};
for (const m of Object.values(world))
  for (const o of m.sites) {
    if (!['talk', 'shop', 'forge', 'inn'].includes(o.kind ?? '')) continue;
    const end = errands[o.id] ?? [o.x + (o.id.startsWith('guard') ? 3 : 2), o.y];
    const path = route(m, o, nearest(m, pos(end)), undefined);
    if (path.length > 1 && path.length <= 8) rounds.set(o, path);
  }
export function accessible(from: Area, exit: Site, s: Run) {
  if (!exit.to || !revealed(exit, s)) return false;
  const to = world[exit.to];
  if (['sluice', 'copper-door'].includes(exit.id)) return !!s.flags.sluiceOpen;
  if (to.id === 'hall' && !s.flags.listen) return false;
  const trial = to.boss ?? to.floor;
  if (trial && !from.boss && !s.flags[trial] && !stage(s.step, s.flags)?.targets.includes(trial))
    return false;
  if (to.region !== from.region && gates[to.region] && !s.flags[gates[to.region]]) return false;
  return true;
}
export function nextRoad(from: Area, goal: Area, s: Run) {
  const seen = new Set([from.id]);
  const queue: { map: Area; first?: Site }[] = [{ map: from }];
  for (const { map, first } of queue)
    for (const door of map.sites) {
      if (!door.to || seen.has(door.to) || !accessible(map, door, s)) continue;
      const dest = world[door.to];
      if (dest === goal) return first ?? door;
      seen.add(door.to);
      queue.push({ map: dest, first: first ?? door });
    }
}
