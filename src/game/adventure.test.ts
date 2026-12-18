import { it, expect, beforeEach, vi } from 'vitest';
import { Adventure } from './adventure';
import { load, save, fresh } from '../systems/persistence/SaveSystem';
import { open, dist } from './world';
import { story } from './story';
beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (id: string) => data.get(id),
    setItem: (id: string, v: string) => data.set(id, v),
  });
});
function run() {
  const g = new Adventure();
  g.resetMap();
  g.show('');
  return g;
}
it('preserves identities across saves and rejects duplicate work', () => {
  const g = run();
  g.advance('maria');
  g.advance('maria');
  expect(g.s.step).toBe(0);
  expect(load(0)?.flags).toEqual({ maria: true });
  g.advance('tomas');
  g.advance('henrik');
  expect(g.s.step).toBe(0);
  g.advance('crop');
  expect(g.s.step).toBe(1);
  expect(g.s.gold).toBe(25);
});
it('retains separate manual slots and refuses corrupt or incompatible saves', () => {
  const s = fresh();
  save(s, 1);
  s.gold++;
  save(s, 2);
  expect(load(1)?.gold).toBe(20);
  expect(load(2)?.gold).toBe(21);
  localStorage.setItem('ashen-crown-save-slot-2', 'bad data');
  expect(load(2)).toBeNull();
  localStorage.setItem(
    'ashen-crown-save-slot-3',
    JSON.stringify({
      version: '1.0.0',
      playerStats: { health: 32 },
      inventory: { items: [['healing_draught', { quantity: 8 }]] },
    }),
  );
  expect(load(3)).toMatchObject({ hp: 32, bag: { healing_draught: 8 } });
});
it('blocks a doorway and water while rolling and stops simulation in menus', () => {
  const g = run();
  for (const [x, y] of [
    [13, 16],
    [27, 12],
  ]) {
    g.s.x = x;
    g.s.y = y;
    g.facing = x === 13 ? -Math.PI / 2 : 0;
    g.roll = 0.22;
    for (let i = 0; i < 20; i++) g.update(1 / 60, new Set());
    expect(open(g.map, g.s.x, g.s.y)).toBe(true);
    expect(dist(g.s, { x, y })).toBeLessThan(1);
  }
  g.show('pause');
  const s = { ...g.s };
  g.update(1, new Set(['s']));
  expect(g.s).toEqual(s);
});
it('requires correct facing, manages stamina and blocks damage', () => {
  const g = run();
  g.s.flags.listen = true;
  const e = g.enemies[0];
  e.x = g.s.x - 1;
  e.y = g.s.y;
  g.facing = 0;
  g.swing();
  expect(e.hp).toBe(e.max);
  g.cool = 0;
  g.facing = Math.PI;
  g.swing();
  expect(e.hp).toBeLessThan(e.max);
  g.block = true;
  g.damage(12, e);
  expect(g.s.hp).toBe(100);
  g.immune = 0;
  g.block = false;
  g.damage(12, e);
  expect(g.s.hp).toBe(88);
  g.use('healing_draught');
  expect(g.s.hp).toBe(100);
  expect(g.s.bag.healing_draught).toBe(2);
});
it('runs the story through interaction, puzzle and combat inputs without changing quest state', () => {
  const g = run(),
    s = g.s;
  const tick = (n: number) => {
    for (let k = 0; k < n; k++) g.update(1 / 60, new Set());
  };
  for (let step = 0; step < 130; step++) {
    if (g.panel === 'dialogue') g.show('');
    const target = g.target!;
    expect(target, s.map + ' ' + s.step).toBeDefined();
    const id = target.id;
    if (id === 'altar') {
      g.interact(target);
      expect(g.panel).toBe('choice');
      expect(s.step).toBe(story.length - 1);
      return;
    }
    if (id === 'hint') {
      for (const n of g.map.boss === 'brass' ? [1, 0, 2] : [0, 2, 1]) {
        g.navigate(g.objects.find((o) => o.id === 'bell' + n)!);
        for (let j = 0; g.path.length && j < 1000; j++) tick(1);
        g.interact();
      }
      continue;
    }
    g.guide();
    for (let j = 0; g.path.length && j < 1400; j++) tick(1);
    expect(g.panel, s.map + ' ' + id).not.toBe('dead');
    if (target.kind === 'battle') {
      for (let n = 0; n < 60 && !s.flags[id]; n++) {
        if (s.companion && n % 9 === 0) g.cast('r');
        if (s.flags.captive) g.cast('3');
        if (s.flags.brass) g.cast('2');
        g.cast('q');
        g.swing();
        if (s.hp < 45) g.use('healing_draught');
        tick(19);
      }
      expect(s.flags[id], id + ' defeated').toBe(true);
    } else {
      expect(g.nearby?.id, s.map + ' ' + id + ' @ ' + s.x + ',' + s.y).toBe(id);
      if (id === 'sun') g.cast('r');
      else if (id === 'frost') g.cast('2');
      else g.interact();
    }
  }
  throw Error('stalled at ' + s.map + ' ' + s.step);
});
it('opens the Rootwater shortcut from the winch and restores it after loading', () => {
  const g = run();
  g.s.flags.hart = true;
  g.go('passage');
  g.show('');
  const m = g.map;
  const interact = (id: string) => {
    const o = g.objects.find((o) => o.id === id)!;
    g.navigate(o);
    for (let i = 0; g.path.length && i < 1600; i++) g.update(1 / 60, new Set());
    expect(g.nearby?.id).toBe(id);
    g.interact();
    g.show('');
  };
  interact('sluice');
  expect(g.map).toBe(m);
  interact('winch');
  expect(load(0)?.flags.sluiceOpen).toBe(true);
  interact('sluice');
  expect(g.map.id).toBe('autumn');
  interact('copper-door');
  interact('exit');
  expect(g.map.id).toBe('woods');
});
it('reopens the same puzzle with the companion still holding the sun seal', () => {
  const g = run();
  g.s.companion = { x: 9, y: 19 };
  g.go('coil-vault');
  g.show('');
  g.navigate(g.objects.find((o) => o.id === 'sun')!);
  for (let i = 0; g.path.length && i < 600; i++) g.update(1 / 60, new Set());
  g.cast('r');
  g.checkpoint(3);
  const copy = run();
  copy.s = load(3)!;
  copy.resetMap();
  expect(copy.held).toBe(true);
  expect(copy.s.companion).toEqual({ x: 9, y: 19 });
});
