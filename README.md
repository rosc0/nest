# Nest

A recursive sokoban in pixel art. You are a small bird pushing eggs onto nests, and every room is also a box: push it, walk into it, or put it inside another room. There are 180 levels, one after the other, with a new idea every chapter.

## Play

- Swipe to hop, or use the arrow keys or WASD. One swipe is one hop; keep your finger down to keep hopping.
- Push an egg at a room and the room moves too, if there is an empty cell behind it. If not, the egg goes inside, pushing along any egg in the doorway.
- Push a room at an egg and it scoops it up. Push a room at a room and it goes inside.
- A room you can't push, you walk into.
- Undo (`Z`, or tap with two fingers), restart and hints are free. The menu can skip a level or go back one.

Your place is kept in the browser.

## Ideas, in the order they arrive

- **Honey:** whatever is right behind you comes along.
- **Feather:** everything is light, so you can push whole rows.
- **Ice:** things you push slide until something stops them.
- **Shut doors:** nothing gets in or out of a side with no doorway.
- **Rooms in rooms:** push one room into another, with everything in it.
- **Gold:** the nests only count inside a gold room, and later inside two.

An effect reaches everything inside it, however deep. Ice, honey and feather first cover the whole outside, then turn up as single rooms or mixed with gold.

## Levels

`chapters.js` is the path: each chapter's name, what it says, how many levels it has, how hard its last level should be (`peak`), and recipes for making them. A chapter opens with three easy levels to learn on, then climbs to its peak. Each peak is higher than the last.

Hard means hard to work out, not long. `difficulty.js` follows a best answer and counts, at each push, how many other pushes you could have made and how few of them help. Ones that leave you stuck count double.

`make-levels.js` keeps the levels that still fit the path and fills the gaps. It scatters things at random, or changes one thing in a good level to make it harder. A level counts only if the new idea really matters: take the ice away, say, and the answer has to change.

After changing the rules, the chapters or the peaks, run:

```
npm run levels 5
```

The number is the most minutes to spend on each chapter. All of them take about half an hour on two cores.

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
- `difficulty.js`: how hard a level is.
- `make-levels.js`: makes `levels.js`.
- `logic.test.js`: tests, including that every level can be solved.
- `game.js`: drawing, touch, the camera and the run.
- `index.html`: the page and its styles.
