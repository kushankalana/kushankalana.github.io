# Ancient Lanka: The Lost Kingdom (පුරාණ ලංකා)

Created by Kushan Kalana. Phase 1: a playable 3D village near Anuradhapura, about 140 BCE.

## Run it

The game loads files with `fetch`, so it needs a small local web server. Opening `index.html` by double-click will not work.

    cd ancient-lanka
    python3 -m http.server 8000        # or: npx serve

Then open http://localhost:8000 in Chrome, Edge, Firefox or Safari (WebGL 2). There is no build step. Babylon.js 9.38.1 and the Sinhala fonts load from public CDNs, so the first start needs internet.

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Walk | WASD or arrows | drag the left side |
| Look | drag the mouse, wheel to zoom | drag the right side |
| Run / jump | Shift / Space | round buttons |
| Talk, look at | E | tap the leaf label |
| Map / menu | M / Esc | top right |

## Architecture

Plain ES modules on top of Babylon.js. Art, words and rules are kept apart, so each can grow alone.

    index.html, style.css     page and ola-leaf interface
    src/main.js               start-up, main loop, goals, wiring
    src/player.js             input, walking physics, third-person camera
    src/collide.js            walls, floors, camera obstruction
    src/npcs.js               where villagers stand and how they react
    src/dialogue.js           all conversations (Sinhala + English) and memory
    src/notes.js              history notes: what is known, what is invented
    src/people.js             skinned characters and animation blending
    src/terrain.js, sky.js    ground, water, sun, time of day
    src/plants.js, village.js trees, grass, paddy, buildings, props
    src/materials.js, geo.js  materials, wind, water, geometry builder
    src/audio.js, save.js     synthesised sound, IndexedDB save
    assets/people             6 characters + motion.json
    assets/world              layout.json (map data), textures
    tools/                    Python scripts that made the assets

To add a line of dialogue, edit `src/dialogue.js`. To move a house, edit `layout` in `tools/build_world.py` and run it again: the ground paint, height map and buildings all follow.

## Assets

Nothing here is a temporary placeholder; everything can be regenerated.

| Asset | Source | Licence |
|---|---|---|
| Bodies, faces, clothes | MakeHuman base mesh and targets, changed by `tools/build_characters.py` | CC0 |
| Skeleton weights | MPFB2 `cmu_mb` rig | CC0 |
| Walking, running, talking, working | CMU motion capture, mocap.cs.cmu.edu (created with funding from NSF EIA-0196217), BVH conversion by B. Hahne | free to use |
| Ground, thatch, clay, leaves | painted by `tools/build_world.py` | yours |
| Houses, trees, tools, sound | made in code | yours |
| Babylon.js | babylonjs.com | Apache 2.0 |

Rebuilding assets needs Python 3 (numpy, scipy, pillow, scikit-image, opencv-python) and, for characters, Node with `meshoptimizer`:

    python3 tools/build_world.py assets/world
    python3 tools/build_characters.py <makehuman/data> <mpfb2/src/mpfb/data/rigs/standard> assets/people
    python3 tools/build_motion.py <bvh folder> assets/people assets/motion.json

## What Phase 1 does and does not do

Works: exploring, talking, choices that villagers remember, one short goal chain, day and night, saving.
Not built yet: money, inventory, shops, farming, careers, daily routines, voices, character creation. Characters say so in the story instead of showing dead buttons.

## History

The village and its people are invented. The time, the Great Stupa under construction, village tanks, clay-and-wattle houses and early inscriptions rest on published history; the in-game notes separate the two. Women's breast-cloths follow later convention rather than evidence: sculpture and painting of the period mostly show the upper body uncovered.
