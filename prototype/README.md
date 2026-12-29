# Spotlipse website

One scrolling page: collage → dictionary → Myréa → Tirana → Yume → 2006 → Maradona → the logo → founder → eclipse and contact.
Merging to `main` publishes it. The page it replaces is still in the repo root (`index.html`).

    npm install
    npm run dev       # http://localhost:4330
    npm run build     # static files in dist/

- `src/scripts/main.ts`: the scroll timeline. Times are in screens of scrolling.
- `src/scripts/gl.ts`: the paper rip, skyline, planet, engraving and eclipse (WebGL 2, no 3D library).
- `src/scripts/textures.ts`: paper grain, folds, leaves and the paper city.
- `src/lib/art.ts`: stand-in dial, sun, clouds and stars, to be replaced with the original cut-outs.

The Yume and 2006 pictures live in `placeholder/`, which git ignores. Without that folder the page still
builds and runs, with plain glows and a plain gold disc in their place.

Reduced motion, missing WebGL 2 and very short windows all get a plain scrolling page.
