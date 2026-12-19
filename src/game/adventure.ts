import {
  charts,
  recipes,
  drops,
  armorRecipes,
  slots,
  starter,
  compatible,
  paths,
  type Path,
} from '../data/items/forge';
import { canCraft, canLearn, weaponPath, defense, trained } from './skills';
import { tales, taleKey, choiceKey, progress, questions } from './tales';
import { floors } from './labyrinth';
import { fresh, level, maxHP, save, tier, type Run, type Point } from '../systems/persistence/SaveSystem';
import {
  world,
  regions,
  dist,
  open,
  route,
  sites,
  revealed,
  trials,
  accessible,
  nextRoad,
  nearest,
  onDeck,
  elevation,
  cliffFace,
  pos,
  water,
  type Site,
  type Foe,
} from './world';
import { stage, fork, lines, availableTargets } from './story';
import { items } from '../data/items/items';
import { Score } from './audio';

const tips: Record<string, string[]> = {
  maria: ['woods'],
  ranger: ['autumn'],
  deserter: ['works'],
  nix: ['jungle'],
  keeper: ['desert'],
  scribe: ['ice', 'lava'],
  archivist: ['palace'],
};
export type Monster = Foe & {
  moving: boolean;
  left: boolean;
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
export type Shot = Point & {
  dx: number;
  dy: number;
  life: number;
  damage: number;
  enemy: boolean;
  arrow?: boolean;
  origin: ReturnType<typeof elevation>;
  overCliffs: boolean;
};
export type Panel =
  | 'title'
  | 'pause'
  | 'load'
  | 'save'
  | 'settings'
  | 'controls'
  | 'credits'
  | 'dead'
  | 'skills'
  | 'forge'
  | 'equipment'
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
    return stage(this.s.step, this.s.flags);
  }
  changeRoad() {
    const s = this.s;
    if (!fork(s.step, s.flags)) return;
    const key = 'swap-' + s.step;
    s.flags[key] = !s.flags[key];
    s.tracking = -1;
    s.focus = '';
    this.checkpoint();
  }
  pauses: Record<string, number> = {};
  get objects() {
    return sites(this.map, this.s, this.pauses);
  }
  selected = '';
  get nearby() {
    const all = this.objects;
    const bridge = all.find((o) => o.deck && onDeck(o.deck, this.s.x, this.s.y));
    if (bridge) return bridge;
    const near = all.filter((o) => !o.deck && dist(o, this.s) < 1.76);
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
  swingDuration = 0;
  swingFacing = 0;
  ambush = 0;
  cool = 0;
  roll = 0;
  immune = 0;
  guard = 0;
  slow = 0;
  allyWait = 0;
  allyMoving = false;
  allyLeft = false;
  foot = 0;
  held = false;
  block = false;
  moving = false;
  sequence = '';
  merchant = '';
  flash = 0;
  mapVersion = 0;
  changed = () => {};
  choose(path: Path) {
    const s = this.s;
    if (s.path || !paths.includes(path)) return;
    s.path = path;
    s.bag[starter(path)] = 1;
    if (!compatible(path, s.weapon) || s.weapon === 'rusted_knife') s.weapon = starter(path);
    this.checkpoint();
    this.changed();
  }
  get ranged() {
    return this.s.path === 'Mage' || this.s.path === 'Ranger';
  }
  learn(id: string) {
    const s = this.s;
    if (!canLearn(s, id)) return;
    const hp = maxHP(s);
    s.skills.push(id);
    s.hp += maxHP(s) - hp;
    this.score.play('win');
    this.checkpoint();
    this.changed();
  }
  craft(id: string) {
    const s = this.s,
      r = recipes[id] ?? armorRecipes[id];
    if (this.panel !== 'forge' || this.nearby?.kind !== 'forge' || !canCraft(s, id)) return;
    s.gold -= r.price;
    s.bag.iron -= r.iron;
    if (r.material) s.bag[r.material]--;
    s.bag[id] = 1;
    s[armorRecipes[id]?.slot ?? 'weapon'] = id;
    this.score.play('win');
    this.checkpoint();
    this.changed();
  }
  direction(keys: Set<string>) {
    const x =
        Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')),
      y = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    return { x, y };
  }
  action(key: string, keys: Set<string>) {
    if (this.attack || this.roll || this.panel || this.block || keys.has('l')) return;
    const { x, y } = this.direction(keys);
    if (x || y) this.facing = Math.atan2(y, x);
    if (key === ' ') this.dash();
    else this.swing(key === 'k');
  }
  dash() {
    const s = this.s,
      cost =
        s.weapon === 'forge_shade'
          ? 0
          : s.skills.includes('Rogue-12')
            ? 7
            : s.skills.includes('Rogue-0')
              ? 12
              : 20;
    if (this.attack || this.roll || s.stamina < cost) return;
    s.stamina -= cost;
    this.roll = 0.22;
    this.immune = s.skills.includes('Rogue-13') ? 0.82 : s.skills.includes('Rogue-2') ? 0.62 : 0.32;
    this.ambush = s.skills.includes('Rogue-14') ? 2 : 0.95;
    this.path = [];
    this.score.play('sword');
  }
  chart(ids: string[]) {
    const s = this.s;
    const added = ids.filter((id) => !s.visited.includes(id) && !s.charted.includes(id));
    s.charted.push(...added);
    return added.map((id) => world[id].name).join(', ');
  }
  get tracked() {
    return this.s.tracking >= 0 ? tales[this.s.tracking] : undefined;
  }
  get objective() {
    const i = this.s.tracking;
    if (this.tracked) return taleKey(i, progress(this.s, i) % 3);
    const active = availableTargets(this.quest, this.s.flags);
    return active.includes(this.s.focus) ? this.s.focus : active[0];
  }
  conversation = -1;
  inquiry = '';
  answer(index: number) {
    if (this.panel !== 'dialogue' || (index !== 0 && index !== 1)) return;
    if (this.inquiry) {
      const response = questions[this.inquiry][1 + index * 2];
      this.s.flags['asked-' + this.inquiry + '-' + index] = true;
      this.inquiry = '';
      this.checkpoint();
      return this.say(this.dialogue.name, response, this.dialogue.sprite);
    }
    const i = this.conversation,
      tale = tales[i],
      s = this.s;
    if (!tale || progress(s, i) !== 3) return;
    s.flags[taleKey(i, 3)] = true;
    s.flags[choiceKey(i)] = !!index;
    s.xp += 100;
    if (index) s.gold += 75;
    else s.bag.healing_draught = (s.bag.healing_draught || 0) + 2;
    if (s.tracking === i) s.tracking = -1;
    this.conversation = -1;
    this.checkpoint();
    this.say(
      tale.speaker,
      tale.choices[index][1] + (index ? '  (+75 gold)' : '  (+2 healing draughts)'),
      'c' + tale.skin,
    );
  }
  private tale(o: Site) {
    const [, num, node] = o.id.split('-'),
      i = Number(num),
      s = this.s,
      t = tales[i],
      n = progress(s, i);
    if (n === 4) return this.say(t.speaker, t.choices[Number(s.flags[choiceKey(i)])][2], 'c' + t.skin);
    if (n === 3 && node === '0') {
      this.conversation = i;
      return this.say(t.speaker, t.dilemma, 'c' + t.skin);
    }
    if (n !== Number(node))
      return this.say(
        o.name,
        n === 0
          ? 'Someone nearby is looking for this.'
          : n === 3
            ? 'Return to ' + t.speaker + '.'
            : n === 1
              ? t.request
              : t.lead[2],
        o.sprite,
      );
    s.flags[o.id] = true;
    s.tracking = i;
    this.checkpoint();
    this.say(o.name, o.text! + (n === 2 ? '  Return to ' + t.speaker + '.' : ''), o.sprite);
  }
  get target(): Site | undefined {
    const s = this.s,
      m = this.map;
    if (!this.quest) return;
    const id = this.objective!;
    const goal = Object.values(world).find((a) => a.boss === id || a.sites.some((o) => o.id === id))!;
    let o = this.objects;
    if (m.floor === id && !s.flags['clear-' + id]) {
      const k = [...floors[id].order].find((c) => !s.flags[id + '-' + c]) ?? 'c';
      if (id === 'priest' && !s.flags[id + '-keeper-' + k]) {
        const e = this.enemies.find((e) => e.id === id + '-keeper-' + k);
        if (e) return { ...e, kind: 'battle', size: 34, sprite: 'c22' };
      }
      return o.find((a) => a.id === id + '-' + k);
    }
    if (m !== goal) return nextRoad(m, goal, s);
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
    if (p !== 'dialogue') {
      this.conversation = -1;
      this.inquiry = '';
    }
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
    if (!s.visited.includes(s.map)) s.visited.push(s.map);
    this.resetMap();
    this.show(s.ending ? 'ending' : '');
    this.checkpoint();
  }
  resetMap() {
    const s = this.s,
      m = this.map;
    this.mapVersion++;
    this.pauses = {};
    this.selected = '';
    this.path = [];
    this.trail = [];
    this.shots = [];
    this.effects = [];
    this.sequence = s.bells[m.id] || '';
    this.held = s.holding === m.id;
    this.ambush = 0;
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
    this.enemies = [];
    this.populate();
  }
  private populate() {
    const s = this.s,
      m = this.map;
    for (const e of m.foes) {
      if (this.enemies.some((live) => live.id === e.id)) continue;
      if ((e.id === m.boss || e.id.startsWith('priest-keeper-')) && s.flags[e.id]) continue;
      const due = s.respawn[e.id];
      if (due !== undefined) {
        if (s.time < due || dist(s, e) < 5) continue;
        delete s.respawn[e.id];
      }
      const boss = e.id === m.boss,
        max = boss ? 150 + 40 * m.region : 36 + 7 * m.region;
      this.enemies.push({
        ...e,
        moving: false,
        left: false,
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
      });
    }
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
    if (m.floor && !s.flags['clear-' + m.floor] && !s.flags[m.floor])
      this.say(m.name, floors[m.floor].hint, 'p29');
    else if (m.id === 'woods' && s.flags.unseen && !s.flags.rootReward) {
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
    if (!availableTargets(q, s.flags).includes(id)) return false;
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
    } else this.walk(target, target.deck ? 0 : target.kind === 'battle' ? 1.3 : 1);
  }
  walk(p: Point, r = 0) {
    this.path = route(this.map, this.s, p, this.s, r);
    if (!this.path.length) this.notice('No clear route. Check the crossing or seal.');
  }
  mechanism(o: Site, fracture = false) {
    const s = this.s,
      m = this.map,
      id = m.floor!,
      f = floors[id],
      letter = o.id.slice(-1);
    const remind = () => this.say(m.name, f.hint, 'p29');
    if (s.flags['clear-' + id]) return this.notice('The inner stairs are open.');
    if ((id === 'captive' && !fracture) || (id === 'cinder' && !this.guard)) return remind();
    if (id === 'priest' && !s.flags[id + '-keeper-' + letter]) return remind();
    if (id === 'coil' && letter === 'c' && (!s.flags['coil-a'] || !s.flags['coil-b'])) return remind();
    if (id === 'hart' && letter !== f.order.split('').find((k) => !s.flags[id + '-' + k])) {
      for (const k of 'abc') s.flags[id + '-' + k] = false;
      this.checkpoint();
      return remind();
    }
    if (id === 'brass') {
      for (const k of letter === 'a' ? 'ab' : letter === 'b' ? 'bc' : 'c')
        s.flags[id + '-' + k] = !s.flags[id + '-' + k];
    } else s.flags[o.id] = true;
    if (id === 'shade') {
      const twin = m.sites.find(
        (a) => a.id === id + '-' + ({ a: 'b', b: 'c', c: 'a' } as Record<string, string>)[letter],
      )!;
      Object.assign(s, point(twin));
      s.companion = point(twin);
      this.trail = [];
      this.selected = '';
      this.path = [];
    }
    const count = [...'abc'].filter((k) => s.flags[id + '-' + k]).length;
    this.score.play(count === 3 ? 'win' : 'magic');
    if (count === 3) s.flags['clear-' + id] = true;
    this.notice(count === 3 ? 'The inner stairs are open.' : o.name + ' · ' + count + ' / 3');
    this.checkpoint();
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
    if (!revealed(o, s)) return;
    const learned = o.kind === 'talk' && tips[o.id] ? this.chart(tips[o.id]) : '';
    if (learned) this.checkpoint();
    const tell = (v: string) =>
      this.say(o.name, v + (learned ? '  ·  Marked on your map — ' + learned : ''), o.sprite);
    this.path = [];
    if (o.id.startsWith('tale-')) return this.tale(o);
    if (o.kind === 'mechanism') return this.mechanism(o);
    if (m.floor && o.id === 'descend' && !s.flags['clear-' + m.floor] && !s.flags[m.floor])
      return tell(floors[m.floor].hint);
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
      const to = world[o.to];
      if (to.id === 'hall' && !s.flags.listen)
        return tell('Two sentries bar the door. Try the shutters on the west wall.');
      if (!accessible(m, o, s)) return tell('The way is sealed. ' + this.quest.goal + '.');
      if (m.id === 'fields' && to.region !== 0 && s.flags.listen && !s.flags.road1) this.advance('road1');
      else this.advance(o.id);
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
      if (questions[o.id]) this.inquiry = o.id;
      tell(lines[o.id]);
      return;
    }
    if (o.kind === 'loot') {
      if (s.flags[o.id]) return this.notice('The chest is empty.');
      s.flags[o.id] = true;
      s.gold += 35;
      s.bag.iron = (s.bag.iron || 0) + 2;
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
        '+' +
          (35 + bonus) +
          ' gold · 2 iron · Healing Draught' +
          (item && !bonus ? ' · ' + items[item].name : ''),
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
    if (questions[o.id] && s.flags[o.id]) this.inquiry = o.id;
    if (!s.flags[o.id] && lines[o.id]) return tell('Safe travels, Kael.');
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
    if (!compatible(s.path, id)) return;
    const slot = slots.find((k) => i.type === k);
    if (slot) {
      if (this.attack || this.roll) return;
      s[slot] = slot !== 'weapon' && s[slot] === id ? '' : id;
    } else if (i.type === 'consumable') {
      if (charts[id]) {
        if (!this.chart(charts[id])) {
          this.show('atlas');
          return;
        }
        s.bag[id]--;
        this.checkpoint();
        this.show('atlas');
        return;
      }
      if (i.effects?.health && s.hp >= maxHP(s)) return this.notice('Already at full health.');
      s.hp = Math.min(maxHP(s), s.hp + (i.effects?.health || 0));
      s.stamina = Math.min(100, s.stamina + (i.effects?.stamina || 0));
      s.shadow = Math.min(100, s.shadow + (i.effects?.shadow || 0));
      if (id === 'glow_root') this.guard = 10;
      s.bag[id]--;
    } else return;
    this.score.play('pickup');
    this.checkpoint();
    this.changed();
  }
  trade(id: string, buy: boolean) {
    const s = this.s,
      i = items[id],
      price = cost(id);
    if (!price || (buy && !compatible(s.path, id)) || recipes[id] || i.type === 'material') return;
    if (buy) {
      if (s.gold < price || (!i.stackable && s.bag[id])) return;
      s.gold -= price;
      s.bag[id] = (s.bag[id] || 0) + 1;
    } else {
      if (!s.bag[id] || slots.some((k) => s[k] === id) || i.type === 'quest') return;
      s.gold += Math.floor(price / 2);
      s.bag[id]--;
    }
    this.score.play('pickup');
    this.checkpoint();
    this.changed();
  }
  move(p: Point, dx: number, dy: number) {
    const m = this.map;
    if (
      dx &&
      dy &&
      open(m, p.x + dx, p.y + dy, this.s) &&
      (open(m, p.x + dx, p.y, this.s) || open(m, p.x, p.y + dy, this.s))
    ) {
      p.x += dx;
      p.y += dy;
      return;
    }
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
    const part = drops[e.boss ? e.id : e.name];
    if (e.boss) {
      s.bag[part] = 1;
      this.advance(e.id);
      s.hp = maxHP(s);
      s.shadow = s.ember = 100;
      this.shots = [];
      this.say(e.name, lines[e.id] + '  ·  Legendary material — ' + items[part].name, 'c' + e.skin);
      this.checkpoint();
    } else {
      if (e.id.startsWith('priest-keeper-')) s.flags[e.id] = true;
      else s.respawn[e.id] = s.time + 90;
      if (s.skills.includes('Paladin-3'))
        s.hp = Math.min(maxHP(s), s.hp + (s.skills.includes('Paladin-13') ? 16 : 8));
      s.bag.iron = (s.bag.iron || 0) + 1;
      const rare = part && Math.random() < 0.15;
      if (rare) s.bag[part] = (s.bag[part] || 0) + 1;
      this.notice(
        (s.accessory ? '+15' : '+10') + ' gold  ·  +30 XP · Iron' + (rare ? ' · ' + items[part].name : ''),
      );
      this.checkpoint();
    }
  }
  get blockCost() {
    return this.s.weapon === 'forge_brass'
      ? 0
      : this.s.skills.includes('Paladin-12')
        ? 2
        : this.s.skills.includes('Paladin-2')
          ? 4
          : 8;
  }
  damage(n: number, source: Point) {
    if (elevation(this.map, source) !== elevation(this.map, this.s)) return;
    if (this.immune > 0 || this.roll > 0 || this.guard > 0 || this.panel) return;
    if (this.undetected) {
      this.s.flags.spotted = true;
      this.notice('The watch is alerted. Reach the east road!');
    }
    const s = this.s;
    const blockCost = this.blockCost;
    if (this.block && s.stamina >= blockCost) {
      s.stamina -= blockCost;
      if (s.skills.includes('Paladin-15')) s.hp = Math.min(maxHP(s), s.hp + 5);
      this.immune = 0.25;
      this.fx(s, 'shield', 1);
      return;
    }
    s.hp = Math.max(
      0,
      s.hp -
        Math.max(
          1,
          Math.round(n * s.difficulty) -
            defense(s) -
            Number(trained(s, 8)) -
            (s.skills.includes('Paladin-1') ? 2 : 0),
        ),
    );
    this.immune = 0.67;
    this.flash = 0.2;
    this.score.play('hurt');
    if ([4, 6].includes(this.map.region)) this.slow = 1.3;
    if (!this.path.length && !this.attack) {
      const v = approach(source, s, 0.32);
      this.move(s, v.x, v.y);
    }
    if (!s.hp) this.show('dead');
  }
  swing(heavy = false) {
    const s = this.s;
    const path = weaponPath(s),
      skills = s.skills;
    if (this.block || !compatible(s.path, s.weapon)) return;
    const cost = heavy
      ? (skills.includes('Swordsman-2') ? 13 : 18) - (trained(s, 9) ? 3 : 0)
      : (skills.includes('Rogue-1') ? 3 : 5) - Number(trained(s, 10));
    if (this.cool > 0 || this.roll > 0 || s.stamina < cost) return;
    const bow = path === 'Ranger',
      staff = path === 'Mage';
    const speed =
      bow || staff
        ? 1.4
        : path === 'Swordsman' && skills.includes('Swordsman-3')
          ? 0.8
          : path === 'Paladin'
            ? 1.15
            : 1;
    this.swingDuration =
      this.cool =
      this.attack =
        (heavy ? 0.53 : 0.26) * speed * (trained(s, 11) ? 0.9 : 1) * (skills.includes('Ranger-14') ? 0.8 : 1);
    this.swingFacing = this.facing;
    this.moving = false;
    this.path = [];
    s.stamina -= cost;
    const base = 10 + (trained(s, 7) ? 5 : 0) + level(s) * 2 + (items[s.weapon].effects?.damage || 0);
    this.score.play(staff ? 'magic' : heavy ? 'heavy' : 'sword');
    if (bow || staff) {
      const bonus = bow
        ? skills.includes('Ranger-13')
          ? 18
          : skills.includes('Ranger-1')
            ? 8
            : 0
        : skills.includes('Mage-2')
          ? 10
          : 0;
      const split = bow && heavy && skills.includes('Ranger-3');
      for (const offset of split
        ? skills.includes('Ranger-15')
          ? [-0.42, -0.21, 0, 0.21, 0.42]
          : [-0.21, 0, 0.21]
        : skills.includes('Mage-15')
          ? [-0.055, 0.055]
          : [0])
        this.shoot(
          s,
          this.facing + offset,
          Math.round((base + bonus) * (split ? 1 : heavy ? 2 : 1)),
          false,
          bow
            ? (skills.includes('Ranger-12') ? 17.5 : skills.includes('Ranger-2') ? 14 : 10) *
                (s.weapon === 'forge_hart' ? 2 : 1)
            : skills.includes('Mage-12')
              ? 12
              : 8,
          bow,
        );
      return;
    }
    const range =
      (heavy ? 2.7 : 2.15) +
      (skills.includes('Swordsman-12') ? 0.8 : skills.includes('Swordsman-0') ? 0.35 : 0);
    const ambush = path === 'Rogue' && skills.includes('Rogue-3') && this.ambush > 0;
    this.ambush = 0;
    const damage =
      (base +
        (skills.includes('Swordsman-1') ? 5 : 0) +
        (skills.includes('Paladin-14') ? 16 : path === 'Paladin' ? 4 : 0)) *
      (heavy ? (skills.includes('Swordsman-15') ? 3 : 2) : 1) *
      (ambush ? (skills.includes('Rogue-15') ? 3 : 2) : 1);
    for (const e of this.enemies)
      if (
        elevation(this.map, s) === elevation(this.map, e) &&
        dist(s, e) < range + (e.boss ? 0.6 : 0) &&
        Math.cos(angle(s, e) - this.facing) >
          (heavy ? -0.4 : 0.05) - (skills.includes('Swordsman-13') ? 0.35 : 0)
      ) {
        if ((s.weapon === 'forge_captive' || (heavy && skills.includes('Swordsman-14'))) && !e.boss)
          e.stun = 0.4;
        if (s.weapon === 'forge_cinder') e.burn = 3;
        this.hit(e, damage, heavy ? 0.52 : 0.19);
      }
  }
  shoot(p: Point, a: number, damage: number, enemy = true, speed = 5, arrow = false) {
    this.shots.push({
      ...point(p),
      origin: elevation(this.map, p),
      overCliffs: !enemy && p === this.s && this.ranged,
      dx: speed * Math.cos(a),
      dy: speed * Math.sin(a),
      life: 2.4,
      damage,
      enemy,
      arrow,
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
    if (this.cool > 0 || this.block) return;
    const cost =
      s.weapon === 'forge_priest'
        ? 0
        : Math.ceil([15, 20, 35, 30][n] * (s.skills.includes('Mage-3') ? 0.7 : 1));
    const power = s.skills.includes('Mage-13') ? 28 : s.skills.includes('Mage-2') ? 10 : 0;
    if (s.shadow < cost || (n === 3 && s.ember < 30)) return this.notice('Recover energy before casting.');
    this.cool = 0.46;
    s.shadow -= cost;
    if (n === 3) s.ember -= 30;
    this.score.play('magic');
    if (n === 2 && m.floor === 'captive' && this.nearby?.kind === 'mechanism')
      this.mechanism(this.nearby, true);
    if (n === 2 && m.boss === 'captive' && dist(s, { x: 16, y: 18 }) < 2.5 && !s.flags['open-' + m.id])
      this.solve();
    const target = this.closest(s, this.ranged);
    if (n === 1) {
      this.shoot(s, target ? angle(s, target) : this.facing, 47 + power, false, 11);
      return;
    }
    const range = [3, 0, 4, 6][n];
    this.fx(s, n === 3 ? 'fire' : 'shadow', range, 0.48);
    for (const e of this.enemies)
      if ((this.ranged || elevation(m, s) === elevation(m, e)) && dist(s, e) < range) {
        if (n === 2) e.stun = e.boss ? 0.5 : 2;
        if (n === 3) e.burn = 3;
        this.hit(e, [36, 0, 55, 90][n] + power, 0.4);
      }
  }
  closest(p: Point, overCliffs = false) {
    return this.enemies
      .filter((e) => e.hp > 0 && (overCliffs || elevation(this.map, p) === elevation(this.map, e)))
      .sort((a, b) => dist(p, a) - dist(p, b))[0];
  }
  update(dt: number, keys: Set<string>) {
    if (this.panel) return;
    const s = this.s,
      m = this.map;
    for (const o of this.objects)
      if (o.walking !== undefined && dist(o, s) <= 1.4) this.pauses[o.id] = (this.pauses[o.id] ?? 0) + dt;
    s.time += dt;
    for (const k of [
      'attack',
      'ambush',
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
    if (Math.floor(s.time) !== Math.floor(s.time - dt)) this.populate();
    this.score.update(
      m.region,
      s.time,
      this.enemies.some((e) => e.boss && dist(s, e) < 8),
    );
    let { x, y } = this.direction(keys);
    if (x || y) {
      this.path = [];
      this.selected = '';
    }
    const following = this.path.length && this.selected;
    while (this.path[0] && dist(s, this.path[0]) < 0.06) this.path.shift();
    if (following && !this.path.length) {
      const foe = this.enemies.find((e) => e.id === following);
      if (foe && !this.attack) this.facing = angle(s, foe);
      const person = this.objects.find((o) => o.id === following && o.walking !== undefined);
      if (person && dist(s, person) > 1.05) {
        this.walk(person, 0.75);
        this.path.shift();
      }
    }
    if (this.path[0]) {
      x = this.path[0].x - s.x;
      y = this.path[0].y - s.y;
    }
    if (this.attack) x = y = 0;
    this.block = !this.attack && !this.roll && keys.has('l') && s.stamina >= this.blockCost;
    const sprint = (keys.has('shift') || this.path.length > 0) && s.stamina > 8 && (x || y);
    const speed = (this.block ? 3 : this.slow ? 3.6 : sprint ? (trained(s, 6) ? 10 : 9) : 6) * dt;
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
    if (this.path.length && !this.attack && !this.moving && dt > 0.005) this.path = [];
    s.stamina = Math.min(
      100,
      Math.max(
        0,
        s.stamina +
          dt *
            (sprint
              ? s.skills.includes('Ranger-0')
                ? -5
                : -9
              : this.block || this.roll
                ? 0
                : trained(s, 5)
                  ? 26
                  : 21),
      ),
    );
    s.shadow = Math.min(
      100,
      s.shadow +
        dt *
          (s.skills.includes('Mage-14') ? 16 : s.skills.includes('Mage-0') ? 10 : 6) *
          (s.weapon === 'forge_coil' ? 2 : 1),
    );
    s.ember = Math.min(100, s.ember + dt * ((s.relic ? 10 : 6) + (s.skills.includes('Mage-1') ? 4 : 0)));
    if (s.companion) {
      const a = s.companion,
        previous = point(a);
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
      this.allyMoving = dist(a, previous) > 0.001;
      if (Math.abs(a.x - previous.x) > 0.001) this.allyLeft = a.x < previous.x;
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
    for (const p of m.hazards ?? []) if (this.hot(p) && dist(s, p) < 1.4) this.damage(9, p);
    for (const e of this.enemies) {
      if (this.panel) return;
      if (e.hp <= 0 || (!m.region && (!s.flags.listen || s.flags.road1))) continue;
      if (e.boss && !s.flags['open-' + m.id]) continue;
      const start = point(e);
      this.enemy(e, dt);
      e.moving = dist(start, e) > 0.0001;
      if (Math.abs(e.x - start.x) > 0.0001) e.left = e.x < start.x;
      else if (e.wind) e.left = s.x < e.x;
    }
    for (const b of this.shots) {
      if (this.panel) return;
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      b.life -= dt;
      if (
        (!b.overCliffs && elevation(m, b) !== b.origin) ||
        (!open(m, b.x, b.y, s) && !(b.overCliffs && cliffFace(m, b)))
      ) {
        b.life = 0;
        continue;
      }
      if (b.enemy) {
        if (dist(s, b) < 0.6) {
          this.damage(b.damage, b);
          b.life = 0;
        }
      } else {
        const e = this.closest(b, b.overCliffs);
        if (e && dist(e, b) < (e.boss ? 1.1 : 0.67)) {
          this.hit(e, b.damage);
          b.life = 0;
        }
      }
    }
    this.shots = this.shots.filter((b) => b.life > 0);
  }
  hot(p: Point) {
    const m = this.map;
    if (this.s.flags['clear-' + m.floor]) return false;
    if (m.floor === 'coil' && this.s.flags[p.x < m.w / 2 ? 'coil-a' : 'coil-b']) return false;
    return Math.sin(this.s.time * 2.3 + p.x + p.y) > 0.26;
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
    if (elevation(this.map, s) !== elevation(this.map, e)) {
      e.wind = 0;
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
      // Out of combat, lookouts patrol between two posts and pause to scan.
      const phase = (s.time + e.home.x) % 13;
      const post = e.home.x + (phase < 6.5 ? 1.75 : -1.75);
      this.move(e, Math.sign(post - e.x) * Math.min(dt, Math.abs(post - e.x)), 0);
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
