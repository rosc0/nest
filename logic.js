// Nest: the rules. Rooms are boxes: push them, walk into them, put them in each other.
// A level is { rooms, things }. Room 0 is the outside. things[0] is you; then
// eggs and room boxes. Each thing is at [room, x, y]. A state is that list of places.
export const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

const mid = size => (size - 1) / 2;
/** The doorway cell you come in by when travelling `dir`. */
const doorIn = (size, [dx, dy]) => [dx > 0 ? 0 : dx < 0 ? size - 1 : mid(size), dy > 0 ? 0 : dy < 0 ? size - 1 : mid(size)];
const boxOf = (level, room) => level.things.findIndex(t => t.kind === 'room' && t.room === room);
const wallAt = (level, r, x, y) => level.rooms[r].walls.some(([a, b]) => a === x && b === y);
const find = (state, r, x, y) => state.findIndex(p => p[0] === r && p[1] === x && p[2] === y);

/** Every room a place is inside, innermost first. */
export function insideOf(level, state, room) {
  const list = [room];
  while (room) { room = state[boxOf(level, room)][0]; list.push(room); }
  return list;
}
export const feels = (level, state, room, effect) => insideOf(level, state, room).some(r => level.rooms[r].effect === effect);

/** The next cell over, stepping out through a doorway if need be. */
function stepFrom(level, state, [r, x, y], d) {
  const size = level.rooms[r].size, nx = x + d[0], ny = y + d[1];
  if (nx >= 0 && ny >= 0 && nx < size && ny < size) return [r, nx, ny];
  if (!r || (d[0] ? y : x) !== mid(size)) return null;
  return stepFrom(level, state, state[boxOf(level, r)], d);
}

/** Put thing `i` into a cell, shoving or entering whatever is there. Changes `state` only on success. */
function into(level, state, i, cell, d, pushed, depth = 0) {
  if (!cell || depth > 6 || wallAt(level, ...cell)) return false;
  const o = find(state, ...cell);
  if (o < 0 || o === i) { state[i] = cell; return true; }
  if (o === 0) return false;
  // Shove it along. One thing at a time, unless a feather room makes it all light.
  if (pushed < 1 || feels(level, state, cell[0], 'feather')) {
    const copy = state.slice();
    if (into(level, copy, o, stepFrom(level, copy, copy[o], d), d, pushed + 1, depth + 1)) {
      copy.forEach((p, k) => { state[k] = p; });
      if (find(state, ...cell) < 0) { state[i] = cell; return true; }
    }
  }
  // Or go inside it.
  if (level.things[o].kind === 'room') {
    const r = level.things[o].room, copy = state.slice();
    if (!insideOf(level, state, cell[0]).includes(r) && into(level, copy, i, [r, ...doorIn(level.rooms[r].size, d)], d, pushed, depth + 1)) {
      copy.forEach((p, k) => { state[k] = p; });
      return true;
    }
  }
  // Or, if a room is the thing moving, it scoops up what's in the way.
  if (i && level.things[i].kind === 'room') {
    const r = level.things[i].room, back = [-d[0], -d[1]], copy = state.slice();
    if (into(level, copy, o, [r, ...doorIn(level.rooms[r].size, back)], back, pushed, depth + 1)) {
      copy.forEach((p, k) => { state[k] = p; });
      state[i] = cell;
      return true;
    }
  }
  return false;
}

/** One step. Returns the new state, or null if nothing can move. */
export function move(level, state, dir) {
  const d = DIRS[dir], next = state.slice();
  if (!into(level, next, 0, stepFrom(level, next, next[0], d), d, 0)) return null;
  // On ice, things you push keep sliding until something stops them.
  for (let i = 1; i < next.length; i++) {
    if (next[i] === state[i] || !feels(level, next, next[i][0], 'ice')) continue;
    for (;;) {
      const [r, x, y] = next[i], cell = [r, x + d[0], y + d[1]], size = level.rooms[r].size;
      if (cell[1] < 0 || cell[2] < 0 || cell[1] >= size || cell[2] >= size || wallAt(level, ...cell) || find(next, ...cell) >= 0) break;
      next[i] = cell;
    }
  }
  return next;
}

const eggs = level => level.things.flatMap((t, i) => (t.kind === 'egg' ? [i] : []));
export const nested = (level, state, i) => level.rooms[state[i][0]].nests.some(([x, y]) => x === state[i][1] && y === state[i][2]);
export const isWon = (level, state) => eggs(level).every(i => nested(level, state, i));
/** An egg is worth 100, doubled for every gold room around it. */
export const worth = (level, state, i) => 100 * 2 ** insideOf(level, state, state[i][0]).filter(r => level.rooms[r].effect === 'gold').length;
export const score = (level, state) => eggs(level).reduce((sum, i) => sum + (nested(level, state, i) ? worth(level, state, i) : 0), 0);

/** Fewest steps to win (and to reach `goal`), searching at most `cap` states. */
export function solve(level, from, cap = 60000, goal = 0) {
  const code = s => { let k = ''; for (const p of s) k += String.fromCharCode(48 + p[0] * 49 + p[1] * 7 + p[2]); return k; };
  const seen = new Set([code(from)]), queue = [{ s: from, via: null, dir: '' }];
  for (let q = 0; q < queue.length && queue.length < cap; q++) {
    const at = queue[q];
    if (isWon(level, at.s)) {
      if (score(level, at.s) < goal) continue; // the level ends at the first win, so this path is spent
      let path = '', n = at;
      while (n.via) { path = n.dir + path; n = n.via; }
      return path;
    }
    for (const dir of 'nesw') {
      const s = move(level, at.s, dir);
      if (!s) continue;
      const k = code(s);
      if (!seen.has(k)) { seen.add(k); queue.push({ s, via: at, dir }); }
    }
  }
  return null;
}
export const start = level => level.things.map(t => t.at);
