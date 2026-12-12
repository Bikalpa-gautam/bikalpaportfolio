# bikalpagautam.com.np

Personal site of Bikalpa Gautam. Plain HTML, CSS and JavaScript modules, no build step. The repository root is the GitHub Pages site; keep `CNAME`.

Run locally with `python3 -m http.server 8000` and open http://localhost:8000.

## Layout

The front page is a small three.js world (three 0.170 from jsDelivr, no 3D model files). Everything else lives in the menu.

| File | What it does |
|---|---|
| `index.html`, `css/world.css` | Entry gate, HUD, menu, side panel, travel screen, assistant |
| `js/world/app.js` | Renderer, sky, day and night, labels, minimap, menu and panels, sound, controls |
| `js/world/maps.js` | Zürich and Pokhara: height fields, colours, buildings, boats, tram, paragliders, the ETH terrace installations |
| `js/world/player.js` | Walker and paraglider, third-person camera that avoids buildings |
| `js/world/common.js` | Noise, terrain mesh, water, trees, houses, clouds, stars, prayer flags |
| `js/world/content.js` | Work list and the about line |
| `lab.html`, `css/lab.css`, `js/lab-*.js` | The three explorables |

Controls: WASD or arrows to walk, drag to look, Shift to run, Space to jump (or climb while flying), F to paraglide, E to open a place, N for night, M for the menu. Touch devices get a joystick.

## The explorables

- **Three-storey frame.** Unit floor masses, equal storey stiffness scaled so mode 1 is about 1.2 Hz, 2% Rayleigh damping, semi-implicit Euler with 8 substeps per frame. Eigenpairs come from a Jacobi rotation, so the frequencies update when floor 1 is "damaged".
- **Footbridge.** Steady-state single-mode response with the textbook dynamic amplification factor, f₁ = 2.0 Hz. Illustrative, not the Laval data.
- **El Uvito.** `assets/terrain.bin` is a 160 × 89 grid, 8-bit between 1883.69 and 2810.54 m, from the 2024 Medellín terrain model used in the El Uvito project. `assets/uvito.json` holds building-detection centres for 2010, 2019 and 2021 and stream lines in grid coordinates. The water level is a bathtub fill.

## The assistant

`js/bot.js` answers from the notes in `js/kb.js`. It always has a BM25 keyword search. When the page can load them, it adds:

- **all-MiniLM-L6-v2** (`models/Xenova/all-MiniLM-L6-v2`, 23 MB, Apache-2.0) for semantic matching. Note embeddings are precomputed in `models/kb-emb.json` (int8).
- **SmolLM2-135M-Instruct** (`models/HuggingFaceTB/SmolLM2-135M-Instruct`, q8, ≈137 MB in three chunks under 100 MB, Apache-2.0), only if the visitor ticks "Write answers". It rewrites the best note in one or two sentences and the original note stays one click away.

Both run with transformers.js 3.8.1 from jsDelivr. Files in `models/` are used first; if they are missing, the same models load from the Hugging Face Hub. Nothing typed into the chat leaves the browser.

**After editing `js/kb.js`, regenerate `models/kb-emb.json`** (otherwise the page re-embeds the notes on every visit):

```bash
npm i @huggingface/transformers@3.8.1
node tools/embed-kb.mjs
```

Do not use Git LFS for `models/`: GitHub Pages would serve the pointer files.

## Credits

Inter (`assets/inter-LICENSE.txt`), Natural Earth land outlines (`assets/THIRD-PARTY.txt`), project images from the credited academic projects.
