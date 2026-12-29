// Height map, painted ground and water sheets. All data comes from assets/world/layout.json.
import { waterMaterial } from './materials.js';
export async function loadLayout(kind) {
  const L = await (await fetch(kind === 'city' ? 'assets/world/city.json' : 'assets/world/layout.json')).json(), H = L.heights, b = atob(H.data), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const q = new Uint16Array(u.buffer), n = H.n, h = new Float32Array(q.length); for (let i = 0; i < q.length; i++) h[i] = H.lo + q[i] / 65535 * H.range;
  const half = L.size / 2;
  L.height = (x, z) => { const a = Math.min(n - 1.001, Math.max(0, x + half)), c = Math.min(n - 1.001, Math.max(0, z + half)), i = Math.floor(a), j = Math.floor(c), f = a - i, g = c - j, k = j * n + i;   // same diagonal as the mesh
    return f + g <= 1 ? h[k] + (h[k + 1] - h[k]) * f + (h[k + n] - h[k]) * g : h[k + n + 1] + (h[k + n] - h[k + n + 1]) * (1 - f) + (h[k + 1] - h[k + n + 1]) * (1 - g); };
  L.roadX = z => kind === 'city' ? 0 : 5 * Math.sin(z / 35); L.ground = kind === 'city' ? 'assets/world/city_ground.jpg' : 'assets/world/ground.jpg'; L.sheds = kind === 'city' ? [...L.houses] : [...L.houses, L.shop, L.smithy, L.pottery, L.carpentry]; L.h = h; L.n = n; return L;
}
export function buildTerrain(scene, L, q) {
  const { n, h } = L, half = L.size / 2, mat = new BABYLON.StandardMaterial('ground', scene), t = new BABYLON.Texture(L.ground, scene, false, false); t.wrapU = t.wrapV = 0; t.anisotropicFilteringLevel = 8;
  mat.diffuseTexture = t; mat.specularColor = new BABYLON.Color3(.015, .015, .012); const d = new BABYLON.Texture('assets/world/ground_detail.webp', scene); d.uScale = d.vScale = 95; d.anisotropicFilteringLevel = 4;
  mat.detailMap.texture = d; mat.detailMap.isEnabled = true; mat.detailMap.diffuseBlendLevel = .75; mat.detailMap.bumpLevel = q.bump ? .8 : 0;
  // 5 x 5 tiles so that off-screen ground is skipped
  const T = 5, S = (n - 1) / T; for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {
    // on phones the outer tiles use half the points; a small skirt hides any seam
    const st = !q.high && (a === 0 || a === T - 1 || b === 0 || b === T - 1) ? 2 : 1, K = S / st, P = [], U = [], I = [], N = [], sk = st > 1 ? 1 : 0;
    for (let j = -sk; j <= K + sk; j++) for (let i = -sk; i <= K + sk; i++) {
      const ci = Math.max(0, Math.min(K, i)), cj = Math.max(0, Math.min(K, j)), x = a * S + ci * st, z = b * S + cj * st, k = z * n + x, e = (p, r) => h[Math.min(n - 1, Math.max(0, z + r)) * n + Math.min(n - 1, Math.max(0, x + p))]; P.push(x - half, h[k] - (ci !== i || cj !== j ? .6 : 0), z - half); U.push(x / (n - 1), z / (n - 1)); const nx = e(-1, 0) - e(1, 0), nz = e(0, -1) - e(0, 1), l = Math.hypot(nx, 2, nz); N.push(nx / l, 2 / l, nz / l);
      if (i < K + sk && j < K + sk) { const w = K + 1 + 2 * sk, m = (j + sk) * w + i + sk; I.push(m, m + 1, m + w, m + 1, m + w + 1, m + w); } }
    const m = new BABYLON.Mesh('ground', scene), v = new BABYLON.VertexData(); v.positions = P; v.uvs = U; v.normals = N; v.indices = I; v.applyToMesh(m); m.material = mat; m.receiveShadows = true; m.freezeWorldMatrix(); m.isPickable = false;
  }
  return mat;
}
export function buildWater(scene, L) {
  const mats = { tank: waterMaterial(scene, 'tank', '#28402f', '#6d6a45', .7), field: waterMaterial(scene, 'field', '#4c4630', '#6b5c3e', .13) }, meshes = [];
  const sheet = (x0, x1, z0, z1, y, step, mat) => { const P = [], C = [], I = [], nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)), keep = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, d = y - L.height(x, z); P.push(x, y, z); keep.push(d > -.35); C.push(1, 1, 1, Math.max(0, d)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 1, a + nx + 2]; if (q.some(k => keep[k])) I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    const m = new BABYLON.Mesh('water', scene), v = new BABYLON.VertexData(); v.positions = P; v.colors = C; v.indices = I; v.applyToMesh(m); m.material = mat; m.freezeWorldMatrix(); m.isPickable = false; meshes.push(m); };
  if (L.kind === 'city') { const p = L.pond; sheet(p.x - p.w / 2 - .5, p.x + p.w / 2 + .5, p.z - p.d / 2 - .5, p.z + p.d / 2 + .5, L.water, 1, mats.tank); return { mats: Object.values(mats), meshes }; }
  sheet(-149, -62, -72, 80, L.water, 1.5, mats.tank);
  for (const [a, b, c, d] of L.paddies) sheet(a - .4, b + .4, c - .4, d + .4, .235, 1, mats.field);
  sheet(-56.5, -10.5, 4.2, 5.8, .27, .4, mats.field); sheet(-55.1, -53.3, -39.8, 51.8, .27, .45, mats.field);
  return { mats: Object.values(mats), meshes };
}
