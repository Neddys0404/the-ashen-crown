import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { Adventure } from './adventure';
import { chart, known, landmarks } from './atlas';
import { canCraft, points } from './skills';
import { items } from '../data/items/items';
import { drops, paths, recipes, root } from '../data/items/forge';
import { fresh, load, save, maxHP } from '../systems/persistence/SaveSystem';
import { story } from './story';
import { world, trials } from './world';

beforeEach(() => {
  vi.stubGlobal('window', {});
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, v: string) => storage.set(key, v),
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function start(map = 'fields') {
  const g = new Adventure();
  g.s.map = map;
  g.resetMap();
  g.show('');
  return g;
}
it('hides every unknown map, separates surveys from travel and learns a route only once', () => {
  const g = start(),
    s = g.s;
  for (const m of Object.values(world).filter((m) => m.id !== s.map)) {
    expect(landmarks(g, m)).toEqual([]);
    expect(chart(g, m)).toBe('');
  }
  expect(chart(g, g.map)).not.toContain('Blackthorn Woods');
  g.interact(g.objects.find((o) => o.id === 'maria'));
  expect(known(s, 'woods')).toBe(true);
  expect(load(0)?.charted).toEqual(['woods']);
  expect(s.visited).toEqual(['fields']);
  expect(s.stones).toEqual([]);
  expect(chart(g, world.woods)).not.toContain('title="Kael"');
  expect(chart(g, world.woods)).not.toContain('Thornbarrow');
  g.s.bag.caravan_map = 1;
  g.use('caravan_map');
  expect(load(0)?.charted).toEqual(['woods', 'works', 'jungle', 'desert']);
  expect(s.bag.caravan_map).toBe(0);
  expect(known(s, 'palace')).toBe(false);
  g.go('farm');
  expect(known(s, 'farm')).toBe(true);
  expect(chart(g, g.map)).toContain('title="Kael"');
});
it.each(paths)('gates both arms of %s mastery and saves earned points', (path) => {
  const g = start(),
    s = g.s;
  const learn = (i: number) => g.learn(path + '-' + i);
  learn(3);
  learn(2);
  expect(points(s)).toBe(1);
  learn(0);
  learn(1);
  learn(0);
  expect(points(s)).toBe(0);
  expect(s.skills.length).toBe(1);
  s.xp = 900;
  learn(2);
  learn(3);
  expect(points(s)).toBe(2);
  learn(1);
  learn(3);
  expect(points(load(0)!)).toBe(0);
  expect(load(0)?.skills.length).toBe(4);
});
it('applies passives to health, block, dash, sprint, spells and attacks', () => {
  const g = start(),
    s = g.s;
  s.xp = 6000;
  for (const path of paths) for (let i = 0; i < 4; i++) g.learn(path + '-' + i);
  expect(maxHP(s)).toBe(320);
  g.immune = 0;
  g.block = true;
  g.damage(9, s);
  expect(s.stamina).toBe(96);
  g.dash();
  expect(s.stamina).toBe(84);
  expect(g.immune).toBe(0.62);
  g.roll = 0;
  s.flags.edda = true;
  g.cast('q');
  expect(s.shadow).toBe(89);
  g.cool = 0;
  s.weapon = root('Ranger');
  g.swing(true);
  expect(g.shots.length).toBe(3);
  expect(g.shots[1]).toMatchObject({ arrow: true, damage: 72 });
  expect(s.stamina).toBe(71);
  g.cool = 0;
  s.weapon = root('Mage');
  g.swing();
  expect(g.shots[3]).toMatchObject({ arrow: false, damage: 74 });
  g.cool = 0;
  s.weapon = root('Swordsman');
  g.swing();
  expect(g.cool).toBeCloseTo(0.208);
  g.update(0.01, new Set(['shift', 'd']));
  expect(s.stamina).toBeCloseTo(64.95);
  expect(s.shadow).toBeCloseTo(89.1);
});
it('keeps ordinary drops and a safe respawn deadline across travel and reload', () => {
  const g = start('woods'),
    s = g.s,
    e = g.enemies[0];
  vi.spyOn(Math, 'random').mockReturnValue(0.149);
  g.hit(e, 999);
  g.hit(e, 999);
  expect(s.bag.iron).toBe(1);
  expect(s.bag[drops[e.name]]).toBe(1);
  expect(s.gold).toBe(30);
  const loaded = load(0)!;
  g.start(loaded);
  expect(g.enemies.some((o) => o.id === e.id)).toBe(false);
  loaded.time = 89.99;
  Object.assign(loaded, e.home);
  g.update(0.02, new Set());
  expect(g.enemies.some((o) => o.id === e.id)).toBe(false);
  Object.assign(loaded, { x: 6, y: 6, time: 90.99 });
  g.update(0.02, new Set());
  const returned = g.enemies.find((o) => o.id === e.id)!;
  expect(returned.hp).toBe(e.max);
  vi.spyOn(Math, 'random').mockReturnValue(0.15);
  g.hit(returned, 999);
  expect(loaded.bag[drops[e.name]]).toBe(1);
  expect(loaded.bag.iron).toBe(2);
  expect(loaded.xp).toBe(60);
});
it.each(Object.keys(trials))('grants %s a guaranteed single legendary drop and never respawns it', (id) => {
  const g = start(id + '-vault'),
    s = g.s;
  s.step = story.findIndex((q) => q.targets.includes(id));
  s.flags['open-' + s.map] = true;
  const e = g.enemies.find((o) => o.boss)!;
  g.hit(e, 5000);
  expect(s.bag[drops[id]]).toBe(1);
  expect(load(0)?.bag[drops[id]]).toBe(1);
  s.time += 999;
  g.resetMap();
  expect(g.enemies.some((o) => o.boss)).toBe(false);
});
it('credits legacy boss trophies once without losing levels', () => {
  const s = fresh();
  s.flags.hart = true;
  s.xp = 1200;
  localStorage.setItem(
    'ashen-crown-save-slot-0',
    JSON.stringify({ ...s, respawn: undefined, charted: undefined, skills: undefined }),
  );
  const migrated = load(0)!;
  expect(points(migrated)).toBe(5);
  expect(migrated.bag.part_hart).toBe(1);
  migrated.bag.part_hart = 0;
  save(migrated);
  expect(load(0)?.bag.part_hart).toBe(0);
});
it('makes every weapon obtainable, charges exactly once and protects one-off materials', () => {
  const g = start('smith'),
    s = g.s;
  const smith = g.objects.find((o) => o.kind === 'forge')!;
  s.x = smith.x;
  s.y = smith.y;
  s.gold = 3000;
  s.bag.iron = 500;
  g.craft(root('Ranger'));
  expect(s.bag.ranger_iron).toBeUndefined();
  g.show('forge');
  expect(canCraft(s, 'forge_hart')).toBe(false);
  const monsters = new Set(
    Object.values(world).flatMap((m) => m.foes.map((e) => (e.id === m.boss ? e.id : e.name))),
  );
  expect([...monsters].sort()).toEqual(Object.keys(drops).sort());
  expect(new Set(Object.keys(recipes).map((id) => items[id].icon)).size).toBe(32);
  for (const r of Object.values(recipes)) {
    if (r.material) {
      expect(canCraft(s, r.id)).toBe(false);
      s.bag[r.material] = 1;
      g.trade(r.material, false);
      expect(s.bag[r.material]).toBe(1);
    }
    const gold = s.gold,
      iron = s.bag.iron;
    expect(canCraft(s, r.id)).toBe(true);
    g.craft(r.id);
    g.craft(r.id);
    expect(s.gold).toBe(gold - r.price);
    expect(s.bag.iron).toBe(iron - r.iron);
    expect(s.weapon).toBe(r.id);
    expect(load(0)?.weapon).toBe(r.id);
    if (r.material) expect(s.bag[r.material]).toBe(0);
  }
});

it('applies all seven guardian powers only while equipped', () => {
  const g = start(),
    s = g.s;
  s.flags.listen = true;
  const e = g.enemies[0];
  e.x = s.x + 0.9;
  e.y = s.y;
  g.facing = 0;
  s.weapon = 'forge_captive';
  g.swing();
  expect(e.stun).toBeGreaterThan(0);
  e.hp = 500;
  g.cool = 0;
  s.weapon = 'forge_cinder';
  g.swing();
  expect(e.burn).toBe(3);
  s.weapon = 'forge_brass';
  expect(g.blockCost).toBe(0);
  g.cool = 0;
  s.weapon = 'forge_hart';
  g.swing();
  expect(g.shots[0].dx).toBe(20);
  s.weapon = 'forge_coil';
  s.shadow = 0;
  g.update(0.01, new Set());
  expect(s.shadow).toBeCloseTo(0.12);
  g.cool = 0;
  s.flags.edda = true;
  s.weapon = 'forge_priest';
  g.cast('q');
  expect(s.shadow).toBeCloseTo(0.12);
  s.stamina = 0;
  s.weapon = 'forge_shade';
  g.dash();
  expect(g.roll).toBeGreaterThan(0);
  s.weapon = 'rusted_knife';
  expect(g.blockCost).toBe(8);
});
it('does not award loot twice and protects permanent puzzle victories', () => {
  const g = start('priest-depths'),
    s = g.s;
  const e = g.enemies.find((o) => o.id === 'priest-keeper-a')!;
  g.hit(e, 999);
  s.time += 300;
  g.resetMap();
  expect(g.enemies.some((o) => o.id === e.id)).toBe(false);
  expect(s.flags[e.id]).toBe(true);
  const chest = g.objects.find((o) => o.kind === 'loot')!;
  g.interact(chest);
  const iron = s.bag.iron;
  g.interact(chest);
  expect(s.bag.iron).toBe(iron);
  expect(load(0)?.flags[chest.id]).toBe(true);
});
