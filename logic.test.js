import test from 'node:test';
import assert from 'node:assert/strict';
import { isWon, move, score, solve, start, worth } from './logic.js';
import { LEVELS } from './levels.js';

const room = (size, effect = null, nests = []) => ({ size, walls: [], nests, effect });
/** You at 0,2 outside, with `things` placed after you. */
const level = (rooms, ...things) => ({ rooms: [room(5), ...rooms], things: [{ kind: 'you', at: [0, 0, 2] }, ...things] });
const egg = (...at) => ({ kind: 'egg', at });
const box = (r, ...at) => ({ kind: 'room', room: r, at });
const go = (l, path) => [...path].reduce((s, d) => move(l, s, d), start(l));

test('you push one thing at a time', () => {
  const l = level([], egg(0, 1, 2));
  assert.deepEqual(go(l, 'e'), [[0, 1, 2], [0, 2, 2]]);
  assert.equal(move(level([], egg(0, 1, 2), egg(0, 2, 2)), start(level([], egg(0, 1, 2), egg(0, 2, 2))), 'e'), null);
});

test('an egg pushed at a room goes in through the doorway', () => {
  const l = level([room(3)], egg(0, 1, 2), box(1, 0, 2, 2));
  assert.deepEqual(go(l, 'e')[1], [1, 0, 1]);
});

test('you push a free room, and walk into one that is stuck', () => {
  const free = level([room(3)], box(1, 0, 1, 2)), stuck = level([room(3)], box(1, 0, 4, 2));
  assert.deepEqual(go(free, 'e'), [[0, 1, 2], [0, 2, 2]]);
  assert.deepEqual(go(stuck, 'eeee')[0], [1, 0, 1]);
});

test('a pushed room scoops up an egg, and goes inside another room', () => {
  const scoop = level([room(3)], egg(0, 2, 2), box(1, 0, 1, 2));
  assert.deepEqual(go(scoop, 'e')[1], [1, 2, 1]);
  const nest = level([room(3), room(3)], box(1, 0, 1, 2), box(2, 0, 2, 2));
  assert.deepEqual(go(nest, 'e')[1], [2, 0, 1]);
});

test('things pushed onto ice slide', () => {
  const l = level([room(3, 'ice')], egg(0, 1, 2), box(1, 0, 2, 2));
  assert.deepEqual(go(l, 'e')[1], [1, 2, 1]);
});

test('gold doubles, and doubles again inside more gold', () => {
  const l = level([room(3, 'gold'), room(3, 'gold')], egg(1, 1, 1), box(1, 0, 3, 3), box(2, 0, 3, 1));
  assert.equal(worth(l, start(l), 1), 200);
  const both = level([room(3, 'gold'), room(3, 'gold')], egg(1, 1, 1), box(1, 2, 1, 1), box(2, 0, 3, 1));
  assert.equal(worth(both, start(both), 1), 400);
});

test('every level can be solved, and its best score reached', () => {
  for (const [kind, list] of Object.entries(LEVELS)) {
    assert.ok(list.length, kind);
    for (const l of list) {
      assert.ok(isWon(l, go(l, l.par)), kind);
      if (l.best) assert.equal(score(l, go(l, l.bestPath)), l.best, kind);
    }
  }
});

test('the solver finds a way', () => {
  const [l] = LEVELS.intro;
  assert.equal(solve(l, start(l)).length, l.par.length);
});
