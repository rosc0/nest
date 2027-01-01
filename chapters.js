// The path through the game: what each chapter introduces, and how its levels are made.
// `recipes` are for make-levels.js. Each says how big the outside is, its effect, where
// the nests go, which rooms there are, and the shortest and longest answers to keep.
const red = { effect: null }, locked = { effect: null, doors: true };
const ice = { effect: 'ice' }, honey = { effect: 'honey' }, feather = { effect: 'feather' }, gold = { effect: 'gold' };

export const CHAPTERS = [
  { name: 'Hatchling', count: 6, says: 'Swipe to hop. Push the egg onto the nest.', recipes: [{ size: 5, eggs: 1, rooms: [], min: 4, max: 14 }] },
  { name: 'The red room', count: 14, says: 'Rooms are boxes. Push the egg at one and it goes in. You can push rooms too, or walk into a stuck one.', recipes: [{ size: 5, eggs: 1, rooms: [red], min: 4, max: 26 }] },
  { name: 'Two eggs', count: 22, says: 'More to carry. Look for the order that works.', recipes: [{ size: 5, eggs: 2, rooms: [red], min: 10, max: 34 }, { size: 5, eggs: 2, rooms: [red], outNests: 1, min: 10, max: 34 }] },
  { name: 'Shut doors', count: 24, says: 'Some sides have no doorway. Nothing gets in or out that way.', recipes: [{ size: 5, eggs: 1, rooms: [locked], min: 8, max: 30 }, { size: 5, eggs: 2, rooms: [locked], min: 12, max: 36 }] },
  { name: 'First frost', count: 16, says: 'Everything is ice. What you push keeps sliding until something stops it.', recipes: [{ size: 5, eggs: 1, outside: 'ice', rooms: [red], min: 5, max: 26 }, { size: 5, eggs: 2, outside: 'ice', rooms: [red], min: 9, max: 34 }] },
  { name: 'Ice room', count: 16, says: 'Now only the blue room is icy. Push something through it, or put another room inside.', recipes: [{ size: 5, eggs: 1, rooms: [red, ice], min: 9, max: 34 }, { size: 5, eggs: 2, rooms: [ice], min: 10, max: 34 }] },
  { name: 'Rooms in rooms', count: 24, says: 'Push one room at another and it goes inside, with everything in it.', recipes: [{ size: 5, eggs: 1, rooms: [red, red], nestedRooms: true, min: 9, max: 34 }, { size: 5, eggs: 1, rooms: [locked, locked], nestedRooms: true, min: 9, max: 36 }] },
  { name: 'Gold', count: 28, says: 'These nests only count inside a gold room. Get the red room in there, then bring the egg.', recipes: [{ size: 5, eggs: 1, rooms: [red, gold], gold: 1, min: 8, max: 38 }, { size: 6, eggs: 1, rooms: [red, gold], gold: 1, min: 14, max: 40 }] },
  { name: 'Honey', count: 16, says: 'It is sticky out here. Whatever is right behind you comes along when you hop away.', recipes: [{ size: 5, eggs: 1, outside: 'honey', rooms: [red], min: 5, max: 28 }, { size: 5, eggs: 2, outside: 'honey', rooms: [red], min: 9, max: 34 }] },
  { name: 'Honey room', count: 14, says: 'Only the amber room is sticky. It is good for getting things out of corners.', recipes: [{ size: 5, eggs: 1, rooms: [honey], min: 6, max: 34 }, { size: 5, eggs: 2, rooms: [honey], min: 10, max: 36 }] },
  { name: 'Light as a feather', count: 16, says: 'Everything is light. You can push a whole row, so rooms need a wall behind them before things go in.', recipes: [{ size: 5, eggs: 1, outside: 'feather', rooms: [red], min: 6, max: 30 }, { size: 5, eggs: 2, outside: 'feather', rooms: [red], min: 9, max: 34 }] },
  { name: 'Frozen gold', count: 16, says: 'Gold nests, on ice.', recipes: [{ size: 5, eggs: 1, outside: 'ice', rooms: [red, gold], gold: 1, min: 9, max: 40 }] },
  { name: 'Gold behind doors', count: 18, says: 'Gold nests, with some doorways shut.', recipes: [{ size: 5, eggs: 1, rooms: [locked, { ...gold, doors: true }], gold: 1, min: 10, max: 42 }] },
  { name: 'Sticky gold', count: 14, says: 'Gold nests, in honey.', recipes: [{ size: 5, eggs: 1, outside: 'honey', rooms: [red, gold], gold: 1, min: 8, max: 40 }] },
  { name: 'Floating gold', count: 12, says: 'Gold nests, and everything is light.', recipes: [{ size: 5, eggs: 1, outside: 'feather', rooms: [red, gold], gold: 1, min: 9, max: 42 }] },
  { name: 'Double gold', count: 16, says: 'These nests need gold inside gold.', recipes: [{ size: 6, eggs: 1, rooms: [red, gold, gold], gold: 2, min: 12, max: 46 }] },
  { name: 'The deep nest', count: 28, says: 'Everything you know, all at once.', recipes: [
    { size: 6, eggs: 2, rooms: [red, gold], gold: 1, min: 20, max: 60 },
    { size: 5, eggs: 1, outside: 'ice', rooms: [locked, { ...gold, doors: true }], gold: 1, min: 20, max: 60 },
    { size: 5, eggs: 1, outside: 'honey', rooms: [locked, { ...gold, doors: true }], gold: 1, min: 18, max: 60 },
    { size: 5, eggs: 1, rooms: [locked, honey, gold], gold: 1, min: 20, max: 60 },
  ] },
];
