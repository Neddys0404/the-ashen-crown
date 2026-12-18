import { fresh, level, maxHP, save, tier, type Run, type Point } from '../systems/persistence/SaveSystem';
import {
  world,
  regions,
  dist,
  open,
  route,
  sites,
  trials,
  gates,
  nearest,
  pos,
  water,
  type Site,
  type Foe,
} from './world';
import { story, lines } from './story';
import { items } from '../data/items/items';
import { Score } from './audio';
export type Monster = Foe & {
  hp: number;
  max: number;
  boss: boolean;
  wind: number;
  wait: number;
  phase: number;
  stun: number;
  burn: number;
  aim: Point;
  home: Point;
};
export type Fx = Point & { kind: string; life: number; duration: number; angle: number; r: number };
export type Shot = Point & { dx: number; dy: number; life: number; damage: number; enemy: boolean };
export type Panel =
  | 'title'
  | 'pause'
  | 'load'
  | 'save'
  | 'settings'
  | 'controls'
  | 'credits'
  | 'dead'
  | 'bag'
  | 'journal'
  | 'atlas'
  | 'spiral'
  | 'shop'
  | 'dialogue'
  | 'ending'
  | 'choice'
  | 'rest'
  | 'travel'
  | 'local'
  | '';
const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
const point = (p: Point) => ({ x: p.x, y: p.y });
const approach = (o: Point, p: Point, d: number) => {
  const a = angle(o, p);
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
};
export class Adventure {
  s: Run = fresh();
  get map() {
    return world[this.s.map];
  }
  get quest() {
    return story[this.s.step];
  }
  get objects() {
    return sites(this.map, this.s);
  }
  selected = '';
  get nearby() {
    const near = this.objects.filter((o) => dist(o, this.s) < 1.76);
    return (
      near.find((o) => o.id === this.selected) ?? near.sort((a, b) => dist(a, this.s) - dist(b, this.s))[0]
    );
  }
  score = new Score();
  panel: Panel = 'title';
  returnPanel: Panel = 'title';
  dialogue = { name: '', text: '', sprite: '' };
  toast = '';
  until = 0;
  enemies: Monster[] = [];
  shots: Shot[] = [];
  effects: Fx[] = [];
  path: Point[] = [];
  trail: Point[] = [];
  facing = Math.PI / 2;
  attack = 0;
  cool = 0;
  roll = 0;
  immune = 0;
  guard = 0;
  slow = 0;
  allyWait = 0;
  foot = 0;
  held = false;
  block = false;
  moving = false;
  sequence = '';
  merchant = '';
  flash = 0;
  mapVersion = 0;
  changed = () => {};
  get target(): Site | undefined {
    const s = this.s,
      m = this.map;
    if (!this.quest) return;
    const id = this.quest.targets.find((id) => !s.flags[id])!;
    const goal = Object.values(world).find((a) => a.boss === id || a.sites.some((o) => o.id === id))!;
    let o = this.objects;
    if (m !== goal) {
      if (m.room || m.boss) return o.find((a) => a.id === 'exit');
      const dest = goal.region === m.region ? goal.id : regions[m.region + Math.sign(goal.region - m.region)];
      return o.find((a) => a.to === dest);
    }
    if (id === m.boss) {
      if (!s.flags['open-' + m.id]) {
        const type = trials[id].puzzle;
        return o.find(
          (a) =>
            a.id ===
            (type === 'weight'
              ? 'block'
              : type === 'switch'
                ? 'hint'
                : type === 'fracture'
                  ? 'frost'
                  : this.held
                    ? 'moon'
                    : 'sun'),
        );
      }
      const enemy = this.enemies.find((e) => e.id === id);
      if (enemy) return { ...enemy, sprite: 'c' + enemy.skin, size: 66, kind: 'battle' };
    }
    return o.find((a) => a.id === id);
  }
  get undetected() {
    return this.s.flags.listen && !this.s.flags.road1 && !this.s.flags.spotted;
  }
  show(p: Panel) {
    this.panel = p;
    this.path = [];
    this.changed();
  }
  say(name: string, text: string, sprite = '') {
    this.dialogue = { name, text, sprite };
    this.show('dialogue');
    this.score.play('talk');
  }
  notice(msg: string) {
    this.toast = msg;
    this.until = this.s.time + 2.7;
    this.changed();
  }
  checkpoint(slot = 0) {
    if (!save(this.s, slot)) this.notice('Storage unavailable. Progress could not be saved.');
  }
  start(s: Run) {
    this.s = s;
    this.score.start(s.volume);
    if (!Object.prototype.hasOwnProperty.call(world, s.map)) {
      s.map = 'fields';
      s.x = 18;
      s.y = 19;
    }
    this.resetMap();
    this.show(s.ending ? 'ending' : '');
    this.checkpoint();
  }
  resetMap() {
    const s = this.s,
      m = this.map;
    this.mapVersion++;
    this.selected = '';
    this.path = [];
    this.trail = [];
    this.shots = [];
    this.effects = [];
    this.sequence = s.bells[m.id] || '';
    this.held = s.holding === m.id;
    this.cool = this.attack = this.roll = this.guard = this.slow = this.flash = this.allyWait = this.foot = 0;
    this.immune = 1;
    this.block = false;
    this.moving = false;
    this.score.next = 0;
    this.until = 0;
    if (!open(m, s.x, s.y, s)) Object.assign(s, nearest(m, s, s));
    if (
      s.companion &&
      (!open(m, s.companion.x, s.companion.y, s) || dist(s, s.companion) < 0.5) &&
      !this.held
    )
      s.companion = this.companionSpawn();
    this.enemies = m.foes
      .filter((e) => !s.flags[e.id])
      .map((e) => {
        const boss = e.id === m.boss,
          max = boss ? 150 + 40 * m.region : 36 + 7 * m.region;
        return {
          ...e,
          hp: max,
          max,
          boss,
          wind: 0,
          phase: 0,
          wait: 0.6,
          stun: 0,
          burn: 0,
          home: point(e),
          aim: point(s),
        };
      });
  }
  private companionSpawn() {
    const s = this.s;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (open(this.map, s.x + dx, s.y + dy, s)) return { x: s.x + dx, y: s.y + dy };
    }
    return point(s);
  }
  go(id: string, fast = false) {
    const s = this.s,
      m = world[id],
      from = this.map;
    const spawn = fast ? m.sites.find((o) => o.kind === 'stone') : m.sites.find((o) => o.to === from.id);
    const p = spawn ?? pos(m.entry);
    s.holding = '';
    s.map = id;
    s.x = p.x;
    s.y = p.y;
    if (m.room || m.boss) s.y -= 1;
    if (!s.visited.includes(id)) s.visited.push(id);
    if (s.companion) s.companion = point(s);
    this.resetMap();
    this.score.play('door');
    this.show('');
    if (m.id === 'woods' && s.flags.unseen && !s.flags.rootReward) {
      s.flags.rootReward = true;
      this.notice('Escaped unseen · Glow-Root gained');
    } else if (m.boss && !s.flags['open-' + m.id])
      this.say(s.companion ? 'Lyssara' : m.name, trials[m.boss].lock, s.companion ? 'c1' : 'p29');
    else if (!m.room && s.companion && !s.flags['visit-' + id]) {
      s.flags['visit-' + id] = true;
      this.say(
        'Lyssara',
        [
          'The roofs are smaller than I imagined. You grew up here?',
          'There are old names for every tree here.',
          'My people call this the season of remembered fire.',
          'I owe that goblin a very long conversation.',
          'Do you hear it? The river is running backwards.',
          'Stay close. The desert remembers footsteps.',
          'There are voices under that ice. They are alive.',
          'The fire here eats years instead of wood.',
          'Home. I never thought I would bring a human here.',
          'If they offer you the crown, remember the fields.',
        ][m.region],
        'c1',
      );
    } else if (m.id === 'passage' && !s.flags.sluiceOpen) this.notice('Find the winch beyond the roots.');
    this.checkpoint();
  }
  advance(id: string) {
    const s = this.s,
      q = this.quest;
    if (!q?.targets.includes(id) || s.flags[id]) return false;
    s.flags[id] = true;
    if (id === 'crop') s.gold += 5;
    if (id === 'road1' && !s.flags.spotted) {
      s.flags.unseen = true;
      s.bag.glow_root = (s.bag.glow_root || 0) + 1;
    }
    if (id === 'nix') {
      s.bag.nixs_lucky_cog = 1;
      s.accessory = 'nixs_lucky_cog';
    }
    if (id === 'lyssara') s.companion = this.companionSpawn();
    if (id === 'brass') s.bag.heart_of_ember = 1;
    if (q.targets.every((k) => s.flags[k])) {
      s.step++;
      s.xp += q.xp;
      s.hp = Math.min(maxHP(s), s.hp + 25);
      this.score.play('win');
    }
    this.checkpoint();
    return true;
  }
  guide() {
    const target = this.target;
    if (!target) return;
    this.navigate(target);
  }
  navigate(target: Site) {
    this.selected = target.id;
    if (target.id === 'block') {
      const north = this.map.boss === 'cinder';
      this.walk({ x: target.x - Number(!north), y: target.y + Number(north) });
    } else this.walk(target, target.kind === 'battle' ? 1.3 : 1);
  }
  walk(p: Point, r = 0) {
    this.path = route(this.map, this.s, p, this.s, r);
    if (!this.path.length) this.notice('No clear route. Check the crossing or seal.');
  }
  interact(o = this.nearby) {
    if (this.panel) return;
    if (!o) {
      this.notice('Move closer to interact. G follows the quest trail.');
      return;
    }
    const m = this.map,
      s = this.s,
      t = m.boss ? trials[m.boss] : null;
    const tell = (v: string) => this.say(o.name, v, o.sprite);
    this.path = [];
    if (o.kind === 'winch') {
      if (!s.flags.hart) return tell('Blackthorn roots grip the chain. Free the Hart first.');
      s.flags.sluiceOpen = true;
      this.checkpoint();
      return tell(
        'Water pours through the empty mill race. The shortcut between Blackthorn and Copperleaf is open.',
      );
    }
    if (o.to) {
      if (['sluice', 'copper-door'].includes(o.id) && !s.flags.sluiceOpen)
        return tell(
          'A rusted sluice bars the passage. The winch is under Blackthorn, beyond the southern crossing.',
        );
      const to = world[o.to],
        lock = to.boss ? trials[to.boss].require : to.region > m.region ? gates[to.region] : '';
      if (lock && !s.flags[lock]) return tell('The way is sealed. ' + this.quest.goal + '.');
      if (to.id === 'hall' && !s.flags.listen)
        return tell('Two sentries bar the door. Try the shutters on the west wall.');
      this.advance(o.id);
      this.go(o.to);
      return;
    }
    if (o.id === 'altar' && s.flags.priest) {
      this.show('choice');
      return;
    }
    if (this.advance(o.id)) {
      this.selected = '';
      if (o.id === 'crop') this.mapVersion++;
      tell(lines[o.id]);
      return;
    }
    if (o.kind === 'loot') {
      if (s.flags[o.id]) return this.notice('The chest is empty.');
      s.flags[o.id] = true;
      s.gold += 35;
      s.bag.healing_draught = (s.bag.healing_draught || 0) + 1;
      const item = m.boss
        ? [
            '',
            'hooded_cloak',
            '',
            'star_metal_blade',
            'ember_amulet',
            '',
            'shadow_crystal',
            'stamina_tonic',
            'glow_root',
            'healing_draught',
          ][m.region]
        : 'shadow_crystal';
      const bonus = item && !items[item].stackable && s.bag[item] ? Math.floor(cost(item) / 2) : 0;
      if (bonus) s.gold += bonus;
      else if (item) s.bag[item] = (s.bag[item] || 0) + 1;
      this.score.play('pickup');
      this.checkpoint();
      return this.notice(
        '+' + (35 + bonus) + ' gold · Healing Draught' + (item && !bonus ? ' · ' + items[item].name : ''),
      );
    }
    if (o.kind === 'stone') {
      if (!s.stones.includes(m.id)) {
        s.stones.push(m.id);
        s.hp = maxHP(s);
        this.checkpoint();
      }
      this.show('travel');
      return;
    }
    if (['forge', 'shop', 'inn'].includes(o.kind || '')) {
      this.merchant = o.name;
      this.show(o.kind === 'inn' ? 'rest' : 'shop');
      return;
    }
    if (t && ['gate', 'block', 'moon', 'sun', 'bell'].includes(o.kind!)) {
      if (s.flags['open-' + m.id]) return this.notice('The passage is open.');
      if (o.kind === 'block') {
        const vertical = m.boss === 'cinder',
          delta = vertical ? s.y - o.y : o.x - s.x;
        if (delta < 0.45)
          return this.notice(
            vertical ? 'Stand below the crate to push north.' : 'Stand left of the crate to push east.',
          );
        const next = { x: o.x + Number(!vertical), y: o.y - Number(vertical) };
        s.blocks[m.id] = next;
        this.score.play('heavy');
        if (
          dist(
            next,
            m.sites.find((a) => a.id === 'plate')!,
          ) === 0
        )
          this.solve();
        else this.checkpoint();
      } else if (o.kind === 'bell') {
        const code = m.boss === 'brass' ? '102' : '021';
        this.sequence += o.id.slice(-1);
        this.score.play('magic');
        if (this.sequence === code) this.solve();
        else if (!code.startsWith(this.sequence)) {
          this.sequence = '';
          this.notice('Discord. The bells fall silent.');
        } else this.notice('A clear note · ' + this.sequence.length + ' / 3');
        s.bells[m.id] = this.sequence;
      } else if (o.kind === 'moon' && this.held) this.solve();
      else tell(t.lock);
      return;
    }
    s.seen[o.id] = (s.seen[o.id] || 0) + 1;
    const after =
      s.flags.captive && o.id === 'ana'
        ? 'My child came home, Kael. She won’t take that ribbon off even to sleep.'
        : s.flags.levy && o.id === 'maria'
          ? 'They wrote both our names. I sent Tomas to hide by the well.'
          : '';
    tell(
      after ||
        o.text ||
        (s.flags[o.id] ? 'You have already searched here.' : 'There is nothing to uncover here yet.'),
    );
  }
  solve() {
    this.s.flags['open-' + this.map.id] = true;
    this.held = false;
    this.s.holding = '';
    this.score.play('win');
    this.mapVersion++;
    this.notice('The seal breaks. The northern gate is open.');
    this.checkpoint();
  }
  use(id: string) {
    const s = this.s,
      i = items[id];
    if (!s.bag[id] || !i) return;
    if (i.type === 'weapon') s.weapon = id;
    else if (i.type === 'armor') s.armor = s.armor === id ? '' : id;
    else if (i.type === 'accessory') s.accessory = s.accessory === id ? '' : id;
    else if (i.type === 'relic') s.relic = s.relic === id ? '' : id;
    else if (i.type === 'consumable') {
      if (i.effects?.health && s.hp >= maxHP(s)) return this.notice('Already at full health.');
      s.hp = Math.min(maxHP(s), s.hp + (i.effects?.health || 0));
      s.stamina = Math.min(100, s.stamina + (i.effects?.stamina || 0));
      s.shadow = Math.min(100, s.shadow + (i.effects?.shadow || 0));
      if (id === 'glow_root') this.guard = 10;
      s.bag[id]--;
    } else return;
    this.score.play('pickup');
    this.changed();
  }
  trade(id: string, buy: boolean) {
    const s = this.s,
      i = items[id],
      price = cost(id);
    if (buy) {
      if (s.gold < price || (!i.stackable && s.bag[id])) return;
      s.gold -= price;
      s.bag[id] = (s.bag[id] || 0) + 1;
    } else {
      if (!s.bag[id] || [s.weapon, s.armor, s.relic, s.accessory].includes(id) || i.type === 'quest') return;
      s.gold += Math.floor(price / 2);
      s.bag[id]--;
    }
    this.score.play('pickup');
    this.checkpoint();
    this.changed();
  }
  move(p: Point, dx: number, dy: number) {
    const m = this.map;
    if (open(m, p.x + dx, p.y, this.s)) p.x += dx;
    if (open(m, p.x, p.y + dy, this.s)) p.y += dy;
  }
  fx(p: Point, kind: string, r: number, duration = 0.32, a = this.facing) {
    this.effects.push({ ...point(p), kind, r, life: duration, duration, angle: a });
  }
  hit(e: Monster, dmg: number, knock = 0) {
    if (
      e.hp <= 0 ||
      (e.boss && !this.s.flags['open-' + this.map.id]) ||
      (!this.map.region && (!this.s.flags.listen || this.s.flags.road1))
    )
      return;
    e.hp -= dmg;
    this.fx(e, 'hit', 0.6, 0.16);
    const v = approach(this.s, e, knock * (e.boss ? 0.2 : 1));
    this.move(e, v.x, v.y);
    if (e.hp > 0) {
      this.score.play('hit');
      return;
    }
    const s = this.s;
    s.gold += e.boss ? 65 : s.accessory ? 15 : 10;
    s.xp += e.boss ? 90 : 30;
    if (e.boss) {
      this.advance(e.id);
      s.hp = maxHP(s);
      s.shadow = s.ember = 100;
      this.shots = [];
      this.say(e.name, lines[e.id], 'c' + e.skin);
      this.checkpoint();
    } else {
      s.flags[e.id] = true;
      this.notice((s.accessory ? '+15' : '+10') + ' gold  ·  +30 XP');
    }
  }
  damage(n: number, source: Point) {
    if (this.immune > 0 || this.roll > 0 || this.guard > 0 || this.panel) return;
    if (this.undetected) {
      this.s.flags.spotted = true;
      this.notice('The watch is alerted. Reach the east road!');
    }
    const s = this.s;
    if (this.block && s.stamina >= 8) {
      s.stamina -= 8;
      this.immune = 0.25;
      this.fx(s, 'shield', 1);
      return;
    }
    s.hp = Math.max(0, s.hp - Math.max(1, Math.round(n * s.difficulty) - (s.armor ? 5 : 0)));
    this.immune = 0.67;
    this.flash = 0.2;
    this.score.play('hurt');
    if ([4, 6].includes(this.map.region)) this.slow = 1.3;
    if (!this.path.length) {
      const v = approach(source, s, 0.32);
      this.move(s, v.x, v.y);
    }
    if (!s.hp) this.show('dead');
  }
  swing(heavy = false) {
    const s = this.s;
    if (this.cool > 0 || this.roll > 0 || s.stamina < (heavy ? 18 : 5)) return;
    this.cool = heavy ? 0.53 : 0.26;
    this.attack = this.cool;
    s.stamina -= heavy ? 18 : 5;
    const range = heavy ? 2.7 : 2.15;
    this.fx(s, heavy ? 'heavy' : 'slash', range, this.cool * 0.8);
    this.score.play(heavy ? 'heavy' : 'sword');
    for (const e of this.enemies)
      if (
        dist(s, e) < range + (e.boss ? 0.6 : 0) &&
        Math.cos(angle(s, e) - this.facing) > (heavy ? -0.4 : 0.05)
      ) {
        this.hit(
          e,
          (10 + level(s) * 2 + (items[s.weapon].effects?.damage || 0)) * (heavy ? 2 : 1),
          heavy ? 0.52 : 0.19,
        );
      }
  }
  shoot(p: Point, a: number, damage: number, enemy = true, speed = 5) {
    this.shots.push({
      ...point(p),
      dx: speed * Math.cos(a),
      dy: speed * Math.sin(a),
      life: 2.4,
      damage,
      enemy,
    });
  }
  cast(key: string) {
    const s = this.s,
      m = this.map;
    if (key === 'r' && s.companion) {
      const sun = this.objects.find((o) => o.id === 'sun');
      if (sun && dist(s, sun) < 1.8 && !s.flags['open-' + m.id]) {
        this.held = !this.held;
        s.holding = this.held ? m.id : '';
        s.companion = point(sun);
        this.trail = [];
        this.score.play('magic');
        return this.notice(this.held ? 'Lyssara holds the sun. Touch the moon.' : 'Lyssara follows.');
      }
      if (s.ember < 30) return this.notice('Need 30 ember.');
      s.ember -= 30;
      this.guard = 3;
      this.fx(s, 'shield', 2);
      this.score.play('magic');
      return;
    }
    const n = ['q', '1', '2', '3', '4'].indexOf(key);
    if (n < 0 || tier(s) <= n) return this.notice('The Spiral has not opened that far.');
    if (n === 4) {
      if (s.flags.priest && this.nearby?.id === 'altar') this.show('choice');
      else this.notice('The Spiral must touch the freed Hollow Altar.');
      return;
    }
    if (this.cool > 0) return;
    const cost = [15, 20, 35, 30][n];
    if (s.shadow < cost || (n === 3 && s.ember < 30)) return this.notice('Recover energy before casting.');
    this.cool = 0.46;
    s.shadow -= cost;
    if (n === 3) s.ember -= 30;
    this.score.play('magic');
    if (n === 2 && m.boss === 'captive' && dist(s, { x: 16, y: 18 }) < 2.5 && !s.flags['open-' + m.id])
      this.solve();
    const target = this.closest(s);
    if (n === 1) {
      this.shoot(s, target ? angle(s, target) : this.facing, 47, false, 11);
      return;
    }
    const range = [3, 0, 4, 6][n];
    this.fx(s, n === 3 ? 'fire' : 'shadow', range, 0.48);
    for (const e of this.enemies)
      if (dist(s, e) < range) {
        if (n === 2) e.stun = e.boss ? 0.5 : 2;
        if (n === 3) e.burn = 3;
        this.hit(e, [36, 0, 55, 90][n], 0.4);
      }
  }
  closest(p: Point) {
    return this.enemies.filter((e) => e.hp > 0).sort((a, b) => dist(p, a) - dist(p, b))[0];
  }
  update(dt: number, keys: Set<string>) {
    if (this.panel) return;
    const s = this.s,
      m = this.map;
    s.time += dt;
    for (const k of [
      'attack',
      'cool',
      'roll',
      'immune',
      'guard',
      'slow',
      'allyWait',
      'foot',
      'flash',
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    this.effects = this.effects.filter((f) => (f.life -= dt) > 0);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.score.update(
      m.region,
      s.time,
      this.enemies.some((e) => e.boss && dist(s, e) < 8),
    );
    let x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')),
      y = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    if (x || y) {
      this.path = [];
      this.selected = '';
    }
    while (this.path[0] && dist(s, this.path[0]) < 0.06) this.path.shift();
    if (this.path[0]) {
      x = this.path[0].x - s.x;
      y = this.path[0].y - s.y;
    }
    this.block = keys.has('l') && s.stamina > 7;
    const sprint = (keys.has('shift') || this.path.length > 0) && s.stamina > 8 && (x || y);
    const speed = (this.block ? 3 : this.slow ? 3.6 : sprint ? 9 : 6) * dt;
    const before = point(s);
    if (this.roll > 0) this.move(s, Math.cos(this.facing) * dt * 15, Math.sin(this.facing) * dt * 15);
    else if (x || y) {
      this.facing = Math.atan2(y, x);
      const amt = Math.min(speed, Math.hypot(x, y));
      this.move(s, Math.cos(this.facing) * amt, Math.sin(this.facing) * amt);
    }
    this.moving = dist(s, before) > 0.001;
    if (this.moving && this.foot <= 0) {
      this.score.play('step');
      this.foot = 0.25;
    }
    if (this.path.length && !this.moving && dt > 0.005) this.path = [];
    s.stamina = Math.min(100, Math.max(0, s.stamina + dt * (sprint ? -9 : this.block || this.roll ? 0 : 21)));
    s.shadow = Math.min(100, s.shadow + dt * 6);
    s.ember = Math.min(100, s.ember + dt * (s.relic ? 10 : 6));
    if (keys.has('j') || keys.has('k')) this.swing(keys.has('k'));
    if (s.companion) {
      const a = s.companion;
      if (!this.held) {
        if (!this.trail.length || dist(this.trail[this.trail.length - 1], s) > 0.26)
          this.trail.push(point(s));
        while (this.trail.length > 4 && dist(this.trail[0], a) < 0.12) this.trail.shift();
        if (this.trail.length > 4) {
          const dest = this.trail[0],
            v = approach(a, dest, Math.min(dt * 12, dist(a, dest)));
          this.move(a, v.x, v.y);
          if (dist(a, s) > 4) {
            this.trail = route(m, a, s, s);
            if (!this.trail.length) s.companion = point(s);
          }
        }
      }
      const target = this.closest(a);
      if (target && dist(a, target) < 6 && !this.allyWait) {
        this.shoot(a, angle(a, target), 14, false, 8);
        this.allyWait = 1.35;
      }
    }
    if (
      !m.room &&
      !m.boss &&
      m.region === 7 &&
      water(m, s.x, s.y) < 0.32 &&
      m.ground[Math.round(s.y) * m.w + Math.round(s.x)] !== 1
    )
      this.damage(8, s);
    for (const e of this.enemies) {
      if (this.panel) return;
      if (e.hp <= 0 || (!m.region && (!s.flags.listen || s.flags.road1))) continue;
      if (e.boss && !s.flags['open-' + m.id]) continue;
      this.enemy(e, dt);
    }
    for (const b of this.shots) {
      if (this.panel) return;
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      b.life -= dt;
      if (!open(m, b.x, b.y, s)) {
        b.life = 0;
        continue;
      }
      if (b.enemy) {
        if (dist(s, b) < 0.6) {
          this.damage(b.damage, b);
          b.life = 0;
        }
      } else {
        const e = this.closest(b);
        if (e && dist(e, b) < (e.boss ? 1.1 : 0.67)) {
          this.hit(e, b.damage);
          b.life = 0;
        }
      }
    }
    this.shots = this.shots.filter((b) => b.life > 0);
  }
  enemy(e: Monster, dt: number) {
    const s = this.s,
      d = dist(s, e),
      ranged = [17, 19, 21, 23].includes(e.skin);
    if (e.burn > 0) {
      const prev = e.burn;
      e.burn -= dt;
      if (Math.floor(prev) > Math.floor(e.burn)) this.hit(e, 7);
      if (e.hp <= 0) return;
    }
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    e.wait -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        const a = angle(e, e.aim),
          n = e.phase++,
          dmg = e.boss ? 18 : 10;
        if (e.boss) {
          const count = [5, 8, 3, 6, 10, 12][e.skin - 24] ?? 6;
          const rage = e.hp < e.max / 2;
          if (n % 3 === 0) {
            // Each guardian opens differently. Later phases alternate targeted bursts and rings.
            switch (e.skin) {
              case 24: // Hart charges toward the marked point.
                for (let j = 0; j < 14 && dist(e, e.aim) > 0.4; j++)
                  this.move(e, Math.cos(a) * 0.2, Math.sin(a) * 0.2);
                if (dist(s, e) < 1.6) this.damage(dmg, e);
                break;
              case 25:
                for (let j = 0; j < 4; j++)
                  for (let offset of [-0.1, 0.1]) this.shoot(e, (j * Math.PI) / 2 + offset, dmg);
                break;
              case 26:
                for (let j = -1; j <= 1; j++) this.shoot(e, a + j * 0.45, dmg, true, 8);
                break;
              case 27:
                for (let j = 0; j < 8; j++) this.shoot(e, a + (j * Math.PI) / 4, dmg, true, 3 + (j % 3));
                break;
              case 28:
                for (let j = 0; j < count; j++) this.shoot(e, a + j * 0.63 + n * 0.5, dmg, true, 2 + j * 0.5);
                break;
              case 29:
                for (let j = -2; j <= 2; j++) {
                  this.shoot(e, a + j * 0.37, dmg, true, 4);
                  this.shoot(e, a + j * 0.37 + 0.18, dmg, true, 8);
                }
                break;
              default:
                for (let j = -2; j <= 2; j++) this.shoot(e, a + j * 0.25, dmg, true, 5);
                break;
            }
          } else if (n % 3 === 1) {
            this.fx(e.aim, 'fire', 2, 0.42);
            if (dist(s, e.aim) < 2) this.damage(dmg + 5, e);
            if (e.skin === 24 || e.skin === 26) {
              const v = approach(e, e.aim, Math.min(2, d));
              for (let j = 0; j < 8; j++) this.move(e, v.x / 8, v.y / 8);
            }
          } else
            for (let j = 0; j < count; j++)
              this.shoot(e, a + (j * 2 * Math.PI) / count, dmg, true, rage ? 6 : 4);
          if (rage && [25, 27, 29].includes(e.skin)) this.shoot(e, angle(e, s), 12, true, 8);
          this.score.play('boss');
          e.wait = rage ? 0.65 : 1.1;
        } else if (ranged) {
          this.shoot(e, a, dmg);
          e.wait = 1.35;
        } else {
          this.fx(e, 'heavy', 1.7, 0.2, a);
          if (d < 1.8) this.damage(dmg, e);
          e.wait = 1;
        }
      }
      return;
    }
    if (d > (e.boss ? 10 : 6.5)) {
      const x = e.home.x + Math.sin(s.time * 0.8 + e.y) * 1.75;
      this.move(e, Math.sign(x - e.x) * dt, 0);
      return;
    }
    if (e.wait <= 0 && d < (e.boss ? 8 : ranged ? 5.5 : 1.4)) {
      e.wind = e.boss ? 0.72 : 0.4;
      e.aim = point(s);
      return;
    }
    if (d > (ranged ? 4 : e.boss ? 1.8 : 1)) {
      const v = approach(e, s, dt * ([13, 15, 21].includes(e.skin) ? 4.3 : e.boss ? 1.75 : 2.55));
      this.move(e, v.x, v.y);
    }
  }
}
export const cost = (id: string) => Math.ceil(items[id].value * 0.4);
