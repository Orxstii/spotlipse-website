# Spotlipse prototype

The opening and the first transitions from the design plan: collage → dictionary → Myréa → Tirana.
The current site in the repo root is not affected.

    npm install
    npm run dev       # http://localhost:4330
    npm run build     # static files in dist/

- `src/scripts/main.ts`: the scroll timeline. Times are in screens of scrolling.
- `src/scripts/gl.ts`: the paper rip and the leaf-shadow skyline (WebGL 2, no 3D library).
- `src/scripts/textures.ts`: paper grain, folds, leaves and the paper city.
- `src/lib/art.ts`: stand-in dial, sun, clouds and stars, to be replaced with the original cut-outs.

Reduced motion, missing WebGL 2 and very short windows all get a plain scrolling page.
