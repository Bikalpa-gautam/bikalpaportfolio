# bikalpagautam.com.np

Personal site of Bikalpa Gautam. Plain HTML, CSS and JavaScript modules, no build step. The repository root is the GitHub Pages site; keep `CNAME`.

Run locally with `python3 -m http.server 8000` and open http://localhost:8000.

## Layout

| Sheet | Section | File |
|---|---|---|
| 00 | Boot screen, cursor, scroll effects | `js/main.js` |
| 01 | Hero: the name as a spring lattice, coloured by axial strain | `js/hero.js` |
| 02 | Selected work: pinned horizontal rail and project pages (`#el-uvito`, `#unity`, …) | `js/work.js` |
| 03 | Lab: three explorables on a paper background | `js/lab-frame.js`, `js/lab-bridge.js`, `js/lab-terrain.js` |
| 04 | Route: scroll-driven great-circle map with an odometer | `js/route.js` |
| 05 | Index: publications, honours, positions, repositories | `js/work.js` |
| 06 | Contact | `index.html` |

Styles are in `css/site.css`. The CV is `cv.html` (prints to A4).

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
