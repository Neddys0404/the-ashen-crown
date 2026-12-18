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

describe('cutaways, roads and cliffs', () => {
  for (const m of Object.values(world)) {
    if (m.room || m.boss) {
      it('uses cutaway geometry and real stairs in ' + m.name, () => {
        expect(m.props.some((p) => p.sprite === 'wall' || p.sprite === 'cliff')).toBe(false);
        expect(m.structure.size).toBeGreaterThan(0);
        for (const o of m.sites.filter((o) => o.to)) {
          expect(o.sprite).toBe('stairs');
          expect(open(m, o.x, o.y - 1), o.id + ' landing').toBe(true);
        }
      });
      continue;
    }
    it('connects every border, door and upper level on ' + m.name, () => {
      for (const o of m.sites.filter((o) => o.to)) {
        if (o.inset) {
          for (const dx of [-2, -1, 0, 1, 2]) expect(open(m, o.x + dx, o.y - 1), o.id).toBe(false);
          expect(open(m, o.x, o.y + 1)).toBe(true);
        }
        if (o.kind === 'secret') continue;
        expect(m.ground[o.y * m.w + o.x], o.id + ' approach').toBe(1);
        if (o.kind === 'portal') {
          const edge = m.roads.find(
            (line) =>
              line[0][0] === o.x &&
              line[0][1] === o.y &&
              line.length === 2 &&
              (line[1][0] === 0 || line[1][1] === 0 || line[1][0] === m.w - 1 || line[1][1] === m.h - 1),
          );
          expect(edge, o.id + ' border').toBeDefined();
          expect(
            m.roads.some((line) => line !== edge && line.at(-1)?.[0] === o.x && line.at(-1)?.[1] === o.y),
            o.id + ' trail',
          ).toBe(true);
        }
      }
      expect(m.terraces.length).toBeGreaterThan(0);
      for (const t of m.terraces) {
        const path = route(m, pos(m.entry), { x: t.stair, y: t.y + 2 });
        expect(path.length, JSON.stringify(t)).toBeGreaterThan(0);
        for (let x = t.x; x < t.x + t.w; x++)
          for (const y of [t.y + 4, t.y + 5]) expect(open(m, x, y)).toBe(x === t.stair || x === t.stair + 1);
      }
    });
  }
});
