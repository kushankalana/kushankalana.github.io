// Start-up and the main loop.
import { loadMotion, Person } from './people.js';
import { loadLayout, buildTerrain, buildWater } from './terrain.js';
import { materials, wind } from './materials.js';
import { Sky } from './sky.js';
import { Colliders } from './collide.js';
import { plantVillage } from './plants.js';
import { buildVillage } from './village.js';
import { Input, Player, Camera } from './player.js';
import { loadNpcs } from './npcs.js';
import { Talk, freshMemory, metCount } from './dialogue.js';
import { NOTES } from './notes.js';
import { Sound } from './audio.js';
import { UI, $ } from './ui.js';
import * as store from './save.js';

const ui = new UI(), sound = new Sound(), canvas = $('view'); let mem = freshMemory();
const prefs = { high: null, en: true, sound: true }; const state = { mode: 'load', talk: null, talkNpc: null, t: 0 };
const fail = e => { console.error(e); ui.load.classList.add('bad'); $('loadtext').textContent = 'ක්‍රීඩාව ආරම්භ කළ නොහැකි විය. පිටුව නැවත විවෘත කරන්න. / The game could not start. Please reload. ' + (e?.message || ''); };

async function boot() {
  if (!window.BABYLON) throw new Error('Babylon.js did not load');
  const steps = 15; let done = 0; const step = () => { $('bar').style.width = Math.min(100, ++done / steps * 100) + '%'; }, tick = () => new Promise(r => setTimeout(r)); step();
  const saved = await store.load(); if (saved) { mem = Object.assign(freshMemory(), saved.mem); Object.assign(prefs, saved.prefs); }
  const mobile = matchMedia('(pointer:coarse)').matches, high = prefs.high ?? !mobile, q = { high, bump: true, shadow: high ? 2048 : 1024 }; ui.en = prefs.en; sound.on = prefs.sound; document.body.classList.toggle('coarse', mobile);
  const engine = new BABYLON.Engine(canvas, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', audioEngine: false }, false); if (engine.webGLVersion < 2) throw new Error('WebGL 2 is needed'); engine.disableManifestCheck = true; const dpr = window.devicePixelRatio || 1; let scale = 1 / Math.min(dpr, high ? 1.5 : 1.3); engine.setHardwareScalingLevel(scale);
  const scene = new BABYLON.Scene(engine, { useGeometryUniqueIdsMap: true, useMaterialMeshMap: true }); scene.useRightHandedSystem = true; scene.skipPointerMovePicking = true; scene.autoClear = true; scene.detachControl(); step();
  const [L] = await Promise.all([loadLayout(), loadMotion()]); step(); step(); const col = new Colliders(L.height), M = materials(scene, q), sky = new Sky(scene, q); if (saved) sky.hour = saved.hour;
  const view = new Camera(scene, col); scene.activeCamera = view.cam; buildTerrain(scene, L, q); const water = buildWater(scene, L); step(); await tick(); const village = buildVillage(scene, L, M, col, q); step(); await tick(); const plants = plantVillage(scene, L, M, col, q); step(); await tick();
  const person = Person.load(scene, 'player').then(p => (step(), p)), npcs = await loadNpcs(scene, M, L, col, step), player = new Player(await person, col, L, sound), input = new Input(canvas, ui);
  if (saved?.pos) { player.place(saved.pos[0], saved.pos[1], saved.yaw); view.yaw = saved.yaw; }
  // light from lamps and the forge: only the closest two are lit
  const pts = [0, 1].map(i => { const l = new BABYLON.PointLight('p' + i, new BABYLON.Vector3(0, -50, 0), scene); l.range = 9; l.diffuse = new BABYLON.Color3(1, .55, .22); l.specular = new BABYLON.Color3(.3, .16, .06); l.intensity = 0; return l; }), glow = [...village.fires.map(p => [...p, 1]), ...village.lamps.map(p => [...p, 0])]; Object.values(M).forEach(m => m.maxSimultaneousLights = 4);
  // grade
  const pipe = new BABYLON.DefaultRenderingPipeline('grade', true, scene, [view.cam]); pipe.samples = high ? 4 : 1; pipe.fxaaEnabled = !high; pipe.bloomEnabled = high; pipe.bloomThreshold = .82; pipe.bloomWeight = .28; pipe.bloomKernel = 48; pipe.bloomScale = .5; const ip = pipe.imageProcessing; ip.toneMappingEnabled = true; ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL; ip.exposure = 1.42; ip.contrast = 1.06; ip.colorCurvesEnabled = true; const cc = new BABYLON.ColorCurves(); cc.globalSaturation = -16; ip.colorCurves = cc; ip.vignetteEnabled = true; ip.vignetteWeight = 1.1; ip.vignetteColor = new BABYLON.Color4(.12, .05, .02, 0);
  // shadows follow the player; only things nearby are drawn into the shadow map
  const still = village.meshes.filter(m => !/ember|flame/.test(m.name)), list = sky.shadow.getShadowMap().renderList, casters = () => { list.length = 0; list.push(...still, ...plants.nuga, ...player.p.meshes, ...npcs.filter(n => n.near).flatMap(n => n.meshes), ...plants.scatter.casters()); };
  const cull = () => { const c = plants.scatter.cull(view.cam.position.x, view.cam.position.z, state.far || 1); let d = false; for (const n of npcs) { const r = n.p.root.position, k = Math.hypot(r.x - player.pos.x, r.z - player.pos.z), near = k < 34, show = state.mode === 'title' || k < 78; if (near !== n.near) { n.near = near; d = true; } if (show !== n.p.root.isEnabled(false)) n.p.root.setEnabled(show); } if (c || d) casters(); }; cull(); casters();
  const project = (() => { const v = new BABYLON.Vector3(), o = new BABYLON.Vector3(); return (x, y, z, always) => { const k = scene.getTransformMatrix().m, front = x * k[3] + y * k[7] + z * k[11] + k[15] > .1; BABYLON.Vector3.TransformCoordinatesToRef(v.set(x, y, z), scene.getTransformMatrix(), o); return front || always ? [(o.x * .5 + .5) * innerWidth, (.5 - o.y * .5) * innerHeight, front] : null; }; })();

  const persist = () => state.mode !== 'load' && state.mode !== 'title' && store.save({ mem, prefs, pos: [player.pos.x, player.pos.z], yaw: player.yaw, hour: sky.hour });
  const GOALS = [['නුග ගස යට සිටින ගම් මුලාදෑනියා හමුවන්න', 'Meet the headman under the banyan tree'], ['ගමේ අනිත් අයත් හමුවන්න', 'Meet the others in the village'], ['නැවතත් නාග සීයා හමුවන්න', 'Go back to Naga Seeya'], ['ගම නිදහසේ ඇවිදින්න', 'Wander the village as you please']];
  const goal = () => mem.home ? 3 : metCount(mem) >= 5 ? 2 : mem.met.elder ? 1 : 0;
  const goalPos = () => { const g = goal(); let n = null; if (g === 0 || g === 2) n = npcs.find(x => x.id === 'elder'); else if (g === 1) n = npcs.filter(x => !mem.met[x.id]).sort((a, b) => a.dist - b.dist)[0]; if (!n) return null; const r = n.p.root.position; return n.dist < 5 ? null : [r.x, r.y + n.headY + .6, r.z, Math.round(n.dist)]; };
  // ---- talking
  const showLine = () => { const t = state.talk; ui.say(t.line, t.waiting ? t.opts : null, i => { sound.ui(); t.choose(i); t.line ? showLine() : endTalk(); }); };
  const endTalk = () => { const d = state.talk?.done; ui.closeTalk(); state.talk = null; state.talkNpc = null; input.flush(); input.enabled = true; state.mode = 'play'; persist(); if (d === 'chapter') { sound.good(); setTimeout(() => { $('chapter').hidden = false; }, 700); } };
  const startTalk = n => { input.flush(); input.enabled = false; state.mode = 'talk'; state.talkNpc = n; const isNew = !mem.met[n.id]; state.talk = new Talk(n.id, mem, sky.hour); ui.openTalk(n.id); if (isNew) sound.good(); else sound.ui(); showLine(); };
  const advance = () => { if (state.mode !== 'talk') return; if (ui.isTyping) return ui.finish(); if (state.talk.opts) return; state.talk.next() ? showLine() : endTalk(); };
  ui.talk.addEventListener('click', e => { if (!e.target.closest('button.opt,#leave')) advance(); }); canvas.addEventListener('click', () => state.mode === 'talk' && advance()); $('leave').onclick = () => endTalk();
  addEventListener('keydown', e => { if (state.mode === 'talk') { if (['Space', 'Enter', 'KeyE'].includes(e.code)) { if (e.target.closest?.('button.opt,#leave')) return; e.preventDefault(); if (!e.repeat) advance(); } const o = state.talk?.opts, n = +e.key - 1; if (o && !ui.isTyping && n >= 0 && n < o.length) $('opts').children[n].click(); if (e.code === 'Escape') endTalk(); } else if (e.code === 'Escape') { if (state.mode === 'panel') closePanels(); else if (state.mode === 'play') openPanel(ui.menu); } else if (e.code === 'KeyM' && state.mode === 'play') $('bmap').click(); });
  // ---- panels
  const openPanel = p => { if (state.mode !== 'play') return; input.flush(); input.enabled = false; state.mode = 'panel'; p.hidden = false; }, closePanels = () => { for (const p of [ui.menu, ui.mapbox, ui.note, $('chapter')]) p.hidden = true; input.flush(); input.enabled = true; state.mode = 'play'; };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { sound.ui(); closePanels(); }); $('bmap').onclick = () => { if (state.mode === 'panel') return closePanels(); openPanel(ui.mapbox); ui.drawMap(L, player, npcs, mem.met, NOTES, mem.read); }; $('bmenu').onclick = () => openPanel(ui.menu); ui.note.addEventListener('click', e => e.target === ui.note && closePanels());
  const sw = (id, get, set) => { const b = $(id), r = () => b.setAttribute('aria-checked', get()); b.onclick = () => { set(!get()); r(); persist(); }; r(); }; sw('sen', () => prefs.en, v => { prefs.en = ui.en = v; ui.hk = ui.pk = null; document.body.classList.toggle('noen', !v); }); document.body.classList.toggle('noen', !prefs.en); sw('ssnd', () => prefs.sound, v => { prefs.sound = v; if (sound.on !== v) sound.toggle(); }); sw('shigh', () => prefs.high ?? high, async v => { prefs.high = v; await persist(); location.reload(); });
  $('unstuck').onclick = () => { player.place(...L.spawn); view.yaw = L.spawn[2]; closePanels(); }; let armed = false; $('newgame').onclick = async () => { if (!armed) { armed = true; $('newgame').textContent = 'සියල්ල මැකෙයි. ඔබන්න: තහවුරුයි / Tap again to erase'; return; } state.mode = 'load'; await store.clear(); location.reload(); };
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); input.jump = true; }); $('run').addEventListener('pointerdown', e => { e.preventDefault(); input.runLock = !input.runLock; $('run').setAttribute('aria-pressed', input.runLock); }); $('prompt').onclick = () => { input.use = true; };
  // ---- title
  const begin = () => { sound.start(); sound.ui(); ui.title.classList.add('gone'); setTimeout(() => ui.title.hidden = true, 900); ui.hud.hidden = false; document.body.classList.add('playing'); state.mode = 'play'; input.enabled = true; input.flush(); view.yaw = player.yaw; view.pitch = .13; if (!saved) ui.toastMsg(mobile ? ['වම් පැත්ත ඇදලා ඇවිදින්න, දකුණු පැත්ත ඇදලා බලන්න', 'Drag the left side to walk, the right side to look'] : ['ඇවිදින්න: WASD · බලන්න: මූසිකය අදින්න · කතා කරන්න: E', 'Walk: WASD · Look: drag the mouse · Talk: E'], 7000); };
  $('start').onclick = begin; $('starttext').textContent = saved?.pos ? 'දිගටම යන්න' : 'ගමට ඇතුළු වන්න'; $('starten').textContent = saved?.pos ? 'Continue' : 'Enter the village';
  const MSG = { forest: ['වනය ඉතා ඝනයි. ආපසු ගම දෙසට යන්න.', 'The forest is too thick. Turn back towards the village.'], south: ['ඔබ ආ පාර ඒකයි. ගම තියෙන්නේ අනිත් පැත්තේ.', 'That is the road you came by. The village lies the other way.'], water: ['වතුර මෙතනින් එහාට ගැඹුරුයි.', 'The water is deep beyond here.'] };

  let slow = 0, frames = 0, acc = 0, saveT = 0; const fc = new BABYLON.Vector3();
  const frame = dt => {
    state.t += dt; wind.t += dt; const playing = state.mode === 'play', talk = state.talkNpc; if (state.mode === 'title') { const a = state.t * .035 + 2.2; view.cam.position.set(L.nuga.x - 14 + Math.sin(a) * 9 - 6, 3.6, L.nuga.z + 21 + Math.cos(a) * 6); view.t.set(L.nuga.x - 8, 2.9, L.nuga.z - 6); view.cam.fov = view.portrait ? 1.0 : .8; }
    if (talk) { const r = talk.p.root.position, a = Math.atan2(r.x - player.pos.x, r.z - player.pos.z); player.yaw += Math.atan2(Math.sin(a - player.yaw), Math.cos(a - player.yaw)) * (1 - Math.exp(-dt * 8)); }
    player.update(dt, input, view.yaw, playing); player.p.update(dt); if (state.mode !== 'title') view.update(dt, player, input, talk);
    const ctx = { sound, cam: view.cam.position, speaking: talk && ui.isTyping, inTalk: !!talk, bark: (n, l) => playing && ui.bark(n, l) }; for (const n of npcs) n.update(dt, player, n === talk, ctx);
    fc.set(player.pos.x, player.pos.y, player.pos.z); if (state.mode === 'title') fc.set(L.nuga.x - 6, 0, L.nuga.z + 6); else fc.addInPlaceFromFloats(Math.sin(view.yaw) * 14, 0, Math.cos(view.yaw) * 14); sky.update(dt, fc, state.mode === 'panel' || state.mode === 'title'); water.mats.forEach(m => m.tick(sky)); village.farMat.emissiveColor.copyFrom(sky.hor).scaleInPlace(.56); village.farMat.diffuseColor.set(.42, .42, .42);
    const dark = Math.max(sky.night, 0), px = view.cam.position; glow.sort((a, b) => ((a[0] - px.x) ** 2 + (a[2] - px.z) ** 2) - ((b[0] - px.x) ** 2 + (b[2] - px.z) ** 2)); pts.forEach((l, i) => { const g = glow[i]; l.position.set(g[0], g[1] + .15, g[2]); l.intensity = (g[3] ? .9 + dark * .8 : dark * 1.5) * (.9 + .1 * Math.sin(state.t * 11 + i * 2) + .06 * Math.sin(state.t * 23)); l.diffuse.set(1, .55, .22); }); if (talk) { const l = pts[0], r = talk.p.root.position; l.position.set((r.x + player.pos.x) / 2, r.y + talk.headY + .45, (r.z + player.pos.z) / 2); l.diffuse.set(1, .86, .70); l.intensity = (.55 + .75 * dark) * view.mix; }     // a soft fill so faces read in shade
    if (++frames % 12 === 0) cull();
    // what can be used right now
    let near = null; if (playing) { const f = (x, z) => { const a = Math.atan2(x - player.pos.x, z - player.pos.z) - player.yaw; return Math.cos(a) > -.25; }; near = npcs.filter(n => n.dist < n.s.reach && (f(n.p.root.position.x, n.p.root.position.z) || n.dist < 1.4)).sort((a, b) => a.dist - b.dist)[0] || NOTES.find(n => Math.hypot(n.x - player.pos.x, n.z - player.pos.z) < n.r); if (player.blocked) ui.toastMsg(MSG[player.blocked]); }
    ui.setPrompt(!near ? null : near.p ? [`${near.info.name[0]} සමඟ කතා කරන්න`, `Talk to ${near.info.name[1]}`] : [`${near.title[0]} බලන්න`, `Look: ${near.title[1]}`]);
    if (input.use) { input.use = false; if (near?.p) startTalk(near); else if (near) { openPanel(ui.note); ui.showNote(near); mem.read[near.id] = true; } }
    ui.setHud(sky.period, GOALS[goal()], metCount(mem)); ui.tick(dt); ui.float(dt, project, playing ? goalPos() : null); let fd = 99; for (const f of village.fires) fd = Math.min(fd, Math.hypot(f[0] - player.pos.x, f[2] - player.pos.z)); sound.update(dt, { time: sky.time, night: sky.night, water: Math.max(0, player.pos.x + 66), fire: fd });
    if ((saveT += dt) > 12) { saveT = 0; if (playing) persist(); }
    // keep the frame rate up on weaker phones by drawing fewer pixels, then a shorter distance
    acc += dt; if (acc > 3) { const fps = engine.getFps(); acc = 0; if (state.mode !== 'load' && !document.hidden && fps < 27) { if (++slow > 1) { slow = 0; if (scale < 1.5) { scale *= 1.18; engine.setHardwareScalingLevel(scale); } else state.far = .7; } } else slow = 0; }
  };
  window.__game = { scene, project, engine, player, npcs, view, sky, L, col, input, state, ui, begin, startTalk, endTalk, frame, store, village, plants, get mem() { return mem; } };
  frame(0); await scene.whenReadyAsync(); step(); state.mode = 'title'; ui.load.classList.add('gone'); setTimeout(() => ui.load.hidden = true, 700); ui.title.hidden = false;
  engine.runRenderLoop(() => { if (window.__pause) return; frame(Math.min(.05, engine.getDeltaTime() / 1000)); scene.render(); }); addEventListener('resize', () => engine.resize()); new ResizeObserver(() => engine.resize()).observe(canvas); addEventListener('pagehide', persist); document.addEventListener('visibilitychange', () => document.hidden && persist());
}
boot().catch(fail);
