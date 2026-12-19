import { chart, known, paintChart } from './atlas';
import type { Paint } from './paint';
import { paths, recipes, charts, disciplines, powers } from '../data/items/forge';
import { canCraft, canLearn, lessons, points } from './skills';
import { questions, tales, progress, chronicles } from './tales';
import { Adventure, cost, type Panel } from './adventure';
import { dist, grid, gates, roads, nextRoad, regions, titles, world, trials } from './world';
import { fresh, level, load, maxHP, tier, save as saveSlot } from '../systems/persistence/SaveSystem';
import { items } from '../data/items/items';
import { availableTargets, stage, fork, story, tiers, spells, lines } from './story';
const sprite = (key: string) =>
  key
    ? '<img alt="" src="/assets/' +
      ({ c: 'cast', p: 'props', b: 'buildings', t: 'flora', l: 'landmarks' }[key[0]] || 'props') +
      '/' +
      key +
      '.png">'
    : '';
const button = (action: string, text: string, off = false) =>
  '<button data-act="' + action + '" ' + (off ? 'disabled' : '') + '>' + text + '</button>';
const icon = (id: string) =>
  items[id].icon ? '<img class="weaponArt" src="' + items[id].icon + '" alt="">' : '';
const key = (k: string) => '<kbd>' + k + '</kbd>';
const controlText = [
  ['WASD / Arrows', 'Walk · Shift to sprint'],
  ['G', 'Follow the gold marker on foot'],
  ['E', 'Interact or advance dialogue'],
  ['J / Click', 'Strike in facing direction'],
  ['K / L', 'Heavy strike / hold to block'],
  ['Space', 'Dash in facing direction'],
  ['Q / 1–4', 'Cast unlocked Spiral arts'],
  ['R', 'Ember Guard or hold sun seal'],
  ['F', 'Drink a healing draught'],
  ['I / B / P', 'Pack / Spiral / Passive skills'],
  ['M / Tab', 'World map / journal'],
  ['Esc', 'Pause or close menu'],
];
const preference = () => {
  try {
    return JSON.parse(localStorage.getItem('ashen-options') || '{}');
  } catch {
    return {};
  }
};
const credits =
  '<p>Created for The Ashen Crown</p><p>Original pixel art created with OpenAI image generation<br>Procedural music and sound design with Web Audio</p><p>Phaser 3 · TypeScript · Vite<br>Cinzel · Alegreya · Pixelify Sans</p>';
export class Interface {
  layer = document.querySelector<HTMLElement>('#overlay')!;
  hud = document.querySelector<HTMLElement>('#hud')!;
  last = '';
  lastTime = 0;
  keys = new Set<string>();
  view = '';
  discipline = 0;
  constructor(
    public g: Adventure,
    public renderer: Paint,
  ) {
    Object.assign(g.s, preference());
    g.changed = () => this.render();
    document.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (e.target instanceof HTMLSelectElement && !['escape', 'm'].includes(k)) return;
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (['tab', ' ', 'enter', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft'].includes(k))
        e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      this.keypress(k);
    });
    document.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      if (!g.panel) g.show('pause');
    });
    document.addEventListener('click', (e) => {
      const chart = (e.target as HTMLElement).closest('.chart');
      const b = (e.target as HTMLElement).closest('button');
      if (chart && !b && g.panel === 'local' && !this.view) {
        const bounds = chart.getBoundingClientRect();
        const x = Math.floor(((e.clientX - bounds.left) * g.map.w) / bounds.width);
        const y = Math.floor(((e.clientY - bounds.top) * g.map.h) / bounds.height);
        g.selected = '';
        g.show('');
        g.walk({ x, y }, 1.25);
        return;
      }
      if (b?.dataset.act && !b.disabled) this.act(b.dataset.act);
    });
    this.layer.onchange = (e) => {
      const select = e.target as HTMLSelectElement;
      if (select.id === 'known' && known(g.s, select.value)) {
        this.view = select.value === g.s.map ? '' : select.value;
        this.render();
      }
    };
    this.layer.onmouseover = (e) => {
      if (g.panel !== 'local') return;
      const index = (e.target as HTMLElement).closest<HTMLElement>('[data-index]')?.dataset.index;
      this.layer
        .querySelectorAll<HTMLElement>('[data-index]')
        .forEach((el) => el.classList.toggle('lit', el.dataset.index === index));
    };
    this.layer.oninput = (e) => {
      const input = e.target as HTMLInputElement;
      if (input.id === 'volume') {
        g.s.volume = Number(input.value) / 100;
        g.score.start(g.s.volume);
        this.prefs();
        document.getElementById('amount')!.textContent = input.value + '%';
      }
    };
    this.render();
  }
  prefs() {
    const { volume, difficulty } = this.g.s;
    try {
      localStorage.setItem('ashen-options', JSON.stringify({ volume, difficulty }));
    } catch {}
  }
  keypress(k: string) {
    const g = this.g,
      s = g.s;
    g.score.start(s.volume);
    if (g.panel === 'title') {
      if (k === 'enter') this.act('new');
      return;
    }
    if (g.panel === 'dead') {
      if (k === 'r') this.act('retry');
      if (k === 'escape') this.act('title');
      return;
    }
    if (g.panel === 'dialogue') {
      if (k === '1' || k === '2') g.answer(Number(k) - 1);
      else if (g.conversation < 0 && ['e', 'enter', ' '].includes(k)) this.act('close');
      return;
    }
    if (g.panel === 'ending') {
      if (k === 'enter' || k === 'escape') this.act('title');
      return;
    }
    const menu = (
      { i: 'bag', tab: 'journal', m: 'local', b: 'spiral', p: 'skills' } as Record<string, Panel>
    )[k];
    if (g.panel) {
      if (k === 'escape' || menu === g.panel || (k === 'm' && g.panel === 'atlas')) this.act('close');
      return;
    }
    if (menu || k === 'escape') {
      g.score.play('menu');
      g.show(menu || 'pause');
      return;
    }
    if (k === 'g') g.guide();
    if (k === 'e') g.interact();
    if (k === 'f') s.bag.healing_draught ? g.use('healing_draught') : g.notice('No healing draughts left.');
    if (k === 'j' || k === 'k') g.swing(k === 'k');
    if (k === ' ') g.dash();
    if (['r', '1', '2', '3', '4', 'q'].includes(k)) g.cast(k);
  }
  close() {
    const g = this.g,
      p = g.panel;
    if (['settings', 'load', 'save', 'controls', 'credits'].includes(p)) g.show(g.returnPanel);
    else g.show('');
  }
  act(action: string) {
    const g = this.g,
      s = g.s,
      [a, b] = action.split('/'),
      n = Number(b);
    g.score.start(s.volume);
    g.score.play('menu');
    switch (a) {
      case 'new':
        g.start({ ...fresh(), ...preference() });
        g.say(
          'Turnip Fields',
          'The King has raised the tithe again. By dawn every road out of the village is watched. You are Kael, a farmhand with one morning left to earn your keep.',
          'c0',
        );
        break;
      case 'title':
        g.show('title');
        break;
      case 'quit':
        g.checkpoint();
        g.show('title');
        break;
      case 'retry':
        s.holding = '';
        s.hp = maxHP(s);
        s.stamina = s.shadow = s.ember = 100;
        Object.assign(s, { x: g.map.entry[0], y: g.map.entry[1] });
        if (s.companion) s.companion = { x: s.x, y: s.y };
        g.start(s);
        break;
      case 'resume':
        g.show('');
        break;
      case 'close':
        this.close();
        break;
      case 'slot':
        if (g.panel === 'save') {
          g.show('');
          if (!saveSlot(s, n)) g.notice('Could not save. Check browser storage.');
          else g.notice('Saved in slot ' + n);
        } else {
          const data = load(n);
          if (data) g.start(data);
        }
        break;
      case 'option':
        s.difficulty = n;
        this.prefs();
        this.render();
        break;
      case 'lesson':
        g.learn(b);
        break;
      case 'craft':
        g.craft(b);
        break;
      case 'branch':
        this.discipline = n;
        this.render();
        break;
      case 'equip':
        g.use(b);
        break;
      case 'buy':
      case 'sell':
        g.trade(b, a === 'buy');
        break;
      case 'plot': {
        if (!known(s, b)) break;
        this.view = '';
        const route = nextRoad(g.map, world[b], s);
        if (g.map.id === b) g.show('local');
        else if (route) {
          g.show('');
          g.navigate(route);
        }
        break;
      }
      case 'travel':
        if (s.stones.includes(b)) g.go(b, true);
        break;
      case 'rest':
        s.hp = maxHP(s);
        s.stamina = s.shadow = s.ember = 100;
        s.time += 80;
        g.checkpoint();
        g.show('');
        g.notice('You wake rested.');
        break;
      case 'final':
        s.ending = b;
        g.advance('altar');
        g.show('ending');
        break;
      case 'pin':
      case 'walk': {
        const target = g.objects.find((o) => o.id === b);
        g.show('');
        if (target) g.navigate(target);
        break;
      }
      case 'answer':
        g.answer(n);
        break;
      case 'swap':
        g.changeRoad();
        this.render();
        break;
      case 'focus':
      case 'track':
        s.tracking = a === 'track' ? n : -1;
        s.focus = a === 'focus' ? b : '';
        g.show('');
        g.guide();
        break;
      case 'follow':
        g.show('');
        g.guide();
        break;
      case 'open':
        if (b === 'local') this.view = '';
        if (['pause', 'title'].includes(g.panel)) g.returnPanel = g.panel;
        g.show(b as Panel);
        break;
    }
  }
  render() {
    const g = this.g,
      p = g.panel,
      s = g.s,
      q = g.quest;
    if (p) this.keys.clear();
    if (p !== 'local') this.view = '';
    this.last = '';
    this.layer.className = p;
    this.hud.hidden = !!p;
    if (!p) {
      this.layer.innerHTML = '';
      this.update();
      return;
    }
    let title = '',
      html = '',
      label = 'The Ashen Crown',
      close = true;
    const saves = [0, 1, 2, 3].map((slot) => ({ slot, data: load(slot) }));
    const newest = saves.filter((a) => a.data).sort((a, b) => b.data!.timestamp - a.data!.timestamp)[0];
    switch (p) {
      case 'title':
        this.layer.innerHTML =
          '<section class="start"><div class="crest">✦</div><h1><small>The</small>Ashen Crown</h1><div class="subtitle">A tale of shadow and ember</div><nav>' +
          button('new', 'New Game') +
          button('slot/' + newest?.slot, 'Continue', !newest) +
          button('open/load', 'Load Game') +
          button('open/settings', 'Settings') +
          button('open/controls', 'Controls') +
          button('open/credits', 'Credits') +
          '</nav></section>';
        return;
      case 'pause':
        title = 'Paused';
        html =
          '<nav>' +
          button('resume', 'Resume') +
          button('open/save', 'Save Game') +
          button('open/load', 'Load Game') +
          button('open/settings', 'Settings') +
          button('open/controls', 'Controls') +
          button('quit', 'Save & Exit') +
          button('title', 'Return to Title') +
          '</nav>';
        break;
      case 'dialogue': {
        const t = tales[g.conversation],
          inquiry = questions[g.inquiry];
        const options = t ? t.choices.map((c) => c[0]) : inquiry ? [inquiry[0], inquiry[2]] : [];
        this.layer.innerHTML =
          '<section class="speech panel">' +
          sprite(g.dialogue.sprite) +
          '<div><strong>' +
          g.dialogue.name +
          '</strong><p>' +
          g.dialogue.text +
          '</p>' +
          options.map((text, i) => button('answer/' + i, i + 1 + ' · ' + text)).join('') +
          (t ? '' : button('close', 'E　Continue　◆')) +
          '</div></section>';
        return;
      }
      case 'dead':
        title = 'You Died';
        html =
          '<p>The Spiral turns again.</p>' +
          button('retry', 'R · Return to entrance') +
          button('title', 'Title screen');
        close = false;
        break;
      case 'save':
      case 'load':
        title = p === 'save' ? 'Save Game' : 'Load Game';
        html = saves
          .filter(({ slot }) => slot || p === 'load')
          .map(({ slot, data }) =>
            button(
              'slot/' + slot,
              '<b>' +
                (slot ? 'Slot ' + slot : 'Autosave') +
                '</b>　' +
                (data
                  ? (world[data.map]?.name || 'Turnip Fields') +
                    ' · Ch. ' +
                    (story[data.step]?.chapter || 5) +
                    ' · ' +
                    new Date(data.timestamp).toLocaleString()
                  : 'Empty'),
              !data && p === 'load',
            ),
          )
          .join('');
        break;
      case 'settings':
        title = 'Settings';
        html =
          '<p>Music & effects　<span id="amount">' +
          Math.round(s.volume * 100) +
          '%</span></p><input id="volume" type="range" aria-label="Volume" value="' +
          Math.round(s.volume * 100) +
          '"><h3>Enemy damage</h3>' +
          ['Story', 'Standard', 'Perilous']
            .map((name, i) =>
              button(
                'option/' + [0.55, 1, 1.55][i],
                (s.difficulty === [0.55, 1, 1.55][i] ? '◆ ' : '') + name,
              ),
            )
            .join('');
        break;
      case 'controls':
        title = 'Controls';
        html =
          '<div class="columns">' +
          controlText.map(([k, t]) => '<p>' + key(k) + ' ' + t + '</p>').join('') +
          '</div>';
        break;
      case 'credits':
        title = 'Credits';
        html = credits;
        break;
      case 'bag':
        title = 'Inventory';
        label = 'Level ' + level(s) + '  ·  ' + s.xp + ' XP  ·  ' + s.gold + ' gold';
        html =
          '<p>' +
          items[s.weapon].name +
          '　·　' +
          (items[s.armor]?.name || 'No armor') +
          '　·　' +
          (items[s.relic]?.name || 'No relic') +
          '</p><div class="columns">' +
          Object.entries(s.bag)
            .filter(([, qty]) => qty > 0)
            .map(([id, qty]) => {
              const i = items[id],
                on = [s.weapon, s.armor, s.relic, s.accessory].includes(id);
              return button(
                'equip/' + id,
                icon(id) +
                  (on ? '◆ ' : '') +
                  i.name +
                  (i.stackable ? ' × ' + qty : '') +
                  '<small>' +
                  (i.effects?.damage
                    ? (recipes[id] ? i.description + ' · ' : '') +
                      '+' +
                      i.effects.damage +
                      ' damage' +
                      (powers[id] ? '<br>' + powers[id] : '')
                    : i.effects?.defense
                      ? '−5 incoming damage'
                      : id === 'glow_root'
                        ? '10 seconds of protection'
                        : i.description) +
                  '</small>',
                i.type === 'quest' || i.type === 'material' || id === s.weapon,
              );
            })
            .join('') +
          '</div>';
        break;
      case 'spiral':
        title = 'Spiral of Endings';
        label = tier(s) + ' / 5 turns awakened';
        html =
          spells
            .map(
              ([k, name, text], i) =>
                '<p class="line ' +
                (tier(s) <= i ? 'locked' : '') +
                '">' +
                key(k) +
                ' <b>' +
                tiers[i] +
                ' · ' +
                name +
                '</b><br>' +
                text +
                '</p>',
            )
            .join('') + '<p>R · Ember Guard grants three seconds of protection with Lyssara.</p>';
        break;
      case 'journal': {
        title = q.title;
        label = 'Chapter ' + q.chapter + ' · Quest journal';
        const alternative = fork(s.step, s.flags);
        html =
          '<p>' +
          q.goal +
          '</p>' +
          (alternative ? button('swap', 'Take the other road first · ' + alternative.title) : '') +
          q.targets
            .filter((id) => s.flags[id] || availableTargets(q, s.flags).includes(id))
            .map((id) => {
              const map = Object.values(world).find(
                (a) => a.boss === id || a.sites.some((o) => o.id === id),
              )!;
              const name = map.sites.find((o) => o.id === id)?.name ?? trials[id]?.foe;
              return button(
                'focus/' + id,
                (s.flags[id] ? '✓ ' : id === g.objective ? '◆ ' : '◇ ') + name + ' · ' + map.name,
                !!s.flags[id],
              );
            })
            .join('') +
          button('focus/', 'Follow the main story') +
          '<h3>Local stories · ' +
          chronicles(s).length +
          ' / 10</h3>' +
          tales
            .map((t, i) => {
              if (!s.visited.includes(regions[i])) return '';
              const n = progress(s, i);
              const action = [t.speaker, t.lead[0], t.evidence[0], 'Return to ' + t.speaker, 'Complete'][n];
              return button(
                'track/' + i,
                (n === 4 ? '✓ ' : s.tracking === i ? '◆ ' : '◇ ') +
                  t.title +
                  ' · ' +
                  titles[i] +
                  '<small>' +
                  action +
                  '</small>',
                n === 4,
              );
            })
            .join('') +
          '<h3>Recent events</h3>' +
          story
            .slice(0, s.step)
            .map((_, n) => stage(n, s.flags))
            .filter((q) => s.flags[q.targets[0]])
            .slice(-3)
            .reverse()
            .map((q) => '<p><b>' + q.title + '</b><br>' + lines[q.targets[q.targets.length - 1]] + '</p>')
            .join('');
        break;
      }
      case 'local':
        title = '';
        label = 'Kael　·　' + g.map.name + '　/　' + Math.round(s.x) + ', ' + Math.round(s.y);
        html = chart(g, world[this.view] || g.map);
        break;
      case 'atlas':
      case 'travel':
        title = p === 'atlas' ? 'Eldoria' : 'Waystones';
        label = s.visited.filter((id) => regions.includes(id)).length + ' / 10 regions explored';
        html =
          (p === 'atlas' ? button('open/local', 'Local paths · ' + g.map.name) : '') +
          '<div class="mapgrid"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
          roads
            .filter(([a, b]) => known(s, regions[a]) && known(s, regions[b]))
            .map(
              ([a, b]) =>
                '<line x1="' +
                grid[a][0] +
                '" y1="' +
                grid[a][1] +
                '" x2="' +
                grid[b][0] +
                '" y2="' +
                grid[b][1] +
                '" stroke="' +
                ([a, b].every((n) => !gates[n] || s.flags[gates[n]]) ? '#f1bd68' : '#787081') +
                '"/>',
            )
            .join('') +
          '</svg>' +
          regions
            .map((id, i) => {
              if (!known(s, id)) return '';
              const [x, y] = grid[i],
                seen = s.visited.includes(id),
                here = g.map.region === i,
                stone = s.stones.includes(id);
              return (
                '<div style="left:' +
                x +
                '%;top:' +
                y +
                '%" class="' +
                (here ? 'here' : seen ? 'seen' : '') +
                '">' +
                button(
                  p === 'travel' ? 'travel/' + id : 'plot/' + id,
                  sprite('l' + [0, 1, 4, 8, 6, 9, 10, 12, 14, 15][i]) +
                    (here ? '◆ ' : !seen ? '◇ ' : '') +
                    titles[i] +
                    (stone ? ' ✦' : ''),
                  p === 'travel' ? !stone || here : !!gates[i] && !s.flags[gates[i]],
                ) +
                '</div>'
              );
            })
            .join('') +
          '</div><p>◆ Current　 ◇ Charted　 ✦ Waystone　 ·　 ' +
          (p === 'atlas'
            ? 'Walk to a crossing · Learn new routes from villagers or maps.'
            : 'Choose a lit stone to travel.') +
          '</p>';
        break;
      case 'skills': {
        title = 'Paths of mastery';
        label =
          'Level ' +
          level(s) +
          '　·　' +
          points(s) +
          (points(s) === 1 ? ' point' : ' points') +
          ' available　·　' +
          (300 - (s.xp % 300)) +
          ' XP to next level';
        html =
          '<small>Gain one point per level. Mix paths freely. Learn both middle skills to unlock mastery.</small><div class="trees">' +
          paths
            .map((path, i) => {
              const node = (n: number) => {
                const id = path + '-' + n,
                  [name, info] = lessons[path][n],
                  learned = s.skills.includes(id);
                return (
                  '<div class="' +
                  (learned ? 'learned' : '') +
                  '">' +
                  button(
                    'lesson/' + id,
                    (learned ? '◆ ' : '') + name + '<small>' + info + '</small>',
                    !canLearn(s, id),
                  ) +
                  '</div>'
                );
              };
              return (
                '<article><header><img src="/assets/' +
                ['strike/u0', 'motion/d9', 'dagger/k2', 'hammer/f0', 'motion/d12'][i] +
                '.png">' +
                path +
                '</header>' +
                node(0) +
                '<div class="forks">' +
                node(1) +
                node(2) +
                '</div>' +
                node(3) +
                '</article>'
              );
            })
            .join('') +
          '</div>';
        break;
      }
      case 'forge': {
        title = 'The Brass Hammer';
        label = s.gold + ' gold　·　' + (s.bag.iron || 0) + ' iron　·　Equipped — ' + items[s.weapon].name;
        const path = paths[this.discipline];
        const list = Object.values(recipes).filter((r) => r.path === path);
        const columns = [
          [list[0], ...list.filter((r) => r.material && !r.boss)],
          [list[1], ...list.filter((r) => r.boss)],
        ];
        html =
          '<nav class="branches">' +
          paths.map((name, i) => button('branch/' + i, name, i === this.discipline)).join('') +
          '</nav>' +
          '<p>' +
          disciplines[path] +
          '　·　Forge to equip. Earlier weapons stay in your pack.</p><div class="recipes">' +
          columns
            .map(
              (group) =>
                '<section>' +
                group
                  .map((r) => {
                    const have = s.bag[r.id],
                      part = r.material;
                    const stats = r.name + '　+' + r.damage;
                    const req = r.parent
                      ? (s.bag[r.parent] ? '◆ ' : 'Requires ') + items[r.parent].name
                      : 'First pattern';
                    const cost = r.iron + ' iron · ' + r.price + 'g';
                    const special = part
                      ? '<small>' +
                        (s.bag[part] ? '◆ ' : '') +
                        items[part].name +
                        ' · ' +
                        r.source +
                        (r.boss ? '' : ' (15%)') +
                        '</small>'
                      : '';
                    return (
                      '<div class="' +
                      (r.boss ? 'legendary' : part ? 'rare' : '') +
                      '">' +
                      button(
                        'craft/' + r.id,
                        icon(r.id) +
                          (have ? '◆ ' : r.boss ? '✦ ' : '') +
                          stats +
                          '<small>' +
                          (have ? 'Forged' : req + '　·　' + cost) +
                          '</small>' +
                          special +
                          (powers[r.id] ? '<small>' + powers[r.id] + '</small>' : ''),
                        !canCraft(s, r.id),
                      ) +
                      '</div>'
                    );
                  })
                  .join('') +
                '</section>',
            )
            .join('') +
          '</div><small>✦ Legendary　·　Every foe drops gold. Hunt patrols for iron and rare parts.</small>' +
          button('open/shop', 'Back to trade');
        break;
      }
      case 'shop':
        title = g.merchant;
        label = 'Trading · ' + s.gold + ' gold';
        html =
          (g.nearby?.kind === 'forge' ? button('open/forge', 'Forge weapons　·　View patterns') : '') +
          '<div class="columns"><div><h3>Buy</h3>' +
          [
            'healing_draught',
            'stamina_tonic',
            'shadow_crystal',
            'glow_root',
            'hooded_cloak',
            'star_metal_blade',
            'ember_amulet',
            'caravan_map',
            'pilgrim_map',
          ]
            .map((id) =>
              button(
                'buy/' + id,
                items[id].name + ' · ' + cost(id) + 'g',
                s.gold < cost(id) ||
                  (charts[id] && (!!s.bag[id] || charts[id].every((a) => known(s, a)))) ||
                  (!!s.bag[id] && !items[id].stackable),
              ),
            )
            .join('') +
          '</div><div><h3>Sell</h3>' +
          Object.keys(s.bag)
            .filter(
              (id) =>
                s.bag[id] > 0 &&
                ![s.weapon, s.armor, s.relic, s.accessory].includes(id) &&
                items[id].type !== 'quest' &&
                cost(id) > 0,
            )
            .map((id) =>
              button(
                'sell/' + id,
                items[id].name + ' × ' + s.bag[id] + ' · ' + Math.floor(cost(id) / 2) + 'g',
              ),
            )
            .join('') +
          '</div></div>';
        break;
      case 'rest':
        title = g.merchant;
        html = '<p>A warm bed and a meal, on the house.</p>' + button('rest', 'Rest and recover');
        break;
      case 'choice':
        title = 'End of the Spiral';
        html =
          '<p>' +
          lines.altar +
          '</p>' +
          button('final/free', 'Return the stolen years') +
          button('final/bind', 'Bind yourself to the crown');
        break;
      case 'ending':
        close = false;
        label = 'Epilogue · Eldoria';
        title = s.ending === 'free' ? 'The First Spring' : 'The Last Watch';
        html =
          '<p>' +
          (s.ending === 'free'
            ? 'You open your hand. Across Eldoria, years fall like warm rain. In the fields, Ana and her daughter plant the smallest turnips for seed. Lyssara lays the broken crown beside the well. No one comes to collect.'
            : 'You take the years into yourself. In every town the clocks start again. Each winter Lyssara climbs Sunspire to tell you how the harvest went. Each spring one more strand of your hair turns silver.') +
          '</p>' +
          chronicles(s)
            .map((line) => '<p>' + line + '</p>')
            .join('') +
          '<h3>Credits</h3>' +
          credits +
          button('title', 'Return to title');
        break;
    }
    this.layer.innerHTML =
      '<section class="panel"><small>' +
      label +
      '</small><h2>' +
      title +
      '</h2>' +
      html +
      (close ? button('close', 'Esc · Close') : '') +
      '</section>';
    if (p === 'local')
      paintChart(this.layer.querySelector('canvas')!, this.renderer, world[this.view] || g.map);
  }
  update() {
    const g = this.g,
      s = g.s;
    if (g.panel) return;
    if (this.last && s.time - this.lastTime < 0.08) return;
    this.lastTime = s.time;
    const q = g.quest,
      o = g.nearby,
      target = g.target,
      boss = g.enemies.find((e) => e.boss && dist(e, s) < 9 && s.flags['open-' + g.map.id]);
    const prompt = o
      ? '<div class="prompt">' +
        key(
          o.kind === 'sun'
            ? 'R'
            : o.id === 'frost' || (g.map.floor === 'captive' && o.kind === 'mechanism')
              ? '2'
              : 'E',
        ) +
        ' ' +
        (o.kind === 'loot' && s.flags[o.id] ? 'Empty chest' : o.name) +
        '</div>'
      : '';
    const bar = (name: string, v: number, color: string) =>
      '<div class="meter" title="' +
      name +
      '"><i style="width:' +
      Math.ceil(v) +
      '%;background:' +
      color +
      '"></i></div>';
    this.hud.dataset.walking = String(g.path.length > 0);
    this.hud.dataset.place = g.map.id;
    this.hud.dataset.near = o?.id || '';
    this.hud.dataset.goal = target?.id || '';
    const html =
      '<div class="stats box">' +
      sprite('c0') +
      '<div><b>Kael　<span>Lv. ' +
      level(s) +
      '</span></b><small>' +
      Math.ceil(s.hp) +
      ' / ' +
      maxHP(s) +
      '</small>' +
      bar('Health', (s.hp / maxHP(s)) * 100, '#ed6455') +
      bar('Stamina', s.stamina, '#97cd64') +
      (tier(s) ? bar('Shadow', s.shadow, '#ba8bff') : '') +
      (s.companion ? bar('Ember', s.ember, '#ffac48') : '') +
      '</div></div><div class="place">' +
      g.map.name +
      '</div>' +
      '<button class="quest box" data-act="follow"><small>Chapter ' +
      q.chapter +
      '　·　' +
      (g.tracked?.title ?? q.title) +
      '</small><b>' +
      (g.tracked
        ? [
            'Meet ' + g.tracked.speaker,
            g.tracked.lead[0],
            g.tracked.evidence[0],
            'Return to ' + g.tracked.speaker,
          ][progress(s, s.tracking)]
        : q.goal) +
      '</b><span>' +
      key('G') +
      ' ' +
      (target?.name || 'Follow trail') +
      '　' +
      (g.tracked ? progress(s, s.tracking) : q.targets.filter((id) => s.flags[id]).length) +
      '/' +
      (g.tracked ? 4 : q.targets.length) +
      '</span></button>' +
      (boss
        ? '<div class="boss box">' +
          boss.name +
          bar('Health', (boss.hp / boss.max) * 100, '#d34541') +
          '</div>'
        : '') +
      (g.until > s.time
        ? '<div class="toast">' + g.toast + '</div>'
        : g.undetected
          ? '<div class="toast">Avoid the watch · Stay out of reach</div>'
          : s.time < 14 && !g.panel
            ? '<div class="toast">WASD · Walk　 E · Interact　 G · Follow trail</div>'
            : '') +
      prompt +
      '<div class="quick box">' +
      key('J') +
      ' ' +
      items[s.weapon].name +
      '　' +
      key('F') +
      ' Draught × ' +
      (s.bag.healing_draught || 0) +
      (tier(s)
        ? '　' +
          spells
            .slice(0, tier(s))
            .map(([k]) => key(k))
            .join(' ')
        : '') +
      (s.companion ? ' ' + key('R') : '') +
      '</div>' +
      '<div class="tools box">' +
      [
        ['i', 'Pack', 'bag'],
        ['b', 'Spiral', 'spiral'],
        ['p', 'Skills' + (points(s) > 0 ? ' +' + points(s) : ''), 'skills'],
        ['m', 'Map', 'local'],
        ['Tab', 'Journal', 'journal'],
        ['Esc', 'Menu', 'pause'],
      ]
        .map(([k, t, p]) => button('open/' + p, key(k.toUpperCase()) + ' ' + t))
        .join('') +
      '</div>';
    if (html !== this.last) {
      this.hud.innerHTML = html;
      this.last = html;
    }
  }
}
