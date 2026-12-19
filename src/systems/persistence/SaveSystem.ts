import { recipes, paths, compatible, starter, slots, type Path } from '../../data/items/forge';
import { story, seals, original } from '../../game/story';
import { items } from '../../data/items/items';
export type Point = { x: number; y: number };
export function fresh() {
  return {
    version: 3,
    timestamp: 0,
    map: 'fields',
    x: 18,
    y: 19,
    time: 0,
    step: 0,
    tracking: -1,
    focus: '',
    flags: {} as Record<string, boolean>,
    seen: {} as Record<string, number>,
    visited: ['fields'],
    charted: [] as string[],
    path: '' as Path | '',
    headgear: '',
    gloves: '',
    boots: '',
    skills: [] as string[],
    respawn: {} as Record<string, number>,
    stones: [] as string[],
    hp: 100,
    stamina: 100,
    shadow: 100,
    ember: 100,
    xp: 0,
    gold: 20,
    bag: { rusted_knife: 1, healing_draught: 3 } as Record<string, number>,
    weapon: 'rusted_knife',
    armor: '',
    relic: '',
    accessory: '',
    holding: '',
    bells: {} as Record<string, string>,
    companion: null as Point | null,
    blocks: {} as Record<string, Point>,
    ending: '',
    difficulty: 1,
    volume: 0.35,
  };
}
export type Run = ReturnType<typeof fresh>;
export const level = (s: Run) => 1 + Math.floor(s.xp / 300);
export const maxHP = (s: Run) =>
  90 +
  level(s) * 10 +
  (s.path && s.skills.includes(s.path + '-4') ? 15 : 0) +
  (s.skills.includes('Paladin-0') ? 20 : 0);
export const tier = (s: Run) => seals.filter((id) => s.flags[id]).length;
const key = (slot: number) => 'ashen-crown-save-slot-' + slot;
export function save(s: Run, slot = 0) {
  try {
    localStorage.setItem(key(slot), JSON.stringify({ ...s, timestamp: Date.now() }));
    return true;
  } catch {
    return false;
  }
}
export function load(slot: number): Run | null {
  try {
    const data = JSON.parse(localStorage.getItem(key(slot)) || 'null');
    if (!data) return null;
    if (data.version === '1.0.0') {
      // Legacy maps had different coordinates and no record of individual conversations.
      const s = fresh();
      for (const [id, item] of data.inventory?.items ?? []) if (items[id]) s.bag[id] = item.quantity;
      s.hp = Math.max(1, Math.min(100, data.playerStats?.health ?? 100));
      s.timestamp = data.timestamp;
      return s;
    }
    if (
      !data.bag ||
      typeof data.bag !== 'object' ||
      Object.keys(data.bag).some((id) => !Object.hasOwnProperty.call(items, id)) ||
      !Number.isFinite(data.hp) ||
      !Number.isFinite(data.gold) ||
      !Number.isFinite(data.xp) ||
      !Number.isFinite(data.time) ||
      typeof data.map !== 'string'
    )
      return null;
    if (
      ![2, 3].includes(data.version) ||
      !Number.isInteger(data.step) ||
      data.step < 0 ||
      data.step > (data.version === 2 ? original : story).length ||
      !Number.isFinite(data.x) ||
      !Number.isFinite(data.y) ||
      !items[data.weapon] ||
      !data.flags ||
      !Array.isArray(data.visited)
    )
      return null;
    if (
      (data.skills !== undefined && !Array.isArray(data.skills)) ||
      (data.charted !== undefined && !Array.isArray(data.charted)) ||
      (data.respawn !== undefined && (!data.respawn || typeof data.respawn !== 'object'))
    )
      return null;
    if (data.version === 2) {
      // Resume at the same original milestone, preserving partially fulfilled tasks.
      data.step = data.step === original.length ? story.length : story.indexOf(original[data.step]);
      data.version = 3;
    }
    // Credit trophies for permanent victories in saves made before the forge.
    if (!data.respawn)
      for (const r of Object.values(recipes)) {
        if (r.boss && data.flags[r.boss]) data.bag[r.material!] = 1;
      }
    const s: Run = { ...fresh(), ...data };
    // Older saves permitted several trees at once. Preserve inventory and
    // refund mixed lessons so their owner can make the permanent choice.
    if (data.path === undefined) {
      const old = paths.filter((p) => s.skills.some((id) => id.startsWith(p + '-')));
      s.path = old.length === 1 ? old[0] : '';
    }
    if (s.path !== '' && !paths.includes(s.path)) return null;
    s.skills = s.skills.filter((id) => s.path && id.startsWith(s.path + '-'));
    for (const slot of slots) {
      const id = s[slot];
      if (!s.bag[id] || items[id]?.type !== slot || !compatible(s.path, id)) s[slot] = '';
    }
    if (!s.weapon) {
      s.weapon = s.path ? starter(s.path) : 'rusted_knife';
      s.bag[s.weapon] = 1;
    }
    s.hp = Math.min(s.hp, maxHP(s));
    return s;
  } catch {
    return null;
  }
}
