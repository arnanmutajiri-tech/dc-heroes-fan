# SIXFOLD

A fan-made scroll film for six DC heroes. Not affiliated with DC Comics or Warner Bros.

Live at https://dc-heroes-fan.vercel.app

- `/` is the entrance (`src/home.js`), then one page per hero: two films, a hands-on scene, the file.
- `src/heroes.mjs` holds all the text, `src/build.mjs` writes the seven pages in `site/`, `src/films.js` draws the coded films, `src/moments.js` the hands-on scenes and `src/app.js` runs the scrolling.
- Keys: 1 to 6 jump to a hero, F is full view.
- Build with `npm install` then `npm run build`. On Vercel, set the root directory to `site` with no build command.
