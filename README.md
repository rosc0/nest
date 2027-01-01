# Nest

A recursive sokoban in pixel art. You are a small bird pushing eggs onto nests, and every room is also a box: push it, walk into it, or put it inside another room. There are 300 levels, one after the other, with a new idea every chapter.

## Play

- Swipe to hop, or use the arrow keys or WASD. Keep dragging to keep hopping.
- Push something at a room and it goes inside. Push a room at something and it scoops it up.
- A room you can't push, you walk into.
- Undo (`Z`), restart and hints are free. The menu can skip a level or go back one.

Your place is kept in the browser.

## Ideas, in the order they arrive

- **Shut doors:** nothing gets in or out of a side with no doorway.
- **Ice:** things you push slide until something stops them.
- **Rooms in rooms:** push one room into another, with everything in it.
- **Gold:** the nests only count inside a gold room, and later inside two.
- **Honey:** whatever is right behind you comes along.
- **Feather:** everything is light, so you can push whole rows.

An effect reaches everything inside it, however deep. Ice, honey and feather first cover the whole outside, then turn up as single rooms or mixed with gold.

## Levels

`chapters.js` is the path: each chapter's name, what it says, how many levels it has, and recipes for making them. `make-levels.js` follows the recipes. It scatters things at random and keeps a level only if the solver gets through it in a good number of steps and the new idea really matters: take the ice away, say, and the answer has to change. Each chapter then keeps an even spread, sorted from easy to hard.

To add a chapter or more levels, edit `chapters.js` and run:

```
npm run levels 4
```

The number is the most minutes to spend on each chapter. Everything took about seven minutes on two cores.

## Run it

There is no build step and nothing to install. The page uses JavaScript modules, so it needs a local server:

```
npm start
```

Then open http://localhost:8000. `npm start` uses Python 3; any static file server works.

## Test

```
npm test
```

## Put it online

GitHub Pages is free for public repos only. Make the repo public, set Settings > Pages > Source to GitHub Actions, then run the "Test and deploy" workflow. After that every push to `main` deploys.

## Files

- `logic.js`: the rules and the solver, as plain functions.
- `chapters.js`: the path through the game.
- `levels.js`: the levels, with their answers.
- `make-levels.js`: makes `levels.js`.
- `logic.test.js`: tests, including that every level can be solved.
- `game.js`: drawing, touch, the camera and the run.
- `index.html`: the page and its styles.
