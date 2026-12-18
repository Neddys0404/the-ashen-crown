import { describe, it, expect } from 'vitest';
import { world, open, pos, route, regions, trials } from './world';
import { fresh } from '../systems/persistence/SaveSystem';
import { story } from './story';
describe('Eldoria', () => {
  for (const m of Object.values(world))
    it('walks to and from every site in ' + m.name, () => {
      const s = fresh();
      s.flags['open-' + m.id] = true;
      const start = pos(m.entry);
      expect(open(m, start.x, start.y, s)).toBe(true);
      for (const o of m.sites) {
        if (o.to)
          expect(
            world[o.to]?.sites.some((a) => a.to === m.id),
            o.id,
          ).toBe(true);
        expect(route(m, start, o, s, 1.25).length, o.id).toBeGreaterThan(0);
        if (o.to) expect(open(m, o.x, o.y, s), o.id + ' spawn').toBe(true);
      }
      if (m.boss) {
        s.flags['open-' + m.id] = false;
        expect(route(m, start, m.foes[0], s)).toHaveLength(0);
        expect(
          route(
            m,
            start,
            m.sites.find((a) => a.id === 'hint')!,
            s,
          ).length,
        ).toBeGreaterThan(0);
      }
    });
  it('has a unique source for every quest', () => {
    expect(regions).toHaveLength(10);
    for (const q of story)
      for (const id of q.targets)
        expect(
          Object.values(world)
            .flatMap((m) => m.sites)
            .filter((o) => o.id === id).length + Number(id in trials),
          id,
        ).toBe(1);
  });
});
