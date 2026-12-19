import { it, expect, beforeEach, vi } from 'vitest';
import { Adventure } from './adventure';
import { load, save, fresh } from '../systems/persistence/SaveSystem';
import { story, original, fork, crossroads, stage } from './story';
import { tales, chronicles, progress, taleKey, questions } from './tales';
import { open, dist, world, regions, roads, accessible, nextRoad, sites } from './world';
import { floors } from './labyrinth';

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
it.each(Array.from({ length: 2 ** crossroads.length }, (_, n) => n))(
  'finishes the campaign using gameplay actions, alternate quest order %s',
  (alternate) => {
    const swapped = new Set<number>();
    const g = run(),
      s = g.s;
    const tick = (n: number) => {
      for (let k = 0; k < n; k++) g.update(1 / 60, new Set());
    };
    for (let step = 0; step < 350; step++) {
      if (g.panel === 'dialogue') g.show('');
      const branch = crossroads.findIndex(([a]) => a === s.step);
      if (branch >= 0 && alternate & (1 << branch) && fork(s.step, s.flags) && !swapped.has(s.step)) {
        g.changeRoad();
        swapped.add(s.step);
        expect(stage(s.step, load(0)!.flags)).toBe(g.quest);
      }
      const target = g.target!;
      expect(target, s.map + ' ' + s.step).toBeDefined();
      const id = target.id;
      if (id === 'altar') {
        g.interact(target);
        expect(g.panel).toBe('choice');
        expect(s.step).toBe(story.length - 1);
        expect(swapped.size).toBe(crossroads.filter((_, i) => alternate & (1 << i)).length);
        for (const q of story.slice(0, -1)) for (const id of q.targets) expect(s.flags[id], id).toBe(true);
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
      for (let j = 0; g.path.length && j < 2600; j++) tick(1);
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
        else if (id.startsWith('cinder-') && target.kind === 'mechanism') {
          g.cast('r');
          g.interact();
        } else if (id === 'frost' || (id.startsWith('captive-') && target.kind === 'mechanism')) g.cast('2');
        else g.interact();
      }
    }
    throw Error('stalled at ' + s.map + ' ' + s.step);
  },
);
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

it('migrates every compact campaign milestone without replaying a completed quest', () => {
  for (const [step, q] of original.entries()) {
    const s = fresh();
    s.version = 2;
    s.step = step;
    for (const done of original.slice(0, step)) for (const id of done.targets) s.flags[id] = true;
    save(s, 1);
    const copy = load(1)!;
    expect(story[copy.step]).toBe(q);
    expect(copy.flags).toEqual(s.flags);
    expect(copy.version).toBe(3);
  }
});
it('supports alternate routes from the village and avoids closed borders', () => {
  const g = run(),
    s = g.s;
  expect(roads.length).toBeGreaterThan(regions.length);
  for (const o of g.objects.filter((o) => o.to && world[o.to].region !== 0))
    expect(accessible(g.map, o, s)).toBe(false);
  s.flags.listen = true;
  s.step = story.findIndex((q) => q.targets.includes('road1'));
  const north = g.objects.find((o) => o.to === 'autumn')!;
  g.interact(north);
  expect(s.flags.road1).toBe(true);
  expect(g.map.id).toBe('autumn');
  expect(nextRoad(g.map, world.woods, s)?.to).toBe('woods');
  expect(nextRoad(g.map, world.palace, s)).toBeUndefined();
  for (const key of ['deserter', 'coil', 'shade']) s.flags[key] = true;
  for (const a of regions)
    for (const b of regions) if (a !== b) expect(nextRoad(world[a], world[b], s)?.to).toBeTruthy();
});
for (const [i, tale] of tales.entries())
  it('walks the complete investigation and tests both choices in ' + tale.title, () => {
    const g = run(),
      s = g.s;
    s.tracking = i;
    g.go(regions[i]);
    g.show('');
    for (let n = 0; n < 8; n++) {
      const target = g.target!;
      expect(target).toBeDefined();
      g.guide();
      for (let t = 0; g.path.length && t < 2500; t++) g.update(1 / 60, new Set());
      expect(g.nearby?.id, regions[i] + ' ' + target.id).toBe(target.id);
      g.interact();
      if (g.conversation === i) break;
      g.show('');
    }
    expect(g.conversation).toBe(i);
    expect(progress(s, i)).toBe(3);
    g.checkpoint(1);
    for (const branch of [0, 1]) {
      const copy = run();
      vi.spyOn(copy.score, 'start').mockImplementation(() => {});
      copy.start(load(1)!);
      const person = copy.objects.find((o) => o.id === taleKey(i, 0))!;
      copy.interact(person);
      const xp = copy.s.xp;
      copy.answer(branch);
      copy.answer(branch);
      expect(copy.s.xp).toBe(xp + 100);
      expect(copy.s.tracking).toBe(-1);
      expect(chronicles(load(0)!)).toEqual([tale.choices[branch][2]]);
    }
  });
it('offers two distinct follow-up conversations at every pivotal meeting', () => {
  for (const [id, options] of Object.entries(questions)) {
    for (const index of [0, 1]) {
      const g = run();
      g.s.step = story.findIndex((q) => q.targets.includes(id));
      const o = Object.values(world)
        .flatMap((m) => m.sites)
        .find((o) => o.id === id)!;
      g.interact(o);
      g.answer(index);
      expect(g.dialogue.text).toBe(options[index * 2 + 1]);
      expect(load(0)?.flags['asked-' + id + '-' + index]).toBe(true);
    }
  }
});
it('keeps every on-duty resident on passable ground and animates a route', () => {
  const s = fresh();
  s.step = story.findIndex((q) => q.targets.includes('lyssara'));
  for (const m of Object.values(world))
    for (const o of m.sites) if (o.kind === 'talk' && o.id !== 'lyssara') s.flags[o.id] = true;
  for (const m of Object.values(world)) {
    const moving = new Set<string>();
    for (let j = 0; j < 120; j++) {
      s.time = j / 6;
      for (const o of sites(m, s))
        if (o.walking) {
          expect(open(m, o.x, o.y, s), o.id + ' on ' + m.id).toBe(true);
          moving.add(o.id);
        }
    }
    for (const o of m.sites.filter((o) => ['talk', 'shop', 'inn', 'forge'].includes(o.kind ?? '')))
      expect(moving.has(o.id), o.id).toBe(true);
  }
});
it('rejects bypasses and distinguishes each outer dungeon mechanism', () => {
  for (const id of Object.keys(floors)) {
    const g = run();
    g.s.step = story.findIndex((q) => q.targets.includes(id));
    g.go(id + '-depths');
    g.show('');
    const use = (k: string) => {
      g.interact(g.objects.find((o) => o.id === k));
      g.show('');
    };
    use('descend');
    expect(g.map.floor).toBe(id);
    use(id + '-c');
    if (id === 'hart') {
      use('hart-b');
      expect(g.s.flags['hart-c']).toBe(false);
    }
    if (id === 'brass') {
      expect(g.s.flags['clear-brass']).toBeFalsy();
      use('brass-a');
      expect(g.s.flags['clear-brass']).toBe(true);
    }
    if (['coil', 'captive', 'cinder', 'priest'].includes(id)) expect(g.s.flags[id + '-c']).toBeFalsy();
    if (id === 'shade') expect(g.nearby?.id).toBe('shade-a');
  }
});

it('reveals the harvest only after Henrik asks, and removes it once collected', () => {
  const g = run();
  const crop = g.map.sites.find((o) => o.id === 'crop')!;
  Object.assign(g.s, { x: crop.x, y: crop.y, focus: 'crop' });
  expect(g.objective).toBe('henrik');
  expect(g.nearby?.id).not.toBe('crop');
  g.interact(crop);
  expect(g.advance('crop')).toBe(false);
  expect(g.s.gold).toBe(20);
  g.advance('henrik');
  expect(g.nearby?.id).toBe('crop');
  g.interact();
  expect(g.s.gold).toBe(25);
  expect(g.nearby?.id).not.toBe('crop');
});

it('withholds every local clue until accepted, even when tracking the offer', () => {
  for (const i of tales.keys()) {
    const s = fresh();
    s.tracking = i;
    const keys = [0, 1, 2].map((n) => taleKey(i, n));
    for (let n = 0; n <= 3; n++) {
      const displayed = Object.values(world)
        .flatMap((m) => sites(m, s))
        .map((o) => o.id);
      expect(displayed).toContain(keys[0]);
      for (const j of [1, 2]) expect(displayed.includes(keys[j])).toBe(n === j);
      if (n < 3) s.flags[keys[n]] = true;
      s.tracking = -1;
    }
  }
});

it('keeps undiscovered locations off the map and out of routing until revealed', () => {
  const g = run(),
    s = g.s;
  for (const m of Object.values(world)) {
    const visible = sites(m, s);
    for (const o of m.sites.filter((o) => o.inset && o.kind === 'door')) {
      expect(visible.some((a) => a.id === o.id)).toBe(false);
      expect(accessible(m, o, s)).toBe(false);
      expect(nextRoad(m, world[o.to!], s)).toBeUndefined();
    }
  }
  expect(
    g.objects.some((o) => ['stitch', 'mask', 'writ', 'cart', 'window', 'well', 'miller'].includes(o.id)),
  ).toBe(false);
  s.step = story.findIndex((q) => q.targets.includes('oldkey'));
  s.map = 'reedbank';
  expect(g.target?.id).toBe('oldkey');
  expect(g.objects.some((o) => o.id === 'mill-stair')).toBe(false);
  g.advance('oldkey');
  expect(g.target?.id).toBe('mill-stair');
  expect(sites(world.cistern, s).some((o) => o.id === 'mother')).toBe(false);
  g.advance('chalk');
  expect(sites(world.cistern, load(0)!).some((o) => o.id === 'mother')).toBe(true);
});

it('crosses from any part of a skybridge and arrives on the return deck', () => {
  const g = run();
  Object.assign(g.s.flags, { listen: true, deserter: true, coil: true, shade: true, road1: true });
  let diagonal = 0;
  for (const m of Object.values(world))
    for (const o of m.sites) {
      const d = o.deck;
      if (!d) continue;
      if (d.dx && d.dy) diagonal++;
      for (const k of [0, 2.5, 5.4]) {
        g.s.map = m.id;
        g.s.x = d.x + k * d.dx;
        g.s.y = d.y + k * d.dy;
        g.show('');
        expect(g.nearby?.id).toBe(o.id);
        g.interact();
        expect(g.s.map).toBe(o.to);
        expect(g.nearby?.to).toBe(m.id);
      }
    }
  expect(diagonal).toBeGreaterThan(0);
});
