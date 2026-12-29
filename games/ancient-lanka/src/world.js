// Builds one region (village or city) and takes it down again.
import { loadLayout, buildTerrain, buildWater } from './terrain.js';
import { Colliders } from './collide.js';
import { plantVillage, plantCity, tuft } from './plants.js';
import { buildVillage } from './village.js';
import { buildCity } from './city.js';
import { Nav } from './nav.js';
import { places, loadNpc } from './npcs.js';
import { Geo } from './geo.js';
const CAST = { village: ['elder', 'shopkeeper', 'farmer', 'blacksmith', 'guard', 'potter', 'fisherman', 'carpenter', 'monk', 'girl', 'boy', 'walk0', 'walk1'], city: ['trader', 'flower', 'foreman', 'scribe', 'minister', 'captain', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4'] };
export const castSize = r => CAST[r].length;
export async function buildRegion(scene, kind, M, q, hour, step) {
  const had = new Set(scene.meshes), hadN = new Set(scene.transformNodes), L = await loadLayout(kind), col = new Colliders(L.height), W = { kind, scene, M, L, col, hour, npcs: [] }, tick = () => new Promise(r => setTimeout(r)); step?.(); await tick();
  W.ground = buildTerrain(scene, L, q); W.water = buildWater(scene, L); step?.(); await tick(); W.town = (kind === 'city' ? buildCity : buildVillage)(scene, L, M, col, q); step?.(); await tick(); W.places = places(L); W.plants = (kind === 'city' ? plantCity : plantVillage)(scene, L, M, col, q); step?.(); await tick(); W.nav = new Nav(L, col);
  if (kind === 'village') W.plots = plotViews(scene, L, M); W.ring = ring(scene, M); W.glow = [...W.town.fires.map(p => [...p, 1]), ...W.town.lamps.map(p => [...p, 0])];
  await Promise.all(CAST[kind].map(async id => { const n = await loadNpc(id, W); W.npcs.push(n); step?.(); })); const o = CAST[kind]; W.npcs.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id));
  W.dispose = () => { W.npcs.forEach(n => n.dispose()); for (const m of [...scene.meshes]) if (!had.has(m) && !m.keep) m.dispose(); for (const n of [...scene.transformNodes]) if (!hadN.has(n) && !n.keep) n.dispose(); W.ground.dispose(true, false); W.water.mats.forEach(m => m.dispose()); W.town.farMat?.dispose(); }; return W;
}
function ring(scene, M) { const g = new Geo(); g.lathe(0, 0, 0, [[.62, .02], [.70, .05], [.78, .02]], 32); const mat = scene.getMaterialByName('ring') || (() => { const m = new BABYLON.StandardMaterial('ring', scene); m.emissiveColor = new BABYLON.Color3(1, .78, .32); m.disableLighting = true; m.alpha = .85; return m; })(); const r = g.mesh('ring', scene, mat, { moving: true, shadow: false }); r.setEnabled(false); return r; }
/** the player's twelve tiles in the empty field south of the channel */
export const plotAt = i => ({ x: -28.6 + (i % 3) * 6.4, z: 12.2 + Math.floor(i / 3) * 5 });
function plotViews(scene, L, M) {
  const soil = new Geo(); for (let k = 0; k < 7; k++) { soil.tint = [.62, .5, .42]; soil.tube([[-2.1, 0, -1.65 + k * .55], [0, .03, -1.65 + k * .55], [2.1, 0, -1.65 + k * .55]], .17, 6, .5); } const base = soil.mesh('soil', scene, M.mud); base.setEnabled(false);
  const [t] = tuft(scene, M, 'paddy', .36, .9, 2, 9); t.setEnabled(false); const n = 44, m = new Float32Array(n * 16), c = new Float32Array(n * 4); for (let k = 0; k < n; k++) { BABYLON.Matrix.Compose(new BABYLON.Vector3(1, 1, 1), BABYLON.Quaternion.RotationYawPitchRoll(k * 2.1, 0, 0), new BABYLON.Vector3(-1.95 + (k % 8) * .56, 0, -1.5 + Math.floor(k / 8) * .6)).copyToArray(m, k * 16); c.set([1, 1, 1, 1], k * 4); }
  return Array.from({ length: 12 }, (_, i) => { const p = plotAt(i), y = L.height(p.x, p.z), s = base.clone('soil' + i, null, true), g = t.clone('crop' + i, null, true); g.makeGeometryUnique(); for (const q of [s, g]) { q.unfreezeWorldMatrix(); q.position.set(p.x, y + .06, p.z); q.setEnabled(false); q.isPickable = false; q.doNotSyncBoundingInfo = false; q.computeWorldMatrix(true); } g.thinInstanceSetBuffer('matrix', m, 16, true); g.thinInstanceSetBuffer('color', c.slice(), 4, false); g.hasVertexAlpha = false; g.thinInstanceRefreshBoundingInfo(true); s.refreshBoundingInfo(); s.alwaysSelectAsActiveMesh = g.alwaysSelectAsActiveMesh = false; return { s, g, k: '' }; });
}
export function drawPlots(W, plots) { W.plots?.forEach((v, i) => { const p = plots[i], k = p.s + '|' + Math.round(p.g) + (p.w > 0); if (k === v.k) return; v.k = k; v.s.setEnabled(p.s > 0); v.g.setEnabled(p.s >= 2); const f = p.s === 3 ? 1 : .16 + .8 * Math.min(1, p.g / 26); v.g.scaling.set(.75 + .3 * f, f, .75 + .3 * f); const gold = p.s === 3, c = new Float32Array(44 * 4); for (let j = 0; j < 44; j++) c.set(gold ? [1.35, 1.02, .55, 1] : p.w > 0 ? [.95, 1.05, .85, 1] : [1.15, .98, .7, 1], j * 4); v.g.thinInstanceSetBuffer('color', c, 4, false); }); }

/** rain that follows the camera */
export class Rain {
  constructor(scene, n = 900) { const P = [], C = [], I = [], S = 26; for (let i = 0; i < n; i++) { const x = Math.random() * S, y = Math.random() * 14, z = Math.random() * S, a = Math.random() * 3.14, w = .011, b = i * 4; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + Math.cos(a) * w * s, y + t * .62, z + Math.sin(a) * w * s); C.push(x, y, z, t); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const m = this.mesh = new BABYLON.Mesh('rain', scene), v = new BABYLON.VertexData(); v.positions = P; v.colors = C; v.indices = I; v.applyToMesh(m); m.keep = true; m.alwaysSelectAsActiveMesh = true; m.isPickable = false; m.applyFog = false;
    const s = this.mat = new BABYLON.ShaderMaterial('rain', scene, { vertexSource: `precision highp float;attribute vec3 position;attribute vec4 color;uniform mat4 viewProjection;uniform vec3 eye;uniform float t;varying float a;void main(){vec3 o=color.xyz,l=position-o;float S=26.,H=14.;vec3 p;p.x=mod(o.x-eye.x-t*1.1,S)-S*.5;p.z=mod(o.z-eye.z,S)-S*.5;p.y=mod(o.y-eye.y-t*11.,H)-H*.45;a=(1.-length(p.xz)/13.)*(.35+.65*color.w);gl_Position=viewProjection*vec4(eye+p+l+vec3(-.06*l.y,0.,0.),1.);}`, fragmentSource: 'precision highp float;varying float a;uniform float k;uniform vec3 hor;void main(){gl_FragColor=vec4(hor*1.15+.12,clamp(a,0.,1.)*k*.42);}' }, { attributes: ['position', 'color'], uniforms: ['viewProjection', 'eye', 't', 'k', 'hor'], needAlphaBlending: true }); s.backFaceCulling = false; m.material = s; m.setEnabled(false); this.k = 0; this.t = 0; }
  update(dt, on, eye, sky, covered) { this.k += ((on ? 1 : 0) - this.k) * Math.min(1, dt * .7); this.t += dt; const v = this.k > .02 && !covered; if (v !== this.mesh.isEnabled()) this.mesh.setEnabled(v); if (v) { this.mat.setVector3('eye', eye); this.mat.setFloat('t', this.t); this.mat.setFloat('k', this.k); this.mat.setColor3('hor', sky.hor); } }
}
