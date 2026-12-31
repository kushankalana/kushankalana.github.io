/* A journey through space behind the page: scroll flies from world to world.
   Everything is drawn in code with three.js. Created for Kushan Kalana. */
(() => {
const T = window.THREE, canvas = document.getElementById('world');
const root = document.documentElement;
const LK = window.KK_LANKA;
if (!T || !canvas || !LK) { root.classList.add('no-gl'); return; }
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


/* ---------- Colours of the eight places ---------- */
const SPOTS = [
  { a: '#030617', b: '#0b2a63', c: '#2a5bd0', hor: '#7fc4ff', neb: .55, sun: [.74, .5, .42] },   // 0 the blue world
  { a: '#0a0420', b: '#4a1470', c: '#d8488f', hor: '#ffb07a', neb: 1, sun: [-.6, .5, .62] },        // 1 the ringed giant
  { a: '#0b0408', b: '#5a1c10', c: '#ff8a2e', hor: '#ffbf6a', neb: .85, sun: [.7, .55, .42] },     // 2 the lost kingdom
  { a: '#020818', b: '#0c3b66', c: '#46c6e8', hor: '#9be8ff', neb: .7, sun: [.55, .6, .6] },        // 3 the ice moon and chess
  { a: '#02100f', b: '#075a55', c: '#31e6c0', hor: '#8dffe4', neb: .8, sun: [0, .3, 1] },           // 4 the mind
  { a: '#070318', b: '#33128a', c: '#ff5aa5', hor: '#c79bff', neb: .62, sun: [0, .2, -1] },        // 5 names among the stars
  { a: '#020104', b: '#1a0a2e', c: '#7a3b8f', hor: '#ffb27a', neb: .45, sun: [0, .3, 1] },          // 6 the black hole
  { a: '#040a20', b: '#164a94', c: '#c0603a', hor: '#ffd9a0', neb: .4, sun: [0, .25, -1] },         // 7 sunrise from orbit
];
Object.assign(SPOTS[0], { a: LK.LOOK.a, b: LK.LOOK.b, c: LK.LOOK.c, hor: LK.LOOK.hor, neb: LK.LOOK.neb, sun: LK.LOOK.sun }); // the sky of Sri Lanka at this hour
for (const p of SPOTS) { for (const k of ['a', 'b', 'c', 'hor']) p[k] = hex(p[k]); p.sun = V(...p.sun).normalize(); }
const now = { a: new T.Color(), b: new T.Color(), c: new T.Color(), hor: new T.Color(), sun: V(0, 0, 1), neb: 1 };
const U = { time: { value: 0 }, px: { value: 1 }, hor: { value: now.hor }, ca: { value: now.a }, cb: { value: now.b }, cc: { value: now.c }, neb: { value: 1 }, warp: { value: 0 }, travel: { value: 0 } };
const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, .1, 900), W = new T.Group(); scene.add(W); camera.position.set(0, 0, 12);
const mat = (vs, fs, uniforms = {}, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, uniforms), ...o });
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;


const N3 = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=o)break;s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;

/* ---------- Deep space: clouds of gas and stars ---------- */
const sky = new T.Mesh(new T.SphereGeometry(600, 40, 24), mat(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `varying vec3 d;uniform vec3 ca,cb,cc;uniform float time,neb;${N3}
  void main(){vec3 n=normalize(d);vec3 p=n*2.3+vec3(0.,0.,time*.006);float w=f3(p*1.3+4.,4);float g=f3(p*1.6+w*2.4,5);float h=f3(p*3.1-w*1.7+9.,4);
    vec3 c=ca+cb*smoothstep(.34,.85,g)*1.25*neb+cc*pow(smoothstep(.42,.9,g*h*2.3),1.7)*1.1*neb;c*=1.-.65*smoothstep(.5,.75,f3(p*2.4+20.,4))*neb;
    vec3 q=n*170.,id=floor(q),f=fract(q)-.5;float r=h3(id);if(r>.982){vec3 o=(vec3(h3(id+1.3),h3(id+5.1),h3(id+8.7))-.5)*.6;float k=length(f-o);c+=(.35+.65*h3(id+3.))*smoothstep(.17,0.,k)*(.7+.3*sin(time*2.+r*900.))*mix(vec3(.7,.85,1.),vec3(1.,.85,.7),h3(id+2.));}
    gl_FragColor=vec4(c,1.);}`, {}, { side: T.BackSide, depthWrite: false })); sky.renderOrder = -10; scene.add(sky);

/* ---------- Star streaks: long when you travel ---------- */
{ const n = small ? 700 : 1500, p = [], e = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 3 + Math.pow(rnd(), .6) * 42, z = rnd() * 220; for (let k = 0; k < 2; k++) { p.push(Math.cos(a) * r, Math.sin(a) * r, z); e.push(k); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
  const m = new T.LineSegments(g, mat(`attribute float e;uniform float travel,warp;varying float a;varying vec3 c;void main(){vec3 p=position;float z=mod(p.z+travel,220.)-200.;p.z=z-e*(.25+warp*26.);a=(1.-e*.85)*smoothstep(-200.,-120.,z)*(.35+min(1.,warp*1.6));c=mix(vec3(.65,.82,1.),vec3(1.,.72,.9),fract(position.x*3.7));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `varying float a;varying vec3 c;void main(){gl_FragColor=vec4(c*a,1.);}`, {}, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.frustumCulled = false; scene.add(m); }

/* ---------- Worlds ---------- */
const worlds = SPOTS.map(() => { const g = new T.Group(); W.add(g); return g; });
const AIR = `varying vec3 w;uniform vec3 ctr,L,air;uniform float R0,R1,pw;void main(){vec3 rd=normalize(w-cameraPosition);vec3 oc=ctr-cameraPosition;float t=dot(oc,rd);vec3 q=cameraPosition+rd*t-ctr;float b=length(q);float h=clamp((b-R0)/(R1-R0),0.,1.);float a=pow(1.-h,pw)*smoothstep(-.02,.0,h+.02);float s=smoothstep(-.45,.75,dot(normalize(q),L));gl_FragColor=vec4(air*a*(.06+s*1.15),1.);}`;
function planet(i, r, kind, x, y, z, o = {}) { const g = new T.Group(); g.position.set(x, y, z); worlds[i].add(g); const L = { value: o.sun || SPOTS[i].sun }, ctr = { value: V(0, 0, 0) }, rad = { value: r }, R1u = { value: r }, seg = small ? 64 : 110;
  const m = new T.Mesh(new T.SphereGeometry(r, seg, seg * .7 | 0), mat(`varying vec3 o,n,w;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    `varying vec3 o,n,w;uniform vec3 L,air;uniform float time;${N3}\n#define KIND ${kind}\nvoid main(){vec3 N=normalize(n),v=normalize(cameraPosition-w),p=o;float day=dot(N,L);vec3 c;float spec=0.;vec3 em=vec3(0.);
    #if KIND==0
      vec3 q=p*${(o.d || 2.1).toFixed(2)};float wv=f3(q+3.,4);float h=f3(q*1.25+wv*1.5,6);float land=smoothstep(.485,.515,h);vec3 sea=mix(vec3(.01,.07,.22),vec3(.03,.34,.52),smoothstep(.36,.5,h));float dry=f3(q*2.7+8.,4);vec3 gr=mix(vec3(.07,.26,.10),vec3(.50,.40,.20),smoothstep(.42,.62,dry));gr=mix(gr,vec3(.92),smoothstep(.62,.7,h));c=mix(sea,gr,land);float ice=smoothstep(.8,.9,abs(p.y)+(h-.5)*.35);c=mix(c,vec3(.93,.97,1.),ice);
      vec3 cq=p*2.4+vec3(time*.012,0.,0.);float sw=f3(cq*1.4,4);float cl=smoothstep(.5,.72,f3(cq*vec3(1.6,2.7,1.6)+sw*1.9,6));c=mix(c,vec3(1.),cl*.92);spec=(1.-land)*(1.-cl)*.9;
      float ct=smoothstep(.6,.72,f3(p*9.,3))*land*(1.-cl);ct*=.35+1.4*pow(n3(p*75.),3.);em=vec3(1.,.68,.32)*ct*1.8*smoothstep(.12,-.16,day);
    #elif KIND==1
      float t1=f3(vec3(p.y*2.4,p.x*.8+time*.004,p.z*.8)*2.2,5);float y=p.y*6.5+t1*2.1+f3(p*vec3(2.,8.,2.)+time*.006,4)*.8;float b=.5+.5*sin(y*2.1);float b2=.5+.5*sin(y*5.3+1.);c=mix(vec3(.55,.20,.36),vec3(1.,.76,.56),b);c=mix(c,vec3(.36,.18,.52),b2*.42);c=mix(c,vec3(1.,.93,.82),smoothstep(.72,1.,b*b2));vec2 s=vec2(atan(p.x,p.z)-.35,p.y+.28)*vec2(2.6,5.5);float sp=length(s);c=mix(c,vec3(.98,.42,.30),smoothstep(1.,.25,sp+f3(p*9.,3)*.5));
    #elif KIND==2
      float h=f3(p*2.6+f3(p*3.,4)*1.3,6);c=mix(vec3(.30,.10,.05),vec3(.92,.55,.22),smoothstep(.3,.7,h));c=mix(c,vec3(.20,.30,.12),smoothstep(.5,.62,f3(p*4.+7.,4))*.7);float cr=abs(f3(p*5.+2.,5)-.5);em=vec3(1.,.40,.08)*smoothstep(.022,0.,cr)*1.6*(.6+.4*sin(time+h*20.));
    #elif KIND==3
      float h=f3(p*3.+f3(p*2.,4),6);c=mix(vec3(.26,.46,.66),vec3(.93,.98,1.),smoothstep(.3,.62,h));float cr=abs(f3(p*4.2+5.,5)-.5);c=mix(vec3(.05,.24,.44),c,smoothstep(0.,.03,cr));em=vec3(.1,.7,1.)*smoothstep(.012,0.,cr)*.7;for(int k=0;k<7;k++){vec3 a=normalize(vec3(h3(vec3(float(k),1.,2.)),h3(vec3(3.,float(k),1.)),h3(vec3(1.,5.,float(k))))-.5);float z=.06+.13*h3(vec3(float(k)));float dd=acos(clamp(dot(p,a),-1.,1.))/z;c*=1.-.4*smoothstep(1.,.7,dd);c+=.22*smoothstep(.16,0.,abs(dd-1.));}
    #elif KIND==5
  float h=f3(p*1.7+f3(p*2.,3)*.8+3.,5);c=mix(vec3(.50,.51,.56),vec3(1.,.98,.94),smoothstep(.36,.56,h));c*=.86+.28*f3(p*9.,4);for(int k=0;k<9;k++){vec3 a=normalize(vec3(h3(vec3(float(k),1.,2.)),h3(vec3(3.,float(k),1.)),h3(vec3(1.,5.,float(k))))-.5);float z=.03+.09*h3(vec3(float(k)));float dd=acos(clamp(dot(p,a),-1.,1.))/z;c*=1.-.25*smoothstep(1.,.7,dd);c+=.12*smoothstep(.2,0.,abs(dd-1.));}
#else
      float h=f3(p*2.2*3.+f3(p*7.,3),5);c=mix(vec3(.10,.04,.24),vec3(.42,.20,.66),h);
    #endif
    float lit=smoothstep(-.12,.35,day)*max(.0,day*.85+.2);vec3 H=normalize(L+v);vec3 col=c*lit*1.18+em+vec3(1.,.93,.8)*pow(max(0.,dot(N,H)),90.)*spec*.55*smoothstep(0.,.2,day);float fr=pow(1.-max(0.,dot(N,v)),2.6);col+=air*fr*(.1+1.25*smoothstep(-.3,.5,day));gl_FragColor=vec4(col,1.);}`, { L, air: { value: hex(o.air || '#5fb4ff') } })); g.add(m);
  const a = new T.Mesh(new T.SphereGeometry(r * (o.halo || 1.2), 64, 40), mat(`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, AIR, { L, ctr, air: { value: hex(o.air || '#5fb4ff') }, R0: rad, R1: R1u, pw: { value: o.pw || 3.2 } }, { side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.add(a);
  g.userData.tick = () => { a.getWorldPosition(ctr.value); const s = a.getWorldScale(tmpS).x; const D = ctr.value.distanceTo(camera.position), rr = r * s; rad.value = rr; R1u.value = rr * (o.halo || 1.2); m.rotation.y += (o.spin ?? .02) * dtNow; }; ticks.push([i, g.userData.tick]); if (o.tilt) m.rotation.z = o.tilt; return g; }
const ticks = [], tmpS = V(0, 0, 0); let dtNow = 0;
/* ---------- Sri Lanka: land, reefs and a sea that fades into space ---------- */
const TILT = .92, lanka = new T.Group(), M0 = LK.moon * Math.PI * 2, moonL = V(Math.sin(M0), .12, -Math.cos(M0)).normalize(); worlds[0].add(lanka); {
  const L = V(...LK.LOOK.sun).normalize(), ground = new T.Mesh(LK.ground(T, small), mat(`attribute float sd;varying float s,h;varying vec3 n,w;varying vec2 q;void main(){s=sd;h=position.y;q=position.xz;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  `varying float s,h;varying vec3 n,w;varying vec2 q;uniform vec3 L,lit,hor,cb;uniform float time,mq;${NOISE}void main(){vec3 v=normalize(cameraPosition-w),N=normalize(n);
  if(N.z<0.&&N.y<0.)N=-N;float d=max(0.,dot(N,L));float big=vn(q*3.),fine=vn(q*22.);vec3 land=mix(vec3(.05,.20,.10),vec3(.13,.30,.11),big);land=mix(land,vec3(.30,.30,.12),smoothstep(.45,.75,vn(q*1.6+7.))*.5);land=mix(land,vec3(.03,.17,.12),smoothstep(.06,.2,h));land=mix(land,vec3(.42,.44,.40),smoothstep(.27,.42,h));land*=.75+.5*fine;land=mix(vec3(.62,.54,.36),land,smoothstep(.006,.035,s));
  vec3 up=land*(lit*(.30+1.9*d*d)+hor*.12)+hor*pow(1.-max(0.,dot(N,v)),3.)*.22;
  float o=max(0.,-s);vec2 f=q*9.;float e=.02;float a=vn(f+vec2(time*.35,time*.2))+.6*vn(f*2.3-vec2(time*.5,0.));float ax=vn(f+vec2(e+time*.35,time*.2))+.6*vn((f+vec2(e,0.))*2.3-vec2(time*.5,0.)),ay=vn(f+vec2(time*.35,e+time*.2))+.6*vn((f+vec2(0.,e))*2.3-vec2(time*.5,0.));vec3 W=normalize(n+vec3((a-ax)/e,0.,(a-ay)/e)*.05);
  vec3 sea=mix(cb*.30+vec3(.0,.03,.08),vec3(.02,.10,.20),.35);sea=mix(sea,vec3(.04,.50,.56)*(.35+.65*max(lit.g,.5)),exp(-o*9.)*.95);sea+=vec3(.5,.9,1.)*exp(-o*2.4)*.05;
  float foam=smoothstep(.62,.95,sin(o*70.-time*1.3+vn(q*8.)*5.))*exp(-o*16.);sea+=vec3(.7,.9,1.)*foam*.5;
  vec3 H=normalize(v+normalize(vec3(.5,.9,-.55)));sea+=mix(vec3(.75,.87,1.)*mq,lit,.5)*pow(max(0.,dot(W,H)),26.)*.75;sea+=hor*pow(1.-max(0.,dot(W,v)),4.)*.35;
  float k=smoothstep(-.004,.004,s);vec3 c=mix(sea,up,k);float al=mix(1.-smoothstep(.55,1.9,o+vn(q*1.7+3.)*.55),1.,k);gl_FragColor=vec4(c,al);}`, { L: { value: L }, lit: { value: V(...LK.LOOK.lit) }, mq: { value: .25 + .75 * (1 - Math.cos(M0)) / 2 } }, { transparent: true, side: T.DoubleSide })); lanka.add(ground); ground.renderOrder = -2; }
const moon = planet(0, .74, 5, 0, 0, 0, { air: '#a9c8f2', halo: 1.35, sun: moonL, spin: 0 });
planet(1, 2.45, 1, 0, 0, 0, { tilt: .25, air: '#ff9fb0', spin: .05 });
planet(2, 3.7, 2, 0, -4.35, 0, { air: '#ff9a3c', spin: .02, halo: 1.22 });
planet(3, 2.6, 3, 2.1, 2.2, -7, { air: '#7fe0ff', spin: .03 });
planet(5, 26, 4, 0, -31, -8, { air: '#b26bff', halo: 1.09, pw: 2.6, spin: .004 });
planet(7, 26, 0, 0, -30.6, -8, { d: 5.2, air: '#59b2ff', halo: 1.075, pw: 2.2, spin: .006 });

// glow of a sun
const glow = (c, size, streak) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), mat(`varying vec2 u;uniform float size;void main(){u=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*size;gl_Position=projectionMatrix*p;}`, `varying vec2 u;uniform vec3 c;uniform float a,st,time;${NOISE}void main(){float d=length(u);float g=exp(-d*d*60.)*2.4+exp(-d*7.)*.8+exp(-d*2.6)*.16;float an=atan(u.y,u.x);g+=exp(-d*4.)*pow(vn(vec2(an*7.+time*.05,time*.04)),3.)*.9;g+=st*exp(-abs(u.y)*90.)*exp(-abs(u.x)*2.6)*.9;gl_FragColor=vec4(c*g*a*smoothstep(1.,.6,d),1.);}`, { c: { value: hex(c) }, size: { value: size }, a: { value: 1 }, st: { value: streak } }, { transparent: true, depthWrite: false, depthTest: true, blending: T.AdditiveBlending })); m.frustumCulled = false; return m; };
const sun7 = glow('#ff9a4a', 7.5, 1); sun7.position.set(0, -4.5, -22); worlds[7].add(sun7); const sun1 = glow('#ffc08a', 5, .5); sun1.position.set(-9, 5.5, -14); worlds[1].add(sun1);

/* ---------- The four pages: screens of light that circle the giant ---------- */
const LIT = ['#ffbe5c', '#5fe0d8', '#d7a6ff', '#7cc3ff'].map(hex), ringG = new T.Group(); worlds[1].add(ringG); const screens = [], loader = new T.TextureLoader();
for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(3.5, 3.5), mat(`varying vec2 u;void main(){u=uv*2.-1.;vec3 p=position;p.z-=p.x*p.x*.06;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `varying vec2 u;uniform sampler2D map;uniform vec3 tint;uniform float time,on,a;float rb(vec2 p,float s,float r){vec2 q=abs(p)-s+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    void main(){float d=rb(u,.84,.16);vec3 t=texture2D(map,u/.84*.5+.5).rgb;vec3 c=mix(tint*.3,t,on);c*=.97+.03*sin(u.y*230.+time*3.);float sw=exp(-pow((u.x+u.y*.35-mod(time*.55,5.)+2.2)*3.2,2.));c+=sw*.22;float e=smoothstep(.028,.0,abs(d));float gl=exp(-max(d,0.)*17.);float inn=smoothstep(.006,-.006,d);vec3 col=c*inn+tint*(e*1.5+gl*.55*(1.-inn));gl_FragColor=vec4(col*a,max(inn,(e+gl*.4))*a);}`, { map: { value: null }, tint: { value: LIT[i] }, on: { value: 0 }, a: { value: 1 } }, { transparent: true, side: T.DoubleSide, depthWrite: false })); ringG.add(m); screens.push(m); m.renderOrder = 5; if (window.LANTERN_COVERS) loader.load(window.LANTERN_COVERS[i], t => { m.material.uniforms.map.value = t; m.material.uniforms.on.value = 1; dirty = true; }); }

/* ---------- The core of the mind ---------- */
const core = new T.Mesh(new T.SphereGeometry(1, 64, 44), mat(`varying vec3 o,n,e;uniform float time;${N3}void main(){o=position;float k=f3(position*2.2+time*.35,3);vec3 p=position*(.86+k*.42);vec4 m=modelViewMatrix*vec4(p,1.);e=-normalize(m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}`, `varying vec3 o,n,e;uniform float time;${N3}void main(){float k=f3(o*3.4+vec3(0.,time*.4,0.)+f3(o*5.-time*.3,3),5);vec3 c=mix(vec3(.02,.30,.36),vec3(.25,1.,.82),smoothstep(.3,.75,k));c=mix(c,vec3(1.,.95,.8),smoothstep(.62,.85,k));float f=pow(1.-max(0.,dot(normalize(n),e)),2.);gl_FragColor=vec4(c*(.75+f*1.6)+vec3(.8,.3,1.)*f*.6,1.);}`)); worlds[4].add(core); const coreG = glow('#3fffd8', 5, .3); worlds[4].add(coreG);

/* ---------- The black hole: light really bends around it ---------- */
const hole = new T.Mesh(new T.PlaneGeometry(24, 24), mat(`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, `varying vec3 w;uniform vec3 ctr;uniform float sc,time;${N3}
  void main(){vec3 ro=(cameraPosition-ctr)/sc,rd=normalize(w-cameraPosition);float tl=.24,ct=cos(tl),st=sin(tl);mat3 R=mat3(ct,st,0.,-st,ct,0.,0.,0.,1.);float tx=.2;mat3 X=mat3(1.,0.,0.,0.,cos(tx),sin(tx),0.,-sin(tx),cos(tx));ro=X*(R*ro);rd=X*(R*rd);
    float b=dot(ro,rd),q=b*b-dot(ro,ro)+100.;if(q<0.){discard;}ro+=rd*max(0.,-b-sqrt(q));vec3 p=ro,v=rd;float h2=dot(cross(p,v),cross(p,v));vec3 c=vec3(0.);float A=0.;bool eaten=false;float glowm=0.;
    for(int i=0;i<${small ? 90 : 150};i++){float r=length(p);if(r<1.){eaten=true;break;}if(r>10.6)break;float dt=clamp(r*.09,.05,.5);vec3 np=p+v*dt;v+=-1.5*h2*p/pow(r,5.)*dt;
      if(p.y*np.y<0.){float k=p.y/(p.y-np.y);vec3 h=mix(p,np,k);float d=length(h.xz);if(d>2.5&&d<8.2){float an=atan(h.z,h.x);float sp=time*2.2/pow(d,1.5);float nz=f3(vec3(cos(an+sp)*d*.9,sin(an+sp)*d*.9,d*2.2),4);float bnd=.8+.2*sin(d*5.+nz*7.);float den=smoothstep(2.5,3.,d)*smoothstep(8.2,4.2,d)*(.35+nz*1.1)*bnd;float dop=1.+.75*(h.x/d);vec3 hot=mix(vec3(1.,.93,.8),vec3(1.,.42,.12),smoothstep(2.6,5.6,d));hot=mix(hot,vec3(.65,.2,.65),smoothstep(5.,8.,d));float al=clamp(den*1.15,0.,1.);c+=(1.-A)*hot*den*pow(dop,2.)*1.05;A+=(1.-A)*al*.85;}}
      glowm+=exp(-abs(r-1.5)*7.)*dt;p=np;if(A>.97)break;}
    if(!eaten)c+=vec3(1.,.72,.42)*glowm*.05*(1.-A);if(eaten)A=1.;c=c/(1.+c*.55);float ed=smoothstep(10.,8.2,length(ro+rd*max(0.,-dot(ro,rd))));gl_FragColor=vec4(c*ed,A*ed);}`, { ctr: { value: V(0, 0, 0) }, sc: { value: 1 } }, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); worlds[6].add(hole);

/* ---------- A comet now and then ---------- */
const comet = new T.Mesh(new T.PlaneGeometry(1, 1), mat(`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*9.,position.y*.5,0.,1.);}`, `varying vec2 u;uniform float a;void main(){float y=abs(u.y-.5)*2.;float w=mix(.03,.55,1.-u.x);float t=pow(u.x,2.4)*exp(-pow(y/max(.02,w*u.x+.05),2.)*2.);vec2 h=(u-vec2(.965,.5))*vec2(18.,2.);t+=exp(-dot(h,h)*14.)*2.;gl_FragColor=vec4(mix(vec3(.4,.7,1.),vec3(1.),u.x)*t*a,1.);}`, { a: { value: 0 } }, { transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); scene.add(comet); const cm = { t0: 4, x: 0, y: 0, d: 1 };

/* ---------- Chess: Morphy's Opera Game, Paris 1858 ---------- */
const chess = new T.Group(); W.add(chess);
const moonDir = V(.35, .8, .55).normalize();
const pieceMat = (a, b) => mat(`varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);e=-normalize(p.xyz);y=position.y;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`,
  `varying vec3 n,e;varying float y;uniform vec3 a,b,L,hor;void main(){vec3 N=normalize(n);float d=max(0.,dot(N,L));float s=pow(max(0.,dot(N,normalize(L+e))),38.);float r=pow(1.-max(0.,dot(N,e)),2.6);
   vec3 c=mix(b,a,.25+.75*d)*(.62+.42*smoothstep(0.,.5,y))+s*.6+hor*r*.75;gl_FragColor=vec4(c,1.);}`, { a: { value: hex(a) }, b: { value: hex(b) }, L: { value: moonDir } }, { side: T.DoubleSide });
const MW = pieceMat('#c3d6f2', '#4f74b0'), MB = pieceMat('#ff6fa8', '#4a0f3f');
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
    `varying float q;varying vec3 e;varying vec2 w;uniform vec3 hor;uniform vec4 last;void main(){vec3 c=mix(vec3(.10,.16,.42),vec3(.62,.76,.92),q);c*=.86+.02*(w.x-w.y);c=mix(c,hor,.16);
      vec2 s=floor(w)+.5;float hit=step(length(s-last.xy),.1)+step(length(s-last.zw),.1);vec2 f=abs(fract(w)-.5);c=mix(c,vec3(1.,.74,.25),hit*(.35+.5*smoothstep(.4,.48,max(f.x,f.y))));gl_FragColor=vec4(c,1.);}`, { last: { value: { x: 99, y: 99, z: 99, w: 99, isVector4: true } } })));
  const rim = new T.Mesh(new T.BoxGeometry(9, .42, 9), pieceMat('#3b6fe0', '#0a1440')); rim.position.y = -.215; chess.add(rim);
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

/* ---------- Pointer ---------- */
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, ray = V(0, 0, 0); let drag = null, turn = 0, turnV = 0, down = null;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; } if (drag !== null) { turnV = (e.clientX - drag) * .006; turn += turnV; drag = e.clientX; dirty = true; } }, { passive: true });
addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (e.pointerType === 'mouse' && !e.button && !e.target.closest('a,button,input,label,h1,h2,h3,p')) { drag = e.clientX; root.classList.add('turning'); e.preventDefault(); } });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { drag = null; root.classList.remove('turning'); }));
addEventListener('click', e => { if (calm || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9 || e.target.closest('a,button,input,label,.bar')) return; ray.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / VH * 2, .5).unproject(camera).sub(camera.position).normalize(); const p = camera.position.clone().addScaledVector(ray, 13).divideScalar(W.scale.x); shootFire(U.time.value, p); });

/* ---------- Scroll to place ---------- */
const $ = s => document.querySelector(s), show = { phase: 0, face: 0 }, cur = { phase: 0, face: 0 }, works = [...document.querySelectorAll('.work')], scenes = [...document.querySelectorAll('[data-scene]')];
let keys = [], post = null, VW = 1, VH = 1, aspect = 1, dirty = true; const topOf = el => el.getBoundingClientRect().top + scrollY, NOPOST = (navigator.deviceMemory || 8) <= 2 || small && innerWidth * innerHeight * (devicePixelRatio || 1) > 5e6;
function measure() { VW = innerWidth; VH = canvas.clientHeight || innerHeight; aspect = VW / VH; renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false); camera.aspect = aspect; camera.fov = aspect < .8 ? 52 : 42; if (post) { post.setPixelRatio(dpr); post.setSize(VW, VH); }
  const h = innerHeight, end = root.scrollHeight - h; keys = [[0, 0]]; scenes.forEach((s, k) => { const a = topOf(s), z = a + s.offsetHeight; if (k) keys.push([Math.min(a - h * .12, end), k]); if (k < 7) keys.push([Math.max(a + h * .12, z - h * .8), k + .06]); });  dirty = true; }
function read() { const y = scrollY; let p = 7; for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const [a, pa] = keys[i - 1], [b, pb] = keys[i]; p = lerp(pa, pb, clamp((y - a) / Math.max(1, b - a))); break; } show.phase = p; }
addEventListener('face', e => { const n = works.length, c = Math.round(show.face); let d = ((e.detail - c) % n + n) % n; if (d > n / 2) d -= n; show.face = c + d; dirty = true; });

/* ---------- Worlds made of light: tens of thousands of sparks that fly from one shape into the next ---------- */
const weak = (navigator.deviceMemory || 8) <= 2, PCOUNT = weak ? 14000 : small ? 26000 : 64000, TAU = Math.PI * 2, R1 = () => rnd(), lightsBoost = { value: 1.75 }; let glare = null;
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
  () => { // towns, roads, coast and the Mahaweli, laid on the land
    const sh = newShape(), N = PCOUNT, g = () => (R1() + R1() + R1() - 1.5) / 1.5, lamp = LK.LOOK.lamp, put = (x, y, c, l, up = 0) => sh.add(x, LK.high(x, y) + .035 + up, -y, c, l);
    const tot = LK.TOWNS.reduce((q, t) => q + t.w, 0); LK.TOWNS.forEach(t => { const n = N * .34 * t.w / tot | 0, r = .06 + .075 * Math.sqrt(t.w); for (let i = 0; i < n; i++) { const x = t.p[0] + g() * r, y = t.p[1] + g() * r * 1.15; if (LK.inside(x, y)) put(x, y, mixC(PALE, GOLD, R1()), (.22 + R1() * .5) * lamp, R1() * .03); } });
    const line = (pts, n, c, l, w) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const e = L[L.length - 1]; for (let k = 0; k < n * e; k++) { const q = R1() * e, i = Math.max(1, L.findIndex(v => v >= q)), t = (q - L[i - 1]) / (L[i] - L[i - 1]), A = pts[i - 1], B = pts[i], b = Math.sin(t * Math.PI) * (LK.vn(q * 4, i * 7 + pts[0][0] * 9) - .5) * .28, x = lerp(A[0], B[0], t) + b * (B[1] - A[1]) / (L[i] - L[i - 1]) + g() * w, y = lerp(A[1], B[1], t) - b * (B[0] - A[0]) / (L[i] - L[i - 1]) + g() * w; if (LK.inside(x, y)) put(x, y, mixC(c[0], c[1], R1()), l * (.5 + R1() * .7)); } };
    LK.ROADS.forEach(p => line(p, N * .0042, [GOLD, FIRE], .5 * lamp, .008)); line(LK.RIVER, N * .013, [TEAL, ICE], .36, .014);
    LK.RINGS.forEach(r => { let e = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; for (e += Math.hypot(q[0] - p[0], q[1] - p[1]) * N * .0092; e > 1; e--) { const t = R1(); sh.add(lerp(p[0], q[0], t) + g() * .012, .02, -lerp(p[1], q[1], t) + g() * .012, mixC(ICE, TEAL, R1() * .7), .45); } }); });
    for (let i = 0; i < N * .16; i++) { const x = g() * 2.3, y = (R1() - .5) * 7.8; if (LK.inside(x, y) && R1() < (x < 0 && y < -.6 ? 1 : .42)) put(x, y, mixC(GOLD, PALE, R1()), .34 * lamp); }
    fillRest(sh, () => { const a = R1() * TAU, r = 2.6 + Math.pow(R1(), 1.6) * 5.5; if (R1() < .55) sh.add(Math.cos(a) * r * .8, R1() * .05 + Math.pow(R1(), 5) * 2, Math.sin(a) * r * 1.1, mixC(ICE, COBALT, R1()), .2 + R1() * .35); else sh.add((R1() - .5) * 24, Math.pow(R1(), 2) * 6 - 1, (R1() - .5) * 14 - 3, R1() < .5 ? GOLD : ICE, .16 * R1()); }); return sh; },
  () => { const sh = newShape(); fillRest(sh, () => { let r = 3.15 + R1() * 2.5; const a = R1() * TAU, gap = Math.abs(r - 4.55) < .13 || Math.abs(r - 3.72) < .05; if (gap) return; const band = .4 + .6 * Math.abs(Math.sin(r * 9.3) * Math.sin(r * 23.7)); sh.add(Math.cos(a) * r, (R1() - .5) * .03, Math.sin(a) * r, mixC(mixC(GOLD, ROSE, clamp((r - 3.1) / 1.6)), VIO, clamp((r - 4.5) / 1.1)), band); }); return sh; }, // rings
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
  () => { // a mind: points on a sphere joined by threads that carry sparks
    const sh = newShape(), N = 150, P = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = 2.75 + .3 * Math.sin(i * 1.7); P.push([Math.cos(a) * r * d, y * d, Math.sin(a) * r * d]); } const E = []; P.forEach((p, i) => { P.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).sort((x, y) => x[0] - y[0]).slice(1, 5).forEach(([, j]) => { if (j > i) E.push([p, P[j]]); }); if (i % 5 === 0) E.push([p, [p[0] * .3, p[1] * .3, p[2] * .3]]); });
    P.forEach((p, i) => { for (let k = 0; k < 90; k++) { const a = R1() * TAU, z = R1() * 2 - 1, w = Math.sqrt(1 - z * z), d = .07 * Math.cbrt(R1()); sh.add(p[0] + Math.cos(a) * w * d, p[1] + z * d, p[2] + Math.sin(a) * w * d, i % 3 ? TEAL : ROSE, 1.5); } }); const m = PCOUNT * .62 | 0; for (let k = 0; k < m; k++) { const [a, b] = E[R1() * E.length | 0], t = R1(), h = 1 + .1 * Math.sin(t * Math.PI), q = Math.pow(Math.abs(Math.sin(t * 9 + E.length)), 6); sh.add(lerp(a[0], b[0], t) * h, lerp(a[1], b[1], t) * h, lerp(a[2], b[2], t) * h, mixC(COBALT, TEAL, t), .32 + q * .9); }
    fillRest(sh, () => { const a = R1() * TAU, z = R1() * 2 - 1, w = Math.sqrt(1 - z * z), d = 3.4 + Math.pow(R1(), 2) * 4; sh.add(Math.cos(a) * w * d, z * d * .7, Math.sin(a) * w * d, R1() < .5 ? VIO : TEAL, .35 * R1()); }); return sh; },
  () => { const sh = newShape(); fillRest(sh, () => dust(15, 9, 8, [VIO, GOLD], .5)(sh)); return sh; },
  () => { const sh = newShape(); fillRest(sh, () => { const arm = R1() * 3 | 0, r = 3.1 + Math.pow(R1(), 1.5) * 5.4, a = arm * TAU / 3 + r * .75 + (R1() - .5) * (.5 + r * .06); sh.add(Math.cos(a) * r, (R1() - .5) * .2, Math.sin(a) * r, mixC(PALE, r > 5 ? VIO : FIRE, clamp((r - 3) / 3)), .55 * (1.15 - r / 9)); }); return sh; }, // dust falling into the black hole
  () => { const sh = newShape(); fillRest(sh, () => sh.add((R1() - .5) * 26, (R1() - .5) * 15, -R1() * 12, R1() < .5 ? GOLD : ICE, .3 * R1())); return sh; },
];
// words made of light
let wishText = '', wishStamp = 0;
function wordShape(lines) { const sh = newShape(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = 1100; c.width = W; const F = px => `800 ${px}px "Gemunu Libre","Noto Sans Sinhala",sans-serif`; const rows = lines.map((s, i) => { let px = i ? 172 : 250; x.font = F(px); const w = x.measureText(s).width; if (w > W * .96) px *= W * .96 / w; return [s, px]; }); c.height = Math.ceil(rows.reduce((a, r) => a + r[1] * 1.32, 40)); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = 20; rows.forEach(([s, px]) => { x.font = F(px); x.fillText(s, W / 2, y + px * .68); y += px * 1.32; });
  const d = x.getImageData(0, 0, W, c.height).data, hit = []; for (let j = 0; j < c.height; j += 2) for (let i = 0; i < W; i += 2) { const o = (j * W + i) * 4 + 3; if (d[o] > 128) { const e = !(d[o - 12] > 128 && d[o + 12] > 128 && d[o - 12 * W] > 128 && d[o + 12 * W] > 128); hit.push([i, j, e]); if (e) hit.push([i, j, e], [i, j, e]); } } const K = 10 / W, H = c.height * K; if (hit.length) for (let n = 0; n < PCOUNT * .84; n++) { const [i, j, e] = hit[R1() * hit.length | 0], u = i / W; sh.add((i + R1() * 2 - W / 2) * K, H - (j + R1() * 2) * K, (R1() - .5) * .08, mixC(mixC(GOLD, ROSE, smooth(.2, .75, u)), VIO, smooth(.7, 1, u)), e ? 1.15 : .42); } fillRest(sh, () => dust(14, 8, 6, [GOLD, VIO], .45)(sh)); sh.h = H; return sh; }
const shapes = MAKE.map(() => null), shapeOf = k => shapes[k] || (shapes[k] = MAKE[k]());
const lg = new T.BufferGeometry(), sd3 = new Float32Array(PCOUNT * 3); for (let i = 0; i < PCOUNT * 3; i++) sd3[i] = R1(); const attr = n => { const a = new T.Float32BufferAttribute(new Float32Array(PCOUNT * 3), 3); lg.setAttribute(n, a); return a; }; const pA = attr('position'), pB = attr('b'), cA = attr('ca'), cB = attr('cb'); lg.setAttribute('sd', new T.Float32BufferAttribute(sd3, 3));
const lightU = { k: { value: 0 }, offA: { value: V(0, 0, 0) }, offB: { value: V(0, 0, 0) }, sA: { value: 1 }, sB: { value: 1 }, yA: { value: 0 }, yB: { value: 0 }, mouse: { value: V(99, 99, 0) }, born: { value: 0 }, kind: { value: 0 }, boost: lightsBoost, gain: { value: 1 }, gA: { value: 1 }, gB: { value: 1 }, vh: { value: 900 }, tA: { value: new T.Vector2() }, tB: { value: new T.Vector2() } }; const GAIN = [.8, .62, 1, .8, .62, .62, .8, .8];
const lightsP = new T.Points(lg, mat(`attribute vec3 b,ca,cb,sd;uniform float k,sA,sB,yA,yB,time,px,born,kind,gA,gB,vh;uniform vec3 offA,offB,mouse;uniform vec2 tA,tB;varying vec3 c;varying float al;
  vec3 ry(vec3 p,float a){float s=sin(a),q=cos(a);return vec3(p.x*q+p.z*s,p.y,-p.x*s+p.z*q);}
  vec3 tl(vec3 p,vec2 t){float s=sin(t.x),c=cos(t.x);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);s=sin(t.y);c=cos(t.y);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
  vec3 swirl(vec3 p,float t){return vec3(sin(p.y*1.3+t)+sin(p.z*2.1-t*.7),cos(p.x*1.1+t*.8)+sin(p.z*1.4+t*.5),sin(p.x*1.7-t)+cos(p.y*1.9+t*.6));}
  void main(){vec3 A=tl(ry(position,yA),tA)*sA+offA,B=tl(ry(b,yB),tB)*sB+offB;float d=clamp(k*1.75-sd.x*.45-sd.y*.3,0.,1.);float e=d*d*d*(d*(d*6.-15.)+10.);float fl=sin(3.14159*e);
    vec3 p=mix(A,B,e);float an=fl*(2.2+sd.z*2.2);vec3 ctr=mix(offA,offB,e);vec3 q=p-ctr;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;p=ctr+q;p+=swirl(p*.55+sd*2.,time*.6)*fl*(1.1+sd.x*1.6);p.y+=fl*sd.y*2.2;
    p+=swirl(p*2.+sd*6.,time*.9)*.005*(1.+sd.x);float bn=1.-pow(clamp(born*1.5-sd.x*.5,0.,1.),.5);p.y+=bn*(sd.y-.5)*14.;p.xz+=(sd.yz-.5)*bn*16.;
    vec3 m=p-mouse;float md=length(m.xy);p.xy+=normalize(m.xy+1e-4)*exp(-md*md*1.7)*.75*(.5+sd.x);
    c=mix(ca,cb,e)*(1.+fl*.5);float tw=.62+.38*sin(time*(1.5+sd.y*5.)+sd.z*40.);vec4 mv=modelViewMatrix*vec4(p,1.);float s=(.021+.04*pow(sd.z,9.))*(1.+fl*.7);gl_PointSize=clamp(s*px*vh/-mv.z,1.1,30.);al=tw*(1.-bn*.6)*min(1.,s*px*vh/-mv.z/1.4)*mix(gA,gB,e)*(1.+fl*2.);gl_Position=projectionMatrix*mv;}`,
  `varying vec3 c;varying float al;uniform float boost,gain;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*3.2)-.04;if(g<0.)discard;gl_FragColor=vec4(c*g*al*boost*gain,1.);}`, lightU, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); lightsP.frustumCulled = false; W.add(lightsP);
let pair = -1, born = calm ? 1 : 0, lastM = V(0, 0, 0);
function loadPair(i) { pair = i; const a = shapeOf(i), b = shapeOf(Math.min(7, i + 1)); pA.array.set(a.p); cA.array.set(a.c); pB.array.set(b.p); cB.array.set(b.c); [pA, pB, cA, cB].forEach(x => { x.needsUpdate = true; }); }

const SPOT = [[0, 0, 0, 1, TILT, 0], [0, 0, 0, 1, .3, .42], [0, -1.05, 0, .8, 0, 0], [.4, -3.0, -5, .95, 0, 0], [0, 0, 0, 1, 0, .1], [0, -.05, -1.5, .92, 0, 0], [0, 0, -1, 1, .24, .2], [0, 0, 0, 1, 0, 0]]; // light shapes: x, y, z, size, tilt
function lightsTick(t, dt, e, narrow) { const ph = clamp(cur.phase, 0, 6.999), i = Math.floor(ph), f = ph - i; if (i !== pair) loadPair(i); lightU.k.value = smooth(.08, .94, f); const A = SPOT[i], B = SPOT[i + 1], yaw = k => k === 0 ? lanka.rotation.y : k === 1 ? t * .06 : k === 4 ? t * .16 + turn : k === 5 ? Math.sin(t * .4) * .1 : k === 6 ? -t * .12 : Math.sin(t * .22) * .22 + ptr.sx * .3 + turn;
  const ws = k => k === 5 ? (narrow ? .78 : Math.min(1.05, 1.55 * aspect)) : 1; lightU.offA.value.set(A[0], A[1] + (i === 5 && narrow ? 3 : 0), A[2]); lightU.offB.value.set(B[0], B[1] + (i === 4 && narrow ? 3 : 0), B[2]); lightU.sA.value = A[3] * ws(i); lightU.sB.value = B[3] * ws(i + 1); lightU.yA.value = yaw(i); lightU.yB.value = yaw(i + 1); lightU.tA.value.set(A[4], A[5]); lightU.tB.value.set(B[4], B[5]); const gn = narrow ? .6 : 1; lightU.gA.value = GAIN[i] * gn; lightU.gB.value = GAIN[i + 1] * gn; lightU.vh.value = VH * 1.25; born = Math.min(1, born + dt / 4); lightU.born.value = born;
  if (!calm) { ray.set(ptr.x, -ptr.y, .5).unproject(camera).sub(camera.position).normalize(); lastM.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z).divideScalar(W.scale.x); lightU.mouse.value.lerp(lastM, e); } fireTick(t); }

/* ---------- Fireworks over the names ---------- */
const BN2 = 7, BP = small ? 130 : 240, fd = [], fi = [], fr = []; for (let b = 0; b < BN2; b++) for (let i = 0; i < BP; i++) { const z = R1() * 2 - 1, a = R1() * TAU, q = Math.sqrt(1 - z * z); fd.push(Math.cos(a) * q, z, Math.sin(a) * q); fi.push(b); fr.push(R1()); }
const fwG = new T.BufferGeometry(); fwG.setAttribute('position', new T.Float32BufferAttribute(fd, 3)); fwG.setAttribute('id', new T.Float32BufferAttribute(fi, 1)); fwG.setAttribute('r', new T.Float32BufferAttribute(fr, 1)); const fwAt = Array.from({ length: BN2 }, () => ({ x: 0, y: 0, z: 0, w: -99, toArray(a, o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; } })), fwC = Array.from({ length: BN2 }, () => V(1, 1, 1));
const fw = new T.Points(fwG, mat(`attribute float id,r;uniform vec4 at[${BN2}];uniform vec3 col[${BN2}];uniform float time,px;varying vec3 c;void main(){vec4 q=at[0];vec3 k=col[0];for(int i=1;i<${BN2};i++){if(abs(id-float(i))<.5){q=at[i];k=col[i];}}float a=time-q.w;float up=clamp(a/.9,0.,1.);float b=max(0.,a-.9);vec3 p=q.xyz;p.y=mix(q.y-7.,q.y,1.-pow(1.-up,2.))-(1.-step(.9,a))*r*.5;
  p+=position*(1.-exp(-b*2.3))*(2.1+r*.7);p.y-=b*b*.42;float l=a<.9?.55*step(r,.12):exp(-b*1.35)*(.55+.45*sin(b*30.+r*60.));c=mix(k,vec3(1.,.95,.8),exp(-b*4.))*l*1.7*step(0.,a)*step(a,5.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*62./-m.z,1.5,16.);gl_Position=projectionMatrix*m;}`,
  `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-d*d*3.),1.);}`, { at: { value: fwAt }, col: { value: fwC } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); fw.frustumCulled = false; W.add(fw); let fwN = 0, fwNext = 0;
function shootFire(t, p) { const i = fwN++ % BN2, q = fwAt[i]; q.x = (R1() - .5) * Math.min(18, 11 * aspect); q.y = 1.2 + R1() * 3.4; q.z = -6 - R1() * 5; q.w = t; if (p) { q.x = p.x; q.y = p.y; q.z = p.z; q.w = t - .85; } fwC[i].set(...[GOLD, ROSE, TEAL, VIO, ICE, FIRE][R1() * 6 | 0]); }
function fireTick(t) { const on = Math.abs(cur.phase - 5) < .3; fw.visible = on || t - fwAt[(fwN + BN2 - 1) % BN2].w < 5; if (on && !calm && t > fwNext) { shootFire(t); fwNext = t + .5 + R1() * 1.3; } }

/* ---------- Loop ---------- */
let lite = false, skip = false, last = 0, dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6), slow = 0, frames = 0, intro = calm ? 1 : 0, warp = 0, prev = 0; U.px.value = dpr;
function draw(ms) {
  requestAnimationFrame(draw); if (lite && (skip = !skip) && drag === null) return; const dt = Math.min(.06, (ms - last) / 1000 || .016), raw = ms - last; last = ms; if (document.hidden) return; read();
  if (++frames > 40 && raw < 400) { slow = slow * .95 + raw * .05; if (slow > 30 && dpr > .6) { dpr = Math.max(.6, dpr * .8); U.px.value = dpr; if (dpr < .8 && post) { post = null; lightsBoost.value = 2.2; } measure(); frames = 0; slow = 0; } else if (slow > 45 && !lite) lite = true; }
  const e = calm ? 1 : 1 - Math.exp(-dt * 4.6); let moved = 0; for (const k in cur) { const d = show[k] - cur[k]; moved += Math.abs(d); cur[k] += d * e; } if (calm && moved < .0005 && !dirty) return; dirty = false; dtNow = calm ? 0 : dt;
  if (!calm) U.time.value += dt; else U.time.value = 12; const t = U.time.value; intro = Math.min(1, intro + dt / 3.4); const inn = 1 - Math.pow(1 - intro, 3), v = Math.abs(cur.phase - prev) / Math.max(.001, dt); prev = cur.phase; warp += (clamp(v * .9 + (1 - inn) * 1.3, 0, 1.4) - warp) * (1 - Math.exp(-dt * 5)); U.warp.value = calm ? 0 : warp; U.travel.value += dt * (1.6 + warp * 120);
  const ph = clamp(cur.phase, 0, 7), i = Math.min(6, Math.floor(ph)), f = smooth(0, 1, ph - i), A = SPOTS[i], B = SPOTS[i + 1]; for (const k of ['a', 'b', 'c', 'hor']) now[k].copy(A[k]).lerp(B[k], f); U.neb.value = lerp(A.neb, B.neb, f);
  ptr.sx += (ptr.x - ptr.sx) * e * .5; ptr.sy += (ptr.y - ptr.sy) * e * .5; if (calm) ptr.sx = ptr.sy = 0; if (drag === null) { turnV *= Math.pow(.05, dt); turn += turnV; turn *= Math.pow(.3, dt); }
  const narrow = aspect < .8, S = narrow ? clamp(5.4 * aspect / 3.75, .4, 1) : clamp(aspect / 1.6, .72, 1); W.scale.setScalar(S); camera.position.set(ptr.sx * .55, -ptr.sy * .35, 12 + (1 - inn) * 26); camera.lookAt(0, 0, 0); camera.fov = (narrow ? 52 : 42) + (calm ? 0 : warp * 13); sky.position.copy(camera.position); sky.rotation.set(ph * .09, ph * .42, 0);
  const mid = k => k === 5 || k === 7 ? 0 : 1, o = lerp(mid(i), mid(i + 1), f); if (narrow) camera.setViewOffset(VW, VH, 0, VH * .235 * o, VW, VH); else camera.setViewOffset(VW, VH, -VW * .215 * o, 0, VW, VH);
  worlds.forEach((g, k) => { const d = cur.phase - k - (k < 7 ? .03 : 0); g.visible = Math.abs(d) < .93; if (!g.visible) return; const q = Math.max(0, Math.abs(d) - .03); if (d < 0) { const z = Math.pow(q, 2.1); g.position.set(-z * 22, z * 14, -z * 300); g.scale.setScalar(1); } else { const z = Math.pow(q, 1.7); g.position.set(z * 34, -z * 16, z * 34); g.scale.setScalar(1 + z); } g.rotation.y = -d * .8; if (narrow && k === 7) g.position.y -= 2.1; });
  ticks.forEach(([k, fn]) => worlds[k].visible && fn()); moon.position.set(narrow ? 1.75 : 3.7, (narrow ? 2.5 : 3.05) + Math.sin(t * .3) * .05, -2.2); lanka.rotation.set(TILT, (calm ? .06 : Math.sin(t * .16) * .1) + ptr.sx * .14 + turn, 0);
  if (worlds[1].visible) { const near = narrow ? 3.4 : 4.2; screens.forEach((m, k) => { let a = (k - cur.face) * Math.PI / 2 + turn * .7; const c = Math.cos(a), s = Math.sin(a), fr = Math.max(0, c); m.position.set(s * 5.2, Math.sin(t * .9 + k) * .08 - .2 + (1 - fr) * .5, c * near - .6); m.rotation.y = a * .75; m.scale.setScalar(.5 + .5 * fr * fr); m.material.uniforms.a.value = .25 + .75 * smooth(-.4, .8, c); m.renderOrder = c > 0 ? 6 : 1; }); }
  coreG.material.uniforms.a.value = narrow ? .4 : .8; core.rotation.y = t * .2; core.scale.setScalar(1.05 + Math.sin(t * 1.8) * .04); if (hole.visible = worlds[6].visible) { hole.getWorldPosition(hole.material.uniforms.ctr.value); const s = hole.getWorldScale(tmpS).x; hole.material.uniforms.sc.value = s * .92; hole.lookAt(camera.position); }
  const cd = Math.abs(cur.phase - 3), cv = 1 - smooth(.12, .8, cd); chess.visible = cv > .01; if (chess.visible) { chess.position.set((cur.phase - 3) * 6, -1.1 + Math.sin(t * .7) * .08 - (1 - cv) * 6, 1.4); chess.scale.setScalar(narrow ? .74 : .66); chess.rotation.set(narrow ? .62 : .42, -.62 + turn + ptr.sx * .35 + Math.sin(t * .15) * .12 + (1 - cv) * -2, 0); if (!calm && cv > .7) play(t); }
  if (t > mateAt) { mateAt = 1e9; for (let k = 0; k < 3; k++) shootFire(t, V((k - 1) * 3, 2 + k % 2, -2)); }
  if (!calm) { const k = (t - cm.t0) / 2.6; if (k > 1) { cm.t0 = t + 4 + Math.random() * 6; cm.x = (Math.random() - .5) * 20; cm.y = 5 + Math.random() * 6; cm.d = Math.random() < .5 ? 1 : -1; } comet.visible = k > 0 && k < 1; if (comet.visible) { comet.position.set(cm.x + cm.d * (k * 22 - 11), cm.y - k * 7, -16); comet.rotation.z = cm.d > 0 ? -.31 : Math.PI + .31; comet.material.uniforms.a.value = Math.sin(k * Math.PI) * .9; } }
  lightsTick(t, dt, e, narrow); if (post) { glare.strength = (small ? .36 : .44) * (1 - .55 * Math.max(cv, 1 - smooth(.1, .7, Math.abs(cur.phase - 1)))); post.render(); } else renderer.render(scene, camera);
}
addEventListener('wish', e => { shapes[5] = wordShape(e.detail); pair = -1; if (Math.abs(cur.phase - 5) < .4 && !calm) for (let i = 0; i < 4; i++) setTimeout(() => shootFire(U.time.value), i * 180); dirty = true; });
addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure); addEventListener('load', measure); addEventListener('site:layout', measure);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
renderer.outputColorSpace = T.LinearSRGBColorSpace;
if (!NOPOST) { try { post = new T.EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: small ? 0 : 4 })); post.addPass(new T.RenderPass(scene, camera)); glare = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), .6, .7, .7); post.addPass(glare);
  post.addPass(new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, time: U.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float time;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=vec3(texture2D(tDiffuse,u+d*r*.012).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*r*.012).b);vec3 q=max(vec3(0.),c-.74);c=min(c,vec3(.74))+.26*(1.-exp(-q/.26));c*=1.-r*.38;float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(g-.5)*.022,1.);}` })); } catch (e) { post = null; } }
measure(); read(); Object.assign(cur, show); root.classList.add('gl'); requestAnimationFrame(draw);
})();
