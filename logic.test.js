import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from './chapters.js';
import { isGolden, isWon, move, solve, start } from './logic.js';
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

test('nothing gets through a side with no doorway', () => {
  const shut = { ...room(3), shut: 'w' };
  const l = level([shut], egg(0, 1, 2), box(1, 0, 2, 2));
  assert.equal(move(l, start(l), 'e'), null);
  assert.ok(move(level([{ ...room(3), shut: 'e' }], egg(0, 1, 2), box(1, 0, 2, 2)), start(l), 'e'));
});

test('honey pulls what is right behind you', () => {
  const l = { rooms: [room(5, 'honey')], things: [{ kind: 'you', at: [0, 2, 2] }, egg(0, 1, 2)] };
  assert.deepEqual(go(l, 'e'), [[0, 3, 2], [0, 2, 2]]);
  assert.deepEqual(go(l, 'n'), [[0, 2, 1], [0, 1, 2]], 'not when you turn away');
});

test('feathers let you push a row, and effects reach inside', () => {
  const l = { rooms: [room(5, 'feather')], things: [{ kind: 'you', at: [0, 0, 2] }, egg(0, 1, 2), egg(0, 2, 2)] };
  assert.deepEqual(go(l, 'e'), [[0, 1, 2], [0, 2, 2], [0, 3, 2]]);
  const ice = { rooms: [room(5, 'ice'), room(3)], things: [{ kind: 'you', at: [1, 0, 1] }, egg(1, 1, 1), box(1, 0, 2, 2)] };
  ice.rooms[1].walls.push([2, 1]);
  assert.equal(move(ice, start(ice), 'e'), null);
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

test('no level appears twice', () => {
  const all = LEVELS.flat().map(l => JSON.stringify(l));
  assert.equal(new Set(all).size, all.length);
});

test('the solver finds a way', () => {
  const [l] = LEVELS[0];
  assert.equal(solve(l, start(l)).length, l.par.length);
});
