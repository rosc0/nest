# Nest

A recursive sokoban roguelike in pixel art. You are a small bird pushing eggs onto nests, and every room is also a box: push it, walk into it, or put it inside another room.

## Play

- Swipe to hop, or use the arrow keys or WASD. Keep dragging to keep hopping.
- Push something at a room and it goes inside. Push a room at something and it scoops it up.
- A room you can't push, you walk into.
- After levels 2 and 4 you pick a room that joins every level from then on. Its effect reaches everything inside it, however deep:
  - **Gold:** each egg is worth double. Gold in gold doubles again.
  - **Ice:** anything you push inside slides until it hits something.
  - **Feather:** everything is light, so you can push whole rows.
- A level ends as soon as every egg is on a nest, so nest your rooms first if you want the bigger score.
- Undo (`Z`), restart and hints are free.

## Levels

A run is seven levels. Each is picked at random from `levels.js`, from the set that matches the rooms you chose. There are 40 in all, four for each combination.

`make-levels.js` makes them. It scatters things at random and keeps a level only if the solver finds a way through. To make more:

```
npm run levels 20
```

Most kinds are quick, but levels where a feather room matters, or where two gold rooms nest, are rare and can take a while to find.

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
- `levels.js`: the levels, with their answers.
- `make-levels.js`: makes `levels.js`.
- `logic.test.js`: tests, including that every level can be solved.
- `game.js`: drawing, touch, the camera and the run.
- `index.html`: the page and its styles.
