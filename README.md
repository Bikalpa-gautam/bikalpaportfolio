# bikalpagautam.com.np

Personal site of Bikalpa Gautam. Plain HTML, CSS and JavaScript modules, no build step. The repository root is the GitHub Pages site; keep `CNAME`.

Run locally with `python3 -m http.server 8000` and open http://localhost:8000.

## Layout

The front page is a three.js world (three 0.170 from jsDelivr) with five places: Naya Bay, Zürich, Zermatt, the Amazon and Pokhara. `#zurich`, `#alps`, `#amazon` or `#pokhara` in the address starts there instead of Naya Bay. There is no text inside the 3D scene: place names live on the minimap. Everything else lives in the menu and on the phone (**J**).

| File | What it does |
|---|---|
| `index.html`, `css/world.css` | Title screen, HUD, minimap with the speed as an arc round it, the full map, menu with picture cards, side panel, travel screen, assistant. Everything over the world is made of one glass (`--glass`, `--dusk`) |
| `js/world/app.js` | Renderer, sky, sun and sun rays, day and night, minimap (nearest place written around the rim, click for the whole map with every place), menu and panels, travel route map, sound (wind, motor, birds, cowbells, water), controls, adaptive resolution |
| `js/world/bridges.js` | Finds every place where a road meets a river and builds a stone arch bridge there: road, pavement, parapets |
| `js/world/walls.js` | Makes the towns solid: houses with their roofs, large buildings cut from their own geometry, low walls and ramps; bends the walking lines round walls, poles and water |
| `js/world/maps.js` | Zürich (old town, Hauptbahnhof, Lindenhof, St. Peter, Polybahn, ETH terrace, lake promenades, Chinagarten, swans, steamers, vineyards, lake to Rapperswil, Uetliberg, Rhine Falls, alpine pastures with chalets and cows, Glärnisch) and Pokhara (Phewa with doonga boats, Lakeside, Bindhyabasini, Seti gorge with suspension bridges, airport, buses, Begnas, Sarangkot, Peace Pagoda, terraces and paddies, tea houses and stupas on the trails, Annapurna Base Camp) |
| `js/world/naya.js` | Naya Bay, an island city: Ocean Avenue with its hotels and beach, downtown, park with stage, marina, cable-stayed Setu Bridge, airstrip, harbour, Parrot Hill, and in the south the street with six plots (`PLOTS`) for friends |
| `js/world/zermatt.js`, `ski.js` | A ski area below the Matterhorn: six runs (`DEF`), a gondola and a chairlift that never stop, a snow park with eight jumps, a village. `ski.js` puts skis or a snowboard on, takes people up in the lifts and names the tricks; how skis turn, spin, flip and fall is in `vehicles.js` |
| `js/world/amazon.js` | The rainforest: rivers and trails as lines (`RIV`, `PATH`), a table mountain with a waterfall, a research station, a village on stilts, a walkway in the treetops, a stone city, light shafts and butterflies |
| `js/world/naya2.js`, `zurich2.js`, `zurich3.js`, `pokhara2.js`, `amazon2.js`, `zermatt2.js` | The land further out: volcano, circuit, fun fair, lagoon, fishing town and platform; Hönggerberg campus with its testing hall, Zürich West, airport, Lucerne, mountain viaduct; royal square, great stupa, Mustang, footbridge with bungee, Terai, Bandipur; two rivers meeting, floating village, steamship, railway, canyon, opera house, giants' grove, cave pool; glacier with ice cave. The ground is finer in the middle than far out (`span`, `ground()` in `common.js`) |
| `js/world/wood.js` | A forest without end. Every tree and fern follows from its place alone (`tree()`, `plant()`), so it is the same for everybody and nothing is stored. Full trees near by, simple ones further off, a roof of crowns to the horizon. What stands between camera and player melts away |
| `js/world/beast.js`, `tools/beasts/` | The animals: `node tools/beasts/make.mjs` melts round shapes along the bones into one skin and writes `models/beasts.bin` and, for the dog in town, `models/dog.bin`. `beast.js` moves them (feet are placed, not swung), paints their coats and holds the snakes, a skin over the way the head has gone |
| `js/world/jungle.js` | What grows low in the rainforest, leaf by leaf (ferns, elephant ears, split leaves, heliconias, rosettes, seedlings), curtains of roots, loose leaves on the ground, moss on bark and on old stone |
| `js/world/fauna.js` | Who appears where in the rainforest and what they do: notice, stalk, warn, charge, flee, sleep. Each browser runs the animals around its own player and tells the friends about them, so everybody sees and fights the same ones |
| `js/world/survive.js` | How well one can be seen, strength, ducking, climbing, machete, bow, rifle and torch. Shots are led for moving animals, a light aim help leans towards the animal nearest to the middle (switch in the menu), and the rifle takes scopes of 2×, 4× and 8×. Dangerous animals can be brought down (no blood), harmless ones only run away, and whoever runs out of strength wakes up at the last camp |
| `js/world/loot.js` | Boxes, bags and chests along trails, rivers and in the stone city, the same places for everybody and everybody finds his own; supplies on a parachute during a round, computed from the number of the round so that all see the same; the trader at the river station. Bullets, arrows, bandages and scopes are also sold in the Shop on the phone |
| `js/world/bodies.js` | Everything that moves is solid too: traffic, buses, trams, trains, parked vehicles, animals and people. Looked at once a frame and only near the player; whoever stands on a roof is carried along |
| `js/world/hunt.js` | A timed hunt for one or for all friends who are signed in: half a minute to arrive, the same number of animals for everybody, most dangerous animals brought down wins. The score and the wins are kept by the friends server |
| `js/world/monsoon.js` | Monsoon, the last-one-standing match in the rainforest: up to thirty people jump from a plane, look for what they need, and the storm drives them together. Way of the plane, things on the ground, circles and supplies follow from one number, so they are the same for all. Alone, every friend for himself, or as one team (a friend can help another up). `www.bikalpagautam.com.np/#monsoon` opens it directly |
| `js/world/guns.js`, `js/world/arms.js`, `js/world/rays.js` | Seven guns of my own design named after animals of the forest, armour, first aid, scopes, grenades, smoke and bamboo walls; how they are held, loaded and fired; what lies between two points (trunks, walls, ground) |
| `js/world/rivals.js` | The computer opponents: landing, searching, walking round trunks, seeing and hearing, cover, bursts, mistakes. With friends one browser thinks for all of them and hands over when it leaves |
| `js/world/camps.js` | The places the match is played in, open to walkers at any time: sun temple, fallen plane, ranger fort, sawmill, weather station, fishers and four hamlets, with rooms, ladders and towers |
| `js/world/storm.js`, `js/world/screen.js`, `css/match.css` | The wall of rain, the transport plane and the parachutes; everything on the screen during a match, and the lobby |
| `js/world/surface.js` | The photographed surfaces: asphalt, paving, plaster, brick, concrete, stone, grass, forest floor, rock, sand, planks, bark, snow. Two array textures in `assets/surf/`, laid on by position, so nothing needs texture coordinates. `natural()` pulls every palette colour to what paint looks like outdoors |
| `js/world/foliage.js` | Trees, palms, hedges and grass from leaf pictures drawn by a script (`leaves.webp`), swaying in the wind and lit from behind |
| `js/world/street.js` | What stands in a street: lamps, traffic lights, benches, bins, hydrants, planters, bicycle racks, cafés and cars at the kerb, drawn in squares that disappear with distance. Traffic waits at red (`redLight` in `naya.js`, `traffic` in `common.js`) |
| `js/world/lakeside.js`, `js/world/bazaar.js` | Lakeside in Pokhara: closed rows of narrow houses along the main street and the lanes behind it, houses with gardens further out; steps of slate, roller shutters, signs that show pictures only, hanging clothes, galleries with rails, tin roofs and tanks, pavements with painted kerbs, trees in round planters |
| `js/world/town.js`, `js/world/quay.js` | The plan of the old town: closed rows of narrow houses along the Limmat, the lanes behind it and Bahnhofstrasse, each street with its own mix of widths, heights, roofs and colours; the level embankments with their stone walls and railings |
| `js/world/house.js`, `js/world/landmarks.js`, `js/world/nature.js` | How a house is dressed (`dress`): plaster or cut stone, windows alone, in pairs or in threes, frames, shutters, arches, bay windows, tiles of many firings, mansard roofs; the known buildings; far mountains, rocks, spray |
| `js/world/day.js` | The same sky, sun and air for Work, Lab and CV |
| `js/world/lamp.js` | Light of the street lamps: a small picture of the town from above that every material looks up at night |
| `js/world/haze.js` | Air: distance takes on the colour of the sky behind it, more so near the ground and towards the sun |
| `js/world/city.js` | Façades worked out in the shader: brick, plaster, concrete or glass, windows set back into the wall with the sun's shadow in them, blinds, shops and rooms behind the glass, reflections of the other side of the street; `Kit` turns thousands of blocks into a few draws; palms |
| `js/world/human.js` | Everybody: a man and a woman with real proportions on one skeleton (`models/people.bin`, pictures in `assets/people/`), movements blended on the processor, drawn for the player, friends and passers-by in two calls. Colours, clothes, figure, face and hair per person; skin, cloth and hair each take light in their own way. Made by `tools/people/` (how to run it stands at the top of `build.mjs` and `build.py`) |
| `js/world/cars.js` | Car bodies swept over cross-sections, for driving and for traffic |
| `js/world/cam.js` | The camera of everything that moves: behind, further back, bonnet, and film, which cuts by itself between roadside, wheels, front, side and sky. Keeps out of walls and hills |
| `js/world/action.js` | Money, police with one to five stars (nobody is ever hurt, the worst is a fine), drifts, jumps, close calls, the garage and the jobs |
| `js/world/phone.js` | The phone and its apps |
| `js/world/net.js`, `js/server.js` | Friends: accounts, live positions (a curve through timed positions, so that a late message does not show), seats in each other's vehicles with the same radio and shared pay, shared homes, chat, notes, tag and voice. Hidden while `js/server.js` holds no address. The server itself is in `server/` with its own README |
| `js/world/common.js` | Noise, terrain mesh with crisp fields and terraces drawn in the shader, water with depth colour, shore foam and sky reflections, roads and traffic, people, street lamps, trees, houses with windows that light up at night, clouds, distant ranges, mist, birds, prayer flags |
| `js/world/vehicles.js` | Everything you can get into: roadster, jeep, buses, motorbike, bicycle, skis, motorboats, helicopter, hot-air balloon, cows and yaks, any car in the traffic, and rides on trams, trains, steamers, the gondola and the propeller plane. `hands()` turns keys into gas and steering that build up, `gearbox()` and `springs()` give gears and a body that rests on its wheels, `pax` lists the seats for friends (`along()`), `animate()` moves the vehicle of a friend. Grip depends on road, grass, snow and rain; things jump, lean, slide and splash |
| `js/world/play.js` | Races with gates, medals and a ghost of your best run; taxi fares with a route found on the road network; pins on the map; nine rolled-up blueprints that open the matching project; passport stamps |
| `js/world/extras.js` | Where the vehicles stand, ziplines, musicians, a dog that follows you, speed cameras, balloons, and in December the Christmas market, street lights and snowmen |
| `js/world/details.js` | Street level, all instanced: shop fronts that light up at night, doors, chimneys, dormers, balconies, laundry, road markings, power lines, parked cars, cafés, fountains, tram stops, tea stalls, fruit carts, haystacks, prayer wheels that turn as you pass, jetties, reeds, pigeons and hens, and grass that grows around the player |
| `js/world/weather.js` | Clear, rain, storm and snow, with wet roads, settling snow, lightning and a rainbow. The clocks in the menu set the real local time and the real weather |
| `js/world/eth.js` | The ETH main building as a hollow house. The hall has a pendulum, a clock that shows the time of the world, galleries with the projects in frames (**E** opens one) and a walking robot; the north wing is a lecture hall that projects the project covers, the south wing a test hall with a press and a shaking table (**E** starts them), with a reading room above it. Its walls are a list of boxes: `walls()` keeps the walker out, `room()` keeps the camera inside |
| `js/world/voxel.js` | Ground that can be dug and built on, in cubes of 1 m. Only changed cells are stored; the smooth terrain gets a hole where the top cell is gone. Lamps and daylight are baked per vertex, doors open by themselves, gold and crystals lie deeper down |
| `js/world/build.js` | The hands: first-person view, shovel, nine slots, block pictures rendered on the spot, five house plans that put themselves together (a villa with a pool, a cabin that is all roof, a flat-roofed house, a chalet, a house from Nepal), felling trees |
| `js/world/post.js` | Contact shading, reflections in lakes and on wet roads, glow, light shafts, speed blur, depth of field for photos and the camera looks (film, ink, blueprint) |
| `js/world/audio.js`, `radio.js` | Sounds are synthesised in the browser: engines, horns, sirens, weather and quiet footsteps. `radio.js` plays the eight original songs in `music/`, or the visitor's own files without uploading them |
| `js/world/fx.js`, `icons.js` | Dust, spray, fireworks, tyre and ski marks; line icons and passport stamps |
| `js/world/people.js` | Passers-by: walk up to someone and they stop, turn to you and say hello (Grüezi, Hoi, Sali zäme… in Zürich; Namaste, K cha?… in Pokhara); walk into them and they say sorry (Äxgüsi, Entschuldigung; Maaf paun, Bato herera hidnus). Spoken with the browser's own voices when sound is on, a Nepali or Hindi voice for Pokhara where the device has one |
| `js/opening.js`, `js/world/sky-worker.js` | What moves while a place is being built: a glider over a sea of clouds, drawn with WebGL2 in a worker of its own, so that it never stands still. It shows the real progress as a rising sun, is steered with mouse, finger or arrows, and appears again on journeys between the places. Falls back to the page itself, then to a still picture |
| `js/world/slice.js` | Building in portions: `await rest()` between two steps gives the browser its turn after 14 ms. All `build()` functions use it; `node` tools that load a place have to wait for `load()` |
| `js/world/gate.js` | The title screen: the name as a spring lattice of small lights. Behind it the place itself runs live under a slow camera (`SHOTS`, `title()` in `app.js`); on start the lights fly off and the camera dives down to the player (`dive()`, `descend()`), as it does after every journey |
| `assets/ui/` | Pictures of the places and pages for the menu cards and travel screens, taken in the game |
| `js/world/player.js` | Walker and paramotor wing (banked turns, sink polar, thermals and ridge lift from `app.js`, wind drift) |
| `js/world/content.js` | Work list (used by `work.html`, the hall at ETH and the passport) and the covers for projects without a picture |
| `work.html`, `js/world/voyage.js` | Work as a voyage: scrolling sails a small boat past nine islands from the golden hour into the night of Naya Bay, one working model per project. `work.html#4` goes straight to the fourth. Without motion or WebGL it is a plain page |
| `js/world/isles.js`, `js/world/sky.js`, `css/voyage.css` | What Work and Lab share with the open world: its sky, sea, clouds, light and effects, and one look for words, pills and dots. `sky.js` holds the sky by hour and direction and the clouds, which are marched through once into a dome and then only drift |
| `cv.html`, `js/world/cvflight.js` | The CV as a flight: scrolling glides the same wing down a valley, one turnpoint per entry, from a morning launch to a sunset landing. Without motion (or without WebGL) it is a plain page; printing gives an A4 CV from the same data |
| `lab.html`, `css/lab.css`, `js/lab-*.js`, `js/lab/` | A lagoon by day with four islands, one experiment on each: a three-storey frame, a footbridge over a channel, El Uvito as a terrain model that fills with water, and a balcony load test. `js/lab/stage.js` holds the lagoon and the camera that travels between them |

Controls: WASD or arrows to walk, drive or steer, drag to look, Shift to run (or go down), Space to jump, brake or climb, **E** to use what is next to you or get out, **F** for the wing, **G** to dig and build, H horn, R next song, J phone, Shift in a car nitro, C camera, V look back, P photo, T time, N weather, X the whole map, B passport, M menu. Click the minimap for the whole map, a name to go there, anywhere else to drop a pin. While building: click to dig, right click or E to place, 1 to 9 or the wheel to choose, Q for all blocks and the house plans, G or Esc to stop. A bed is a home: it appears in the menu, and E at the bed sleeps until morning. A gamepad works too, and touch devices get a joystick and buttons. On snow **K** puts on skis or a snowboard. In the Amazon **C** ducks, **1** to **4** take a tool, right mouse aims, left uses it.

Progress (stamps, medals, ghosts, blueprints, everything dug and built) is kept in the visitor's own browser with `localStorage`. For visitors nothing is sent anywhere; the only outside call the world makes is to Open-Meteo for the current weather, after a click on one of the clocks. Friends who sign in also store their look, home, messages and progress on the street server (see `server/README.md`).

After changing any module, raise the `?v=` number in **every** import and in the HTML files together. Two different numbers would load `common.js` twice and split the shared wind, snow and sky.

Work, Lab and CV are pages of their own. The world keeps the place, hour, weather and sound in the session when one leaves, and `./#back` returns to that spot without the entry screen.

The sun follows a day cycle (one hour every 50 s by day, 24 s by night) from each place's latitude. Thermals only work while the sun is up, and wind direction and gusts change slowly; trees, flags, smoke, boats, clouds and the wing all respond to it. Cumulus clouds sit on top of the thermals, drifted downwind like the rising air.

The canvas keeps a sharp pixel ratio (up to 2.25 on phones). The scene behind it is drawn at the ratio given by `STEPS` in `app.js`, then enlarged with a Catmull-Rom filter and sharpened in `post.js`. `adapt()` measures the median frame time and walks up and down these steps: effects go first, sharpness last, loading times are ignored, and a step that does not make things faster is taken back.

**Advanced graphics** in the menu (`GFX` in `common.js`, `tuneGFX()` in `app.js`), kept in `localStorage` as `bg-gfx`:

| Setting | What it means |
|---|---|
| Auto | Follows the frame rate as described above |
| Light | Few effects, fewer trees, people and grass |
| High | All effects, always; larger shadows; shadows of clouds drifting over the land |
| Ultra | More pixels than the screen has (up to 7.5 million), 4096 px shadows over twice the distance, finer reflections and contact shading, a wide meadow, 700 detailed trees, more people and traffic |

Changing it builds the same place again on the spot. What stands where must not depend on the setting, since visitors build houses there: only `COARSE` (phone or not) may change the course of `rnd()`. If High or Ultra brings a page down or almost to a halt, it goes back to Auto.

`std(colour, options)` in `common.js` makes every solid material. `surf` picks a photographed surface (`-1` for none, needed for anything that moves, because surfaces are laid on by position in the world), `span` its size in metres, `grain` and `bump` its strength, `joint` adds paving joints, `steel` is painted steel (`1` plates, `2` the ribs of a container).

The terrain and everything that is spread over the whole map in large numbers (`tiles()` in `common.js`) is cut into tiles, so only what is in view is drawn. Noise in the shaders comes from one small texture (`noise()`).

Static models are merged with `bake()` in `common.js`, which keeps the scene around 500 draw calls; call it on a finished group, with `false` when parts of it still turn.

Nothing may stand on a road: `Roads.clear(x, z, r)` tells whether a spot is free, and houses that overlap a road are dropped before they are built.

When editing the maps: `map.color()` returns the ground colour in sRGB (the terrain converts it), plus two weights for the shader, `o[3]` for fields and `o[4]` for terraces. Each map sets its field palette (`fieldPal`, a `*` marks flooded paddies that shine).

## The explorables

- **Three-storey frame.** Unit floor masses, equal storey stiffness scaled so mode 1 is about 1.2 Hz, 2% Rayleigh damping, semi-implicit Euler with 8 substeps per frame. Eigenpairs come from a Jacobi rotation, so the frequencies update when floor 1 is weakened. Columns bend in double curvature between the floors; pull a floor with the pointer, or tap a frequency to ring that mode.
- **Footbridge.** Steady-state single-mode response with the textbook dynamic amplification factor, f₁ = 2.0 Hz. Illustrative, not the Laval data.
- **El Uvito.** `assets/terrain.bin` is a 160 × 89 grid, 8-bit between 1883.69 and 2810.54 m, from the 2024 Medellín terrain model used in the El Uvito project. `assets/uvito.json` holds building-detection centres for 2010, 2019 and 2021 and stream lines in grid coordinates. The water level is a bathtub fill; the model counts the detected buildings below it.
- **Load test.** A made-up cantilever balcony. Each item lands at a random free spot; utilisation is Σ m·g·d / 30 kNm, with d its distance from the wall. Past 100% the slab folds and everything falls off. A joke with a moment diagram behind it, not a design check.

## The assistant

`js/bot.js` answers from the notes in `js/kb.js`. It always has a BM25 keyword search. When the page can load it, it adds:

- **all-MiniLM-L6-v2** (`models/Xenova/all-MiniLM-L6-v2`, 23 MB, Apache-2.0) for semantic matching. Note embeddings are precomputed in `models/kb-emb.json` (int8).

It runs with transformers.js 3.8.1 from jsDelivr. The files in `models/` are used first; if they are missing, the model loads from the Hugging Face Hub. Nothing typed into the chat leaves the browser.

**After editing `js/kb.js`, regenerate `models/kb-emb.json`** (otherwise the page re-embeds the notes on every visit):

```bash
npm i @huggingface/transformers@3.8.1
node tools/embed-kb.mjs
```

Do not use Git LFS for `models/`: GitHub Pages would serve the pointer files.

## Credits

The people in the world are made from [MakeHuman](http://www.makehumancommunity.org) data: base body, body shapes, skins, hair and clothes by Data Collection AB, Joel Palmius and Jonas Hauquier, a bob and a hair bun by Margaret Toigo and RehmanPolanski, all CC0 1.0, taken from the npm package `ara3d-data`. Their basic movements come from "Worker" by Quaternius (CC0 1.0). Hats, helmet, sunglasses, backpack, scarf, skirt and all other movements are our own.

Surfaces from [Poly Haven](https://polyhaven.com/) and [ambientCG](https://ambientcg.com/), both CC0. All leaves and plants (`assets/surf/leaves.webp`, `jungle.webp`) and the floor of fallen leaves are painted by `tools/look`. Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Inter (`assets/inter-LICENSE.txt`), Natural Earth land outlines (`assets/THIRD-PARTY.txt`), project images from the credited academic projects.
