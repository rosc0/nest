// Nest: drawing, touch and the run. The rules live in logic.js, solved levels in levels.js.
import { isWon, move, nested, score, solve, start, worth } from './logic.js';
import { LEVELS } from './levels.js';

const $ = id => document.getElementById(id), canvas = $('c'), ctx = canvas.getContext('2d'), stage = $('stage'), panel = $('panel');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_MS = 120, RIM = 0.1, SWIPE = 26;
const KEYS = { ArrowUp: 'n', ArrowRight: 'e', ArrowDown: 's', ArrowLeft: 'w', KeyW: 'n', KeyD: 'e', KeyS: 's', KeyA: 'w' };
const EFFECT = {
  gold: ['Gold room', 'Every egg inside is worth double. Put gold in gold and it doubles again.'],
  ice: ['Ice room', 'Anything you push inside slides until it hits something.'],
  feather: ['Feather room', 'Everything inside is light, so you can push whole rows at once.'],
};
const TONE = {
  out: { floor: '#4d9a78', alt: '#459070', rim: '#2b5f54', wall: '#2f6b4d', top: '#6fc07f' },
  plain: { floor: '#ffd9b8', alt: '#fbcba3', rim: '#e0694f', wall: '#b04a3f', top: '#f2937a' },
  gold: { floor: '#ffe680', alt: '#ffdc5c', rim: '#d99100', wall: '#b87400', top: '#fff1b0' },
  ice: { floor: '#d6f5ff', alt: '#bdecfb', rim: '#3a9fc7', wall: '#3a86b0', top: '#ffffff' },
  feather: { floor: '#f1dcff', alt: '#e6c9fb', rim: '#9a62c9', wall: '#8453b3', top: '#ffffff' },
};
const toneOf = r => TONE[r === 0 ? 'out' : level.rooms[r].effect ?? 'plain'];

// ---- Sprites: letters to colours, drawn at any size ----
const PAINT = { k: '#1d2b3a', b: '#3fb6d9', B: '#2a86ad', l: '#9fe6f5', w: '#ffffff', y: '#ffb52e', o: '#e8862e', e: '#fff6e6', s: '#e0c9a6', d: '#d08a5a', n: '#8a5a34', N: '#b9824c', m: '#5f3b22', g: '#ffe27a', G: '#f0b429' };
const BIRD = {
  s: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbbbbk.', 'kbbkwbbwkbbk', 'kbbkkbbkkbbk', 'kBbbbyybbbBk', 'kBBbllllbBBk', '.kBllllllBk.', '.kkllllllkk.', '...kkkkkk...', '...yy..yy...'],
  e: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbkwbk.', 'kkbbbbbkkbkk', 'kBBbbbbbbyyy', 'kBBBbbbbbyyk', 'kBBBBbbllbk.', '.kBBbbllllk.', '.kkbllllkk..', '...kkkkk....', '....yy.yy...'],
  n: ['....kkkk....', '..kkbbbbkk..', '.kbbbbbbbbk.', '.kbbbbbbbbk.', 'kbbbbbbbbbbk', 'kBbbbbbbbbBk', 'kBBbbbbbbBBk', 'kBBBbbbbBBBk', '.kBBBBBBBBk.', '.kkBkBBkBkk.', '...kkkkkk...', '...yy..yy...'],
};
const EGG = ['....kkkk....', '...kwweek...', '..kwweeeek..', '..kweededk..', '.kwweeeeeek.', '.kwedeeeesk.', '.keeeeedesk.', '.keeeeeeesk.', '.kedeeeessk.', '..keeeessk..', '...kssskk...', '....kkkk....'];
const GOLDEN = EGG.map(r => r.replace(/e/g, 'g').replace(/s/g, 'G').replace(/d/g, 'o'));
const NESTING = ['............', '...nNnnNn...', '..NnmmmmnN..', '.nNmmmmmmNn.', '.NnmmmmmmnN.', 'nNmmmmmmmmNn', 'NnmmmmmmmmnN', '.NnmmmmmmnN.', '.nNnmmmmnNn.', 'N.NnNnnNnN.n', '..nNnNNnNn..', '............'];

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
const pick = list => list[Math.floor(Math.random() * list.length)];
const LENGTH = 7;
let run, level, state, past, trail, hint = null, anim = null, queue = [], facing = 's', bits = [], done = false, cam = null;

const kind = () => (run.at === 0 ? 'intro' : run.at === 1 ? 'plain' : [...run.picks].sort().join('+'));
const say = text => { $('say').textContent = text; };

function open(next = pick(LEVELS[kind()])) {
  level = next;
  state = start(level); past = []; trail = ''; hint = anim = null; queue = []; facing = 's'; done = false; cam = null;
  if (run.at === 0) say('Swipe to hop. Push the egg into the red room, onto the nest inside.');
  else if (run.at === 1) say('Two eggs this time. You can walk into rooms too.');
  else if (level.best) say('Want more points? Get the nest inside the gold room before you finish.');
  else say(EFFECT[run.picks.at(-1)][1]);
  hud();
}
function newRun() { run = { at: 0, score: 0, picks: [] }; open(); }

function hud() {
  const eggs = level.things.map((t, i) => i).filter(i => level.things[i].kind === 'egg');
  const nestRoom = level.things.findIndex(t => t.room === 1), times = worth(level, [...state, [1, 0, 0]], state.length);
  $('score').textContent = run.score.toLocaleString();
  $('level').textContent = `${run.at + 1}/${LENGTH}`;
  $('worth').textContent = nestRoom < 0 ? '' : times;
  $('undo').disabled = $('restart').disabled = !past.length || done;
  $('hint').disabled = done;
  return eggs;
}

function step(dir) {
  if (done || panel.open) return;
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
    if (t.kind !== 'egg' || state[i] === from[i] || !nested(level, state, i) || nested(level, from, i) && state[i].join() === from[i].join()) return;
    const r = onScreen(placeOf(state, i));
    sparkle(r.x + r.s / 2, r.y + r.s / 2, 18, r.s);
  });
  if (isWon(level, state)) { win(); return; }
  const dir = queue.shift();
  if (dir) step(dir);
}

function win() {
  done = true; queue = [];
  const earned = score(level, state), more = level.best && earned < level.best;
  const me = onScreen(placeOf(state, 0));
  sparkle(me.x + me.s / 2, me.y, 50, Math.max(me.s, 30));
  hud();
  const go = () => {
    run.score += earned; run.at++;
    if (run.at >= LENGTH) finish();
    else if (run.at === 2 || run.at === 4) draft();
    else open();
  };
  setTimeout(() => show(`<h1>+${earned}</h1><p>${more ? `The eggs could be worth ${level.best} here, if the nest sits inside ${run.picks.filter(p => p === 'gold').length > 1 ? 'both gold rooms' : 'the gold room'} first.`
    : earned > 100 * level.things.filter(t => t.kind === 'egg').length ? 'Every egg at its very best.' : `All nested in ${past.length} steps.`}</p>`,
  [['Next level', '', go], ...(more ? [['Try for more', 'Play this one again', () => open(level), 'quiet']] : [])]), 800);
}

function draft() {
  const options = ['gold', 'ice', 'feather'].filter(e => LEVELS[[...run.picks, e].sort().join('+')]?.length);
  show(`<h1>Pick a room</h1><p>It joins every level from here${run.picks.length ? ', next to the one you have' : ''}.</p>`,
    options.map(e => [EFFECT[e][0], EFFECT[e][1], () => { run.picks.push(e); open(); }, e]));
}
function finish() {
  show(`<h1>Nest complete</h1><p>${run.score.toLocaleString()} points with ${run.picks.map(p => EFFECT[p][0].toLowerCase()).join(' and ')}.</p>`, [['New run', '', newRun]]);
}
function menu(first) {
  show(`<h1>Nest</h1><ul><li>Push every egg onto a nest.</li><li>Rooms are boxes. Push them around, or walk in through a doorway.</li><li>Push something at a room and it goes inside. Push a room at something and it scoops it up.</li><li>Rooms fit inside rooms, and a room's effect reaches everything in it.</li></ul>`,
    first ? [['Start', '', () => {}]] : [['Keep playing', '', () => {}], ['Skip this level', '', () => open(), 'quiet'], ['New run', '', newRun, 'quiet']]);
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
      else if (effect === 'feather') { if (h < 3) { box(px + 3 * u, py + 7 * u, 4 * u, u, '#ffffff'); box(px + 5 * u, py + 6 * u, 3 * u, u, '#ffffff'); } }
      else if (!room && h < 2) { box(px + 3 * u, py + 6 * u, u, 2 * u, tone.top); box(px + 5 * u, py + 5 * u, u, 3 * u, tone.top); box(px + 7 * u, py + 7 * u, u, u, h ? '#ffe27a' : '#ff9fb0'); }
    }
  }
  for (const [x, y] of nests) sprite(NESTING, r.x + x * cell, r.y + y * cell, cell);
  for (const [x, y] of walls) {
    const px = r.x + x * cell, py = r.y + y * cell, u = cell / 12;
    if (room) { box(px, py, cell, cell, tone.wall); box(px + u, py + u, cell - 2 * u, cell - 4 * u, tone.top); box(px + 2 * u, py + 2 * u, cell - 4 * u, cell - 6 * u, tone.rim); continue; }
    // Outside, walls are leafy bushes.
    box(px, py + 2 * u, cell, cell - 2 * u, '#1d4a3c'); box(px + u, py, cell - 2 * u, cell - u, '#1d4a3c');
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
    // Doorways on all four sides.
    box(r.x + gap, r.y, door, r.s, tone.alt); box(r.x, r.y + gap, r.s, door, tone.alt);
    drawRoom(thing.room, { x: r.x + rim, y: r.y + rim, s: inner }, t, late, now);
    return;
  }
  const hop = moving && !calm ? Math.sin(t * Math.PI) * u * (i ? 0.6 : 2.2) : 0;
  box(r.x + 2 * u, r.y + 10 * u, 8 * u, 1.6 * u, '#00000030');
  if (!i) { sprite(BIRD[facing === 'w' ? 'e' : facing], r.x + u * 0.6, r.y + u * 0.4 - hop, r.s * 0.9, facing === 'w'); return; }
  const home = nested(level, state, i), lift = home && !calm ? Math.sin(now / 300) * u * 0.4 : 0;
  const rich = worth(level, state, i) > 100;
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
  box(0, 0, canvas.width, canvas.height, '#2f6e62');
  // Forest beyond the clearing.
  const all = onScreen({ x: 0, y: 0, s: 1 }), leaf = all.s / level.rooms[0].size;
  for (let y = -3; y < level.rooms[0].size + 3; y++) for (let x = -2; x < level.rooms[0].size + 2; x++) {
    const px = all.x + x * leaf, py = all.y + y * leaf, h = Math.abs(x * 31 + y * 17) % 7, u = leaf / 12;
    box(px + u, py + 2 * u, leaf - 2 * u, leaf - 2 * u, h % 2 ? '#2a6258' : '#27594f');
    box(px + (2 + h) * u, py + 3 * u, 3 * u, 2 * u, '#3b8270');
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
}

// ---- Input ----
function showHint() {
  if (done || anim) return;
  // Follow the stored answer while you are on it, otherwise look for a new way.
  const answer = [level.bestPath, level.par].find(p => p?.startsWith(trail));
  hint = answer ? answer[trail.length] : solve(level, state, 25000)?.[0] ?? null;
  say(hint ? 'Try this way.' : 'No quick way on from here. Undo a few steps and ask again.');
}
function undo() { if (!past.length || done) return; state = past.pop(); trail = trail.slice(0, -1); anim = hint = null; queue = []; hud(); }
$('undo').onclick = undo;
$('restart').onclick = () => { if (past.length && !done) { const words = $('say').textContent; open(level); say(words); } };
$('hint').onclick = showHint;
$('menu').onclick = () => { if (!done) menu(false); };
addEventListener('keydown', e => {
  if (panel.open || e.ctrlKey || e.metaKey) return;
  if (KEYS[e.code]) { e.preventDefault(); step(KEYS[e.code]); } else if (e.code === 'KeyZ') undo();
});
// Swipe to hop once, or keep dragging to keep hopping.
let touch = null;
stage.addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  if (!touch) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y, far = Math.max(Math.abs(dx), Math.abs(dy));
  if (far < (touch.moved ? SWIPE * 1.6 : SWIPE)) return;
  step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n'));
  touch = { x: e.clientX, y: e.clientY, moved: true };
});
for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, () => { touch = null; });

// ---- Start ----
new ResizeObserver(() => {
  const b = stage.getBoundingClientRect(), d = devicePixelRatio || 1;
  canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); cam = null;
}).observe(stage);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ run, level }));
const begin = d => { if (d?.run) { run = d.run; open(d.level); } else { newRun(); menu(true); } requestAnimationFrame(draw); };
if (hot?.ready) hot.ready(begin); else begin(hot?.data);
