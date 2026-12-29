# Ancient Lanka: The Lost Kingdom (පුරාණ ලංකා)

Created by Kushan Kalana. A life-simulation adventure set near and in Anuradhapura, about 140 BCE.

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
| Talk, work, use | E | tap the leaf label |
| Bag, map, menu | I / M / Esc | top right |

## Architecture

Plain ES modules on top of Babylon.js. Art, words and rules are kept apart, so each can grow alone.

    index.html, style.css     page and ola-leaf interface
    src/main.js               start-up, main loop, glue
    src/game.js, items.js     rules: money, goods, prices, skills, farming, friendship, time (no drawing, runs in Node)
    src/story.js              main story, side missions, daily work, chance meetings
    src/dialogue.js, dialogue2.js   conversations in Sinhala and English, and memory
    src/world.js              builds and removes a region; farm plots; rain
    src/village.js, city.js, kit.js   buildings and props
    src/spots.js              everything that can be used: beds, stations, gathering, quest points
    src/npcs.js, nav.js       daily routines, walking routes
    src/player.js, collide.js input, movement, camera, walls
    src/people.js             skinned characters and animation blending
    src/panels.js, ui.js      bag, trade, crafting, character creation, timing game, map
    src/terrain.js, plants.js, sky.js, materials.js, geo.js   landscape and light
    src/voice.js, audio.js    Sinhala speech and synthesised sound
    src/notes.js, save.js     history notes, IndexedDB save
    assets/people, world, voice, motion.json
    tools/                    scripts that made the assets

To add a line of dialogue, edit `src/dialogue.js` or `src/dialogue2.js`, then make its voice again (below). To move a house, edit `layout` in `tools/build_world.py` and run it again: the ground paint, height map and buildings all follow.

## Assets

Nothing here is a temporary placeholder; everything can be regenerated.

| Asset | Source | Licence |
|---|---|---|
| Bodies, faces, clothes | MakeHuman base mesh and targets, changed by `tools/build_characters.py` | CC0 |
| Skeleton weights | MPFB2 `cmu_mb` rig | CC0 |
| Walking, running, talking, working | CMU motion capture, mocap.cs.cmu.edu (created with funding from NSF EIA-0196217), BVH conversion by B. Hahne | free to use |
| Ground, thatch, clay, leaves | painted by `tools/build_world.py` | yours |
| Houses, trees, tools, sound | made in code | yours |
| Sinhala voices | Microsoft neural voices Thilini and Sameera, through the unofficial `edge-tts` tool | check Microsoft's terms before selling the game; replace with own recordings to be safe |
| Babylon.js | babylonjs.com | Apache 2.0 |

Rebuilding assets needs Python 3 (numpy, scipy, pillow, scikit-image, opencv-python) and, for characters, Node with `meshoptimizer`:

    python3 tools/build_world.py assets/world
    python3 tools/build_city.py assets/world
    python3 tools/build_characters.py <makehuman/data> <mpfb2/src/mpfb/data/rigs/standard> assets/people
    python3 tools/build_motion.py <bvh folder> assets/people assets/motion.json

## Voices

The game plays, in this order: a recorded or neural voice pack, the device's own Sinhala voice, then a robot voice if one was built. The game now ships with the neural pack. To make it again after changing lines:

    pip install edge-tts                 # also needs ffmpeg
    node tools/list_lines.mjs > tools/lines.json
    python3 tools/make_voices.py edge tools/lines.json assets/voice

For real actors, make a recording script, save each line under the file name it lists, and build:

    python3 tools/make_voices.py script tools/lines.json script.csv
    python3 tools/make_voices.py wav tools/lines.json assets/voice my_recordings

Use `edge ... my_recordings` instead of `wav` to fill the lines you have not recorded yet with the neural voice. The voices now in the game were made this way.

## Free talk with AI

When the game runs as a Claude artifact, each conversation also offers a free question answered by Claude in character. It uses the player's own Claude allowance and asks first. Elsewhere the choice does not appear.

## Limits

* Walking between the village and the city is a short fade, not a continuous road.
* The city is one district, simplified and smaller than the real monuments.
* Saves live in one browser on one device.

## History

The village, its people, the inscription and the court case are invented. The time, the Great Stupa under construction, village tanks, clay-and-wattle houses and early inscriptions rest on published history; the in-game notes separate the two. Women's breast-cloths follow later convention rather than evidence: sculpture and painting of the period mostly show the upper body uncovered.
