import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from './chapters.js';
import { difficulty } from './difficulty.js';
import { isGolden, isWon, move, solve, start } from './logic.js';
import { LEVELS } from './levels.js';

const room = (size, effect = null, nests = []) => ({ size, walls: [], nests, effect });
/** You at 0,2 outside, with `things` placed after you. */
const level = (rooms, ...things) => ({ rooms: [room(5), ...rooms], things: [{ kind: 'you', at: [0, 0, 2] }, ...things] });
const egg = (...at) => ({ kind: 'egg', at });
const box = (r, ...at) => ({ kind: 'room', room: r, at });
const go = (l, path) => [...path].reduce((s, d) => move(l, s, d), start(l));

test('you push the whole row, until it hits a wall', () => {
  const l = level([], egg(0, 1, 2), egg(0, 2, 2));
  assert.deepEqual(go(l, 'ee'), [[0, 2, 2], [0, 3, 2], [0, 4, 2]]);
  assert.equal(move(l, go(l, 'ee'), 'e'), null);
});

test('a row of egg, egg, room goes along, then the eggs go in, up to the far wall', () => {
  const l = level([room(3)], egg(0, 1, 2), egg(0, 2, 2), box(1, 0, 3, 2));
  assert.deepEqual(go(l, 'e'), [[0, 1, 2], [0, 2, 2], [0, 3, 2], [0, 4, 2]], 'all three move');
  assert.deepEqual(go(l, 'ee'), [[0, 2, 2], [0, 3, 2], [1, 0, 1], [0, 4, 2]], 'the first egg goes in');
  assert.deepEqual(go(l, 'eee'), [[0, 3, 2], [1, 0, 1], [1, 1, 1], [0, 4, 2]], 'and is pushed along by the second');
  assert.deepEqual(go(l, 'eeee'), [[1, 0, 1], [1, 1, 1], [1, 2, 1], [0, 4, 2]], 'then you go in, pushing both');
  assert.equal(move(l, go(l, 'eeee'), 'e'), null);
});

test('eggs pushed through a room come out of the other side', () => {
  const l = { rooms: [room(5), room(3)], things: [{ kind: 'you', at: [1, 0, 1] }, egg(1, 1, 1), egg(1, 2, 1), box(1, 0, 1, 2)] };
  assert.deepEqual(go(l, 'e'), [[1, 1, 1], [1, 2, 1], [0, 2, 2], [0, 1, 2]]);
});

test('on ice, an egg slides along behind the room it pushed', () => {
  const l = { rooms: [room(7, 'ice'), room(3)], things: [{ kind: 'you', at: [0, 0, 3] }, egg(0, 1, 3), box(1, 0, 2, 3)] };
  assert.deepEqual(go(l, 'e'), [[0, 1, 3], [0, 5, 3], [0, 6, 3]]);
});

test('you push a free room, and walk into one that is stuck', () => {
  const free = level([room(3)], box(1, 0, 1, 2)), stuck = level([room(3)], box(1, 0, 4, 2));
  assert.deepEqual(go(free, 'e'), [[0, 1, 2], [0, 2, 2]]);
  assert.deepEqual(go(stuck, 'eeee')[0], [1, 0, 1]);
});

test('a pushed room scoops up a stuck egg, and goes inside a stuck room', () => {
  const scoop = level([room(3)], egg(0, 4, 2), box(1, 0, 3, 2));
  assert.deepEqual(go(scoop, 'eee').slice(1), [[1, 2, 1], [0, 4, 2]]);
  const nest = level([room(3), room(3)], box(1, 0, 3, 2), box(2, 0, 4, 2));
  assert.deepEqual(go(nest, 'eee')[1], [2, 0, 1]);
});

test('things pushed onto ice slide', () => {
  const l = level([room(3, 'ice')], egg(0, 3, 2), box(1, 0, 4, 2));
  assert.deepEqual(go(l, 'eee')[1], [1, 2, 1]);
});

test('nothing gets through a side with no doorway', () => {
  const shut = { ...room(3), shut: 'w' };
  const l = level([shut], egg(0, 1, 2), box(1, 0, 2, 2));
  l.rooms[0].walls.push([3, 2]);
  assert.equal(move(l, start(l), 'e'), null);
  shut.shut = 'e';
  assert.ok(move(l, start(l), 'e'));
});

test('honey pulls what is right behind you', () => {
  const l = { rooms: [room(5, 'honey')], things: [{ kind: 'you', at: [0, 2, 2] }, egg(0, 1, 2)] };
  assert.deepEqual(go(l, 'e'), [[0, 3, 2], [0, 2, 2]]);
  assert.deepEqual(go(l, 'n'), [[0, 2, 1], [0, 1, 2]], 'not when you turn away');
});

test('effects reach inside', () => {
  const ice = { rooms: [room(5, 'ice'), room(5)], things: [{ kind: 'you', at: [1, 0, 2] }, egg(1, 1, 2), box(1, 0, 2, 2)] };
  assert.deepEqual(go(ice, 'e')[1], [1, 4, 2]);
});

test('gold levels need the nest inside enough gold', () => {
  const l = { ...level([room(3, null, [[1, 1]]), room(3, 'gold'), room(3, 'gold')], egg(1, 1, 1), box(1, 2, 1, 1), box(2, 0, 3, 1), box(3, 0, 1, 4)), gold: 1 };
  assert.ok(isWon(l, start(l)));
  assert.ok(!isWon({ ...l, gold: 2 }, start(l)));
  assert.ok(!isGolden(l, start(l), 0));
});

test('every chapter is full, and every level can be solved', () => {
  assert.equal(LEVELS.length, CHAPTERS.length);
  LEVELS.forEach((list, c) => {
    assert.equal(list.length, CHAPTERS[c].count, CHAPTERS[c].name);
    for (const l of list) assert.ok(isWon(l, go(l, l.par)), CHAPTERS[c].name);
  });
});

test('each chapter climbs, and ends harder than the one before', () => {
  LEVELS.forEach((list, c) => {
    const hard = list.map(l => l.hard);
    assert.deepEqual(hard, [...hard].sort((a, b) => a - b), CHAPTERS[c].name);
    if (c) assert.ok(hard.at(-1) > LEVELS[c - 1].at(-1).hard, CHAPTERS[c].name);
  });
});

test('hard counts choices, not steps', () => {
  const nest = room(5, null, [[4, 2]]), straight = { rooms: [nest], things: [{ kind: 'you', at: [0, 0, 2] }, egg(0, 1, 2)] };
  const around = { rooms: [nest], things: [{ kind: 'you', at: [0, 4, 2] }, egg(0, 1, 3)] };
  assert.ok(difficulty(straight) < difficulty(around));
  assert.equal(difficulty({ rooms: [room(5, null, [[2, 2]])], things: [{ kind: 'you', at: [0, 2, 2] }, egg(0, 0, 0)] }), null);
});

test('no level appears twice', () => {
  const all = LEVELS.flat().map(l => JSON.stringify(l));
  assert.equal(new Set(all).size, all.length);
});

test('the solver finds a way', () => {
  const [l] = LEVELS[0];
  assert.equal(solve(l, start(l)).length, l.par.length);
});
