// Makes levels.js: scatter things at random, and keep a level only if the solver finds
// a way through it that is a good length and really needs the chapter's new idea.
//
//   npm run levels            fill every chapter (slow: it works for `minutes` on each)
//   npm run levels 3          give up on a chapter after 3 minutes and keep what it has
//   node make-levels.js 3 7   remake chapter 7 alone (counting from 0)
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { CHAPTERS } from './chapters.js';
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

function attempt(recipe) {
  const level = scatter(recipe), path = solve(level, start(level), CAP);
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
  // Harder: longer, more pushing, more going in and out of rooms.
  const pushes = states.slice(1).filter((s, i) => s.some((p, k) => k && p.join() !== states[i][k].join())).length;
  const doors = states.slice(1).filter((s, i) => s.some((p, k) => p[0] !== states[i][k][0])).length;
  level.hard = path.length + pushes + doors * 2;
  return level;
}

function makeChapter(index) {
  const { name, count, recipes } = CHAPTERS[index], kept = recipes.map(() => []), each = Math.ceil(count * 4 / recipes.length);
  const until = Date.now() + minutes * 60000;
  seed = 7919 * (index + 3);
  let tries = 0;
  while (kept.some(k => k.length < each) && Date.now() < until) {
    const k = tries++ % recipes.length;
    if (kept[k].length >= each) continue;
    const level = attempt(recipes[k]);
    if (level) kept[k].push(level);
  }
  // Made more than needed: keep an even spread from easy to hard.
  const all = kept.flat().sort((a, b) => a.hard - b.hard), want = Math.min(count, all.length);
  const list = Array.from({ length: want }, (_, i) => all[want < 2 ? 0 : Math.round(i * (all.length - 1) / (want - 1))]);
  console.log(`${index} ${name}: ${want} of ${count}, ${kept.map(k => k.length).join('+')} found in ${tries} tries, ${list[0]?.par.length} to ${list.at(-1)?.par.length} steps`);
  mkdirSync(WORK, { recursive: true });
  writeFileSync(`${WORK}/${index}.json`, JSON.stringify(list.map(({ hard, ...level }) => level)));
}

// ---- All of them, a few at a time ----

function collect() {
  const list = CHAPTERS.map((_, i) => (existsSync(`${WORK}/${i}.json`) ? JSON.parse(readFileSync(`${WORK}/${i}.json`, 'utf8')) : []));
  writeFileSync('levels.js', `// Made by make-levels.js. Every level was solved by the rules in logic.js before it was kept.
// One list per chapter in chapters.js, easy to hard. par is a shortest answer.
export const LEVELS = [\n${list.map(c => `  [\n${c.map(l => `    ${JSON.stringify(l)},\n`).join('')}  ],\n`).join('')}];\n`);
  console.log(`${list.flat().length} levels in all`);
}

if (only === 'collect') collect();
else if (only !== undefined) makeChapter(Number(only));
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
