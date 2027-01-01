// Makes levels.js, so that the whole game climbs. Each chapter opens with a few easy levels
// to learn its idea on, then carries on up to its own peak, a little above the last one's.
//
// It starts from the levels already there, solved again, and keeps any that fit. To fill the
// gaps it scatters things at random, or takes a good level and changes one thing to make it
// harder. A level counts only if the solver finds a good answer that needs the chapter's idea.
//
//   npm run levels            every chapter, for at most 5 minutes each
//   npm run levels 3          for at most 3 minutes each
//   node make-levels.js 3 7   chapter 7 alone (counting from 0)
//
// Run it after changing the rules, too: levels that no longer work are replaced.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { CHAPTERS } from './chapters.js';
import { difficulty } from './difficulty.js';
import { move, solve, start } from './logic.js';

const minutes = Number(process.argv[2] ?? 5), only = process.argv[3], CAP = 30000, WORK = '.levels';

// ---- One chapter ----

let seed = 1;
const random = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const take = list => list.splice(random(list.length), 1)[0];

function scatter({ size, eggs, outside = null, outNests = 0, rooms, gold }) {
  const inside = rooms.map(({ effect, doors }) => {
    const room = { size: 3, effect, walls: [], nests: [] };
    if (doors) { const sides = ['n', 'e', 's', 'w']; room.shut = Array.from({ length: 1 + random(3) }, () => take(sides)).join(''); }
    return room;
  });
  const all = [{ size, effect: outside, walls: [], nests: [] }, ...inside];
  const cells = Array.from({ length: size * size }, (_, i) => [i % size, Math.floor(i / size)]);
  for (let i = size - 3 + random(size - 1); i > 0; i--) all[0].walls.push(take(cells));

  // Nests go in the first room, apart from any meant for outside.
  const spots = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0], [0, 1], [2, 1], [1, 2]];
  for (let i = 0; i < eggs; i++) {
    if (!rooms.length || i < outNests) all[0].nests.push(take(cells)); else all[1].nests.push(take(spots));
  }
  for (const r of inside) if (!random(3)) {
    const corner = [[0, 0], [2, 0], [0, 2], [2, 2]][random(4)];
    if (!r.nests.some(n => n.join() === corner.join())) r.walls.push(corner);
  }
  // Keep things you push off the edges, where they would often be stuck.
  const middle = () => {
    const free = cells.filter(([x, y]) => x && y && x < size - 1 && y < size - 1);
    return free.length ? cells.splice(cells.indexOf(free[random(free.length)]), 1)[0] : take(cells);
  };
  const things = [{ kind: 'you', at: [0, ...take(cells)] }];
  for (let i = 0; i < eggs; i++) things.push({ kind: 'egg', at: [0, ...middle()] });
  inside.forEach((_, i) => things.push({ kind: 'room', room: i + 1, at: [0, ...middle()] }));
  return { rooms: all, things, ...(gold && { gold }) };
}

const withRoom = (level, r, change) => ({ ...level, rooms: level.rooms.map((room, i) => (i === r ? { ...room, ...change } : room)) });
const walk = (level, path) => { let s = start(level); return [s, ...[...path].map(d => { s = s && move(level, s, d); return s; })]; };

/** True if taking an idea away changes the answer, so the level is really about it. */
function matters(level, simpler) {
  const other = solve(simpler, start(simpler), CAP);
  return !other || Math.abs(other.length - level.par.length) >= 2;
}

/** The level with its answer and how hard it is, or null if it doesn't suit the recipe. */
function judge(level, recipe) {
  const path = solve(level, start(level), CAP);
  if (!path || path.length < recipe.min || path.length > recipe.max) return null;
  level.par = path;
  const states = walk(level, path);
  // Every room has to be used: pushed, entered, or filled.
  const used = r => states.some(s => s.some((p, i) => p[0] === r || (level.things[i].room === r && p.join() !== level.things[i].at.join())));
  if (!recipe.rooms.every((_, i) => used(i + 1))) return null;
  if (recipe.nestedRooms && !states.some(s => s.some((p, i) => level.things[i].kind === 'room' && p[0]))) return null;
  if (level.gold && !matters(level, { ...level, gold: undefined })) return null;
  for (let r = 0; r < level.rooms.length; r++) {
    const { effect, shut } = level.rooms[r];
    if (effect && effect !== 'gold' && !matters(level, withRoom(level, r, { effect: null }))) return null;
    if (shut && recipe.rooms.length < 2 && !matters(level, withRoom(level, r, { shut: '' }))) return null;
  }
  level.hard = difficulty(level);
  return level.hard === null ? null : level;
}

/** A copy of a level with one or two things changed, or null if that makes no sense. */
function tweak(level, recipe) {
  const { par, hard, root, ...copy } = structuredClone(level), [out, ...inside] = copy.rooms, size = out.size;
  const free = (r, n = copy.rooms[r].size) => {
    const taken = new Set([...copy.rooms[r].walls.map(String), ...copy.rooms[r].nests.map(String), ...copy.things.filter(t => t.at[0] === r).map(t => String(t.at.slice(1)))]);
    return take(Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]).filter(c => !taken.has(String(c))));
  };
  for (let i = 1 + random(2); i > 0; i--) {
    const what = random(6);
    if (what < 2) copy.things[random(copy.things.length)].at = [0, ...free(0)];
    else if (what === 2 && out.walls.length) out.walls[random(out.walls.length)] = free(0);
    else if (what === 3) { if (out.walls.length > size - 3 && random(2)) take(out.walls); else if (out.walls.length < size * 2 - 3) out.walls.push(free(0)); }
    else if (what === 4) { const r = copy.rooms.findIndex(room => room.nests.length), { nests } = copy.rooms[r]; nests[random(nests.length)] = free(r); }
    else {
      const k = random(inside.length || 1);
      if (!recipe.rooms[k]?.doors) continue;
      const sides = ['n', 'e', 's', 'w'], shut = Array.from({ length: 1 + random(3) }, () => take(sides)).join('');
      inside[k].shut = shut;
    }
  }
  return copy;
}

/** What a level is made of, to match it to the recipe it came from. */
const madeOf = level => JSON.stringify([level.rooms[0].size, level.rooms[0].effect, level.gold ?? 0, level.rooms[0].nests.length, level.things.filter(t => t.kind === 'egg').length,
  level.rooms.slice(1).map(r => [r.effect, 'shut' in r])]);
const layout = ({ rooms, things }) => JSON.stringify({ rooms, things });

/** How hard each level of a chapter should be: three to learn on, then up to the peak. */
function curve(index) {
  const { count, peak } = CHAPTERS[index], from = index ? CHAPTERS[index - 1].peak * 0.7 : peak * 0.45;
  return Array.from({ length: count }, (_, i) => (i < 3 ? peak * (0.25 + i * 0.08) : from + (peak - from) * (i - 2) / (count - 3)));
}

/** The nearest level for each step of the curve, hardest first, no two from the same family. */
function choose(pool, targets) {
  const used = new Set(), list = [];
  for (const want of [...targets].reverse()) {
    let best = null;
    for (const l of pool) if (!used.has(l.root) && (!best || Math.abs(l.hard - want) - (l.old ? 0.5 : 0) < Math.abs(best.hard - want) - (best.old ? 0.5 : 0))) best = l;
    if (best) { used.add(best.root); list.unshift(best); }
  }
  return list;
}

function makeChapter(index, old) {
  const { name, recipes } = CHAPTERS[index], targets = curve(index), pool = [], seen = new Set();
  seed = 7919 * (index + 3);
  const shapes = recipes.map(recipe => madeOf(scatter(recipe)));
  let roots = 0, kept = 0;
  const add = (level, recipe, root = roots++, isOld = false) => { if (!seen.has(layout(level))) { seen.add(layout(level)); pool.push({ ...level, root, recipe, old: isOld }); } };
  for (const { par, ...level } of old) {
    const k = shapes.indexOf(madeOf(level)), again = k < 0 ? null : judge(level, recipes[k]);
    if (again) add(again, k, undefined, true);
  }
  const until = Date.now() + minutes * 60000;
  const gaps = () => { const list = choose(pool, targets); return targets.filter((want, i) => !list[i] || Math.abs(list[i].hard - want) > 0.6); };
  let missing = gaps();
  for (let tries = 1; missing.length && Date.now() < until; tries++) {
    const want = missing[random(missing.length)];
    const near = tries % 3 ? pool.filter(l => l.hard < want).sort((a, b) => b.hard - a.hard).slice(0, 25) : [];
    if (near.length) {
      const parent = near[random(near.length)], { recipe, old: _, ...level } = parent, copy = tweak(level, recipes[recipe]), child = copy && judge(copy, recipes[recipe]);
      if (child && child.hard > parent.hard) add(child, recipe, parent.root);
    } else {
      const k = random(recipes.length), level = judge(scatter(recipes[k]), recipes[k]);
      if (level) add(level, k);
    }
    if (tries % 40 === 0) missing = gaps();
  }
  const list = choose(pool, targets).sort((a, b) => a.hard - b.hard);
  kept = list.filter(l => l.old).length;
  console.log(`${index} ${name}: ${list.length} of ${targets.length}, ${kept} kept, from ${pool.length}. Hard: ${list.map(l => Math.round(l.hard)).join(' ')}, wanted ${Math.round(targets.at(-1))}`);
  mkdirSync(WORK, { recursive: true });
  writeFileSync(`${WORK}/${index}.json`, JSON.stringify(list.map(({ root, recipe, old: _, ...level }) => level)));
}

// ---- All of them, a few at a time ----

function collect() {
  const list = CHAPTERS.map((_, i) => (existsSync(`${WORK}/${i}.json`) ? JSON.parse(readFileSync(`${WORK}/${i}.json`, 'utf8')) : []));
  writeFileSync('levels.js', `// Made by make-levels.js. Every level was solved by the rules in logic.js before it was kept.
// One list per chapter in chapters.js, easy to hard. par is a shortest answer, and hard is from difficulty.js.
export const LEVELS = [\n${list.map(c => `  [\n${c.map(l => `    ${JSON.stringify(l)},\n`).join('')}  ],\n`).join('')}];\n`);
  console.log(`${list.flat().length} levels in all`);
}

if (only === 'collect') collect();
else if (only !== undefined) makeChapter(Number(only), (await import('./levels.js')).LEVELS.flat());
else {
  const waiting = CHAPTERS.map((_, i) => i);
  const worker = async () => {
    while (waiting.length) {
      const i = waiting.shift();
      await new Promise(done => spawn(process.execPath, ['make-levels.js', minutes, i], { stdio: 'inherit' }).on('exit', done));
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));
  collect();
}
