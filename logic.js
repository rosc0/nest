// Nest: the rules. Rooms are boxes: push them, walk into them, put them in each other.
// A level is { rooms, things }. Room 0 is the outside. things[0] is you; then
// eggs and room boxes. Each thing is at [room, x, y]. A state is that list of places.
//
// A room can have an effect, which reaches everything inside it, however deep:
//   ice      things you push slide until something stops them
//   honey    things stick to you, so you pull what is right behind you
//   feather  everything is light, so you can push whole rows
//   gold     eggs inside turn golden
// The outside can have one too. `shut` lists the sides of a room with no doorway.
// `gold` on a level is how many gold rooms an egg must be inside to count.
export const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

const BACK = { n: 's', s: 'n', e: 'w', w: 'e' };
const wayOf = ([dx, dy]) => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');
export const isOpen = (level, room, side) => !level.rooms[room].shut?.includes(side);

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
  if (!r || (d[0] ? y : x) !== mid(size) || !isOpen(level, r, wayOf(d))) return null;
  return stepFrom(level, state, state[boxOf(level, r)], d);
}

const isFree = (level, state, cell) => !!cell && !wallAt(level, ...cell) && find(state, ...cell) < 0;

/** Put thing `i` into a cell, shoving or entering whatever is there. Changes `state` only on success. */
function into(level, state, i, cell, d, pushed, depth = 0, entering = false) {
  if (!cell || depth > 6 || wallAt(level, ...cell)) return false;
  const o = find(state, ...cell);
  if (o < 0 || o === i) { state[i] = cell; return true; }
  if (o === 0) return false;
  // Shove it along. One thing at a time, unless a feather room makes it all light,
  // or an egg is pushing a room with an empty cell behind it, or going into a room
  // with another egg in the doorway.
  const eggCan = level.things[i].kind === 'egg' && (level.things[o].kind === 'room' ? isFree(level, state, stepFrom(level, state, cell, d)) : entering);
  if (pushed < 1 || eggCan || feels(level, state, cell[0], 'feather')) {
    const copy = state.slice();
    if (into(level, copy, o, stepFrom(level, copy, copy[o], d), d, pushed + 1, depth + 1)) {
      copy.forEach((p, k) => { state[k] = p; });
      if (find(state, ...cell) < 0) { state[i] = cell; return true; }
    }
  }
  // Or go inside it.
  if (level.things[o].kind === 'room') {
    const r = level.things[o].room, copy = state.slice();
    if (isOpen(level, r, BACK[wayOf(d)]) && !insideOf(level, state, cell[0]).includes(r) && into(level, copy, i, [r, ...doorIn(level.rooms[r].size, d)], d, pushed, depth + 1, true)) {
      copy.forEach((p, k) => { state[k] = p; });
      return true;
    }
  }
  // Or, if a room is the thing moving, it scoops up what's in the way.
  if (i && level.things[i].kind === 'room') {
    const r = level.things[i].room, back = [-d[0], -d[1]], copy = state.slice();
    if (isOpen(level, r, wayOf(d)) && into(level, copy, o, [r, ...doorIn(level.rooms[r].size, back)], back, pushed, depth + 1, true)) {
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
  // In honey, whatever was right behind you comes along.
  const [room, x, y] = state[0];
  if (next[0][0] === room && feels(level, state, room, 'honey')) {
    const behind = find(next, room, x - d[0], y - d[1]);
    if (behind > 0 && next[behind] === state[behind] && find(next, room, x, y) < 0) next[behind] = [room, x, y];
  }
  // On ice, things you push keep sliding until something stops them. Go round again
  // after any slide, so an egg follows the room it pushed.
  for (let slid = true; slid;) {
    slid = false;
    for (let i = 1; i < next.length; i++) {
      if (next[i] === state[i] || !feels(level, next, next[i][0], 'ice')) continue;
      for (;;) {
        const [r, x, y] = next[i], cell = [r, x + d[0], y + d[1]], size = level.rooms[r].size;
        if (cell[1] < 0 || cell[2] < 0 || cell[1] >= size || cell[2] >= size || !isFree(level, next, cell)) break;
        next[i] = cell;
        slid = true;
      }
    }
  }
  return next;
}

export const onNest = (level, state, i) => level.rooms[state[i][0]].nests.some(([x, y]) => x === state[i][1] && y === state[i][2]);
/** True if this room is inside as many gold rooms as the level asks for. */
export const isGolden = (level, state, room) => insideOf(level, state, room).filter(r => level.rooms[r].effect === 'gold').length >= (level.gold ?? 1);
/** An egg is home when it is on a nest, and golden if the level asks for that. */
export const isHome = (level, state, i) => onNest(level, state, i) && (!level.gold || isGolden(level, state, state[i][0]));
export const isWon = (level, state) => level.things.every((t, i) => t.kind !== 'egg' || isHome(level, state, i));
export const start = level => level.things.map(t => t.at);

/** Fewest steps to win, as a string like 'neesw', searching at most `cap` positions. */
export function solve(level, from, cap = 60000) {
  const code = state => { let k = 0; for (const p of state) k = k * 260 + p[0] * 49 + p[2] * 7 + p[1]; return k; };
  const seen = new Set([code(from)]), queue = [{ state: from, via: null, dir: '' }];
  for (let q = 0; q < queue.length && queue.length < cap; q++) {
    const at = queue[q];
    if (isWon(level, at.state)) {
      let path = '', n = at;
      while (n.via) { path = n.dir + path; n = n.via; }
      return path;
    }
    for (const dir of 'nesw') {
      const state = move(level, at.state, dir);
      if (!state) continue;
      const k = code(state);
      if (!seen.has(k)) { seen.add(k); queue.push({ state, via: at, dir }); }
    }
  }
  return null;
}
