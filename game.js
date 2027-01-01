// Nest: drawing, touch and the path through the levels. The rules live in logic.js,
// the chapters in chapters.js and their solved levels in levels.js.
import { CHAPTERS } from './chapters.js';
import { isGolden, isHome, isOpen, isWon, move, solve, start } from './logic.js';
import { LEVELS } from './levels.js';

const $ = id => document.getElementById(id), canvas = $('c'), ctx = canvas.getContext('2d'), stage = $('stage'), panel = $('panel');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 120, CHEER_MS = 750, VEIL_MS = 260, SAVE_KEY = 'nest-path-3', RIM = 0.1;
const SWIPE = 26, HOLD_MS = 420, HOP_MS = 170, TAP_MS = 400; // how far is a swipe, and how long is a hold, a repeat and a tap
const KEYS = { ArrowUp: 'n', ArrowRight: 'e', ArrowDown: 's', ArrowLeft: 'w', KeyW: 'n', KeyD: 'e', KeyS: 's', KeyA: 'w' };
const TONE = {
  out: { floor: '#4d9a78', alt: '#459070', rim: '#2b5f54', wall: '#2f6b4d', top: '#6fc07f' },
  plain: { floor: '#ffd9b8', alt: '#fbcba3', rim: '#e0694f', wall: '#b04a3f', top: '#f2937a' },
  gold: { floor: '#ffe680', alt: '#ffdc5c', rim: '#d99100', wall: '#b87400', top: '#fff1b0' },
  ice: { floor: '#d6f5ff', alt: '#bdecfb', rim: '#3a9fc7', wall: '#3a86b0', top: '#ffffff' },
  honey: { floor: '#f0a445', alt: '#e69535', rim: '#8a4a1c', wall: '#7a3f16', top: '#ffd48f' },
};
/** The outside changes with its effect, like a change of season. */
const OUTSIDE = {
  ice: { floor: '#dcf0f4', alt: '#cbe6ed', wall: '#5f97a3', top: '#ffffff', bush: '#3b6674', far: '#86b6c1', tree: '#78a9b5', lit: '#a9d2db' },
  honey: { floor: '#e3ab55', alt: '#d99f47', wall: '#96602a', top: '#f8d68a', bush: '#5f3a17', far: '#a8702f', tree: '#986427', lit: '#c18a42' },
  none: { ...TONE.out, bush: '#1d4a3c', far: '#2f6e62', tree: '#2a6258', lit: '#3b8270' },
};
const toneOf = r => (r ? TONE[level.rooms[r].effect ?? 'plain'] : OUTSIDE[level.rooms[0].effect ?? 'none']);

// ---- Sprites: letters to colours, drawn at any size ----
const PAINT = { k: '#1d2b3a', b: '#3fb6d9', B: '#2a86ad', l: '#9fe6f5', w: '#ffffff', y: '#ffb52e', o: '#e8862e', e: '#fff6e6', s: '#e0c9a6', d: '#d08a5a', n: '#8a5a34', N: '#b9824c', m: '#5f3b22', g: '#ffe27a', G: '#f0b429', q: '#a59a92', Q: '#847a75' };
const BIRD = {
  s: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbbbbk.', 'kbbkwbbwkbbk', 'kbbkkbbkkbbk', 'kBbbbyybbbBk', 'kBBbllllbBBk', '.kBllllllBk.', '.kkllllllkk.', '...kkkkkk...', '...yy..yy...'],
  e: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbkwbk.', 'kkbbbbbkkbkk', 'kBBbbbbbbyyy', 'kBBBbbbbbyyk', 'kBBBBbbllbk.', '.kBBbbllllk.', '.kkbllllkk..', '...kkkkk....', '....yy.yy...'],
  n: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbbbbk.', 'kbbbbbbbbbbk', 'kBbbbbbbbbBk', 'kBBbbbbbbBBk', 'kBBBbbbbBBBk', '.kBBBBBBBBk.', '.kkBkBBkBkk.', '...kkkkkk...', '...yy..yy...'],
};
const EGG = ['....kkkk....', '...kwweek...', '..kwweeeek..', '..kweededk..', '.kwweeeeeek.', '.kwedeeeesk.', '.keeeeedesk.', '.keeeeeeesk.', '.kedeeeessk.', '..keeeessk..', '...kssskk...', '....kkkk....'];
const GOLDEN = EGG.map(r => r.replace(/e/g, 'g').replace(/s/g, 'G').replace(/d/g, 'o'));
const NESTING = ['............', '...nNnnNn...', '..NnmmmmnN..', '.nNmmmmmmNn.', '.NnmmmmmmnN.', 'nNmmmmmmmmNn', 'NnmmmmmmmmnN', '.NnmmmmmmnN.', '.nNnmmmmnNn.', 'N.NnNnnNnN.n', '..nNnNNnNn..', '............'];

// Nests that want gold: dull with a gold heart while they wait, golden once they count.
const DULL = NESTING.map((r, y) => r.replace(/N/g, 'q').replace(/n/g, 'Q')).map((r, y) => (y === 5 || y === 6 ? `${r.slice(0, 5)}gg${r.slice(7)}` : r));
const GILDED = NESTING.map(r => r.replace(/N/g, 'g').replace(/n/g, 'G'));

function sprite(rows, x, y, size, mirror) {
  const u = size / 12;
  rows.forEach((row, j) => {
    for (let i = 0; i < 12;) {
      const ch = row[i]; let n = 1;
      while (row[i + n] === ch) n++;
      if (PAINT[ch]) {
        ctx.fillStyle = PAINT[ch];
        const a = Math.round(x + (mirror ? 12 - i - n : i) * u), b = Math.round(y + j * u);
        ctx.fillRect(a, b, Math.round(x + (mirror ? 12 - i : i + n) * u) - a, Math.round(y + (j + 1) * u) - b);
      }
      i += n;
    }
  });
}
const box = (x, y, w, h, color) => { ctx.fillStyle = color; const a = Math.round(x), b = Math.round(y); ctx.fillRect(a, b, Math.round(x + w) - a, Math.round(y + h) - b); };

// ---- State ----

/** Every level in order, with the chapter it belongs to. */
const PATH = CHAPTERS.flatMap((_, c) => LEVELS[c].map((data, i) => ({ data, chapter: c, first: i === 0 })));

let at = 0, level, state, past, trail, hint = null, anim = null, queue = [], facing = 's', bits = [], cam = null;
let cheer = 0; // when the level was won, until the next one opens
let veil = null; // { start, next } while leaves sweep across between levels

const say = text => { $('say').textContent = text; };
function save() { try { localStorage.setItem(SAVE_KEY, String(at)); } catch { /* private window: progress isn't kept */ } }
function loadSaved() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved !== null) return Number(saved) || 0;
    const old = OLD_PATHS.find(({ key }) => localStorage.getItem(key) !== null);
    return old ? fromOldPath(Number(localStorage.getItem(old.key)) || 0, old.ends) : 0;
  } catch { return 0; }
}
/** Where each chapter ended when the path had other levels, newest first. */
const OLD_PATHS = [
  { key: 'nest-path-2', ends: { Hatchling: 5, 'The red room': 15, 'Two eggs': 27, Honey: 37, 'Honey room': 46, 'Light as a feather': 56, 'First frost': 67, 'Shut doors': 79, 'Ice room': 90, 'Rooms in rooms': 103, Gold: 116, 'Sticky gold': 125, 'Floating gold': 134, 'Double gold': 144, 'Frozen gold': 154, 'Gold behind doors': 164, 'The deep nest': 180 } },
  { key: 'nest-path-1', ends: { Hatchling: 6, 'The red room': 20, 'Two eggs': 42, 'Shut doors': 66, 'First frost': 82, 'Ice room': 98, 'Rooms in rooms': 122, Gold: 150, Honey: 166, 'Honey room': 180, 'Light as a feather': 196, 'Frozen gold': 212, 'Gold behind doors': 230, 'Sticky gold': 244, 'Floating gold': 256, 'Double gold': 272, 'The deep nest': 300 } },
];
/** Carry on from the first chapter not finished on an old path, as far in as you were. */
function fromOldPath(was, ends) {
  const c = Math.max(0, CHAPTERS.findIndex(({ name }) => was < ends[name])), end = ends[CHAPTERS[c].name];
  const begin = Math.max(0, ...Object.values(ends).filter(e => e < end));
  return PATH.findIndex(p => p.chapter === c) + (was > begin ? Math.floor((was - begin) / (end - begin) * CHAPTERS[c].count) : 0);
}

function open(index, quiet) {
  at = Math.max(0, Math.min(PATH.length - 1, index));
  const { data, chapter, first } = PATH[at];
  level = data;
  state = start(level); past = []; trail = ''; hint = anim = null; queue = []; facing = 's'; cheer = 0; cam = null;
  document.documentElement.style.setProperty('--bg', toneOf(0).far);
  say(CHAPTERS[chapter].says);
  save(); hud();
  if (first && at && !quiet) show(`<h1>${CHAPTERS[chapter].name}</h1><p>${CHAPTERS[chapter].says}</p>`, [['Go', '', () => {}]]);
}

function hud() {
  const eggs = level.things.flatMap((t, i) => (t.kind === 'egg' ? [i] : []));
  $('level').textContent = at + 1;
  $('of').textContent = `of ${PATH.length}`;
  $('chapter').textContent = CHAPTERS[PATH[at].chapter].name;
  $('eggs').textContent = `${eggs.filter(i => isHome(level, state, i)).length}/${eggs.length}`;
  $('undo').disabled = $('restart').disabled = !past.length || !!cheer;
  $('hint').disabled = !!cheer;
}

function step(dir) {
  if (panel.open || veil) return;
  if (cheer) { advance(); return; }
  if (anim) { if (queue.length < 2) queue.push(dir); return; }
  facing = dir; hint = null;
  const next = move(level, state, dir);
  if (!next) return;
  past.push(state); trail += dir;
  const before = state;
  anim = { from: before, start: performance.now() };
  state = next;
  hud();
}

function land() {
  const from = anim.from;
  anim = null;
  level.things.forEach((t, i) => {
    if (t.kind !== 'egg' || !isHome(level, state, i) || isHome(level, from, i)) return;
    const r = onScreen(placeOf(state, i));
    sparkle(r.x + r.s / 2, r.y + r.s / 2, 18, r.s);
  });
  if (isWon(level, state)) { win(); return; }
  const dir = queue.shift();
  if (dir) step(dir);
}

function win() {
  cheer = performance.now(); queue = [];
  const me = onScreen(placeOf(state, 0));
  sparkle(me.x + me.s / 2, me.y, 50, Math.max(me.s, 30));
  say(past.length <= level.par.length ? 'Nested, in the fewest steps there are!' : 'All nested.');
  hud();
}

/** Sweep leaves across, and open the next level behind them. */
function goTo(index) { if (!veil) veil = { start: performance.now(), next: index }; }
function advance() {
  if (at + 1 < PATH.length) { goTo(at + 1); return; }
  cheer = 0;
  show(`<h1>Every egg is home</h1><p>You finished all ${PATH.length} levels.</p>`, [['Start again', '', () => open(0)]]);
}

function menu() {
  show('<h1>Nest</h1><ul><li>Swipe to hop once. Keep your finger down to keep hopping. Tap with two fingers to undo.</li><li>Push every egg onto a nest.</li><li>Rooms are boxes. Push them, or walk in through a doorway when they are stuck.</li><li>You push the whole row in front of you, eggs and rooms alike.</li><li>When a room is stuck, whatever you push at it goes inside, and pushes along what is in there.</li><li>Push a room at a stuck egg and it scoops it up.</li><li>An effect reaches everything inside it, rooms included.</li></ul>',
    [['Keep playing', '', () => {}], ['Skip this level', '', () => goTo(Math.min(at + 1, PATH.length - 1)), 'quiet'],
      ...(at ? [['Back one level', '', () => goTo(at - 1), 'quiet'], ['Start from level 1', '', () => goTo(0), 'quiet']] : [])]);
}
function show(html, actions) {
  panel.innerHTML = html + actions.map(([label, note, , tone], i) => `<button data-i="${i}" class="${tone ?? ''}">${label}${note ? `<span>${note}</span>` : ''}</button>`).join('');
  panel.querySelectorAll('button').forEach(b => { b.onclick = () => { panel.close(); actions[b.dataset.i][2](); }; });
  panel.oncancel = e => e.preventDefault();
  if (!panel.open) panel.showModal();
}

// ---- Places. The outside room is 1 wide; everything nests inside that. ----
const boxThing = room => level.things.findIndex(t => t.kind === 'room' && t.room === room);
function roomRect(s, room) {
  if (!room) return { x: 0, y: 0, s: 1 };
  const b = placeOf(s, boxThing(room));
  return { x: b.x + b.s * RIM, y: b.y + b.s * RIM, s: b.s * (1 - RIM * 2) };
}
function placeOf(s, i) {
  const [room, x, y] = s[i], r = roomRect(s, room), cell = r.s / level.rooms[room].size;
  return { x: r.x + x * cell, y: r.y + y * cell, s: cell };
}
const onScreen = r => ({ x: (r.x - cam.x) * cam.k + canvas.width / 2, y: (r.y - cam.y) * cam.k + canvas.height / 2, s: r.s * cam.k });
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t });

function aimCamera(ms) {
  const room = state[0][0], r = roomRect(state, room), view = Math.min(canvas.width, canvas.height);
  const want = { x: r.x + r.s / 2, y: r.y + r.s / 2, k: view / (r.s * (room ? 1.7 : 1.06)) };
  if (!cam || calm) { cam = want; return; }
  const t = 1 - Math.exp(-ms / 130);
  cam.x += (want.x - cam.x) * t; cam.y += (want.y - cam.y) * t; cam.k *= (want.k / cam.k) ** t;
}

// ---- Drawing ----
function drawRoom(room, r, t, late, now) {
  const { size, walls, nests, effect } = level.rooms[room], tone = toneOf(room), cell = r.s / size;
  if (r.s < 5 || r.x > canvas.width || r.y > canvas.height || r.x + r.s < 0 || r.y + r.s < 0) return;
  const isWall = (x, y) => walls.some(([a, b]) => a === x && b === y);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = r.x + x * cell, py = r.y + y * cell, u = cell / 12;
    box(px, py, cell, cell, (x + y) % 2 ? tone.floor : tone.alt);
    if (cell > 20) { // a little texture, by room
      const h = (x * 7 + y * 13 + room * 5) % 5;
      if (effect === 'ice') { box(px + 2 * u, py + 3 * u, 3 * u, u, '#ffffff'); box(px + 7 * u, py + 8 * u, 2 * u, u, '#ffffff'); }
      else if (effect === 'gold') { if (h < 3) { box(px + 5 * u, py + 3 * u, u, 3 * u, '#fffbe0'); box(px + 4 * u, py + 4 * u, 3 * u, u, '#fffbe0'); } }
      else if (effect === 'honey') { if (h < 3) { box(px + 3 * u, py + 3 * u, 2 * u, 2 * u, tone.top); box(px + 6 * u, py + 6 * u, 3 * u, 2 * u, tone.top); box(px + 7 * u, py + 8 * u, u, 2 * u, tone.top); } }
      else if (!room && h < 2) { box(px + 3 * u, py + 6 * u, u, 2 * u, tone.top); box(px + 5 * u, py + 5 * u, u, 3 * u, tone.top); box(px + 7 * u, py + 7 * u, u, u, h ? '#ffe27a' : '#ff9fb0'); }
    }
  }
  const twigs = !level.gold ? NESTING : isGolden(level, state, room) ? GILDED : DULL;
  for (const [x, y] of nests) sprite(twigs, r.x + x * cell, r.y + y * cell, cell);
  for (const [x, y] of walls) {
    const px = r.x + x * cell, py = r.y + y * cell, u = cell / 12;
    if (room) { box(px, py, cell, cell, tone.wall); box(px + u, py + u, cell - 2 * u, cell - 4 * u, tone.top); box(px + 2 * u, py + 2 * u, cell - 4 * u, cell - 6 * u, tone.rim); continue; }
    // Outside, walls are leafy bushes.
    box(px, py + 2 * u, cell, cell - 2 * u, tone.bush); box(px + u, py, cell - 2 * u, cell - u, tone.bush);
    box(px + u, py + u, cell - 2 * u, cell - 4 * u, tone.wall); box(px + 2 * u, py + u, 4 * u, 3 * u, tone.top); box(px + 7 * u, py + 3 * u, 3 * u, 2 * u, tone.top); box(px + 3 * u, py + 6 * u, 3 * u, u, tone.top);
    if (!isWall(x + 1, y) && (x + y) % 3 === 0) { box(px + 8 * u, py + 7 * u, 2 * u, 2 * u, '#ff6f6f'); }
  }
  const here = level.things.map((_, i) => i).filter(i => state[i][0] === room).sort((a, b) => state[a][2] - state[b][2]);
  for (const i of here) {
    const was = anim && anim.from[i];
    if (was && was[0] !== room) { late.push(i); continue; }
    const [, x, y] = state[i], fx = was ? was[1] + (x - was[1]) * t : x, fy = was ? was[2] + (y - was[2]) * t : y;
    drawThing(i, { x: r.x + fx * cell, y: r.y + fy * cell, s: cell }, t, late, now);
  }
}

function drawThing(i, r, t, late, now) {
  const thing = level.things[i], u = r.s / 12, moving = anim && anim.from[i].join() !== state[i].join();
  if (thing.kind === 'room') {
    const tone = toneOf(thing.room), rim = r.s * RIM, { size } = level.rooms[thing.room], inner = r.s - rim * 2, door = inner / size, gap = (r.s - door) / 2;
    box(r.x + u * 0.5, r.y + u, r.s, r.s, '#00000030');
    box(r.x, r.y, r.s, r.s, PAINT.k);
    box(r.x + u * 0.35, r.y + u * 0.35, r.s - u * 0.7, r.s - u * 0.7, tone.rim);
    box(r.x + u * 0.35, r.y + u * 0.35, r.s - u * 0.7, u * 0.3, tone.top);
    // A doorway on each open side.
    const deep = rim * 1.05;
    if (isOpen(level, thing.room, 'n')) box(r.x + gap, r.y, door, deep, tone.alt);
    if (isOpen(level, thing.room, 's')) box(r.x + gap, r.y + r.s - deep, door, deep, tone.alt);
    if (isOpen(level, thing.room, 'w')) box(r.x, r.y + gap, deep, door, tone.alt);
    if (isOpen(level, thing.room, 'e')) box(r.x + r.s - deep, r.y + gap, deep, door, tone.alt);
    drawRoom(thing.room, { x: r.x + rim, y: r.y + rim, s: inner }, t, late, now);
    return;
  }
  const hop = moving && !calm ? Math.sin(t * Math.PI) * u * (i ? 0.6 : 2.2) : 0;
  box(r.x + 2 * u, r.y + 10 * u, 8 * u, 1.6 * u, '#00000030');
  if (!i) { sprite(BIRD[facing === 'w' ? 'e' : facing], r.x + u * 0.6, r.y + u * 0.4 - hop, r.s * 0.9, facing === 'w'); return; }
  const home = isHome(level, state, i), lift = home && !calm ? Math.sin(now / 300) * u * 0.4 : 0;
  const rich = level.gold && isGolden(level, state, state[i][0]);
  sprite(rich ? GOLDEN : EGG, r.x + u * (home ? 1.6 : 1), r.y + u * (home ? 0.6 : 0.6) - hop + lift, r.s * (home ? 0.73 : 0.83));
}

function sparkle(x, y, count, size) {
  if (!calm) for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.3, v = (0.2 + Math.random()) * size * 0.004;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 0.002, age: 0, life: 400 + Math.random() * 500, size: size / 12 * (0.6 + Math.random()), color: ['#ffe27a', '#ffffff', '#f2785c', '#8fdcf2'][i % 4] });
  }
}

let last = 0;
function draw(now) {
  requestAnimationFrame(draw);
  const ms = Math.min(50, now - last); last = now;
  if (!canvas.width) return;
  const raw = anim ? Math.min(1, (now - anim.start) / (calm ? 1 : STEP_MS)) : 1, t = raw * (2 - raw);
  aimCamera(ms);
  const season = toneOf(0);
  box(0, 0, canvas.width, canvas.height, season.far);
  // Forest beyond the clearing.
  const all = onScreen({ x: 0, y: 0, s: 1 }), leaf = all.s / level.rooms[0].size;
  for (let y = -3; y < level.rooms[0].size + 3; y++) for (let x = -2; x < level.rooms[0].size + 2; x++) {
    const px = all.x + x * leaf, py = all.y + y * leaf, h = Math.abs(x * 31 + y * 17) % 7, u = leaf / 12;
    box(px + u, py + 2 * u, leaf - 2 * u, leaf - 2 * u, season.tree);
    box(px + (2 + h) * u, py + 3 * u, 3 * u, 2 * u, season.lit);
  }
  box(all.x - leaf * 0.08, all.y - leaf * 0.08, all.s + leaf * 0.16, all.s + leaf * 0.16, PAINT.k);
  const late = [];
  drawRoom(0, all, t, late, now);
  for (const i of late) drawThing(i, onScreen(mix(placeOf(anim.from, i), placeOf(state, i), t)), t, [], now);
  if (hint && !anim) {
    const r = onScreen(placeOf(state, 0)), d = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[hint], u = r.s / 12, off = r.s * (0.85 + Math.sin(now / 150) * 0.08);
    const cx = r.x + r.s / 2 + d[0] * off, cy = r.y + r.s / 2 + d[1] * off;
    for (const [grow, color] of [[u * 0.6, PAINT.k], [0, '#ffffff']]) for (let i = 0; i < 4; i++) {
      const half = (4 - i) * u * 0.8 + grow, a = (i - 1.5) * u;
      if (d[0]) box(cx + d[0] * a - u / 2 - (grow ? grow / 2 : 0), cy - half, u * 1.05 + grow, half * 2, color); else box(cx - half, cy + d[1] * a - u / 2 - (grow ? grow / 2 : 0), half * 2, u * 1.05 + grow, color);
    }
  }
  for (const b of bits) { b.age += ms; b.x += b.vx * ms; b.y += b.vy * ms; b.vy += 0.0009 * ms; box(b.x, b.y, b.size, b.size, b.color); }
  bits = bits.filter(b => b.age < b.life);
  if (anim && raw === 1) land();
  if (cheer && !veil && now - cheer > CHEER_MS) advance();
  if (veil) {
    // Leaves close in from both sides, then part again on the new level.
    const half = (now - veil.start) / (calm ? 1 : VEIL_MS);
    if (half >= 1 && veil.next !== null) { open(veil.next); veil.next = null; }
    const cover = half < 1 ? half : Math.max(0, 2 - half), wide = canvas.width / 2, rows = 12, high = canvas.height / rows;
    for (let i = 0; i < rows; i++) {
      const reach = (wide * 1.25 + high) * cover - (i % 2 ? high * 0.5 : 0) * (cover < 1 ? 1 : 0), color = i % 2 ? '#1d4a3c' : '#26594a';
      if (reach > 0) { box(0, i * high, Math.min(reach, wide + 1), high + 1, color); box(canvas.width - Math.min(reach, wide + 1), i * high, wide + 1, high + 1, color); }
    }
    if (half >= 2) veil = null;
  }
}

// ---- Input ----
function showHint() {
  if (cheer || anim || veil) return;
  // Follow the stored answer while you are on it, otherwise look for a new way.
  hint = (level.par.startsWith(trail) ? level.par[trail.length] : solve(level, state, 30000)?.[0]) ?? null;
  say(hint ? 'Try this way.' : 'No quick way on from here. Undo a few steps and ask again.');
}
function undo() { if (!past.length || cheer) return; state = past.pop(); trail = trail.slice(0, -1); anim = hint = null; queue = []; hud(); }
$('undo').onclick = undo;
$('restart').onclick = () => { if (past.length && !cheer) open(at, true); };
$('hint').onclick = showHint;
$('menu').onclick = () => { if (!cheer && !veil) menu(); };
addEventListener('keydown', e => {
  if (panel.open || e.ctrlKey || e.metaKey) return;
  if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat || ready()) step(KEYS[e.code]); } else if (e.code === 'KeyZ') undo();
});
// One swipe is one hop, however long it is. Keep the finger down to keep hopping that way.
// A tap with two fingers undoes.
const fingers = new Map(); // where each finger went down
let swipe = null, tap = 0, hold = 0; // swipe: the finger that may hop; tap: when a second finger landed
const ready = () => !anim && !cheer && !veil && !panel.open;
function letGo() { swipe = null; clearTimeout(hold); }
function keepHopping(dir, wait) {
  hold = setTimeout(() => {
    if (cheer || veil || panel.open) return;
    if (ready()) step(dir);
    keepHopping(dir, HOP_MS);
  }, wait);
}
stage.addEventListener('pointerdown', e => {
  if (e.isPrimary) fingers.clear();
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  stage.setPointerCapture(e.pointerId);
  const hopped = fingers.size > 1 && !swipe && !tap;
  letGo();
  if (fingers.size === 1) { swipe = e.pointerId; tap = 0; } else tap = fingers.size === 2 && !hopped ? performance.now() : 0;
});
stage.addEventListener('pointermove', e => {
  const from = fingers.get(e.pointerId);
  if (!from) return;
  const dx = e.clientX - from.x, dy = e.clientY - from.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
  tap = 0;
  if (swipe !== e.pointerId) return;
  swipe = null;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
  step(dir);
  keepHopping(dir, HOLD_MS);
});
for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, e => {
  letGo();
  fingers.delete(e.pointerId);
  if (end === 'pointercancel') tap = 0;
  if (fingers.size || !tap) return;
  if (performance.now() - tap < TAP_MS) undo();
  tap = 0;
});

// ---- Start ----
new ResizeObserver(() => {
  const b = stage.getBoundingClientRect(), d = devicePixelRatio || 1;
  canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); cam = null;
}).observe(stage);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ at, path: SAVE_KEY }));
const begin = d => { open(d?.path === SAVE_KEY ? d.at : loadSaved(), true); requestAnimationFrame(draw); };
if (hot?.ready) hot.ready(begin); else begin(hot?.data);
