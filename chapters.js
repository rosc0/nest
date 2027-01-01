// The path through the game: what each chapter introduces, and how its levels are made.
// `peak` is how hard its last level should be, as measured by difficulty.js.
// `recipes` are for make-levels.js. Each says how big the outside is, its effect, where
// the nests go, which rooms there are, and the shortest and longest answers to keep.
const red = { effect: null }, locked = { effect: null, doors: true };
const ice = { effect: 'ice' }, honey = { effect: 'honey' }, feather = { effect: 'feather' }, gold = { effect: 'gold' };

export const CHAPTERS = [
  { name: 'Hatchling', count: 5, peak: 6, says: 'Swipe to hop. Push the egg onto the nest.', recipes: [{ size: 5, eggs: 1, rooms: [], min: 4, max: 24 }] },
  { name: 'The red room', count: 10, peak: 10, says: 'Rooms are boxes. You or the egg can push one. If it is stuck, you go inside instead.', recipes: [{ size: 5, eggs: 1, rooms: [red], min: 4, max: 34 }] },
  { name: 'Two eggs', count: 12, peak: 13, says: 'More to carry. Look for the order that works.', recipes: [{ size: 5, eggs: 2, rooms: [red], min: 8, max: 40 }, { size: 5, eggs: 2, rooms: [red], outNests: 1, min: 8, max: 40 }] },
  { name: 'Honey', count: 10, peak: 14, says: 'It is sticky out here. Whatever is right behind you comes along when you hop away.', recipes: [{ size: 5, eggs: 1, outside: 'honey', rooms: [red], min: 5, max: 36 }, { size: 5, eggs: 2, outside: 'honey', rooms: [red], min: 9, max: 40 }] },
  { name: 'Honey room', count: 9, peak: 15, says: 'Only the amber room is sticky. It is good for getting things out of corners.', recipes: [{ size: 5, eggs: 1, rooms: [honey], min: 6, max: 38 }, { size: 5, eggs: 2, rooms: [honey], min: 10, max: 42 }] },
  { name: 'Light as a feather', count: 10, peak: 16, says: 'Everything is light. You can push a whole row, so rooms need a wall behind them before things go in.', recipes: [{ size: 5, eggs: 1, outside: 'feather', rooms: [red], min: 6, max: 38 }, { size: 5, eggs: 2, outside: 'feather', rooms: [red], min: 9, max: 42 }] },
  { name: 'First frost', count: 11, peak: 17, says: 'Everything is ice. What you push keeps sliding until something stops it.', recipes: [{ size: 5, eggs: 1, outside: 'ice', rooms: [red], min: 5, max: 38 }, { size: 5, eggs: 2, outside: 'ice', rooms: [red], min: 9, max: 42 }] },
  { name: 'Shut doors', count: 12, peak: 18, says: 'Some sides have no doorway. Nothing gets in or out that way.', recipes: [{ size: 5, eggs: 1, rooms: [locked], min: 8, max: 44 }, { size: 5, eggs: 2, rooms: [locked], min: 12, max: 46 }] },
  { name: 'Ice room', count: 11, peak: 19, says: 'Now only the blue room is icy. Push something through it, or put another room inside.', recipes: [{ size: 5, eggs: 1, rooms: [red, ice], min: 8, max: 44 }, { size: 5, eggs: 2, rooms: [ice], min: 9, max: 44 }] },
  { name: 'Rooms in rooms', count: 13, peak: 20, says: 'Push one room at another and it goes inside, with everything in it.', recipes: [{ size: 5, eggs: 1, rooms: [red, red], nestedRooms: true, min: 8, max: 44 }, { size: 5, eggs: 1, rooms: [locked, locked], nestedRooms: true, min: 9, max: 46 }] },
  { name: 'Gold', count: 13, peak: 21, says: 'These nests only count inside a gold room. Get the red room in there, then bring the egg.', recipes: [{ size: 5, eggs: 1, rooms: [red, gold], gold: 1, min: 8, max: 46 }, { size: 6, eggs: 1, rooms: [red, gold], gold: 1, min: 14, max: 46 }] },
  { name: 'Sticky gold', count: 9, peak: 22, says: 'Gold nests, in honey.', recipes: [{ size: 5, eggs: 1, outside: 'honey', rooms: [red, gold], gold: 1, min: 8, max: 46 }] },
  { name: 'Floating gold', count: 9, peak: 23, says: 'Gold nests, and everything is light.', recipes: [{ size: 5, eggs: 1, outside: 'feather', rooms: [red, gold], gold: 1, min: 9, max: 46 }] },
  { name: 'Double gold', count: 10, peak: 23.5, says: 'These nests need gold inside gold.', recipes: [{ size: 5, eggs: 1, rooms: [red, gold, gold], gold: 2, min: 10, max: 60 }, { size: 5, eggs: 1, rooms: [locked, { ...gold, doors: true }, gold], gold: 2, min: 12, max: 60 }] },
  { name: 'Frozen gold', count: 10, peak: 24, says: 'Gold nests, on ice.', recipes: [{ size: 5, eggs: 1, outside: 'ice', rooms: [red, gold], gold: 1, min: 9, max: 50 }] },
  { name: 'Gold behind doors', count: 10, peak: 25, says: 'Gold nests, with some doorways shut.', recipes: [{ size: 5, eggs: 1, rooms: [locked, { ...gold, doors: true }], gold: 1, min: 10, max: 54 }] },
  { name: 'The deep nest', count: 16, peak: 29, says: 'Everything you know, all at once.', recipes: [
    { size: 6, eggs: 2, rooms: [red, gold], gold: 1, min: 14, max: 64 },
    { size: 5, eggs: 1, outside: 'ice', rooms: [locked, { ...gold, doors: true }], gold: 1, min: 14, max: 64 },
    { size: 5, eggs: 1, outside: 'honey', rooms: [locked, { ...gold, doors: true }], gold: 1, min: 14, max: 64 },
    { size: 5, eggs: 1, rooms: [locked, honey, gold], gold: 1, min: 14, max: 64 },
    { size: 5, eggs: 1, outside: 'ice', rooms: [red, gold, gold], gold: 2, min: 14, max: 64 },
  ] },
];
