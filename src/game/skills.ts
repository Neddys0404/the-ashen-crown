import { level, type Run } from '../systems/persistence/SaveSystem';
import { type Path, recipes, armorRecipes, armorSlots, requiredPath } from '../data/items/forge';

import { items } from '../data/items/items';
// Each discipline forks after the first lesson. Its mastery needs both arms.
export const lessons: Record<Path, [string, string][]> = {
  Swordsman: [
    ['Footwork', 'Melee reach +0.35'],
    ['Hone', 'Melee damage +5'],
    ['Momentum', 'Heavy strikes cost 5 less'],
    ['Duelist', 'Swords strike 25% faster'],
  ],
  Ranger: [
    ['Trail legs', 'Sprint costs 4 less per second'],
    ['Fletching', 'Arrows deal +8 damage'],
    ['Long sight', 'Arrows fly 40% faster'],
    ['Split shot', 'Heavy shots fire three arrows'],
  ],
  Rogue: [
    ['Light step', 'Dash costs 8 less'],
    ['Quick hands', 'Light strikes cost 2 less'],
    ['Smoke veil', 'Dash protection +0.3s'],
    ['Ambush', 'Double dagger damage after a dash'],
  ],
  Paladin: [
    ['Vigor', 'Maximum HP +20'],
    ['Bulwark', 'Take 2 less damage'],
    ['Resolve', 'Blocks cost half stamina'],
    ['Mercy', 'Recover 8 HP per kill'],
  ],
  Mage: [
    ['Focus', 'Shadow recovery +4/s'],
    ['Embers', 'Ember recovery +4/s'],
    ['Resonance', 'Staff and spell damage +10'],
    ['Conduit', 'Spiral casts cost 30% less shadow'],
  ],
};

// The second and third ranks build shared fundamentals. The last rank
// changes the signature technique of the chosen discipline.
const advanced: Record<Path, [string, string][]> = {
  Swordsman: [
    ['Long edge', 'Reach +0.45'],
    ['Crosscut', 'Wider swing arc'],
    ['Pommel', 'Heavy strike stuns foes'],
    ['Crescent', 'Heavy damage ×1.5'],
  ],
  Ranger: [
    ['Tailwind', 'Arrow speed +25%'],
    ['Broadhead', 'Arrow damage +10'],
    ['Draw', 'Shots take 20% less time'],
    ['Volley', 'Five arrows on heavy shots'],
  ],
  Rogue: [
    ['Slipstream', 'Dash costs 5 less'],
    ['Fade', 'Dash protection +0.2s'],
    ['Backstab', 'Ambush lasts 2s'],
    ['Nightfall', 'Triple ambush damage'],
  ],
  Paladin: [
    ['Bastion', 'Block costs 2 less'],
    ['Grace', 'Heal 8 more per kill'],
    ['Judgment', 'Hammer damage +12'],
    ['Sanctuary', 'Block restores 5 HP'],
  ],
  Mage: [
    ['Ley line', 'Staff bolt speed +50%'],
    ['Wildfire', 'Spell damage +18'],
    ['Attunement', 'Shadow recovery +6/s'],
    ['Twin stars', 'Fire paired staff bolts'],
  ],
};
for (const path of Object.keys(lessons) as Path[]) {
  lessons[path].push(
    ['Endurance', 'Maximum HP +15'],
    ['Second wind', 'Stamina recovery +5/s'],
    ['Stride', 'Sprint speed +1'],
    ['Discipline', 'Weapon damage +5'],
    ['Fortitude', 'Take 1 less damage'],
    ['Deep breath', 'Heavy attack costs 3 less'],
    ['Feint', 'Light attack costs 1 less'],
    ['Tempo', 'Attacks take 10% less time'],
    ...advanced[path],
  );
}
export const trained = (s: Run, n: number) => !!s.path && s.skills.includes(s.path + '-' + n);
export function points(s: Run) {
  return Math.max(0, Math.min(16, level(s)) - s.skills.length);
}
export function canLearn(s: Run, id: string) {
  const n = Number(id.split('-')[1]);
  if (
    !s.path ||
    !Number.isInteger(n) ||
    !lessons[s.path][n] ||
    id !== s.path + '-' + n ||
    !points(s) ||
    s.skills.includes(id)
  )
    return false;
  const base = n - (n % 4);
  const prior = n === 0 ? [] : n % 4 === 0 ? [n - 1] : n % 4 === 3 ? [base + 1, base + 2] : [base];
  return prior.every((k) => trained(s, k));
}
export const weaponPath = (s: Run): Path => requiredPath(s.weapon) ?? 'Rogue';
export const defense = (s: Run) =>
  armorSlots.reduce((sum, k) => sum + (items[s[k]]?.effects?.defense || 0), 0);
export function canCraft(s: Run, id: string) {
  const r = recipes[id] ?? armorRecipes[id];
  return (
    !!r &&
    s.path === r.path &&
    !s.bag[id] &&
    s.gold >= r.price &&
    (s.bag.iron || 0) >= r.iron &&
    (!r.parent || !!s.bag[r.parent]) &&
    (!r.material || !!s.bag[r.material])
  );
}
