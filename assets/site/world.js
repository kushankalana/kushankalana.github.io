/* The lake behind the page: one night, from dusk to sunrise, moved by scroll.
   Everything is drawn in code with three.js. Created for Kushan Kalana. */
(() => {
const T = window.THREE, canvas = document.getElementById('world');
const root = document.documentElement;
if (!T || !canvas) { root.classList.add('no-gl'); return; }
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { root.classList.add('no-gl'); return; }

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const V = (x, y, z) => new T.Vector3(x, y, z);
const hex = h => { const n = parseInt(h.slice(1), 16); return new T.Color().setRGB((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 'srgb-linear'); };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- The times of night. Change colours here. ---------- */
const PHASES = [
  // 0 dusk
  { top: '#2a1a5e', mid: '#a8407c', hor: '#ff9a56', far: '#8f3f78', near: '#1d1036', water: '#2a1450', sun: '#ffd58a', sunY: .085, stars: .15, moon: 0, lamps: .35, fly: .5, cam: [0, 1.7, 13], look: [0, 3.5, -10] },
  // 1 night, the lantern
  { top: '#0b1038', mid: '#1b2163', hor: '#4a4a9c', far: '#2b3080', near: '#0a0d2c', water: '#0a0f35', sun: '#ff9a56', sunY: -.25, stars: 1, moon: 0, lamps: 1, fly: 1, cam: [0, 2.7, 11], look: [0, 4.2, -10] },
  // 2 deep night, the chess board
  { top: '#071334', mid: '#123568', hor: '#3d7f9e', far: '#1f4f7c', near: '#06122b', water: '#06182f', sun: '#ff9a56', sunY: -.3, stars: 1, moon: 1, lamps: .5, fly: .7, cam: [0, 3.3, 10.5], look: [0, 2.0, -10] },
  // 3 before dawn
  { top: '#17164a', mid: '#4b3a86', hor: '#e07f92', far: '#4a3a80', near: '#120f35', water: '#1b1a4d', sun: '#ffb27a', sunY: -.06, stars: .55, moon: 0, lamps: .25, fly: .3, cam: [0, 1.6, 12], look: [0, 5.2, -10] },
  // 4 sunrise
  { top: '#8fb4e6', mid: '#f9c6bb', hor: '#ffe3a8', far: '#b98fb4', near: '#3c2a5c', water: '#a98fc0', sun: '#fff3c9', sunY: .11, stars: 0, moon: 0, lamps: 0, fly: 0, cam: [0, 1.35, 12.5], look: [0, 4.6, -10] },
];
const COL = ['top', 'mid', 'hor', 'far', 'near', 'water', 'sun'], NUM = ['sunY', 'stars', 'moon', 'lamps', 'fly'];
for (const p of PHASES) for (const k of COL) p[k] = hex(p[k]);
const now = {}; for (const k of COL) now[k] = new T.Color();
now.cam = V(0, 0, 0); now.look = V(0, 0, 0);
function mixPhase(t) {
  const i = Math.min(3, Math.floor(clamp(t, 0, 4))), f = clamp(t - i), s = f * f * (3 - 2 * f), a = PHASES[i], b = PHASES[i + 1];
  for (const k of COL) now[k].copy(a[k]).lerp(b[k], s);
  for (const k of NUM) now[k] = lerp(a[k], b[k], s);
  now.cam.set(...a.cam).lerp(V(...b.cam), s); now.look.set(...a.look).lerp(V(...b.look), s);
}

/* ---------- Shared uniforms ---------- */
const U = { time: { value: 0 }, top: { value: now.top }, mid: { value: now.mid }, hor: { value: now.hor }, sunC: { value: now.sun },
  far: { value: now.far }, near: { value: now.near }, waterC: { value: now.water }, sunDir: { value: V(0, 0, -1) }, stars: { value: 0 }, moon: { value: 0 }, px: { value: 1 } };
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .1, 400);
const mat = (vs, fs, uniforms = {}, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, uniforms), ...o });
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- Sky ---------- */
const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), mat(
  `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec3 d;uniform vec3 top,mid,hor,sunC,sunDir;uniform float time,stars,moon;${NOISE}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);
    vec3 c=mix(hor,mid,smoothstep(0.,.17,y));c=mix(c,top,smoothstep(.12,.62,y));
    float a=acos(clamp(dot(n,normalize(sunDir)),-1.,1.));
    c+=sunC*.38*exp(-a*5.5);c=mix(c,sunC,smoothstep(.088,.084,a));
    vec2 q=vec2(atan(n.x,-n.z)*2.2,y*13.);float cl=smoothstep(.5,.8,fbm(q*vec2(1.6,1.)+vec2(time*.006,0.)))*smoothstep(.02,.1,y)*smoothstep(.55,.2,y);
    c=mix(c,mix(hor,sunC,.35),cl*.38);
    if(stars>.01){vec2 g=vec2(atan(n.x,-n.z)*70.,asin(n.y)*70.);vec2 id=floor(g),f=fract(g)-.5;float r=h21(id);
      vec2 o=(vec2(h21(id+3.1),h21(id+9.7))-.5)*.7;float s=smoothstep(.1*r,0.,length(f-o))*step(.86,r);
      c+=s*stars*(.55+.45*sin(time*1.6+r*80.))*smoothstep(.05,.3,y)*vec3(1.,.95,.88);}
    if(moon>.01){vec3 m=normalize(vec3(-.02,.16,-1.));float b=acos(clamp(dot(n,m),-1.,1.));
      float disc=smoothstep(.052,.049,b);float mar=.86+.14*fbm(n.xy*38.);
      c+=vec3(.55,.68,.9)*.3*exp(-b*9.)*moon;c=mix(c,vec3(1.,.97,.88)*mar,disc*moon);}
    gl_FragColor=vec4(c,1.);}`, {}, { side: T.BackSide, depthWrite: false }));
sky.renderOrder = -10; scene.add(sky);

/* ---------- Cut-paper land ---------- */
const paper = (depth, mistH) => mat(
  `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  `varying vec3 w;uniform vec3 far,near,hor;uniform float depth,mist,time;${NOISE}
  void main(){vec3 c=mix(near,far,depth);float m=smoothstep(mist,0.,w.y+vn(vec2(w.x*.12+time*.05,w.y*.2))*mist*.35);
    c=mix(c,hor,m*(.18+.55*depth));gl_FragColor=vec4(c,1.);}`, { depth: { value: depth }, mist: { value: mistH } }, { side: T.DoubleSide });
const cut = (pts, z, depth, mist, x = 0, y = 0, s = 1) => {
  const sh = new T.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
  const m = new T.Mesh(new T.ShapeGeometry(sh), paper(depth, mist)); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); return m;
};
const wave = (x, s) => Math.sin(x * .9 + s) * .5 + Math.sin(x * 2.1 + s * 2.3) * .28 + Math.sin(x * 4.7 + s * 5.1) * .12;
function ridge(w, base, amp, f, s, rough, step = .6) {
  const p = [[-w, -1]]; for (let x = -w; x <= w; x += step) p.push([x, base + amp * wave(x * f, s) + rnd() * rough]); p.push([w, -1]); return p;
}
cut(ridge(120, 9, 6, .05, 1.2, .3, 1.5), -105, .96, 16);
// the lion rock
cut([[-26, -1], [-17, 3], [-12, 5.2], [-10.6, 9], [-10.9, 14.5], [-9.6, 17.3], [-7, 18.1], [-3, 17.7], [1, 18.5], [5, 18], [8.2, 18.2], [9.6, 16.8], [9.9, 12], [11.4, 7.2], [15, 4.8], [22, 2.6], [32, -1]], -88, .8, 11, -30, 0, 1);
cut(ridge(90, 4.4, 2.6, .09, 4.4, .5, .8), -74, .66, 8);
// the stupa
(() => {
  const p = [[-7.4, -1], [-7.4, .8], [-6.7, .8], [-6.7, 1.5], [-6, 1.5], [-6, 2.2]];
  for (let a = Math.PI; a >= 0; a -= .12) p.push([Math.cos(a) * 5.2, 2.2 + Math.pow(Math.sin(a), .85) * 5.8]);
  p.splice(p.length >> 1); const half = p.filter(q => q[0] < -1.3);
  half.push([-1.3, 7.7], [-1.3, 9.5], [-1.6, 9.5], [-1.6, 9.9], [-.95, 9.9], [-.62, 11.6], [-.42, 13.6], [-.2, 15.4], [0, 17.4]);
  const all = half.concat(half.slice(0, -1).reverse().map(q => [-q[0], q[1]]));
  cut(all, -62, .5, 6, 15.5, 2, 1.05);
})();
cut(ridge(80, 2.2, 1.1, .16, 9.1, 1.1, .45), -58, .42, 5);
cut(ridge(60, 1.0, .55, .3, 3.3, .9, .3), -42, .26, 3);

function palmGeo(h, lean) {
  const v = [], tri = (a, b, c) => v.push(...a, 0, ...b, 0, ...c, 0);
  const at = t => [lean * t * t, h * t]; const n = 9;
  for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), w = .16 - .08 * i / n, u = .16 - .08 * (i + 1) / n;
    tri([a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + u, b[1]]); tri([a[0] - w, a[1]], [b[0] + u, b[1]], [b[0] - u, b[1]]); }
  const top = at(1), fr = 13;
  for (let k = 0; k < fr; k++) {
    const ang = lerp(-.35, Math.PI + .35, k / (fr - 1)) + (rnd() - .5) * .16, L = h * .36 * (.8 + rnd() * .35), dx = Math.cos(ang), dy = Math.sin(ang);
    const q = t => [top[0] + dx * L * t, top[1] + dy * L * t * .75 - L * .72 * t * t]; const m = 40;
    for (let i = 0; i < m; i++) { const a = q(i / m), b = q((i + 1) / m), tt = i / m, d = L * (.24 + (i % 3) * .035) * Math.sin(Math.PI * Math.min(1, tt * .86 + .12));
      tri([a[0], a[1] + .05], [a[0], a[1] - .05], b);
      const s = Math.sign(dx) || 1; tri(a, b, [a[0] + s * d * .55, a[1] - d]); tri(a, b, [a[0] + s * d * .75, a[1] + d * .28]); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g;
}
const palms = [];
[[-33, 11, 2.4, -36, .2], [-29, 14, -1.6, -34, .17], [-24, 9.5, 1.2, -36, .2], [27, 12, -2, -36, .2], [31, 15, 1.8, -34, .17], [36, 10.5, -1, -36, .2], [22, 8, 1, -38, .24], [-19, 7.5, -.9, -39, .24],
 [-15.5, 13.5, 3.2, -14, .02], [-18.5, 11, 1.4, -15, .03], [16.5, 14.5, -3, -14, .02], [20, 11.5, -1.2, -15, .03]].forEach(([x, h, l, z, d]) => {
  const m = new T.Mesh(palmGeo(h, l), paper(d, 2.5)); m.position.set(x, -.2, z); m.userData.p = rnd() * 6; m.userData.x = z > -20 ? x : 0; scene.add(m); palms.push(m); });
[-1, 1].forEach(s => cut(ridge(9, .75, .4, .9, s * 3, .35, .2).map(p => [p[0], p[1] * clamp((9 - Math.abs(p[0])) / 5) - .1]), -14.5, .02, 1.5, s * 19, 0));
// huts on the far shore
[[-13, -40, 1.25], [-9.2, -41, 1], [8.6, -40, 1.1]].forEach(([x, z, s]) => cut([[-1.4, 0], [-1.4, 1.1], [-2.1, 1], [-.5, 2.6], [.5, 2.6], [2.1, 1], [1.4, 1.1], [1.4, 0]], z, .16, 2.5, x, .6, s));

/* ---------- Glow sprites ---------- */
const glowGeo = new T.PlaneGeometry(1, 1);
const glow = (color, size) => { const m = new T.Mesh(glowGeo, mat(
  `varying vec2 u;uniform float size;void main(){u=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*size;gl_Position=projectionMatrix*p;}`,
  `varying vec2 u;uniform vec3 c;uniform float a;void main(){float d=length(u);float g=pow(max(0.,1.-d),2.4);gl_FragColor=vec4(c*g*a,1.);}`,
  { c: { value: color }, a: { value: 1 }, size: { value: size } }, { blending: T.AdditiveBlending, depthWrite: false, transparent: true })); m.frustumCulled = false; return m; };

/* ---------- Boat with a lamp ---------- */
const boat = new T.Group();
{ const sh = new T.Shape(); sh.moveTo(-1.9, .5); sh.quadraticCurveTo(-1.3, -.08, 0, -.08); sh.quadraticCurveTo(1.3, -.08, 1.9, .5); sh.quadraticCurveTo(1, .27, 0, .27); sh.quadraticCurveTo(-1, .27, -1.9, .5);
  const hull = new T.Mesh(new T.ShapeGeometry(sh, 12), paper(.03, .2)), pole = new T.Mesh(new T.PlaneGeometry(.045, 1.15), paper(.03, .2)); pole.position.set(1.1, .78, 0);
  const g = glow(hex('#ffa84a'), 2.6); g.position.set(1.1, 1.28, .1); boat.add(hull, pole, g); boat.userData.g = g; boat.position.set(-7, .02, -10); scene.add(boat); }

/* ---------- Lantern shape: the eight-sided atapattama ---------- */
const S = 1 + Math.SQRT2;
function quad(o, a, b, c, d, uvs) { o.p.push(...a, ...b, ...c, ...a, ...c, ...d); const u = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]]; o.u.push(...u[0], ...u[1], ...u[2], ...u[0], ...u[2], ...u[3]); }
const toGeo = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.computeVertexNormals(); return g; };
const rot = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const cover = toGeo((o => (quad(o, [-1, -1, S], [1, -1, S], [1, 1, S], [-1, 1, S]), o))({ p: [], u: [] }));
const patt = { p: [], u: [] }, solid = { p: [], u: [] };
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = p => rot(p, a);
  quad(solid, r([-1, -1, S]), r([1, -1, S]), r([1, 1, S]), r([-1, 1, S]));
  if (i % 2) quad(patt, r([-1, -1, S]), r([1, -1, S]), r([1, 1, S]), r([-1, 1, S])); }
for (const o of [patt, solid]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = p => rot(p, a);
  quad(o, r([-1, 1, S]), r([1, 1, S]), r([1, S, 1]), r([-1, S, 1])); quad(o, r([1, -1, S]), r([-1, -1, S]), r([-1, -S, 1]), r([1, -S, 1]));
  const t = (a, b, c) => { o.p.push(...a, ...b, ...c); o.u.push(.1, .1, .9, .1, .5, .8); };
  t(r([1, 1, S]), r([S, 1, 1]), r([1, S, 1])); t(r([S, -1, 1]), r([1, -1, S]), r([1, -S, 1])); }
quad(solid, [-1, S, 1], [1, S, 1], [1, S, -1], [-1, S, -1]); quad(solid, [-1, -S, -1], [1, -S, -1], [1, -S, 1], [-1, -S, 1]);
const pattGeo = toGeo(patt), solidGeo = toGeo(solid);

const LIT = ['#ffb347', '#48d6cf', '#c98bff', '#5fb4ff'].map(hex), lanternLight = { value: LIT[0].clone() };
const lantern = new T.Group(), spin = new T.Group(); lantern.add(spin); scene.add(lantern);
const faces = [], loader = new T.TextureLoader();
const LV = `varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);e=-normalize(p.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`;
for (let i = 0; i < 4; i++) {
  const m = new T.Mesh(cover, mat(LV, `varying vec2 u;varying vec3 n,e;uniform sampler2D map;uniform vec3 tint;uniform float time,on;
    void main(){vec2 p=u*2.-1.;float d=length(p);vec3 t=texture2D(map,u*.96+.02).rgb;t=mix(tint*(1.05-.5*d),t,on);
      float f=abs(dot(n,e));float br=.42+.72*smoothstep(.1,.95,f);float fl=1.+.035*sin(time*7.)*sin(time*3.1);
      vec3 c=t*br*fl*1.08+tint*.16*(1.-d*.6);float b=max(abs(p.x),abs(p.y));c=mix(c,tint*.75,smoothstep(.93,.95,b));gl_FragColor=vec4(c,1.);}`,
    { map: { value: null }, tint: { value: LIT[i] }, on: { value: 0 } }));
  m.rotation.y = i * Math.PI / 2; spin.add(m); faces.push(m);
  if (window.LANTERN_COVERS) loader.load(window.LANTERN_COVERS[i], t => { t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); m.material.uniforms.map.value = t; m.material.uniforms.on.value = 1; dirty = true; });
}
// cut tissue paper with a lotus pattern
const tissue = new T.Mesh(pattGeo, mat(LV, `varying vec2 u;varying vec3 n,e;uniform vec3 light;uniform float time;
  void main(){vec2 p=u*2.-1.;float r=length(p),a=atan(p.y,p.x);float pet=.62+.2*abs(cos(a*4.));float k=smoothstep(pet,pet-.03,r)-smoothstep(pet-.13,pet-.16,r);
    float pet2=.33+.12*abs(cos(a*4.+.785));k+=smoothstep(pet2,pet2-.03,r);k-=smoothstep(.13,.1,r);k=clamp(k,0.,1.);
    float f=abs(dot(n,e));vec3 base=mix(vec3(.93,.2,.42),light,.35);vec3 c=mix(base*(.5+.45*f),mix(light,vec3(1.,.95,.8),.6),k);
    c*=.72+.45*(1.-r*.5);gl_FragColor=vec4(c,1.);}`, { light: lanternLight }, { side: T.DoubleSide })); spin.add(tissue);
// bamboo frame
{ const g = [], seen = new Set(), P = solid.p, key = (a, b) => [a, b].map(q => q.map(x => x.toFixed(2)).join()).sort().join('|');
  const bar = (a, b) => { const k = key(a, b); if (seen.has(k)) return; seen.add(k); const A = V(...a), B = V(...b), d = B.clone().sub(A); if (Math.abs(d.length() - 2) > .02) return;
    const c = new T.CylinderGeometry(.045, .045, 2.06, 6); c.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(.5); c.translate(m.x, m.y, m.z); g.push(c); };
  for (let i = 0; i < P.length; i += 9) { const a = P.slice(i, i + 3), b = P.slice(i + 3, i + 6), c = P.slice(i + 6, i + 9); bar(a, b); bar(b, c); bar(c, a); }
  const cord = new T.CylinderGeometry(.02, .02, 14, 5); cord.translate(0, S + 7, 0); g.push(cord);
  spin.add(new T.Mesh(T.mergeGeometries(g), mat(LV, `varying vec3 n;uniform vec3 light;void main(){gl_FragColor=vec4(mix(vec3(1.,.86,.6),light,.25)*(.55+.45*n.z),1.);}`, { light: lanternLight }))); }
// paper tails
{ const g = []; for (let i = 0; i < 16; i++) { const L = 2.6 + (i % 2) * .9, s = new T.PlaneGeometry(.3, L, 1, 14); s.translate(0, -L / 2, 0); const k = i % 4 / 4 * 1.8 - .75; s.rotateY(0); s.translate(k, -S, 1); s.rotateY((i >> 2) * Math.PI / 2); g.push(s); }
  spin.add(new T.Mesh(T.mergeGeometries(g), mat(`varying vec2 u;varying float k;uniform float time,sway;void main(){u=uv;vec3 p=position;float t=1.-uv.y;k=t;float s=p.x*3.+p.z*2.;
    p.x+=(sin(time*1.7+t*4.+s)*.16+sway)*t;p.z+=cos(time*1.4+t*3.+s)*.14*t;p.x+=normal.x*t*.35;p.z+=normal.z*t*.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `varying vec2 u;varying float k;uniform vec3 light;void main(){vec3 a=mix(vec3(1.,.93,.84),light,.45);float st=step(.5,fract(k*9.));vec3 c=mix(a,vec3(.95,.3,.5),st*.75);c*=mix(1.05,.45,k);gl_FragColor=vec4(c,1.);}`,
    { light: lanternLight, sway: { value: 0 } }, { side: T.DoubleSide }))); }
const halo = glow(lanternLight.value, 15); halo.position.z = -1.5; lantern.add(halo); halo.renderOrder = -1;

/* ---------- Small lanterns in the sky ---------- */
const N = small ? 26 : 46, seeds = new Float32Array(N * 4);
for (let i = 0; i < N; i++) { seeds[i * 4] = (rnd() - .5) * 64; seeds[i * 4 + 1] = rnd(); seeds[i * 4 + 2] = -46 + rnd() * 36; seeds[i * 4 + 3] = rnd(); }
const flockGeo = solidGeo.clone(); flockGeo.setAttribute('s', new T.InstancedBufferAttribute(seeds, 4));
const flock = new T.InstancedMesh(flockGeo, mat(`attribute vec4 s;varying vec3 n;varying vec4 q;varying float y;uniform float time,amt;
  void main(){float k=fract(s.y+time*.006*(.6+s.w));float a=time*.18*(s.w-.5)+s.w*6.;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 p=position;p.xz=r*p.xz;n=normal;n.xz=r*n.xz;y=position.y;q=s;
    float sc=(.12+.1*s.w)*step(s.w*.92,amt)*smoothstep(0.,.05,k)*smoothstep(1.,.85,k);p=p*sc+vec3(s.x+sin(time*.2+s.w*9.)*.8,1.4+k*25.,s.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying vec3 n;varying vec4 q;varying float y;void main(){vec3 c=q.w<.5?vec3(1.,.68,.32):q.w<.75?vec3(1.,.47,.56):vec3(1.,.86,.55);c*=.72+.4*abs(n.z)-.09*y;gl_FragColor=vec4(c,1.);}`, { amt: { value: 0 } }), N);
flock.frustumCulled = false; scene.add(flock);

/* ---------- Fireflies ---------- */
const FN = small ? 40 : 90, fp = []; for (let i = 0; i < FN; i++) fp.push((rnd() - .5) * 26, .3 + rnd() * 5, -14 + rnd() * 22);
const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3));
const flies = new T.Points(fg, mat(`varying float a;uniform float time,px;void main(){vec3 p=position;float s=p.x*7.+p.z*3.;p.x+=sin(time*.4+s)*.9;p.y+=sin(time*.6+s*1.7)*.5;a=pow(.5+.5*sin(time*1.3+s*2.),3.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(26.,px*95./-m.z);gl_Position=projectionMatrix*m;}`,
  `varying float a;uniform float amt;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.);gl_FragColor=vec4(vec3(1.,.85,.45)*g*a*amt,1.);}`, { amt: { value: 1 } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
flies.frustumCulled = false; scene.add(flies);

/* ---------- Water lilies ---------- */
const petal = (() => { const g = new T.PlaneGeometry(1, 1, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = p.getY(i) + .5, w = .26 * Math.pow(Math.sin(Math.PI * Math.pow(t, .72) * .985 + .02), .8); p.setXYZ(i, u * w, t, (u * u * w * .55) - Math.sin(t * Math.PI) * .13); } g.computeVertexNormals(); return g; })();
const lilies = [], tmp = new T.Object3D();
function lily(x, z, s, hue) {
  const n = 30, m = new T.InstancedMesh(petal, mat(`varying float t;varying vec3 n;varying float c;void main(){t=uv.y;c=abs(uv.x-.5)*2.;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    `varying float t,c;varying vec3 n;uniform vec3 a,b,hor;uniform float lum;void main(){vec3 k=mix(a,b,smoothstep(.05,.95,t));k*=.72+.34*abs(n.z)+.1*n.y;k=mix(k,k*hor*1.25,.35);k*=1.-.08*smoothstep(.1,0.,c);gl_FragColor=vec4(k*lum,1.);}`,
    { a: { value: hex(hue[0]) }, b: { value: hex(hue[1]) }, lum: { value: 1 } }, { side: T.DoubleSide }), n);
  const g = new T.Group(); g.add(m); g.position.set(x, .04, z); g.scale.setScalar(s); g.userData = { m, open: -1, ph: rnd() * 6 };
  const h = new T.Mesh(new T.SphereGeometry(.13, 10, 8), mat(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform vec3 hor;void main(){gl_FragColor=vec4(vec3(1.,.8,.25)*(.55+.45*hor.r),1.);}`)); h.position.y = .16; h.scale.y = .8; g.add(h);
  scene.add(g); lilies.push(g); return g;
}
function bloom(g, o) { if (Math.abs(g.userData.open - o) < .004) return; g.userData.open = o; let i = 0;
  [[8, .16, .72], [10, .5, .92], [12, .86, 1.02]].forEach(([c, tilt, len], r) => { for (let k = 0; k < c; k++) { tmp.rotation.set(0, 0, 0); tmp.position.set(0, 0, 0); tmp.rotation.order = 'YXZ'; tmp.rotation.y = k / c * Math.PI * 2 + r * .35; tmp.rotation.x = lerp(.04 + r * .05, tilt * 1.45, o); tmp.scale.set(lerp(.8, 1, o), len, 1); tmp.updateMatrix(); g.userData.m.setMatrixAt(i++, tmp.matrix); } }); g.userData.m.instanceMatrix.needsUpdate = true; g.userData.m.frustumCulled = false; }
const PINK = ['#fff0ea', '#ff5f96'], BLUE = ['#f4f0ff', '#6f78f2'];
lily(1.1, 6.6, .5, PINK); lily(4.3, 5.2, .55, BLUE); lily(-6.4, 2.5, .6, BLUE); lily(6.6, 1.2, .65, PINK); lily(-2.1, 1.5, .42, PINK); lily(2.6, 2.4, .4, BLUE);
const queen = lily(0, 7.7, .9, PINK);
{ const sh = new T.Shape(); sh.absarc(0, 0, 1, .22, Math.PI * 2 - .22); sh.lineTo(.08, 0); const pg = new T.ShapeGeometry(sh, 20); pg.rotateX(-Math.PI / 2);
  const pads = new T.InstancedMesh(pg, mat(`varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    `varying vec2 u;uniform vec3 near,hor;void main(){float r=length(u),a=atan(u.y,u.x);float v=smoothstep(.96,1.,cos(a*13.))*.22*r;vec3 c=mix(near,vec3(.12,.42,.36),.5)*(.85+.4*r)+hor*(.07+v);c=mix(c,hor,smoothstep(.93,1.,r)*.3);gl_FragColor=vec4(c,1.);}`, {}, { side: T.DoubleSide }), 46);
  for (let i = 0; i < 46; i++) { const l = lilies[i % 7], a = rnd() * 6.3, d = .6 + rnd() * 2; tmp.rotation.set(0, rnd() * 6.3, 0); tmp.position.set(l.position.x + Math.cos(a) * d * 1.3, .02 + i * .0004, l.position.z + Math.sin(a) * d * .8); tmp.scale.setScalar(.22 + rnd() * .4); tmp.updateMatrix(); pads.setMatrixAt(i, tmp.matrix); }
  pads.frustumCulled = false; scene.add(pads); }

/* ---------- Chess: Morphy's Opera Game, Paris 1858 ---------- */
const chess = new T.Group(); scene.add(chess);
const moonDir = V(.35, .8, .55).normalize();
const pieceMat = (a, b) => mat(`varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);e=-normalize(p.xyz);y=position.y;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`,
  `varying vec3 n,e;varying float y;uniform vec3 a,b,L,hor;void main(){vec3 N=normalize(n);float d=max(0.,dot(N,L));float s=pow(max(0.,dot(N,normalize(L+e))),38.);float r=pow(1.-max(0.,dot(N,e)),2.6);
   vec3 c=mix(b,a,.25+.75*d)*(.62+.42*smoothstep(0.,.5,y))+s*.6+hor*r*.75;gl_FragColor=vec4(c,1.);}`, { a: { value: hex(a) }, b: { value: hex(b) }, L: { value: moonDir } }, { side: T.DoubleSide });
const MW = pieceMat('#fff2d0', '#c08a4a'), MB = pieceMat('#5a4aa8', '#1a1246');
const lathe = p => new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 22), base = [[0, 0], [.34, 0], [.35, .07], [.29, .12], [.27, .17]];
const G = {
  p: lathe([...base, [.13, .27], [.1, .46], [.18, .5], [.1, .54], [.17, .62], [.18, .7], [.13, .79], [0, .83]]),
  r: lathe([...base, [.19, .28], [.17, .62], [.25, .7], [.26, .9], [.17, .9], [.17, .82], [0, .82]]),
  b: lathe([...base, [.15, .32], [.11, .72], [.2, .77], [.11, .81], [.17, .92], [.15, 1.04], [.04, 1.17], [.06, 1.21], [0, 1.26]]),
  q: lathe([...base, [.17, .34], [.12, .9], [.22, .95], [.13, 1], [.24, 1.26], [.17, 1.22], [.08, 1.3], [.06, 1.38], [0, 1.41]]),
  k: T.mergeGeometries([lathe([...base, [.18, .34], [.13, .96], [.24, 1.02], [.14, 1.07], [.23, 1.34], [.1, 1.4], [0, 1.41]]), new T.BoxGeometry(.07, .3, .07).translate(0, 1.54, 0), new T.BoxGeometry(.21, .07, .07).translate(0, 1.56, 0)]),
  n: (() => { const s = new T.Shape(); [[-.2, .15], [-.17, .42], [-.22, .72], [-.1, .98], [.02, 1.1], [.06, .99], [.2, .86], [.33, .68], [.27, .58], [.12, .64], [.04, .62], [.15, .42], [.2, .15]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
    const e = new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 2 }); e.translate(0, 0, -.07); const l = lathe([...base, [.2, .22], [0, .22]]); return T.mergeGeometries([e, l.toNonIndexed()]); })(),
};
{ const v = [], c = []; const add = (x0, x1, z0, z1, y, k) => { v.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0); for (let i = 0; i < 6; i++) c.push(k); };
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) add(f - 4, f - 3, 3 - r, 4 - r, .001, (f + r) % 2 ? 1 : 0);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('k', new T.Float32BufferAttribute(c, 1));
  chess.add(new T.Mesh(g, mat(`attribute float k;varying float q;varying vec3 e;varying vec2 w;void main(){q=k;w=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(p.xyz);gl_Position=projectionMatrix*p;}`,
    `varying float q;varying vec3 e;varying vec2 w;uniform vec3 hor;uniform vec4 last;void main(){vec3 c=mix(vec3(.62,.12,.16),vec3(.97,.83,.58),q);c*=.86+.02*(w.x-w.y);c=mix(c,hor,.16);
      vec2 s=floor(w)+.5;float hit=step(length(s-last.xy),.1)+step(length(s-last.zw),.1);vec2 f=abs(fract(w)-.5);c=mix(c,vec3(1.,.74,.25),hit*(.35+.5*smoothstep(.4,.48,max(f.x,f.y))));gl_FragColor=vec4(c,1.);}`, { last: { value: { x: 99, y: 99, z: 99, w: 99, isVector4: true } } })));
  const rim = new T.Mesh(new T.BoxGeometry(9, .42, 9), pieceMat('#8a2b3c', '#2c0f2a')); rim.position.y = -.215; chess.add(rim);
  chess.userData.board = chess.children[0]; }
const sq = s => ({ f: s.charCodeAt(0) - 97, r: +s[1] - 1 }), at = (f, r, o) => o.set(f - 3.5, 0, 3.5 - r);
const GAME = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
let men = [], ply = 0, nextAt = 0, moves = [];
const shadowGeo = new T.CircleGeometry(.42, 18); shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = mat(`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 u;void main(){gl_FragColor=vec4(.05,.02,.1,.5*(1.-smoothstep(.45,1.,length(u))));}`, {}, { transparent: true, depthWrite: false });
function setup() {
  men.forEach(m => chess.remove(m.g)); men = []; ply = 0; moves = []; mark(null);
  [...'rnbqkbnr'].forEach((k, f) => [[k, 0, 1], ['p', 1, 1], ['p', 6, 0], [k, 7, 0]].forEach(([t, r, w]) => { const g = new T.Group(), m = new T.Mesh(G[t], w ? MW : MB), s = new T.Mesh(shadowGeo, shadowMat); s.position.y = .006; g.add(m, s); if (t === 'n') m.rotation.y = w ? 2.4 : -.75; at(f, r, g.position); chess.add(g); men.push({ g, m, f, r, w }); }));
}
function mark(a, b) { const l = chess.userData.board.material.uniforms.last.value; if (!a) { l.x = l.y = l.z = l.w = 99; return; } l.x = a.f - 3.5; l.y = 3.5 - a.r; l.z = b.f - 3.5; l.w = 3.5 - b.r; }
function step(t) {
  if (ply >= GAME.length) { setup(); nextAt = t + 1.6; return; }
  const mv = GAME[ply++], a = sq(mv.slice(0, 2)), b = sq(mv.slice(2)), me = men.find(m => m.f === a.f && m.r === a.r && !m.dead), foe = men.find(m => m.f === b.f && m.r === b.r && !m.dead);
  if (foe) { foe.dead = true; moves.push({ x: foe, t0: t + .35, die: true, from: foe.g.position.clone() }); }
  const go = (m, f, r) => { const to = V(0, 0, 0); at(f, r, to); moves.push({ x: m, t0: t, from: m.g.position.clone(), to, hop: Math.max(Math.abs(m.f - f), Math.abs(m.r - r)) > 1 ? .75 : .35 }); m.f = f; m.r = r; };
  go(me, b.f, b.r); if (mv === 'e1c1') go(men.find(m => m.f === 0 && m.r === 0 && !m.dead), 3, 0);
  mark(a, b); nextAt = t + (ply === GAME.length ? 5 : 1.35);
}
function play(t) { if (t > nextAt && !moves.length) step(t);
  moves = moves.filter(m => { const k = clamp((t - m.t0) / .7), e = k * k * (3 - 2 * k), g = m.x.g; if (m.die) { g.scale.setScalar(Math.max(.001, 1 - e)); if (k >= 1) g.visible = false; } else { g.position.lerpVectors(m.from, m.to, e); m.x.m.position.y = Math.sin(e * Math.PI) * m.hop; } return k < 1; }); }
setup();

/* ---------- Water that mirrors everything ---------- */
const mirrorSize = () => { const k = small ? .5 : .6; return [Math.max(256, innerWidth * k | 0), Math.max(256, innerHeight * k | 0)]; };
const wGeo = new T.PlaneGeometry(260, 150); const [mw, mh] = mirrorSize();
const water = new T.Reflector(wGeo, { textureWidth: mw, textureHeight: mh, clipBias: .003, multisample: 0, shader: {
  name: 'Lake', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, deep: { value: null }, hor: { value: null }, sunC: { value: null }, poke: { value: [V(0, 0, -99), V(0, 0, -99), V(0, 0, -99), V(0, 0, -99), V(0, 0, -99), V(0, 0, -99)] } },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 v;varying vec3 w;void main(){v=textureMatrix*vec4(position,1.);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 deep,hor,sunC;uniform float time;uniform vec3 poke[6];varying vec4 v;varying vec3 w;${NOISE}
  float H(vec2 p){float h=vn(p*vec2(.7,1.9)+vec2(time*.25,time*.4))*.55+vn(p*vec2(1.9,4.6)-vec2(time*.35,-time*.3))*.28+vn(p*vec2(5.,11.)+time*.6)*.1;
    for(int i=0;i<6;i++){float a=time-poke[i].z;if(a<3.5&&a>0.){float d=distance(p,poke[i].xy);h+=sin((d-a*2.1)*8.)*exp(-pow(d-a*2.1,2.)*2.6)*exp(-a*1.1)*.5;}}return h;}
  void main(){float dist=length(w-cameraPosition);float k=1./(1.+dist*.05);float e=.05;float h=H(w.xz);vec2 g=vec2(H(w.xz+vec2(e,0.))-h,H(w.xz+vec2(0.,e))-h)/e;
    vec4 q=v;q.xy+=g*vec2(.16,.42)*k*min(dist*.16,1.6);vec3 r=texture2DProj(tDiffuse,q).rgb;
    float up=normalize(cameraPosition-w).y;float fr=mix(.28,.94,pow(1.-up,3.));vec3 c=mix(deep,r,fr);
    c+=sunC*pow(max(0.,g.y*.42+.2),4.)*.5*smoothstep(60.,6.,dist);c=mix(c,hor,smoothstep(28.,75.,dist)*.35);gl_FragColor=vec4(c,1.);}` } });
water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -58); scene.add(water);
const wu = water.material.uniforms; wu.deep.value = now.water; wu.hor.value = now.hor; wu.sunC.value = now.sun;

/* ---------- Pointer: look around, ripples, turning the lantern ---------- */
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; let pk = 0, lastPoke = V(0, 0, 0), drag = null, turn = 0, turnV = 0;
const ray = V(0, 0, 0);
function ripple(cx, cy, t) { ray.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize(); if (ray.y > -.02) return; const d = -camera.position.y / ray.y, x = camera.position.x + ray.x * d, z = camera.position.z + ray.z * d; if (d > 45 || Math.hypot(x - lastPoke.x, z - lastPoke.z) < 1.1) return; lastPoke.set(x, 0, z); wu.poke.value[pk++ % 6].set(x, z, t); }
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; if (!calm) ripple(e.clientX, e.clientY, U.time.value); } if (drag !== null) { const d = (e.clientX - drag) * .008; turn += d; turnV = d; drag = e.clientX; dirty = true; } }, { passive: true });
addEventListener('pointerdown', e => { if (!calm) { lastPoke.set(999, 0, 0); ripple(e.clientX, e.clientY, U.time.value); } if (e.pointerType === 'mouse' && e.button === 0 && show.lantern > .5 && !e.target.closest('a,button,h1,h2,h3,p')) { drag = e.clientX; root.classList.add('turning'); e.preventDefault(); } });
addEventListener('pointerup', () => { drag = null; root.classList.remove('turning'); }); addEventListener('pointercancel', () => { drag = null; root.classList.remove('turning'); });

/* ---------- Scroll to state ---------- */
const $ = s => document.querySelector(s), show = { phase: 0, lantern: 0, face: 0, chess: 0 }, cur = { phase: 0, lantern: 0, face: 0, chess: 0 };
const works = [...document.querySelectorAll('.work')]; let keys = [], span = {}, covered = false, VW = 1, VH = 1, aspect = 1, dirty = true;
const topOf = el => el.getBoundingClientRect().top + scrollY;
function measure() {
  VW = innerWidth; VH = canvas.clientHeight || innerHeight; aspect = VW / VH; renderer.setSize(VW, VH, false); camera.aspect = aspect; camera.fov = aspect < .8 ? 52 : 42; camera.updateProjectionMatrix();
  const h = innerHeight, w0 = topOf(works[0]), wl = topOf(works[3]), ch = topOf($('#chess')), ab = topOf($('#about')), co = topOf($('#contact')), end = root.scrollHeight - h, stage = $('#ancient');
  keys = [[0, 0], [h * .25, .05], [w0, 1], [wl + h * .4, 1.1], [ch, 2], [ch + $('#chess').offsetHeight - h * .6, 2.1], [ab + h * .1, 3], [Math.max(ab + $('#about').offsetHeight - h, ab + h * .2), 3.12], [Math.min(co, end), 4]];
  span = { w0, wl, h, ch, chH: $('#chess').offsetHeight, a0: topOf(stage), a1: topOf(stage) + stage.offsetHeight - h };
  const [a, b] = mirrorSize(); water.getRenderTarget().setSize(a, b); dirty = true;
}
function read() {
  const y = scrollY; let p = 4; for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [a, pa] = keys[i - 1], [b, pb] = keys[i]; p = lerp(pa, pb, clamp((y - a) / Math.max(1, b - a))); break; }
  show.phase = p; show.lantern = smooth(span.w0 - span.h * .85, span.w0 - span.h * .15, y) * (1 - smooth(span.wl + span.h * .35, span.wl + span.h * .95, y));
  const f = clamp((y - span.w0) / Math.max(1, (span.wl - span.w0) / 3), 0, 3), i = Math.floor(f), k = f - i; show.face = i + smooth(.3, .7, k);
  show.chess = smooth(span.ch - span.h * .75, span.ch - span.h * .1, y) * (1 - smooth(span.ch + span.chH - span.h * .9, span.ch + span.chH - span.h * .3, y));
  covered = y > span.a0 + span.h * .02 && root.classList.contains('gate-open') && y < span.a1 + span.h * .02;
}

/* ---------- Loop ---------- */
let last = 0, dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), slow = 0, frames = 0, intro = calm ? 1 : 0;
renderer.setPixelRatio(dpr); U.px.value = dpr;
function draw(ms) {
  requestAnimationFrame(draw); const dt = Math.min(.06, (ms - last) / 1000 || .016), raw = ms - last; last = ms; if (document.hidden) return;
  read(); if (covered) return;
  // lower the resolution on slow devices
  if (++frames > 40 && raw < 400) { slow = slow * .95 + raw * .05; if (slow > 30 && dpr > .75) { dpr = Math.max(.75, dpr * .82); renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false); U.px.value = dpr; frames = 0; slow = 0; } }
  const e = calm ? 1 : 1 - Math.exp(-dt * 5.5); let moved = 0; for (const k in cur) { const d = show[k] - cur[k]; moved += Math.abs(d); cur[k] += d * e; }
  if (calm && moved < .0005 && !dirty) return; dirty = false;
  if (!calm) U.time.value += dt; else U.time.value = 12; const t = U.time.value; wu.time.value = t; intro = Math.min(1, intro + dt / 3.2); const inn = 1 - Math.pow(1 - intro, 4);
  mixPhase(cur.phase); const az = .06; U.sunDir.value.set(az, lerp(now.sunY - .11, now.sunY, inn), -1); U.stars.value = now.stars; U.moon.value = now.moon;
  ptr.sx += (ptr.x - ptr.sx) * e * .5; ptr.sy += (ptr.y - ptr.sy) * e * .5; if (calm) ptr.sx = ptr.sy = 0;
  camera.position.copy(now.cam); camera.position.x += ptr.sx * .55; camera.position.y += -ptr.sy * .22 + (1 - inn) * -.9; camera.position.z += (1 - inn) * 3; camera.lookAt(now.look.x + ptr.sx * .25, now.look.y, now.look.z); sky.position.copy(camera.position);
  flock.material.uniforms.amt.value = now.lamps; flies.material.uniforms.amt.value = now.fly; flies.visible = now.fly > .02;
  const narrow = aspect < .8, half = Math.tan(camera.fov * Math.PI / 360) * 7 * aspect;
  // lantern
  lantern.visible = cur.lantern > .004; if (lantern.visible) { const s = narrow ? Math.min(.5, half / 4.6) : Math.min(.66, half / 6.6), L = cur.lantern, out = 1 - L;
    lantern.position.set(narrow ? 0 : half * .45, (narrow ? 4.75 : 3.25) + out * out * 7.5 + Math.sin(t * .8) * .05, 4); lantern.scale.setScalar(s); lantern.rotation.z = Math.sin(t * .6) * .025;
    if (drag === null) { turnV *= Math.pow(.05, dt); turn += turnV; turn *= Math.pow(.12, dt); }
    spin.rotation.y = -cur.face * Math.PI / 2 + turn + (narrow ? 0 : -.2) + ptr.sx * .22 + Math.sin(t * .45) * .05 + out * 2.5; spin.rotation.x = .04 + ptr.sy * .06;
    const i = clamp(Math.floor(cur.face), 0, 3), j = Math.min(3, i + 1); lanternLight.value.copy(LIT[i]).lerp(LIT[j], cur.face - i); halo.material.uniforms.a.value = .5 * L; }
  // chess
  chess.visible = cur.chess > .004; if (chess.visible) { const c = cur.chess, s = narrow ? Math.min(.42, half / 5.9) : Math.min(.45, half / 10.2);
    chess.position.set(narrow ? 0 : half * .47, lerp(-3.2, narrow ? 4.2 : 1.85, c) + Math.sin(t * .7) * .05, narrow ? 2.5 : 3.4); chess.scale.setScalar(s); chess.rotation.set(narrow ? .62 : .3, -.62 + ptr.sx * .35 + Math.sin(t * .15) * .12 + (1 - c) * -1.4, 0); if (calm) { if (!chess.userData.d) { chess.userData.d = 1; } } else if (c > .6) play(t); }
  // small life
  palms.forEach(p => { p.rotation.z = Math.sin(t * .5 + p.userData.p) * .012; if (p.userData.x) p.position.x = p.userData.x + Math.sign(p.userData.x) * 4.5 * smooth(2.6, 4, cur.phase); }); boat.position.x = -7 + Math.sin(t * .05) * 2.2; boat.rotation.z = Math.sin(t * .9) * .018; boat.position.y = .02 + Math.sin(t * .8) * .02; boat.userData.g.material.uniforms.a.value = (.55 + .4 * now.lamps) * (1 - smooth(3.4, 4, cur.phase)) * (.94 + .06 * Math.sin(t * 9));
  const dawn = smooth(3.15, 3.95, cur.phase), dusk = 1 - smooth(0, .7, cur.phase); const lum = lerp(lerp(.5, .95, dusk), 1.12, dawn);
  lilies.forEach(l => { const q = l === queen; bloom(l, q ? dawn : Math.max(dawn, dusk * .55, .08)); l.position.y = (q ? lerp(-1.6, .05, smooth(3, 3.6, cur.phase)) : .04) + Math.sin(t * .9 + l.userData.ph) * .015; l.rotation.y = l.userData.ph + t * .03; l.userData.m.material.uniforms.lum.value = lum; });
  root.classList.toggle('dawn', cur.phase > 3.55);
  renderer.render(scene, camera);
}
addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure); addEventListener('load', measure); addEventListener('site:layout', measure);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
measure(); read(); Object.assign(cur, show); root.classList.add('gl'); requestAnimationFrame(draw);
})();
