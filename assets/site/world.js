/* The lake behind the page: one night on a lake, moved by scroll, with shapes made of light.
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
  // 0 the procession tusker, under a green aurora
  { top: '#020b1c', mid: '#063347', hor: '#1c8a86', far: '#0c4a58', near: '#020a12', water: '#021822', sun: '#ffb45c', sunY: -.3, stars: 1, moon: 0, lamps: .55, fly: 1, aur: 1, cam: [0, 2.0, 13.5], look: [0, 3.7, -10] },
  // 1 the lantern, violet night
  { top: '#0c0428', mid: '#351063', hor: '#b03a94', far: '#4a1a78', near: '#0a0320', water: '#120530', sun: '#ff9a56', sunY: -.3, stars: 1, moon: 0, lamps: 1, fly: 1, aur: .25, cam: [0, 2.7, 11], look: [0, 4.2, -10] },
  // 2 the lost kingdom, fire on the horizon
  { top: '#0a0618', mid: '#4a1230', hor: '#f0702a', far: '#5c1c30', near: '#0d0410', water: '#1a0716', sun: '#ff8a3a', sunY: -.055, stars: .8, moon: 0, lamps: .8, fly: .6, aur: 0, cam: [0, 1.7, 14], look: [0, 4.6, -10] },
  // 3 chess under the moon
  { top: '#04102c', mid: '#0f3162', hor: '#3d86ad', far: '#1f4f7c', near: '#050f26', water: '#05152b', sun: '#ff9a56', sunY: -.3, stars: 1, moon: 1, lamps: .4, fly: .7, aur: .3, cam: [0, 3.3, 10.5], look: [0, 2.0, -10] },
  // 4 the studio, an idea lights up
  { top: '#03081c', mid: '#0a2f4a', hor: '#1fa08f', far: '#0f4d5a', near: '#030a16', water: '#04182a', sun: '#ff9a56', sunY: -.3, stars: 1, moon: 0, lamps: .5, fly: 1, aur: .45, cam: [0, 2.2, 13], look: [0, 4.0, -10] },
  // 5 names written in the sky
  { top: '#03030f', mid: '#120a3c', hor: '#4a2f9c', far: '#241563', near: '#04031a', water: '#07051f', sun: '#ff9a56', sunY: -.3, stars: 1, moon: 0, lamps: .7, fly: .8, aur: .15, cam: [0, 2.3, 14], look: [0, 4.4, -10] },
  // 6 the peacock
  { top: '#030a20', mid: '#0b2a5e', hor: '#2f7fb0', far: '#123f6e', near: '#030918', water: '#041430', sun: '#ffb27a', sunY: -.3, stars: 1, moon: 0, lamps: .3, fly: 1, aur: .75, cam: [0, 1.9, 13.5], look: [0, 4.1, -10] },
  // 7 sunrise
  { top: '#5f8fd6', mid: '#f7a9a0', hor: '#ffd58a', far: '#a57aa8', near: '#33204f', water: '#8f78ad', sun: '#fff0b8', sunY: .1, stars: 0, moon: 0, lamps: 0, fly: 0, aur: 0, cam: [0, 1.35, 12.5], look: [0, 4.6, -10] },
];
const COL = ['top', 'mid', 'hor', 'far', 'near', 'water', 'sun'], NUM = ['sunY', 'stars', 'moon', 'lamps', 'fly', 'aur'];
for (const p of PHASES) for (const k of COL) p[k] = hex(p[k]);
const now = {}; for (const k of COL) now[k] = new T.Color();
now.cam = V(0, 0, 0); now.look = V(0, 0, 0);
function mixPhase(t) {
  const i = Math.min(6, Math.floor(clamp(t, 0, 7))), f = clamp(t - i), s = f * f * (3 - 2 * f), a = PHASES[i], b = PHASES[i + 1];
  for (const k of COL) now[k].copy(a[k]).lerp(b[k], s);
  for (const k of NUM) now[k] = lerp(a[k], b[k], s);
  now.cam.set(...a.cam).lerp(V(...b.cam), s); now.look.set(...a.look).lerp(V(...b.look), s);
}

/* ---------- Shared uniforms ---------- */
const U = { time: { value: 0 }, top: { value: now.top }, mid: { value: now.mid }, hor: { value: now.hor }, sunC: { value: now.sun },
  far: { value: now.far }, near: { value: now.near }, waterC: { value: now.water }, sunDir: { value: V(0, 0, -1) }, stars: { value: 0 }, moon: { value: 0 }, aur: { value: 0 }, px: { value: 1 } };
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .1, 400);
const mat = (vs, fs, uniforms = {}, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, uniforms), ...o });
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- Sky ---------- */
const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), mat(
  `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec3 d;uniform vec3 top,mid,hor,sunC,sunDir;uniform float time,stars,moon;uniform vec4 shoot;uniform float aur;${NOISE}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);
    vec3 c=mix(hor,mid,smoothstep(0.,.17,y));c=mix(c,top,smoothstep(.12,.62,y));
    float a=acos(clamp(dot(n,normalize(sunDir)),-1.,1.));
    c+=sunC*.38*exp(-a*5.5);
    vec2 sv=vec2(atan(n.x,-n.z)-sunDir.x,n.y-sunDir.y);float sa=atan(sv.y,sv.x);float ray=pow(vn(vec2(sa*5.+time*.05,3.))*.6+vn(vec2(sa*13.-time*.08,9.))*.4,2.2);c+=sunC*ray*exp(-a*2.3)*.55*smoothstep(-.03,.07,sunDir.y)*smoothstep(-.05,.12,sv.y+.1);c=mix(c,sunC,smoothstep(.088,.084,a));
    vec2 q=vec2(atan(n.x,-n.z)*2.2,y*13.);float cl=smoothstep(.5,.8,fbm(q*vec2(1.6,1.)+vec2(time*.006,0.)))*smoothstep(.02,.1,y)*smoothstep(.55,.2,y);
    c=mix(c,mix(hor,sunC,.35),cl*.38);
    if(aur>.01){float az=atan(n.x,-n.z);float w1=fbm(vec2(az*1.7+time*.018,time*.03));float base=.13+.13*w1+.05*sin(az*3.+time*.12);float cur=fbm(vec2(az*9.+w1*5.,time*.09));float v=smoothstep(base-.03,base+.02,y)*exp(-max(0.,y-base)*(7.-3.*w1));float rays=.45+.55*vn(vec2(az*46.+w1*9.,time*.35));
      vec3 ac=mix(vec3(.12,1.,.62),vec3(.55,.3,1.),smoothstep(0.,.32,y-base));c+=ac*v*rays*(.25+.95*cur)*aur*.62;
      float b2=.3+.1*fbm(vec2(az*2.3-time*.02,4.));float v2=smoothstep(b2-.03,b2+.02,y)*exp(-max(0.,y-b2)*8.);c+=vec3(.2,.75,.95)*v2*vn(vec2(az*30.-time*.2,2.))*aur*.28;}
    if(stars>.01){float mw=exp(-pow((n.x*.75+n.y-.62)*3.4,2.));c+=mix(vec3(.35,.25,.75),vec3(.9,.6,.75),fbm(n.xy*5.))*mw*pow(fbm(n.xy*7.+3.),2.)*.5*stars;vec2 g=vec2(atan(n.x,-n.z)*70.,asin(n.y)*70.);vec2 id=floor(g),f=fract(g)-.5;float r=h21(id);
      vec2 o=(vec2(h21(id+3.1),h21(id+9.7))-.5)*.7;float s=smoothstep(.1*r,0.,length(f-o))*step(.86,r);
      c+=s*stars*(.55+.45*sin(time*1.6+r*80.))*smoothstep(.05,.3,y)*vec3(1.,.95,.88);}
    if(shoot.z<1.4){vec2 g=vec2(atan(n.x,-n.z),asin(n.y));vec2 dr=normalize(vec2(shoot.w,-.42));vec2 h=shoot.xy+dr*shoot.z*.62;vec2 v=g-h;float al=-dot(v,dr);float ac=abs(dot(v,vec2(-dr.y,dr.x)));
      float tl=smoothstep(.3,0.,al)*step(0.,al)*smoothstep(.0045*(1.-al*2.6)+.0008,0.,ac)+exp(-dot(v,v)*16000.)*1.6;c+=vec3(1.,.95,.85)*tl*stars*smoothstep(0.,.12,shoot.z)*smoothstep(1.3,.6,shoot.z);}
    if(moon>.01){vec3 m=normalize(vec3(-.02,.16,-1.));float b=acos(clamp(dot(n,m),-1.,1.));
      float disc=smoothstep(.052,.049,b);float mar=.86+.14*fbm(n.xy*38.);
      c+=vec3(.55,.68,.9)*.3*exp(-b*9.)*moon;c=mix(c,vec3(1.,.97,.88)*mar,disc*moon);}
    gl_FragColor=vec4(c,1.);}`, { shoot: { value: { x: 0, y: 0, z: 9, w: 1, isVector4: true } } }, { side: T.BackSide, depthWrite: false }));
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
  cut(all, -62, .5, 6, 50, 2, 1.05);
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
let mateAt = 1e9, men = [], ply = 0, nextAt = 0, moves = [];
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
  mark(a, b); nextAt = t + (ply === GAME.length ? 5 : 1.35); if (ply === GAME.length) mateAt = t + .75;
}
function play(t) { if (t > nextAt && !moves.length) step(t);
  moves = moves.filter(m => { const k = clamp((t - m.t0) / .7), e = k * k * (3 - 2 * k), g = m.x.g; if (m.die) { g.scale.setScalar(Math.max(.001, 1 - e)); if (k >= 1) g.visible = false; } else { g.position.lerpVectors(m.from, m.to, e); m.x.m.position.y = Math.sin(e * Math.PI) * m.hop; } return k < 1; }); }
setup();

/* ---------- Elephants wading along the far bank ---------- */
const herd = new T.Group(); scene.add(herd);
const ribbon = n => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); const ix = []; for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); return g; };
function bend(g, n, len, w0, w1, a0, curl) { const p = g.attributes.position; let x = 0, y = 0, a = a0; for (let i = 0; i <= n; i++) { const k = i / n, w = lerp(w0, w1, k), nx = -Math.sin(a) * w, ny = Math.cos(a) * w; p.setXYZ(i * 2, x + nx, y + ny, 0); p.setXYZ(i * 2 + 1, x - nx, y - ny, 0); a += curl(k) / n; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; } p.needsUpdate = true; }
function elephant(s, x, ph) {
  const g = new T.Group(), dark = paper(.05, .5), soft = paper(.17, .5), v2 = a => a.map(p => new T.Vector2(p[0], p[1]));
  const b = new T.Shape(); b.moveTo(-1.52, 1.25); b.splineThru(v2([[-1.62, 1.75], [-1.3, 2.25], [-.6, 2.5], [.2, 2.4], [.72, 2.3], [1.0, 2.62], [1.32, 2.66], [1.62, 2.36], [1.74, 1.95], [1.5, 1.62], [1.18, 1.5], [.95, 1.22], [.2, 1.02], [-.8, 1.0], [-1.52, 1.25]]));
  const add = (geo, m, px, py, z) => { const o = new T.Mesh(geo, m); o.position.set(px, py, z); g.add(o); return o; };
  const legS = new T.Shape(); [[-.27, .25], [-.21, -.7], [-.23, -1.42], [.21, -1.42], [.19, -.7], [.3, .25]].forEach((p, i) => i ? legS.lineTo(...p) : legS.moveTo(...p)); const legG = new T.ShapeGeometry(legS);
  const legs = [[-1.15, 0, 0], [.72, 0, Math.PI * .5], [-.82, .04, Math.PI], [1.0, .04, Math.PI * 1.5]].map(([lx, z, p]) => { const o = add(legG, z ? dark : soft, lx, 1.36, z ? .04 : -.04); o.userData.p = p; return o; });
  add(new T.ShapeGeometry(b, 8), dark, 0, 0, 0);
  const e = new T.Shape(); e.moveTo(0, .35); e.splineThru(v2([[-.35, .42], [-.6, .1], [-.5, -.4], [-.2, -.72], [0, -.35], [.05, .1], [0, .35]])); const ear = add(new T.ShapeGeometry(e, 6), soft, 1.12, 2.1, .06);
  const trunk = add(ribbon(12), dark, 1.52, 2.0, .02), tail = add(ribbon(6), dark, -1.55, 1.9, .01);
  if (s > .8) { const tk = add(ribbon(5), mat(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform vec3 hor;void main(){gl_FragColor=vec4(mix(vec3(1.,.93,.8),hor,.45),1.);}`), 1.52, 1.72, .05); bend(tk.geometry, 5, .62, .06, .012, -.75, () => 1.1); }
  g.scale.setScalar(s); g.userData = { legs, ear, trunk, tail, ph, x, s }; herd.add(g);
}
elephant(1.25, 0, 0); elephant(.62, -3.9, 1.3); elephant(1.1, -7.6, 2.6);
function walk(t) { const span = Math.max(24, 13.5 * aspect + 10); herd.children.forEach(g => { const u = g.userData, w = t * 1.15 / Math.sqrt(u.s) + u.ph; g.position.set(((t * .42 + u.x + 1 + span) % (span * 2) + span * 2) % (span * 2) - span, -.28 * u.s + Math.abs(Math.sin(w)) * .03, -19 - u.ph * .3);
  u.legs.forEach(l => { l.rotation.z = Math.sin(w + l.userData.p) * .23; }); u.ear.rotation.y = .25 + Math.sin(t * 1.5 + u.ph) * .5; const lift = Math.pow(Math.max(0, Math.sin(t * .23 + u.ph * 1.7)), 6);
  bend(u.trunk.geometry, 12, 1.75, .24, .07, lerp(-1.25, -.75, lift), k => lerp(-.5 + Math.sin(t * .9 + u.ph) * .35, 3.0 * k + .4, lift) + (k > .6 ? .9 * (1 - lift) : 0)); bend(u.tail.geometry, 6, .95, .05, .03, -1.9, () => .5 + Math.sin(t * 1.9 + u.ph) * .45); }); }

/* ---------- Birds going home ---------- */
const BN = 17, bp = [], bs = [], bo = [];
for (let i = 0; i < BN; i++) { const r = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, o = [-r * 1.15 + (rnd() - .5) * .5, sd * r * .42 + (rnd() - .5) * .35, rnd() * 6.3];
  [[[.42, 0, 0], [-.3, 0, 0], [.02, .02, .55]], [[.02, .02, .55], [-.3, 0, 0], [-.34, 0, 1.15]], [[.42, 0, 0], [-.3, 0, 0], [.02, .02, -.55]], [[.02, .02, -.55], [-.3, 0, 0], [-.34, 0, -1.15]], [[.75, .03, 0], [-.55, .06, 0], [-.05, -.1, 0]]].forEach(f => f.forEach(v => { bp.push(...v); bs.push(Math.abs(v[2])); bo.push(...o); })); }
const birdG = new T.BufferGeometry(); birdG.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); birdG.setAttribute('w', new T.Float32BufferAttribute(bs, 1)); birdG.setAttribute('o', new T.Float32BufferAttribute(bo, 3));
const birds = new T.Mesh(birdG, mat(`attribute float w;attribute vec3 o;uniform float time,wide;void main(){vec3 p=position;float f=sin(time*5.2+o.z+w*-.7);p.y+=w*f*.62+w*.12;p.y-=f*.07;float run=mod(time*1.7+4.,wide*2.)-wide;
  p=p*.62+vec3(run+o.x,8.4+o.y*.55+sin(time*.35+o.x*.3)*.5+run*.05,-30.+o.y*2.2);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `uniform vec3 near,hor;void main(){gl_FragColor=vec4(mix(near,hor,.16),1.);}`, { wide: { value: 34 } }, { side: T.DoubleSide }));
birds.frustumCulled = false; scene.add(birds);

/* ---------- Falling petals ---------- */
const PN = small ? 34 : 70, ps = new Float32Array(PN * 4); for (let i = 0; i < PN * 4; i++) ps[i] = rnd();
const petalG = petal.clone(); petalG.setAttribute('s', new T.InstancedBufferAttribute(ps, 4));
const petals = new T.InstancedMesh(petalG, mat(`attribute vec4 s;varying float t,k;varying vec3 n;uniform float time,amt;
  void main(){t=uv.y;k=s.w;float f=fract(s.y+time*(.022+.02*s.w));float a=time*(.7+s.x)+s.z*20.,b=time*(.5+s.w)+s.x*20.;mat3 R=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));
    float on=step(s.z,amt)*smoothstep(0.,.04,f)*smoothstep(1.,.95,f);vec3 p=R*((position-vec3(0.,.5,0.))*(.17+.12*s.x)*on);n=R*normal;p+=vec3((s.x-.5)*19.+sin(time*.6+s.w*20.)*.9+f*3.,9.*(1.-f),-4.+s.w*12.5);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying float t,k;varying vec3 n;uniform vec3 hor;void main(){vec3 c=k<.55?mix(vec3(1.,.8,.3),vec3(1.,.97,.9),smoothstep(.05,.5,t)):mix(vec3(1.,.9,.88),vec3(1.,.42,.6),t);c*=.7+.35*abs(n.z);gl_FragColor=vec4(mix(c,c*hor*1.2,.35),1.);}`, { amt: { value: 1 } }, { side: T.DoubleSide }), PN);
petals.frustumCulled = false; scene.add(petals);

/* ---------- Lamps the visitor lights: lotus lamps on water, lanterns in the sky ---------- */
const lampPetal = (() => { const g = []; for (let i = 0; i < 9; i++) { const p = petal.clone(); p.rotateX(.75); p.rotateY(i / 9 * Math.PI * 2); g.push(p); } for (let i = 0; i < 6; i++) { const p = petal.clone(); p.scale(.8, .85, .8); p.rotateX(.35); p.rotateY(i / 6 * Math.PI * 2 + .3); g.push(p); } return T.mergeGeometries(g); })();
const lampMat = mat(`varying float t;void main(){t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying float t;uniform float time;void main(){vec3 c=mix(vec3(1.,.86,.45),vec3(1.,.38,.55),smoothstep(.1,1.,t));gl_FragColor=vec4(c*(1.+.05*sin(time*9.)),1.);}`, {}, { side: T.DoubleSide });
const skyMat = mat(`varying vec3 n;varying float y;void main(){n=normalize(normalMatrix*normal);y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec3 n;varying float y;void main(){vec3 c=mix(vec3(1.,.8,.42),vec3(1.,.42,.5),smoothstep(-2.4,2.4,y));gl_FragColor=vec4(c*(.75+.35*abs(n.z)),1.);}`);
const pool = (n, geo, m, k, gs) => Array.from({ length: n }, () => { const g = new T.Group(), a = new T.Mesh(geo, m), h = glow(hex('#ff9c40'), gs); h.position.y = .3; a.scale.setScalar(k); g.add(a, h); g.visible = false; g.userData = { t0: -99, h, x: 0, y: 0, z: 0 }; scene.add(g); return g; });
const lamps = pool(14, lampPetal, lampMat, .42, 2.4), kites = pool(12, solidGeo, skyMat, .13, 2.8); let li = 0, ki = 0;
function light(list, i, x, y, z, t) { const g = list[i % list.length]; Object.assign(g.userData, { t0: t, x, y, z }); }
function floatLamps(t) {
  lamps.forEach((g, i) => { const u = g.userData, a = t - u.t0; g.visible = a < 40; if (!g.visible) return; const s = smooth(0, .7, a) * (1 - smooth(34, 40, a)) * (1 + .35 * Math.exp(-a * 3) * Math.sin(a * 14)); g.scale.setScalar(Math.max(.001, s)); g.position.set(u.x + Math.sin(a * .25 + i) * .5, .02 + Math.sin(t * 1.3 + i) * .025, u.z - a * .22); g.rotation.set(Math.sin(t + i) * .05, a * .12, Math.cos(t * .8 + i) * .05); u.h.material.uniforms.a.value = .4 * s * (.75 + .12 * Math.sin(t * 8 + i)); });
  kites.forEach((g, i) => { const u = g.userData, a = t - u.t0; g.visible = a < 30; if (!g.visible) return; const s = smooth(0, .8, a) * (1 - smooth(22, 30, a)); g.scale.setScalar(Math.max(.001, s)); g.position.set(u.x + Math.sin(a * .4 + i) * .5, u.y + a * .32, u.z - a * .5); g.rotation.set(0, a * .35 + i, Math.sin(a * .8) * .08); u.h.material.uniforms.a.value = .6 * s; });
}

/* ---------- Sparks: when the lantern turns to a new story, and at checkmate ---------- */
const SN = 110, sp = [], sd = []; for (let i = 0; i < SN; i++) { const a = rnd() * 6.283, z = rnd() * 2 - 1, r = Math.sqrt(1 - z * z); sp.push(Math.cos(a) * r, z, Math.sin(a) * r); sd.push(rnd()); }
const sparkG = new T.BufferGeometry(); sparkG.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sparkG.setAttribute('r', new T.Float32BufferAttribute(sd, 1));
const sparks = new T.Points(sparkG, mat(`attribute float r;varying float a,k;uniform float age,px;uniform vec3 at;void main(){k=r;float e=1.-exp(-age*2.2);vec3 p=at+position*(1.1+e*(1.2+2.6*r));p.y-=age*age*.32;a=max(0.,1.-age/(1.3+1.3*r))*(.6+.4*sin(age*24.+r*60.));vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(34.,px*(60.+90.*r)/-m.z);gl_Position=projectionMatrix*m;}`,
  `varying float a,k;uniform vec3 light;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(mix(light,vec3(1.,.93,.75),k)*g*a*1.5,1.);}`, { age: { value: 99 }, at: { value: V(0, 0, 0) }, light: lanternLight }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
sparks.frustumCulled = false; scene.add(sparks); let sparkT = -99, lastFace = 0;
const burst = (p, t) => { sparks.material.uniforms.at.value.copy(p); sparkT = t; };

/* ---------- A fish that jumps now and then ---------- */
const fish = new T.Group(); { const s = new T.Shape(); s.moveTo(.5, 0); s.quadraticCurveTo(.15, .2, -.28, .03); s.lineTo(-.55, .2); s.lineTo(-.47, 0); s.lineTo(-.55, -.2); s.lineTo(-.28, -.03); s.quadraticCurveTo(.15, -.2, .5, 0); fish.add(new T.Mesh(new T.ShapeGeometry(s, 8), mat(`varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying float y;uniform vec3 near,hor;void main(){gl_FragColor=vec4(mix(hor*1.05,near,smoothstep(-.12,.12,y)),1.);}`, {}, { side: T.DoubleSide }))); fish.visible = false; scene.add(fish); }
const leap = { next: 5, t0: -9, x: 0, z: 0, d: 1, wet: true };
function jump(t) { if (t > leap.next) { leap.t0 = t; leap.next = t + 7 + Math.random() * 7; leap.x = (Math.random() - .5) * Math.min(9, 6 * aspect); leap.z = -1 - Math.random() * 5; leap.d = Math.random() < .5 ? -1 : 1; leap.wet = false; poke(leap.x, leap.z, t); }
  const k = (t - leap.t0) / 1.15; fish.visible = k >= 0 && k < 1; if (fish.visible) { fish.position.set(leap.x + leap.d * k * 2.1, Math.sin(k * Math.PI) * 1.35 - .12, leap.z); fish.scale.set(leap.d, 1, 1); fish.rotation.z = leap.d * lerp(1.05, -1.1, k); } else if (k >= 1 && !leap.wet) { leap.wet = true; poke(leap.x + leap.d * 2.1, leap.z, t); } }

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
const ray = V(0, 0, 0), poke = (x, z, t) => wu.poke.value[pk++ % 6].set(x, z, t);
function ripple(cx, cy, t) { ray.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize(); if (ray.y > -.02) return; const d = -camera.position.y / ray.y, x = camera.position.x + ray.x * d, z = camera.position.z + ray.z * d; if (d > 45 || Math.hypot(x - lastPoke.x, z - lastPoke.z) < 1.1) return; lastPoke.set(x, 0, z); poke(x, z, t); }
// a click on the water lights a lotus lamp, a click on the sky sends up a lantern
let downAt = null; addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; }, { passive: true });
addEventListener('click', e => { if (calm || covered || !downAt || e.target.closest('a,button,.bar') || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 9) return; const t = U.time.value;
  ray.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / VH * 2, .5).unproject(camera).sub(camera.position).normalize();
  if (ray.y < -.035) { const d = Math.min(30, -camera.position.y / ray.y); const x = camera.position.x + ray.x * d, z = camera.position.z + ray.z * d; light(lamps, li++, x, 0, z, t); poke(x, z, t); }
  else { const p = camera.position.clone().addScaledVector(ray, 13); light(kites, ki++, p.x, p.y, p.z, t); } });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; if (!calm) ripple(e.clientX, e.clientY, U.time.value); } if (drag !== null) { const d = (e.clientX - drag) * .008; turn += d; turnV = d; drag = e.clientX; dirty = true; } }, { passive: true });
addEventListener('pointerdown', e => { if (!calm) { lastPoke.set(999, 0, 0); ripple(e.clientX, e.clientY, U.time.value); } if (e.pointerType === 'mouse' && e.button === 0 && show.lantern > .5 && !e.target.closest('a,button,h1,h2,h3,p')) { drag = e.clientX; root.classList.add('turning'); e.preventDefault(); } });
addEventListener('pointerup', () => { drag = null; root.classList.remove('turning'); }); addEventListener('pointercancel', () => { drag = null; root.classList.remove('turning'); });

/* ---------- Scroll to state ---------- */
const $ = s => document.querySelector(s), show = { phase: 0, lantern: 0, face: 0, chess: 0 }, cur = { phase: 0, lantern: 0, face: 0, chess: 0 };
const works = [...document.querySelectorAll('.work')]; let keys = [], span = {}, covered = false, post = null, VW = 1, VH = 1, aspect = 1, dirty = true;
const topOf = el => el.getBoundingClientRect().top + scrollY;
const scenes = [...document.querySelectorAll('[data-scene]')], NOPOST = small && innerWidth * innerHeight * (devicePixelRatio || 1) > 5e6;
function measure() {
  VW = innerWidth; VH = canvas.clientHeight || innerHeight; aspect = VW / VH; renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false); camera.aspect = aspect; camera.fov = aspect < .8 ? 52 : 42; camera.updateProjectionMatrix(); if (post) { post.setPixelRatio(dpr); post.setSize(VW, VH); }
  const h = innerHeight, end = root.scrollHeight - h; keys = [[0, 0]]; scenes.forEach((s, k) => { const a = topOf(s), z = a + s.offsetHeight; if (k) keys.push([Math.min(a - h * .12, end), k]); if (k < 7) keys.push([Math.max(a + h * .12, z - h * .8), k + .06]); });
  const ch = $('#chess'); span = { w0: topOf(works[0]), wl: topOf(works[works.length - 1]), h, ch: topOf(ch), chH: ch.offsetHeight };
  const [a, b] = mirrorSize(); water.getRenderTarget().setSize(a, b); dirty = true;
}
function read() {
  const y = scrollY; let p = 7; for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [a, pa] = keys[i - 1], [b, pb] = keys[i]; p = lerp(pa, pb, clamp((y - a) / Math.max(1, b - a))); break; }
  show.phase = p; show.lantern = smooth(span.w0 - span.h * .5, span.w0 - span.h * .04, y) * (1 - smooth(span.wl + span.h * .3, span.wl + span.h * .85, y));
  const n = works.length - 1, f = clamp((y - span.w0) / Math.max(1, (span.wl - span.w0) / n), 0, n), i = Math.floor(f); show.face = 4 - works.length + i + smooth(.3, .7, f - i);
  show.chess = smooth(span.ch - span.h * .7, span.ch - span.h * .1, y) * (1 - smooth(span.ch + span.chH - span.h * .8, span.ch + span.chH - span.h * .25, y));
}

/* ---------- Worlds made of light: tens of thousands of sparks that fly from one shape into the next ---------- */
const PCOUNT = small ? 26000 : 64000, TAU = Math.PI * 2, R1 = () => rnd(), lightsBoost = { value: 1.75 }; let glare = null;
const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], rgb = h => { const c = hex(h); return [c.r, c.g, c.b]; };
const GOLD = rgb('#ffb648'), PALE = rgb('#ffe9b8'), ROSE = rgb('#ff3f77'), RUBY = rgb('#e0203c'), TEAL = rgb('#2fe6d0'), COBALT = rgb('#3f7dff'), VIO = rgb('#9b5cff'), ICE = rgb('#a9d8ff'), FIRE = rgb('#ff6a22');
const newShape = () => ({ p: new Float32Array(PCOUNT * 3), c: new Float32Array(PCOUNT * 3), n: 0, add(x, y, z, c, l = 1) { if (this.n >= PCOUNT) return false; const i = this.n++ * 3; this.p[i] = x; this.p[i + 1] = y; this.p[i + 2] = z; this.c[i] = c[0] * l; this.c[i + 1] = c[1] * l; this.c[i + 2] = c[2] * l; return true; } });
// solid2 parts: ellipsoids and round bars; sparks sit only on the outside surface
const ell = (c, r, col) => ({ c, r, col, area: r[0] * r[1] + r[1] * r[2] + r[0] * r[2], d: p => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; return Math.hypot(x, y, z) - 1; }, s() { const a = R1() * TAU, z = R1() * 2 - 1, q = Math.sqrt(1 - z * z); return [c[0] + Math.cos(a) * q * r[0], c[1] + z * r[1], c[2] + Math.sin(a) * q * r[2]]; } });
const bar = (a, b, ra, rb, col) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...v), n = v.map(x => x / L), u = Math.abs(n[1]) < .9 ? [n[2], 0, -n[0]] : [1, 0, 0], ul = Math.hypot(...u), U1 = u.map(x => x / ul), W = [n[1] * U1[2] - n[2] * U1[1], n[2] * U1[0] - n[0] * U1[2], n[0] * U1[1] - n[1] * U1[0]]; return { col, area: L * (ra + rb) * .9, d: p => { const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = clamp((q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / (L * L)); return (Math.hypot(q[0] - v[0] * t, q[1] - v[1] * t, q[2] - v[2] * t) - lerp(ra, rb, t)) / lerp(ra, rb, t); }, s() { const t = R1(), g = R1() * TAU, r = lerp(ra, rb, t); return [0, 1, 2].map(i => a[i] + v[i] * t + (U1[i] * Math.cos(g) + W[i] * Math.sin(g)) * r); } }; };
function solid2(sh, parts, count, paint) { const tot = parts.reduce((s, p) => s + p.area, 0); let made = 0, tries = 0; while (made < count && tries++ < count * 4) { let q = R1() * tot, k = 0; while ((q -= parts[k].area) > 0 && k < parts.length - 1) k++; const p = parts[k].s(); if (parts.some((o, j) => j !== k && o.d(p) < -.05)) continue; const c = paint(p, parts[k]); if (!c) continue; if (!sh.add(p[0], p[1], p[2], c[0], c[1])) return; made++; } }
const lathe2 = (sh, prof, n, o, s, paint, a0 = 0, a1 = TAU) => { const seg = []; let tot = 0; for (let i = 1; i < prof.length; i++) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i], a = Math.hypot(r1 - r0, y1 - y0) * (r0 + r1 + .05); tot += a; seg.push([tot, i]); } for (let k = 0; k < n; k++) { const q = R1() * tot, i = seg.find(e => e[0] >= q)[1], [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; let t = R1(); if (R1() < .3) t = Math.round(t); const g = R1() < .35 ? Math.round(R1() * 24) / 24 * TAU : lerp(a0, a1, R1()), r = lerp(r0, r1, t), y = lerp(y0, y1, t), c = paint(y, g, t); sh.add(o[0] + Math.cos(g) * r * s, o[1] + y * s, o[2] + Math.sin(g) * r * s, c[0], c[1]); } };
const STUPA = [[1.3, 0], [1.3, .16], [1.15, .16], [1.15, .32], [1, .32], [1, .46]]; for (let a = 0; a <= 1.36; a += .12) STUPA.push([Math.cos(a) * .92, .46 + Math.sin(a) * 1]); STUPA.push([.26, 1.44], [.26, 1.72], [.16, 1.74], [.1, 2.1], [.05, 2.5], [.01, 2.9]);
const fillRest = (sh, f) => { while (sh.n < PCOUNT) f(); };
const dust = (w, h, d, c, l) => sh => { const p = [(R1() - .5) * w, Math.pow(R1(), 1.6) * h, (R1() - .5) * d]; sh.add(...p, mixC(c[0], c[1], R1()), l * (.3 + R1())); };

const MAKE = [
  () => { // the tusker of the procession, dressed in lights
    const sh = newShape(), B = 'b', H = 'h', E = 'e', K = 't', Lg = 'l', P = [ell([-.25, 2.1, 0], [1.4, .95, .85], B), ell([-1.05, 2, 0], [.78, .92, .76], B), ell([.6, 2.35, 0], [.72, .82, .66], B), ell([1.4, 2.72, 0], [.6, .68, .54], H), ell([1.38, 3.12, .2], [.32, .32, .27], H), ell([1.38, 3.12, -.2], [.32, .32, .27], H), ell([1.0, 2.55, .7], [.5, .74, .07], E), ell([1.0, 2.55, -.7], [.5, .74, .07], E)];
    [[.72, .42], [.72, -.42], [-1.15, .42], [-1.15, -.42]].forEach(([x, z], i) => { const f = i === 0 ? .22 : i === 3 ? -.18 : 0; P.push(bar([x, 1.7, z], [x + f, .85, z], .33, .26, Lg), bar([x + f, .85, z], [x + f * .7, .1, z], .26, .29, Lg)); });
    const tr = [[1.82, 2.55, 0], [2.22, 2.18, 0], [2.62, 2.32, 0], [2.86, 2.82, 0], [2.84, 3.38, 0], [2.62, 3.78, 0], [2.78, 4.08, 0]], rr = [.32, .26, .21, .17, .14, .115, .1]; for (let i = 0; i < 6; i++) P.push(bar(tr[i], tr[i + 1], rr[i], rr[i + 1], K));
    [1, -1].forEach(s => { P.push(bar([1.74, 2.28, .27 * s], [2.2, 1.9, .36 * s], .08, .075, 'i'), bar([2.2, 1.9, .36 * s], [2.72, 2.02, .4 * s], .075, .05, 'i'), bar([2.72, 2.02, .4 * s], [3.02, 2.34, .38 * s], .05, .02, 'i')); }); P.push(bar([-1.82, 2.3, 0], [-2.02, 1.5, 0], .06, .045, Lg), bar([-2.02, 1.5, 0], [-1.98, 1, 0], .045, .09, Lg));
    const grid = (a, b, w) => Math.min(Math.abs(a - Math.round(a)), Math.abs(b - Math.round(b))) < w;
    solid2(sh, P, PCOUNT * .8 | 0, (p, k) => { const [x, y, z] = p; if (k.col === 'i') return [PALE, 1.5]; if (k.col === E) { const e = Math.hypot((x - 1) / .5, (y - 2.55) / .74); return e > .86 ? [GOLD, 1.7] : grid(x * 5, y * 5, .1) ? [ROSE, .9] : [RUBY, .4]; }
      if (k.col === B && y > 1.28 && x > -1.62 && x < .8) { const edge = y < 1.42 || x < -1.5 || x > .68; if (edge) return [GOLD, 1.9]; const u = x * 3.2, v = Math.atan2(z, y - 1.2) * 4.2, r = Math.hypot(u - Math.round(u), v - Math.round(v)); return r < .16 ? [PALE, 2.2] : r > .3 && r < .38 ? [GOLD, 1.2] : [((Math.round(u) + Math.round(v)) & 1) ? RUBY : ROSE, .5]; }
      if ((k.col === H && x > 1.35) || (k.col === K && x < 2.75 && y > 1.9)) { const cx = Math.abs(z), l = cx < .035 || Math.abs(cx - .2) < .025 || y > 3.3 && cx < .3; return l ? [GOLD, 1.8] : grid(y * 4.5, z * 5, .12) ? [ROSE, 1.1] : [RUBY, .42]; }
      if (k.col === Lg && Math.abs(y - .42) < .07) return [GOLD, 1.9]; if (k.col === Lg && Math.abs(y - .3) < .03) return [ROSE, 1.4]; return [mixC(COBALT, ICE, clamp(y / 3.4)), .42 + R1() * .3]; });
    lathe2(sh, [[.62, 0], [.62, .12], [.5, .14], [.5, .3]], 900, [-.35, 3.02, 0], 1, () => [GOLD, 1.5]); lathe2(sh, STUPA, PCOUNT * .06 | 0, [-.35, 3.2, 0], .36, (y, g) => [y > 1.4 ? PALE : GOLD, 1.5]); [[-.95, .42], [-.95, -.42], [.25, .42], [.25, -.42]].forEach(([x, z]) => { for (let i = 0; i < 260; i++) sh.add(x, 3.0 + R1() * 1.45, z, i % 4 ? GOLD : PALE, 1.5); }); for (let i = 0; i < 2600; i++) { const a = R1() * TAU, r = Math.sqrt(R1()), e = r > .9; sh.add(-.35 + Math.cos(a) * r * .95, 4.45 + (1 - r * r) * .42 - (e ? R1() * .16 : 0), Math.sin(a) * r * .7, e ? GOLD : i % 7 ? RUBY : PALE, e ? 1.8 : .9); }
    fillRest(sh, () => { const a = R1() * TAU, r = 1.6 + Math.pow(R1(), .6) * 3.4; sh.add(Math.cos(a) * r, .05 + Math.pow(R1(), 4) * 4.5, Math.sin(a) * r * .8, R1() < .7 ? GOLD : TEAL, .25 + R1() * .6); }); return sh; },
  () => { // rings of sparks around the lantern
    const sh = newShape(); fillRest(sh, () => { const k = R1(), a = R1() * TAU; if (k < .62) { const r = 2.5 + Math.pow(R1(), 2) * 2.2, arm = Math.sin(a * 2 + r * 2.4); sh.add(Math.cos(a) * r, 2.6 + Math.sin(a) * r * .28 + (R1() - .5) * .16 * r * .5, Math.sin(a) * r, mixC(ROSE, VIO, clamp((r - 2.5) / 2)), (.35 + .6 * clamp(arm)) * .9); } else if (k < .8) { const r = 3.1 + (R1() - .5) * .06; sh.add(Math.cos(a) * r, 2.6 - Math.sin(a) * r * .42, Math.sin(a) * r, GOLD, .95); } else sh.add((R1() - .5) * 15, R1() * 8, -R1() * 7, R1() < .5 ? VIO : GOLD, .35 * R1()); }); return sh; },
  () => { // the lost kingdom
    const sh = newShape(), N = PCOUNT, noise = (a, y) => .11 * Math.sin(a * 3 + y * 1.7) + .07 * Math.sin(a * 7 - y * 3.1) + .04 * Math.sin(a * 13 + y * 7);
    for (let i = 0; i < N * .34; i++) { let y = R1() * 4.2; const a = R1() * TAU, t = y / 4.2, r = (1.95 - .55 * smooth(0, .22, t) + .16 * smooth(.6, .95, t)) * (1 + noise(a, y)), top = R1() < .1; const k = top ? Math.sqrt(R1()) : 1; if (top) y = 4.2 + R1() * .05; const ledge = Math.abs(((y * 1.55) % 1) - .5) < .06; sh.add(Math.cos(a) * r * 1.15 * k, y, Math.sin(a) * r * .85 * k, ledge ? GOLD : mixC(FIRE, RUBY, R1() * .7), ledge ? 1 : .34 + .3 * R1()); }
    const boxy = (x, y, z, w, h, d, n, c, l) => { for (let i = 0; i < n; i++) { const e = R1() < .55, p = [R1() * 2 - 1, R1() * 2 - 1, R1() * 2 - 1], k = R1() * 3 | 0; p[k] = Math.sign(p[k]); if (e) p[(k + 1) % 3] = Math.sign(p[(k + 1) % 3]); sh.add(x + p[0] * w, y + p[1] * h, z + p[2] * d, e ? c : mixC(c, RUBY, .5), e ? l : l * .35); } }, roof = (x, y, z, w, h, d, n) => { for (let i = 0; i < n; i++) { const t = R1() < .3 ? 0 : R1(), s = R1() < .5 ? 1 : -1, q = Math.round((R1() * 2 - 1) * 9) / 9; if (R1() < .5) sh.add(x + q * w * (1 - t * .75), y + t * h, z + s * d * (1 - t), t < .05 ? PALE : GOLD, t < .05 ? 1.6 : .7); else sh.add(x + s * w * (1 - t * .75), y + t * h, z + (R1() * 2 - 1) * d * (1 - t), GOLD, .7); } };
    boxy(0, 4.42, 0, 1.15, .2, .8, 1500, GOLD, 1.3); roof(0, 4.64, 0, 1.4, .34, 1, 1500); boxy(0, 5.12, 0, .68, .16, .5, 900, GOLD, 1.3); roof(0, 5.28, 0, .9, .32, .68, 1100); boxy(0, 5.72, 0, .34, .12, .26, 400, PALE, 1.4); roof(0, 5.84, 0, .5, .42, .36, 700);
    [[-3.5, .2, .78], [3.4, .3, .92], [-5.2, -1.4, .55], [5.4, -1.5, .6]].forEach(([x, z, s]) => lathe2(sh, STUPA, N * .055 * s | 0, [x, 0, z], s, y => [y > 1.4 ? GOLD : ICE, y > 1.4 ? 1.5 : .75])); [-1, 1].forEach(s => { for (let k = 0; k < 7; k++) { const x = s * (1.1 + k * .62), z = 2.1 + k * .1; for (let i = 0; i < 230; i++) { const a = R1() * TAU, y = R1(), cap = y > .9 || y < .07; sh.add(x + Math.cos(a) * (cap ? .13 : .08), y * 1.15, z + Math.sin(a) * (cap ? .13 : .08), cap ? PALE : GOLD, cap ? 1.3 : .8); } for (let i = 0; i < 130; i++) sh.add(x + (R1() - .5) * .13 * (1 - i / 150), 1.2 + i / 130 * .42, z + (R1() - .5) * .13, mixC(PALE, FIRE, i / 130), 1.8); } });
    for (let i = 0; i < 2600; i++) { const k = R1() * 14 | 0; sh.add((R1() - .5) * (1.7 - k * .05), k * .085, 2.6 - k * .13, k % 2 ? GOLD : FIRE, .75); } for (let i = 0; i < N * .05; i++) { const x = (R1() * 2 - 1) * 6.2, w = Math.round(x * 6) / 6; sh.add(R1() < .4 ? w : x, R1() < .5 ? (R1() < .5 ? .03 : .42) : R1() * .42, 3, GOLD, .6); }
    fillRest(sh, () => sh.add((R1() - .5) * 13, Math.pow(R1(), 2.2) * 7.5, (R1() - .5) * 7, R1() < .7 ? FIRE : GOLD, .25 + R1() * .7)); return sh; },
  () => { // king and queen of the board
    const sh = newShape(), base = [[.62, 0], [.64, .16], [.52, .24], [.5, .36], [.3, .52], [.21, .95], [.17, 1.7]], king = [...base, [.17, 2.0], [.4, 2.1], [.36, 2.2], [.2, 2.26], [.26, 2.45], [.42, 2.86], [.36, 2.95], [.1, 3.05], [.02, 3.1]], queen = [...base, [.17, 1.85], [.38, 1.95], [.34, 2.05], [.19, 2.12], [.27, 2.3], [.46, 2.66], [.3, 2.58], [.14, 2.72], [.1, 2.86], [.02, 2.92]];
    lathe2(sh, king, PCOUNT * .36 | 0, [.9, 0, 0], 1.75, (y, g, t) => [mixC(COBALT, ICE, clamp(y / 3)), .4 + (t === 0 || t === 1 ? .8 : 0)]); for (let i = 0; i < 2200; i++) { const v = R1() < .55; sh.add(.9 + (v ? (R1() - .5) * .16 : (R1() - .5) * .72), 5.42 + (v ? R1() * .85 : .42 + R1() * .16), (R1() - .5) * .12, PALE, 1.6); }
    lathe2(sh, queen, PCOUNT * .3 | 0, [-1.5, 0, -1.1], 1.5, (y, g, t) => [mixC(VIO, ROSE, clamp(y / 3)), .35 + (t === 0 || t === 1 ? .7 : 0)]); fillRest(sh, () => { const a = R1() * TAU, r = Math.sqrt(R1()) * 5.5; sh.add(Math.cos(a) * r, .04 + Math.pow(R1(), 5) * 6, Math.sin(a) * r, R1() < .6 ? ICE : VIO, .3 * R1() + .12); }); return sh; },
  () => { // an idea: a bulb with worlds circling it
    const sh = newShape(), glass = [[.36, 1.55]]; for (let a = -1.02; a <= Math.PI / 2 + .01; a += .13) glass.push([Math.cos(a) * 1.35 + .001, 3.35 + Math.sin(a) * 1.42]); lathe2(sh, glass, PCOUNT * .3 | 0, [0, 0, 0], 1, (y, g, t) => [mixC(TEAL, ICE, clamp((y - 1.6) / 3)), .34 + (t === 0 || t === 1 ? .42 : 0)]);
    for (let i = 0; i < PCOUNT * .1; i++) { const t = R1(), y = .72 + t * .84, a = R1() * TAU, th = Math.sin((y * 6 + a / TAU) * TAU) > .35, q = .37 + (th ? .05 : 0); sh.add(Math.cos(a) * q, y, Math.sin(a) * q, th ? GOLD : rgb('#8f7bd8'), th ? 1 : .35); }
    for (let i = 0; i < PCOUNT * .13; i++) { const t = R1(), a = t * TAU * 5, x = (t - .5) * 1.15, n = .035; sh.add(x + (R1() - .5) * n, 3.3 + Math.sin(a) * .2 + (R1() - .5) * n, Math.cos(a) * .2 + (R1() - .5) * n, mixC(PALE, GOLD, R1()), 2); } [-1, 1].forEach(s => { for (let i = 0; i < 700; i++) { const t = R1(); sh.add(lerp(s * .16, s * .575, t) + (R1() - .5) * .025, lerp(1.6, 3.3, t), (R1() - .5) * .025, GOLD, 1.2); } });
    [[2.35, .32, 0, ROSE], [2.95, -.42, .5, GOLD], [3.6, .16, 1.2, VIO]].forEach(([q, tilt, ph, c]) => { const at = a => [Math.cos(a) * q, 3.1 + Math.sin(a + ph) * q * tilt, Math.sin(a) * q]; for (let i = 0; i < PCOUNT * .055; i++) { const a = R1() * TAU, p = at(a); sh.add(p[0], p[1] + (R1() - .5) * .03, p[2], c, .35 + .8 * Math.pow((a / TAU), 3)); } for (let k = 0; k < 2; k++) { const p = at(ph + k * 2.6); for (let i = 0; i < 800; i++) { const a = R1() * TAU, z = R1() * 2 - 1, w = Math.sqrt(1 - z * z), d = .17 + k * .06; sh.add(p[0] + Math.cos(a) * w * d, p[1] + z * d, p[2] + Math.sin(a) * w * d, c, 1.1); } } });
    fillRest(sh, () => { const a = R1() * TAU, z = R1() * 2 - 1, w = Math.sqrt(1 - z * z), d = 1.7 + Math.pow(R1(), 1.6) * 3.6; sh.add(Math.cos(a) * w * d, Math.max(.05, 3.2 + z * d), Math.sin(a) * w * d, R1() < .6 ? GOLD : TEAL, .9 / d * R1()); }); return sh; },
  () => { const sh = newShape(); fillRest(sh, () => dust(15, 9, 8, [VIO, GOLD], .5)(sh)); return sh; },
  () => { // the peacock
    const sh = newShape(), F = 31; for (let layer = 0; layer < 3; layer++) { const n = F - layer * 6, L = 4.3 - layer * 1.05; for (let f = 0; f < n; f++) { const a = lerp(-1.92, 1.92, (f + layer % 2 * .5) / (n - 1 + layer % 2)), m = PCOUNT * .74 / (F + F - 6 + F - 12) | 0, bend = .16 * Math.sin(a), z0 = -.25 - Math.abs(a) * .08 + layer * .16; const at = (t, side) => { const an = a + bend * t * t, r = .5 + t * L; return [Math.sin(an) * r + Math.cos(an) * side, 1.75 + Math.cos(an) * r - Math.sin(an) * side, z0 - Math.pow(t, 2) * .5]; };
      for (let i = 0; i < m; i++) { const k = i / m; if (k < .16) { const p = at(R1() * .92, 0); sh.add(...p, GOLD, .75); } else if (k < .5) { const t = Math.pow(R1(), .8) * .88, s = (R1() * 2 - 1), w = .07 + .15 * Math.sin(t * 2.6), q = Math.round(t * 30) / 30 + Math.abs(s) * .045, p = at(q, s * w); sh.add(...p, mixC(TEAL, rgb('#1fbf6a'), R1()), .32 + .25 * R1()); } else { const g = R1() * TAU, r = Math.sqrt(R1()), e = at(.95, 0), s = (.265 - layer * .03), ux = Math.cos(a), uy = -Math.sin(a), vx = Math.sin(a), vy = Math.cos(a), X = Math.cos(g) * r * s * .85, Y = Math.sin(g) * r * s * 1.15, c = r < .3 ? [rgb('#2a2bff'), 1.4] : r < .5 ? [TEAL, 1.5] : r < .72 ? [GOLD, 1.5] : r < .86 ? [rgb('#ff8a2a'), .8] : [rgb('#32e08a'), .9]; sh.add(e[0] + ux * X + vx * Y, e[1] + uy * X + vy * Y, e[2] + .05, ...c); } } } }
    const P = [ell([0, 1.35, .35], [.5, .72, .52], 'b'), bar([0, 1.75, .55], [.06, 2.35, .82], .3, .17, 'b'), bar([.06, 2.35, .82], [0, 2.85, .86], .17, .13, 'b'), ell([0, 2.98, .92], [.17, .18, .22], 'b'), bar([0, 2.95, 1.1], [0, 2.86, 1.36], .06, .015, 'k'), bar([-.16, .75, .4], [-.18, .02, .45], .045, .04, 'k'), bar([.16, .75, .4], [.18, .02, .45], .045, .04, 'k')]; solid2(sh, P, PCOUNT * .13 | 0, (p, k) => k.col === 'k' ? [GOLD, 1.2] : [mixC(rgb('#1530ff'), TEAL, clamp(.25 + .4 * Math.sin(p[1] * 14 + p[0] * 18))), .85]);
    for (let f = 0; f < 6; f++) for (let i = 0; i < 90; i++) { const t = i / 90, a = (f - 2.5) * .17; sh.add(Math.sin(a) * t * .5, 3.12 + Math.cos(a) * t * .46 + (t > .9 ? (R1() - .5) * .08 : 0), .88 + (R1() - .5) * .03, t > .88 ? TEAL : GOLD, t > .88 ? 2 : .9); } fillRest(sh, () => { const a = R1() * TAU, r = 1 + R1() * 5; sh.add(Math.cos(a) * r, .04 + Math.pow(R1(), 3) * 6, Math.sin(a) * r * .7, R1() < .5 ? TEAL : GOLD, .2 + .45 * R1()); }); return sh; },
  () => { const sh = newShape(); fillRest(sh, () => dust(20, 10, 10, [GOLD, ROSE], .16)(sh)); return sh; },
];
// words made of light
let wishText = '', wishStamp = 0;
function wordShape(lines) { const sh = newShape(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = 1100; c.width = W; const F = px => `800 ${px}px "Stick No Bills","Noto Sans Sinhala",sans-serif`; const rows = lines.map((s, i) => { let px = i ? 120 : 250; x.font = F(px); const w = x.measureText(s).width; if (w > W * .96) px *= W * .96 / w; return [s, px]; }); c.height = Math.ceil(rows.reduce((a, r) => a + r[1] * 1.32, 40)); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = 20; rows.forEach(([s, px]) => { x.font = F(px); x.fillText(s, W / 2, y + px * .68); y += px * 1.32; });
  const d = x.getImageData(0, 0, W, c.height).data, hit = []; for (let j = 0; j < c.height; j += 2) for (let i = 0; i < W; i += 2) { const o = (j * W + i) * 4 + 3; if (d[o] > 128) { const e = !(d[o - 12] > 128 && d[o + 12] > 128 && d[o - 12 * W] > 128 && d[o + 12 * W] > 128); hit.push([i, j, e]); if (e) hit.push([i, j, e], [i, j, e]); } } const K = 10 / W, H = c.height * K; if (hit.length) for (let n = 0; n < PCOUNT * .84; n++) { const [i, j, e] = hit[R1() * hit.length | 0], u = i / W; sh.add((i + R1() * 2 - W / 2) * K, H - (j + R1() * 2) * K, (R1() - .5) * .22, mixC(mixC(GOLD, ROSE, smooth(.2, .75, u)), VIO, smooth(.7, 1, u)), e ? 1.15 : .42); } fillRest(sh, () => dust(14, 8, 6, [GOLD, VIO], .45)(sh)); sh.h = H; return sh; }
const shapes = MAKE.map(() => null), shapeOf = k => shapes[k] || (shapes[k] = MAKE[k]());
const lg = new T.BufferGeometry(), sd3 = new Float32Array(PCOUNT * 3); for (let i = 0; i < PCOUNT * 3; i++) sd3[i] = R1(); const attr = n => { const a = new T.Float32BufferAttribute(new Float32Array(PCOUNT * 3), 3); lg.setAttribute(n, a); return a; }; const pA = attr('position'), pB = attr('b'), cA = attr('ca'), cB = attr('cb'); lg.setAttribute('sd', new T.Float32BufferAttribute(sd3, 3));
const lightU = { k: { value: 0 }, offA: { value: V(0, 0, 0) }, offB: { value: V(0, 0, 0) }, sA: { value: 1 }, sB: { value: 1 }, yA: { value: 0 }, yB: { value: 0 }, mouse: { value: V(99, 99, 0) }, born: { value: 0 }, kind: { value: 0 }, boost: lightsBoost, gain: { value: 1 }, gA: { value: 1 }, gB: { value: 1 }, vh: { value: 900 } }; const GAIN = [.72, .9, 1.7, .9, .8, 1.05, 1.5, 1];
const lightsP = new T.Points(lg, mat(`attribute vec3 b,ca,cb,sd;uniform float k,sA,sB,yA,yB,time,px,born,kind,gA,gB,vh;uniform vec3 offA,offB,mouse;varying vec3 c;varying float al;
  vec3 ry(vec3 p,float a){float s=sin(a),q=cos(a);return vec3(p.x*q+p.z*s,p.y,-p.x*s+p.z*q);}
  vec3 swirl(vec3 p,float t){return vec3(sin(p.y*1.3+t)+sin(p.z*2.1-t*.7),cos(p.x*1.1+t*.8)+sin(p.z*1.4+t*.5),sin(p.x*1.7-t)+cos(p.y*1.9+t*.6));}
  void main(){vec3 A=ry(position,yA)*sA+offA,B=ry(b,yB)*sB+offB;float d=clamp(k*1.75-sd.x*.45-sd.y*.3,0.,1.);float e=d*d*d*(d*(d*6.-15.)+10.);float fl=sin(3.14159*e);
    vec3 p=mix(A,B,e);float an=fl*(2.2+sd.z*2.2);vec3 ctr=mix(offA,offB,e);vec3 q=p-ctr;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;p=ctr+q;p+=swirl(p*.55+sd*2.,time*.6)*fl*(1.1+sd.x*1.6);p.y+=fl*sd.y*2.2;
    p+=swirl(p*2.+sd*6.,time*.9)*.013*(1.+sd.x);float bn=1.-pow(clamp(born*1.5-sd.x*.5,0.,1.),.5);p.y+=bn*(4.+sd.y*9.);p.xz+=(sd.yz-.5)*bn*16.;
    vec3 m=p-mouse;float md=length(m.xy);p.xy+=normalize(m.xy+1e-4)*exp(-md*md*1.7)*.75*(.5+sd.x);p.y=max(p.y,.02);
    c=mix(ca,cb,e)*(1.+fl*.5);float tw=.62+.38*sin(time*(1.5+sd.y*5.)+sd.z*40.);vec4 mv=viewMatrix*vec4(p,1.);float s=(.021+.04*pow(sd.z,9.))*(1.+fl*.7);gl_PointSize=clamp(s*px*vh/-mv.z,1.1,30.);al=tw*(1.-bn*.6)*min(1.,s*px*vh/-mv.z/1.4)*mix(gA,gB,e)*(1.+fl*2.);gl_Position=projectionMatrix*mv;}`,
  `varying vec3 c;varying float al;uniform float boost,gain;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*3.2)-.04;if(g<0.)discard;gl_FragColor=vec4(c*g*al*boost*gain,1.);}`, lightU, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); lightsP.frustumCulled = false; scene.add(lightsP);
let pair = -1, born = calm ? 1 : 0, lastM = V(0, 0, 0);
function loadPair(i) { pair = i; const a = shapeOf(i), b = shapeOf(Math.min(7, i + 1)); pA.array.set(a.p); cA.array.set(a.c); pB.array.set(b.p); cB.array.set(b.c); [pA, pB, cA, cB].forEach(x => { x.needsUpdate = true; }); }
function place(k, off, half, narrow, t) { const vis = half * 1.95; // where each shape stands: [x, y, z, size, turn]
  const wide = { 0: [half * 1.08, -.05, -2.5, Math.min(1.45, half / 3.4), .5], 1: [half * .47, .65, 4, .62, 0], 2: [half * 1.32, 0, -5.5, Math.min(1.25, half / 4.7), -.12], 3: [half * .86, 0, -3.4, 1.02, 0], 4: [half * 1.06, -.35, -2.8, Math.min(1.32, half / 3.7), 0], 5: [0, 4.15, -3, Math.min(1.12, vis * 1.12 / 10), 0], 6: [half * 1.12, 0, -2.6, Math.min(1.25, half / 4.1), -.24], 7: [0, .2, -4, 1, 0] }[k];
  const q = Math.min(1.25, aspect / .462), tall = { 0: [-.1, 4.9, -2.5, 1.08 * q, .4], 1: [0, 2.6, 4, .42, 0], 2: [0, 5.3, -5.5, .8 * q, 0], 3: [.2, 3.4, -4, .8, 0], 4: [0, 6.0, -2.8, .82 * q, 0], 5: [0, 7.3, -3, .72 * q, 0], 6: [0, 4.7, -2.6, .8 * q, 0], 7: [0, .2, -4, 1, 0] }[k]; const w = narrow ? tall : wide; off.set(w[0], w[1], w[2]); return [w[3], w[4] + (k === 1 ? t * .35 : k === 4 ? t * .28 : k === 5 ? Math.sin(t * .4) * .1 : Math.sin(t * .22) * .22 + ptr.sx * .3)]; }
function lightsTick(t, dt, e) { const narrow = aspect < .8, half = Math.tan(camera.fov * Math.PI / 360) * 7 * aspect, ph = clamp(cur.phase, 0, 6.999), i = Math.floor(ph), f = ph - i; if (i !== pair) loadPair(i); lightU.k.value = smooth(.1, .92, f);
  const [a, ya] = place(i, lightU.offA.value, half, narrow, t), [b, yb] = place(i + 1, lightU.offB.value, half, narrow, t); lightU.gA.value = GAIN[i]; lightU.gB.value = GAIN[i + 1]; lightU.vh.value = VH * 1.25; lightU.sA.value = a; lightU.sB.value = b; lightU.yA.value = ya; lightU.yB.value = yb; born = Math.min(1, born + dt / 4.2); lightU.born.value = born; lightU.gain.value = 1 - smooth(6.3, 7.0, cur.phase) * .55;
  if (!calm) { ray.set(ptr.x, -ptr.y, .5).unproject(camera).sub(camera.position).normalize(); const q = (lightU.offA.value.z * (1 - lightU.k.value) + lightU.offB.value.z * lightU.k.value - camera.position.z) / ray.z; lastM.copy(camera.position).addScaledVector(ray, q); lightU.mouse.value.lerp(lastM, e); } fireTick(t); }

/* ---------- Fireworks over the names ---------- */
const BN2 = 7, BP = small ? 130 : 240, fd = [], fi = [], fr = []; for (let b = 0; b < BN2; b++) for (let i = 0; i < BP; i++) { const z = R1() * 2 - 1, a = R1() * TAU, q = Math.sqrt(1 - z * z); fd.push(Math.cos(a) * q, z, Math.sin(a) * q); fi.push(b); fr.push(R1()); }
const fwG = new T.BufferGeometry(); fwG.setAttribute('position', new T.Float32BufferAttribute(fd, 3)); fwG.setAttribute('id', new T.Float32BufferAttribute(fi, 1)); fwG.setAttribute('r', new T.Float32BufferAttribute(fr, 1)); const fwAt = Array.from({ length: BN2 }, () => ({ x: 0, y: 0, z: 0, w: -99, toArray(a, o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; } })), fwC = Array.from({ length: BN2 }, () => V(1, 1, 1));
const fw = new T.Points(fwG, mat(`attribute float id,r;uniform vec4 at[${BN2}];uniform vec3 col[${BN2}];uniform float time,px;varying vec3 c;void main(){vec4 q=at[0];vec3 k=col[0];for(int i=1;i<${BN2};i++){if(abs(id-float(i))<.5){q=at[i];k=col[i];}}float a=time-q.w;float up=clamp(a/.9,0.,1.);float b=max(0.,a-.9);vec3 p=q.xyz;p.y=mix(.1,q.y,1.-pow(1.-up,2.))-(1.-step(.9,a))*r*.5;
  p+=position*(1.-exp(-b*2.3))*(2.1+r*.7);p.y-=b*b*.42;float l=a<.9?.55*step(r,.12):exp(-b*1.35)*(.55+.45*sin(b*30.+r*60.));c=mix(k,vec3(1.,.95,.8),exp(-b*4.))*l*1.7*step(0.,a)*step(a,5.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=clamp(px*62./-m.z,1.5,16.);gl_Position=projectionMatrix*m;}`,
  `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-d*d*3.),1.);}`, { at: { value: fwAt }, col: { value: fwC } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); fw.frustumCulled = false; scene.add(fw); let fwN = 0, fwNext = 0;
function shootFire(t) { const i = fwN++ % BN2, q = fwAt[i]; q.x = (R1() - .5) * Math.min(18, 11 * aspect); q.y = 5.4 + R1() * 3.4; q.z = -9 - R1() * 5; q.w = t; fwC[i].set(...[GOLD, ROSE, TEAL, VIO, ICE, FIRE][R1() * 6 | 0]); }
function fireTick(t) { const on = Math.abs(cur.phase - 5) < .3; fw.visible = on || t - fwAt[(fwN + BN2 - 1) % BN2].w < 5; if (on && !calm && t > fwNext) { shootFire(t); fwNext = t + .5 + R1() * 1.3; } }
addEventListener('wish', e => { const s = wordShape(e.detail); shapes[5] = s; pair = -1; if (Math.abs(cur.phase - 5) < .4 && !calm) { const t = U.time.value; for (let i = 0; i < 4; i++) setTimeout(() => shootFire(U.time.value), i * 180); } dirty = true; });

/* ---------- Loop ---------- */
let nextLamp = 0, shootAt = 3, last = 0, dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), slow = 0, frames = 0, intro = calm ? 1 : 0;
renderer.setPixelRatio(dpr); U.px.value = dpr;
function draw(ms) {
  requestAnimationFrame(draw); const dt = Math.min(.06, (ms - last) / 1000 || .016), raw = ms - last; last = ms; if (document.hidden) return;
  read();
  // lower the resolution on slow devices
  if (++frames > 40 && raw < 400) { slow = slow * .95 + raw * .05; if (slow > 30 && dpr > .75) { dpr = Math.max(.75, dpr * .82); U.px.value = dpr; if (dpr < .9 && post) { post = null; lightsBoost.value = 2.3; } measure(); frames = 0; slow = 0; } }
  const e = calm ? 1 : 1 - Math.exp(-dt * 5.5); let moved = 0; for (const k in cur) { const d = show[k] - cur[k]; moved += Math.abs(d); cur[k] += d * e; }
  if (calm && moved < .0005 && !dirty) return; dirty = false;
  if (!calm) U.time.value += dt; else U.time.value = 12; const t = U.time.value; wu.time.value = t; intro = Math.min(1, intro + dt / 3.2); const inn = 1 - Math.pow(1 - intro, 4);
  mixPhase(cur.phase); const az = .06; U.sunDir.value.set(az, lerp(now.sunY - .11, now.sunY, inn), -1); U.stars.value = now.stars; U.moon.value = now.moon * (1 - smooth(3.12, 3.3, cur.phase)) * smooth(2.7, 3, cur.phase); U.aur.value = now.aur;
  ptr.sx += (ptr.x - ptr.sx) * e * .5; ptr.sy += (ptr.y - ptr.sy) * e * .5; if (calm) ptr.sx = ptr.sy = 0;
  camera.position.copy(now.cam); camera.position.x += ptr.sx * .55; camera.position.y += -ptr.sy * .22 + (1 - inn) * -.9; camera.position.z += (1 - inn) * 3; camera.lookAt(now.look.x + ptr.sx * .25, now.look.y, now.look.z); sky.position.copy(camera.position);
  flock.material.uniforms.amt.value = now.lamps; flies.material.uniforms.amt.value = now.fly; flies.visible = now.fly > .02;
  const narrow = aspect < .8, half = Math.tan(camera.fov * Math.PI / 360) * 7 * aspect;
  // lantern
  lantern.visible = cur.lantern > .004; if (lantern.visible) { const s = narrow ? Math.min(.5, half / 4.6) : Math.min(.66, half / 6.6), L = cur.lantern, out = 1 - L;
    lantern.position.set(narrow ? 0 : half * .47, (narrow ? 4.75 : 3.25) + out * out * 7.5 + Math.sin(t * .8) * .05, 4); lantern.scale.setScalar(s); lantern.rotation.z = Math.sin(t * .6) * .025;
    if (drag === null) { turnV *= Math.pow(.05, dt); turn += turnV; turn *= Math.pow(.12, dt); }
    spin.rotation.y = -cur.face * Math.PI / 2 + turn + (narrow ? 0 : -.2) + ptr.sx * .22 + Math.sin(t * .45) * .05 + out * 2.5; spin.rotation.x = .04 + ptr.sy * .06;
    const i = clamp(Math.floor(cur.face), 0, 3), j = Math.min(3, i + 1); lanternLight.value.copy(LIT[i]).lerp(LIT[j], cur.face - i); halo.material.uniforms.a.value = .5 * L; }
  // chess
  chess.visible = cur.chess > .004; if (chess.visible) { const c = cur.chess, s = narrow ? Math.min(.42, half / 5.9) : Math.min(.45, half / 10.2);
    chess.position.set(narrow ? 0 : half * .47, lerp(-3.2, narrow ? 4.2 : 1.85, c) + Math.sin(t * .7) * .05, narrow ? 2.5 : 3.4); chess.scale.setScalar(s); chess.rotation.set(narrow ? .62 : .3, -.62 + ptr.sx * .35 + Math.sin(t * .15) * .12 + (1 - c) * -1.4, 0); if (calm) { if (!chess.userData.d) { chess.userData.d = 1; } } else if (c > .6) play(t); }
  // small life
  palms.forEach(p => { p.rotation.z = Math.sin(t * .5 + p.userData.p) * .012; if (p.userData.x) p.position.x = p.userData.x + Math.sign(p.userData.x) * 4.5 * smooth(5.6, 7.0, cur.phase); }); boat.position.x = -7 + Math.sin(t * .05) * 2.2; boat.rotation.z = Math.sin(t * .9) * .018; boat.position.y = .02 + Math.sin(t * .8) * .02; boat.userData.g.material.uniforms.a.value = (.55 + .4 * now.lamps) * (1 - smooth(6.4, 7.0, cur.phase)) * (.94 + .06 * Math.sin(t * 9));
  if (!calm) { floatLamps(t); jump(t); if (t > nextLamp) { nextLamp = t + 3.2; if (now.lamps > .3) light(lamps, li++, (Math.random() - .5) * 11, 0, 4 - Math.random() * 7, t); }
    const st = sky.material.uniforms.shoot.value; st.z = t - shootAt; if (st.z > 5.5) { shootAt = t + Math.random() * 3; st.x = -.35 + Math.random() * .5; st.y = .3 + Math.random() * .14; st.w = Math.random() < .5 ? -1 : 1; st.z = 9; } if (st.z < 0) st.z = 9;
    const f = Math.round(show.face); if (f !== lastFace && Math.abs(cur.face - f) < .25) { lastFace = f; if (cur.lantern > .6) burst(lantern.position, t); }
    if (t > mateAt) { mateAt = 1e9; if (cur.chess > .5) burst(chess.position, t); } }
  sparks.visible = t - sparkT < 3; sparks.material.uniforms.age.value = t - sparkT; walk(t); { const q = smooth(6.5, 6.95, cur.phase); herd.position.y = (q - 1) * 5; herd.visible = q > .01; } birds.material.uniforms.wide.value = 17 * aspect + 14;
  const day = smooth(5.9, 6.7, cur.phase); birds.visible = day > .02; petals.material.uniforms.amt.value = day; petals.visible = birds.visible;
  const dawn = smooth(6.15, 6.95, cur.phase), dusk = .35 * (1 - smooth(0, .7, cur.phase)); const lum = lerp(lerp(.5, .95, dusk), 1.12, dawn);
  lilies.forEach(l => { const q = l === queen; bloom(l, q ? dawn : Math.max(dawn, dusk * .55, .08)); l.position.y = (q ? lerp(-1.6, .05, smooth(6.0, 6.6, cur.phase)) : .04) + Math.sin(t * .9 + l.userData.ph) * .015; l.rotation.y = l.userData.ph + t * .03; l.userData.m.material.uniforms.lum.value = lum; });
  root.classList.toggle('dawn', cur.phase > 6.6);
  lightsTick(t, dt, e); if (post) { glare.strength = lerp(small ? .38 : .46, .04, dawn) * (1 - .8 * Math.max(cur.lantern, cur.chess)); post.render(); } else renderer.render(scene, camera);
}
addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure); addEventListener('load', measure); addEventListener('site:layout', measure);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
renderer.outputColorSpace = T.LinearSRGBColorSpace;
if (!NOPOST) { try { post = new T.EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: small ? 0 : 4 })); post.addPass(new T.RenderPass(scene, camera)); glare = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), .6, .7, .7); post.addPass(glare);
  post.addPass(new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, time: U.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float time;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=vec3(texture2D(tDiffuse,u+d*r*.012).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*r*.012).b);vec3 q=max(vec3(0.),c-.74);c=min(c,vec3(.74))+.26*(1.-exp(-q/.26));c*=1.-r*.38;float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(g-.5)*.022,1.);}` })); } catch (e) { post = null; } }
measure(); read(); Object.assign(cur, show); root.classList.add('gl'); requestAnimationFrame(draw);
})();
