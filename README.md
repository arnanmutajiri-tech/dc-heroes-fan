# SIXFOLD

A fan-made scroll film for six DC heroes. Not affiliated with DC Comics or Warner Bros.

Live at https://dc-heroes-fan.vercel.app

- One long page: the entrance and hero choice (`src/home.js`), then six chapters in turn, each with two films, a hands-on scene and the file. `/superman`, `/wonder` and so on jump to that chapter.
- `src/heroes.mjs` holds all the text and `src/build.mjs` writes `site/index.html`. `src/films.js` draws the coded films, `src/moments.js` the hands-on scenes, `src/pass.js` the crossing between two heroes, and `src/app.js` runs the scrolling.
- Films and pictures load when you get close and are let go when you are far away (`tend` in `src/app.js`).
- Keys: 1 to 6 jump to a hero, F is full view.
- Build with `npm install` then `npm run build`. On Vercel, set the root directory to `site` with no build command.
