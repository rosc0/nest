// How hard a level is to work out, which is not the same as how long it is. Used by
// make-levels.js and the tests, not by the game.
//
// Look at the nearest positions you can reach, as many as `cap`. Then follow a best
// answer, one push at a time. At each push count what else you could have pushed: the more
// there is, and the fewer that help, the harder the choice. Options that leave you stuck, or so far off that no way on
// turns up in the search, count double.
// Carrying on with the push you just made is no choice at all, so long straight pushes
// are free, and so is walking.
import { isWon, move, start } from './logic.js';

const DIRS = 'nesw';

/** How hard the level is, or null if there is no answer within `cap` positions. */
export function difficulty(level, cap = 40000) {
  const size = 260 ** (level.things.length - 1);
  const code = state => { let k = 0; for (const p of state) k = k * 260 + p[0] * 49 + p[2] * 7 + p[1]; return k; };
  const states = [start(level)], codes = [code(states[0])], ids = new Map([[codes[0], 0]]), next = [], won = [];
  for (let q = 0; q < states.length; q++) {
    if (isWon(level, states[q])) won.push(q);
    if (won.at(-1) === q || states.length > cap) { next.push([-1, -1, -1, -1]); continue; }
    next.push([...DIRS].map(dir => {
      const s = move(level, states[q], dir);
      if (!s) return -1;
      const k = code(s);
      let id = ids.get(k);
      if (id === undefined) { id = states.length; ids.set(k, id); states.push(s); codes.push(k); }
      return id;
    }));
  }
  if (!won.length) return null;
  const isPush = (a, b) => codes[a] % size !== codes[b] % size;

  // Pushes left from every position, working back from the wins. Walking costs nothing.
  const back = states.map(() => []), left = new Array(states.length).fill(Infinity);
  next.forEach((list, a) => list.forEach(b => { if (b >= 0) back[b].push(a); }));
  for (const w of won) left[w] = 0;
  for (let at = won, d = 0; at.length; d++) {
    const later = [];
    for (let q = 0; q < at.length; q++) {
      if (left[at[q]] < d) continue;
      for (const a of back[at[q]]) {
        const cost = d + (isPush(a, at[q]) ? 1 : 0);
        if (cost < left[a]) { left[a] = cost; (cost > d ? later : at).push(a); }
      }
    }
    at = later;
  }

  let here = 0, going = -1, hard = 0;
  while (left[here]) {
    const on = going < 0 ? -1 : next[here][going];
    if (on >= 0 && isPush(here, on) && left[on] === left[here] - 1) { here = on; continue; }
    const seen = new Set([here]), walk = [here], options = new Map();
    for (const a of walk) next[a].forEach((b, dir) => {
      if (b < 0) return;
      if (isPush(a, b)) options.set(b, dir); else if (!seen.has(b)) { seen.add(b); walk.push(b); }
    });
    const all = [...options.keys()], good = all.filter(b => left[b] === left[here] - 1), dead = all.filter(b => left[b] === Infinity);
    hard += Math.log2((all.length + dead.length) / good.length);
    here = good[0]; going = options.get(here);
  }
  return Math.round(hard * 10) / 10;
}
