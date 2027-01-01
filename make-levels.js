// Makes levels.js: scatter things at random, and keep a level only if the solver
// finds a way through it that is a good length and uses its special rooms.
//
//   npm run levels            four levels of each kind (several minutes)
//   npm run levels 20 7       twenty of each, from random seed 7
import { writeFileSync } from 'node:fs';
import { move, solve, start } from './logic.js';

const wanted = Number(process.argv[2] ?? 4);
let seed = Number(process.argv[3] ?? 5);
const out = process.argv[4] ?? 'levels.js';

const random = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const take = list => list.splice(random(list.length), 1)[0];

/** Each kind of level: outside size, eggs, special rooms, and the shortest and longest answers to keep. */
const KINDS = {
  intro: { size: 5, eggs: 1, effects: [], min: 4, max: 7 },
  plain: { size: 5, eggs: 2, effects: [], min: 14, max: 30 },
  gold: { size: 5, eggs: 1, effects: ['gold'], min: 12, max: 34 },
  ice: { size: 5, eggs: 2, effects: ['ice'], min: 12, max: 34 },
  feather: { size: 5, eggs: 2, effects: ['feather'], min: 12, max: 34 },
};
for (const pair of [['gold', 'ice'], ['feather', 'gold'], ['feather', 'ice'], ['gold', 'gold'], ['ice', 'ice']]) {
  KINDS[pair.join('+')] = { size: 7, eggs: 1, effects: pair, min: 14, max: 40 };
}

function scatter({ size, eggs, effects }) {
  // Room 0 is outside, room 1 holds the nests, the rest have effects.
  const rooms = [{ size, effect: null }, ...[null, ...effects].map(effect => ({ size: 3, effect }))]
    .map(r => ({ size: r.size, walls: [], nests: [], effect: r.effect }));
  const cells = Array.from({ length: size * size }, (_, i) => [i % size, Math.floor(i / size)]);
  for (let i = size === 5 ? 3 + random(3) : 6 + random(5); i > 0; i--) rooms[0].walls.push(take(cells));
  const spots = [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [1, 0], [0, 1]];
  for (let i = 0; i < eggs; i++) rooms[1].nests.push(take(spots));
  for (const r of rooms.slice(2)) if (!random(3)) r.walls.push([[0, 0], [2, 0], [0, 2], [2, 2]][random(4)]);

  // Keep things you push off the edges, where they would often be stuck.
  const inner = () => {
    const free = cells.filter(([x, y]) => x && y && x < size - 1 && y < size - 1);
    return free.length ? cells.splice(cells.indexOf(free[random(free.length)]), 1)[0] : take(cells);
  };
  const things = [{ kind: 'you', at: [0, ...take(cells)] }];
  for (let i = 0; i < eggs; i++) things.push({ kind: 'egg', at: [0, ...inner()] });
  for (let room = 1; room < rooms.length; room++) things.push({ kind: 'room', room, at: [0, ...inner()] });
  return { rooms, things };
}

const without = (level, effect) => ({ ...level, rooms: level.rooms.map(r => (r.effect === effect ? { ...r, effect: null } : r)) });

/** True if something goes inside room `room` along the way. */
function visits(level, path, room) {
  let state = start(level);
  return [...path].some(dir => { state = move(level, state, dir); return state.some(p => p[0] === room); });
}

function attempt({ min, max, eggs, effects, ...rest }) {
  const level = scatter({ eggs, effects, ...rest }), from = start(level);
  const path = solve(level, from, 25000);
  if (!path || path.length < min || path.length > max) return null;
  level.par = path;
  const gold = effects.filter(e => e === 'gold').length;
  if (gold) {
    const best = 100 * eggs * 2 ** gold, bestPath = solve(level, from, 90000, best);
    if (!bestPath || bestPath.length > 45) return null;
    Object.assign(level, { best, bestPath });
  }
  // The special room has to matter: it changes the answer, or at least gets used.
  const other = effects.find(e => e !== 'gold');
  if (other && gold) return visits(level, level.bestPath, effects.indexOf(other) + 2) ? level : null;
  if (other) {
    const plain = solve(without(level, other), from, 25000);
    if (plain && Math.abs(plain.length - path.length) < 3) return null;
  }
  return level;
}

const all = {};
for (const [name, kind] of Object.entries(KINDS)) {
  const kept = [];
  let tries = 0;
  while (kept.length < wanted) { tries++; const level = attempt(kind); if (level) kept.push(level); }
  all[name] = kept.sort((a, b) => a.par.length - b.par.length);
  console.log(`${name}: kept ${kept.length} of ${tries}`);
}
const lists = Object.entries(all).map(([name, list]) => `  ${JSON.stringify(name)}: [\n${list.map(l => `    ${JSON.stringify(l)},\n`).join('')}  ],\n`);
writeFileSync(out, `// Made by make-levels.js. Every level was solved by the rules in logic.js before it was kept.
// par: a shortest answer. best and bestPath: the most points, and a way to get them.
export const LEVELS = {\n${lists.join('')}};\n`);
