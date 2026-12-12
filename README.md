# Bikalpa Gautam

[Public portfolio](https://www.bikalpagautam.com.np/) · A static site built with plain JavaScript, Canvas, SVG and CSS. No build step, accounts, tracking or external runtime services.

Serve this folder with `python3 -m http.server 8000` and open [localhost](http://localhost:8000). Use Node 22.12+ to run `node checks.mjs`. The checks cover the beam equations, representative guide questions, file references and domain.

- `index.html` and `cv.html` contain the main page and a print-friendly public CV. Match changes to project links with the keys in `projects.js`.
- `landscape.js` draws the three places from geometric primitives and seeded detail. Only the moving sprites and composited layers redraw during playback. Reduced motion starts paused. Interface sounds are opt-in.
- `beam.js` evaluates a simply supported Euler–Bernoulli beam with a point load. Vertical displacement is exaggerated. It illustrates static behaviour and does not reproduce the Laval dynamic study.
- `pico.js` builds a nearest-neighbour question matcher locally from example questions. It uses weighted word and character trigram features, cosine similarity and a minimum match score. Update the examples and the curated replies together and add test questions. It does not use an LLM, an API key or visitor storage.
- `assets/terrain.bin` is a 160 × 89 quantised elevation grid derived from the [El Uvito project](https://github.com/Bikalpa-gautam/Third-Semester-Project) using the 2024 Medellín terrain model. The project preview uses illustrative colours. The original live tool contains the full map layers and attribution.
- Unity captures, the carport detail and Group K lab and building figures come from the credited academic projects. The font licence is in `assets/inter-LICENSE.txt`. Globe data and code credits are in `assets/THIRD-PARTY.txt`.

The repository root is the Pages site. Keep the existing CNAME when updating it.
