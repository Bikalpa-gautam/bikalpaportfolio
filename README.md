# Bikalpa Gautam

[Public portfolio](https://www.bikalpagautam.com.np/) · A static site built with plain JavaScript, Canvas, SVG and CSS. No build step, accounts, tracking or external runtime services.

Serve this folder with `python3 -m http.server 8000` and open [localhost](http://localhost:8000). Use Node 22.12+ to run `node checks.mjs`. The checks cover the beam equations, representative guide questions, file references and domain.

- `index.html` and `cv.html` contain the main page and a print-friendly public CV. Match changes to project links with the keys in `projects.js`.
- `landscape.js` draws the three places from geometric primitives and seeded detail. Only the moving sprites and composited layers redraw during playback. Reduced motion starts paused. Interface sounds are opt-in.
- `beam.js` evaluates a simply supported Euler–Bernoulli beam with a point load. Vertical displacement is exaggerated. It illustrates static behaviour and does not reproduce the Laval dynamic study.
- [Pico](model/) is a locally trained neural intent classifier with retrieval fallback and written replies. The training code, weights and examples are in the repository.
- `flight.js` adds the balloon flight, nine stars, day and night controls and weather. Use arrows, WASD or touch to fly. Escape lands the balloon.
- `play.js`, `city.js` and `rally.js` contain the shake table, Carbon city, table tennis and the postcard maker. The skyline is an illustrative oscillator. The city challenge applies Group K’s four equal-resistance insulation options to imaginary 100 m² wall units. Storage and upfront emissions remain separate.
- `instruments.js` contains the soil trial comparison, a one-dimensional extrapolation example and the drawing loupe. The beam demo lives inside the Unity project. Old links to #lab open it there.
- `relief.js` projects a height field and overlays stream paths and approximate building locations. `assets/uvito.json` contains footprint vertex means and river lines from the El Uvito project in the reduced grid’s coordinates. The dates change building detections only. The 2024 land surface stays fixed.
- `assets/terrain.bin` is a 160 × 89 quantised elevation grid derived from the [El Uvito project](https://github.com/Bikalpa-gautam/Third-Semester-Project) using the 2024 Medellín terrain model. The project preview uses illustrative colours. The original live tool contains the full map layers and attribution.
- Unity captures, the carport detail and Group K lab and building figures come from the credited academic projects. The font licence is in `assets/inter-LICENSE.txt`. Globe data and code credits are in `assets/THIRD-PARTY.txt`.

The repository root is the Pages site. Keep the existing CNAME when updating it.
