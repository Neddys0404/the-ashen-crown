import { describe, it, expect } from 'vitest';
import {
  world,
  open,
  pos,
  route,
  regions,
  trials,
  coast,
  nearBridge,
  onDeck,
  river,
  roadDistance,
} from './world';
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
          const d = o.deck!;
          expect(d).toBeDefined();
          expect(m.roads.some((line) => line.at(-1)?.[0] === o.x && line.at(-1)?.[1] === o.y)).toBe(true);
          for (let k = 0; k < 6; k++)
            for (let j = -1; j <= 1; j++) {
              const x = d.x + k * d.dx + (Math.abs(d.dx) === 1 ? 0 : j),
                y = d.y + k * d.dy + (Math.abs(d.dx) === 1 ? j : 0);
              expect(onDeck(d, x, y)).toBe(true);
              expect(open(m, x, y), o.id + ' deck ' + x + ',' + y).toBe(true);
            }
          expect(coast(m, d.x, d.y)).toBeLessThan(0);
          expect(coast(m, d.x + 6 * d.dx, d.y + 6 * d.dy)).toBeGreaterThan(0);
        }
      }
      expect(m.props.filter((p) => nearBridge(m, p.x, p.y))).toEqual([]);
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++)
          if (open(m, x, y) && coast(m, x, y) < 0)
            expect(m.sites.some((o) => o.deck && onDeck(o.deck, x, y))).toBe(true);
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

describe('island crossings and road continuity', () => {
  for (const m of Object.values(world).filter((m) => m.coast)) {
    it('keeps the full lane open and both rails solid in ' + m.name, () => {
      for (const y of m.bridges) {
        const x = river(m, y);
        for (let offset = -3.7; offset < 3.8; offset += 0.25) {
          expect(open(m, x + offset, y)).toBe(true);
          for (const side of [-1, 1]) expect(open(m, x + offset, y + side * 1.28)).toBe(false);
        }
      }
      for (const d of m.decks) {
        for (let k = 0; k < 5.5; k += 0.25)
          for (const j of [-1.5, 1.5]) {
            const horizontal = Math.abs(d.dx) === 1;
            expect(
              open(m, d.x + k * d.dx + (horizontal ? 0 : j), d.y + k * d.dy + (horizontal ? j : 0)),
            ).toBe(false);
          }
      }
      const blocked = [];
      for (const line of m.roads) {
        for (let j = 1; j < line.length; j++) {
          const [x, y] = line[j - 1],
            [a, b] = line[j],
            n = Math.max(1, Math.ceil(20 * Math.hypot(x - a, y - b)));
          for (let k = 0; k <= n; k++) {
            const u = x + ((a - x) * k) / n,
              v = y + ((b - y) * k) / n;
            if (!open(m, u, v)) blocked.push([u, v]);
          }
        }
      }
      expect(blocked).toEqual([]);
      expect(m.props.filter((p) => !p.flat && roadDistance(m, p.x, p.y) < 0.8)).toEqual([]);
    });
  }
});
