import type { Adventure } from './adventure';
import { clouds } from './terrain';
import { Paint } from './paint';
import type { Run } from '../systems/persistence/SaveSystem';
import { world, visibleRoads, sites, dist, nextRoad, type Area, type Site } from './world';

export function known(s: Run, id: string) {
  return (
    !!world[id] && (s.map === id || s.visited.includes(id) || s.charted.includes(id) || s.stones.includes(id))
  );
}
export function landmarks(g: Adventure, m: Area) {
  const s = g.s,
    local = m === g.map;
  if (!known(s, m.id)) return [];
  return (local ? g.objects : sites(m, s))
    .filter((o) => {
      if (o.kind === 'secret') return s.flags.sluiceOpen || (local && dist(o, s) < 6);
      if (o.kind === 'loot') return s.flags[o.id] || (local && dist(o, s) < 8) || (m.boss && s.flags[m.boss]);
      if (!local && o.walking !== undefined) return false;
      return true;
    })
    .map((o) => {
      if (o.kind === 'loot' && s.flags[o.id]) return { ...o, name: 'Empty chest' };
      if (o.to && o.deck)
        return { ...o, name: known(s, o.to) ? 'Bridge · ' + o.name : 'Uncharted skybridge' };
      return o;
    });
}
const at = (m: Area, p: { x: number; y: number }) =>
  'left:' + (100 * (p.x + 0.5)) / m.w + '%;top:' + (100 * (p.y + 0.5)) / m.h + '%';
export function chart(g: Adventure, m: Area) {
  const s = g.s,
    local = g.map === m;
  if (!known(s, m.id)) return '';
  const target = local ? g.target?.id : undefined;
  const shown = landmarks(g, m).sort(
    (a, b) =>
      Number(b.id === target) - Number(a.id === target) ||
      (local ? dist(s, a) - dist(s, b) : a.name.localeCompare(b.name)),
  );
  const kind = (o: Site) =>
    o.id === target ? 'goal' : o.id.startsWith('tale-') ? 'story' : o.kind === 'stone' ? 'stone' : '';
  const pins = shown
    .map(
      (o, i) =>
        `<button data-index="${i}" class="pin ${kind(o)}" style="${at(m, o)}" title="${o.name}" ${local ? 'data-act="pin/' + o.id + '"' : ''}>${i + 1}</button>`,
    )
    .join('');
  const legend = shown
    .map(
      (o, i) =>
        `<button data-index="${i}" ${local ? 'data-act="walk/' + o.id + '"' : ''}><b class="${kind(o)}">${i + 1}</b>${o.name}${local ? '<small>' + Math.round(dist(s, o)) + ' m</small>' : ''}</button>`,
    )
    .join('');
  const player = local
    ? `<i title="Kael" class="${s.y < m.h * 0.1 ? 'below' : ''}" style="${at(m, s)}"><img alt="Kael" src="/assets/hero/h0.png"></i>`
    : '';
  const choices = Object.values(world)
    .filter((a) => known(s, a.id))
    .map(
      (a) =>
        `<option value="${a.id}" ${a === m ? 'selected' : ''}>${a.name}${a === g.map ? ' • here' : !s.visited.includes(a.id) ? ' • charted' : ''}</option>`,
    )
    .join('');
  const route = !local && nextRoad(g.map, m, s);
  const nav = local
    ? '<button data-act="open/atlas">World routes</button>'
    : `<button data-act="open/local">Find Kael</button><button data-act="plot/${m.id}" ${route ? '' : 'disabled'}>${route ? 'Walk to crossing' : 'Route sealed'}</button>`;
  return `<div class="mapNav"><select aria-label="Known maps" id="known">${choices}</select>${nav}</div>
 <div class="survey"><div class="chart" style="aspect-ratio:${m.w}/${m.h};width:${Math.min(54, (36 * m.w) / m.h)}cqw"><canvas></canvas>${pins}${player}</div>
 <div class="legend"><div class="legendHead"><span>✧</span> Landmarks</div><div class="locations">${legend}</div></div></div>
 <small>${local ? 'Click to walk　·　Gold marks your objective　·　Blue marks local stories' : 'Survey only　·　Return to your position to walk'}</small>`;
}
// Use the same paths, water, masonry and prop placements as the playable area.
// A separate canvas keeps the overview out of the live terrain cache.
export function paintChart(canvas: HTMLCanvasElement, renderer: Paint, m: Area) {
  const g = renderer.game;
  if (!known(g.s, m.id)) return;
  const painter = new Paint(g, renderer.image);
  if (
    m === g.map &&
    renderer.back &&
    renderer.version === g.mapVersion &&
    renderer.roadCount === visibleRoads(m, g.s).length
  )
    painter.back = renderer.back;
  else painter.ground(m);
  const c = canvas.getContext('2d')!;
  canvas.width = m.w * 18;
  canvas.height = m.h * 18;
  c.scale(0.75, 0.75);
  if (m.coast) clouds(c, renderer.image('clouds'), 0, 0, m.w * 24, m.h * 24);
  c.drawImage(painter.back.canvas, 0, 0);
  for (const o of [
    ...m.props,
    ...landmarks(g, m).filter(
      (o) => o.sprite.startsWith('b') || o.sprite.startsWith('l') || o.kind === 'stone',
    ),
  ].sort((a, b) => a.y - b.y)) {
    if (o.sprite === 'turnip' || !o.sprite || o.size < 18) continue;
    painter.object(c, o.sprite, (o.x + 0.5) * 24, (o.y + 0.8) * 24, o.size);
  }
  // Hand-inked compass rose at the map edge.
  const w = 24 * m.w,
    h = 24 * m.h;
  const size = Math.min(w, h) * 0.043;
  c.translate(w - size * 2.7, h - size * 1.6);
  c.scale(size / 32, size / 32);
  c.fillStyle = '#392536db';
  c.strokeStyle = '#ffdf9b';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 0, 23, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  for (let j = 0; j < 8; j++) {
    for (const side of [1, -1]) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(6 * side, -6);
      c.lineTo(0, j % 2 ? -19 : -31);
      c.closePath();
      c.fillStyle = side === 1 ? '#ffe5a2' : '#996039';
      c.fill();
    }
    c.rotate(Math.PI / 4);
  }
  c.fillStyle = '#ffe9ae';
  c.textAlign = 'center';
  c.font = 'bold 17px serif';
  c.strokeStyle = '#372336';
  c.lineWidth = 4;
  c.strokeText('N', 0, -34);
  c.fillText('N', 0, -34);
}
