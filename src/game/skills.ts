import { level, type Run } from '../systems/persistence/SaveSystem';
import { paths, type Path, recipes } from '../data/items/forge';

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
export function points(s: Run) {
  return Math.min(paths.length * 4, level(s)) - s.skills.length;
}
export function canLearn(s: Run, id: string) {
  const [path, tier] = id.split('-');
  if (
    !paths.some((p) => p === path) ||
    !['0', '1', '2', '3'].includes(tier) ||
    id !== path + '-' + tier ||
    points(s) <= 0 ||
    s.skills.includes(id)
  )
    return false;
  return (tier === '0' ? [] : tier === '3' ? [1, 2] : [0]).every((i) => s.skills.includes(path + '-' + i));
}
export const weaponPath = (s: Run): Path =>
  recipes[s.weapon]?.path ?? (s.weapon === 'rusted_knife' ? 'Rogue' : 'Swordsman');
export function canCraft(s: Run, id: string) {
  const r = recipes[id];
  return (
    !!r &&
    !s.bag[id] &&
    s.gold >= r.price &&
    (s.bag.iron || 0) >= r.iron &&
    (!r.parent || !!s.bag[r.parent]) &&
    (!r.material || !!s.bag[r.material])
  );
}
