// Sun, sky dome, fog and time of day.
const { Color3, Vector3 } = BABYLON;
const V = 'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 d;void main(){d=position;vec4 p=worldViewProjection*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}';
const F = `precision highp float;varying vec3 d;uniform vec3 sun,zen,hor,sunc;uniform float t,night;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);vec3 c=mix(hor,zen,pow(clamp(y*1.35,0.,1.),.55));
c+=sunc*(pow(s,6.)*.16+pow(s,60.)*.35)*(1.-night);
if(v.y>.015){vec2 q=v.xz/(v.y+.16)*1.25+t*.004;float m=fb(q*1.15),k=smoothstep(.50,.80,m),k2=smoothstep(.50,.80,fb(q*1.15+sun.xz*.09));vec3 cl=mix(hor*1.12+sunc*.22*(1.-night*.9),mix(zen,hor,.45)*.86,clamp(k2*.9,0.,1.));c=mix(c,cl,k*.78*smoothstep(.015,.16,v.y));}
c+=sunc*smoothstep(.99945,.9997,s)*3.*(1.-night);
if(night>.02&&v.y>0.){vec2 g=vec2(atan(v.x,v.z)*60.,v.y*95.);float r=h(floor(g));vec2 f=fract(g)-.5;c+=vec3(.9,.92,1.)*step(.985,r)*smoothstep(.22,.0,length(f))*night*(.5+.5*sin(t*2.+r*900.));vec3 mo=normalize(vec3(-sun.x*.6,.62,-sun.z+.3));c+=vec3(.95,.93,.82)*smoothstep(.99925,.9994,dot(v,mo))*night+vec3(.16,.19,.28)*pow(max(dot(v,mo),0.),40.)*night;}
gl_FragColor=vec4(c,1.);}`;
// hour, zenith, horizon, sunlight, strength, ambient, ground bounce
const K = [
  [0, '#070b18', '#111a2c', '#9db4e6', .62, '#4c5c82', '#2b2f3c'], [4.8, '#0c1428', '#27304a', '#9db4e6', .55, '#505e82', '#2f3140'], [5.9, '#3a5480', '#e0905c', '#ff9a56', .55, '#6f7390', '#3f3228'],
  [6.8, '#4f83b8', '#f0c692', '#ffc485', 1.5, '#a3abb8', '#77634e'], [8.5, '#3f80c4', '#d3dccf', '#ffe3b8', 2.05, '#b6c2cc', '#8a7760'], [12, '#2f74c0', '#c3d8de', '#fff1d8', 2.3, '#c0cdd5', '#94836c'],
  [15.5, '#3a7abf', '#dcd9bd', '#ffe2ae', 2.1, '#bac4c8', '#8f7a62'], [17.4, '#4c79ab', '#f2bd7c', '#ffb468', 1.6, '#aca8ae', '#7a624e'], [18.3, '#3c4c78', '#e67f4e', '#ff7f45', .6, '#706a86', '#40312a'], [19.2, '#111a33', '#3a3a58', '#9db4e6', .55, '#526084', '#30313f'], [24, '#070b18', '#111a2c', '#9db4e6', .62, '#4c5c82', '#2b2f3c']];
const hex = h => Color3.FromHexString(h);
const KEYS = K.map(k => [k[0], hex(k[1]), hex(k[2]), hex(k[3]), k[4], hex(k[5]), hex(k[6])]);
export class Sky {
  constructor(scene, quality) {
    this.scene = scene; this.hour = 8.2; this.wet = 0; this.speed = 24 / (26 * 60);                 // one day lasts 26 minutes
    const m = this.mat = new BABYLON.ShaderMaterial('sky', scene, { vertexSource: V, fragmentSource: F }, { attributes: ['position'], uniforms: ['worldViewProjection', 'sun', 'zen', 'hor', 'sunc', 't', 'night'] });
    m.backFaceCulling = false; m.disableDepthWrite = true; const dome = this.dome = BABYLON.MeshBuilder.CreateSphere('sky', { diameter: 900, segments: 24 }, scene); dome.material = m; dome.infiniteDistance = true; dome.isPickable = false; dome.applyFog = false; dome.alwaysSelectAsActiveMesh = true;
    this.amb = new BABYLON.HemisphericLight('amb', new Vector3(0, 1, 0), scene); this.amb.specular = Color3.Black();
    this.sun = new BABYLON.DirectionalLight('sun', new Vector3(0, -1, 0), scene); this.sun.autoUpdateExtends = false; this.sun.autoCalcShadowZBounds = false;
    const R = 34; Object.assign(this.sun, { orthoLeft: -R, orthoRight: R, orthoTop: R, orthoBottom: -R, shadowMinZ: 1, shadowMaxZ: 160 }); this.R = R;
    const s = this.shadow = new BABYLON.ShadowGenerator(quality.shadow, this.sun); s.usePercentageCloserFiltering = true; s.filteringQuality = quality.high ? 0 : 1; s.bias = .0016; s.normalBias = .02; s.darkness = .12; s.transparencyShadow = false; s.getShadowMap().refreshRate = quality.high ? 1 : 2;
    this.size = quality.shadow; scene.fogMode = BABYLON.Scene.FOGMODE_EXP2; scene.fogDensity = .0052; this.zen = new Color3(); this.hor = new Color3(); this.sunc = new Color3(); this.dir = new Vector3(0, 1, 0); this.time = 0;
  }
  update(dt, focus, frozen) {
    this.time += dt; if (!frozen) this.hour = (this.hour + dt * this.speed) % 24; const h = this.hour; let i = 0; while (KEYS[i + 1][0] < h) i++; const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    Color3.LerpToRef(a[1], b[1], t, this.zen); Color3.LerpToRef(a[2], b[2], t, this.hor); Color3.LerpToRef(a[3], b[3], t, this.sunc); this.sun.intensity = a[4] + (b[4] - a[4]) * t; this.sun.diffuse.copyFrom(this.sunc); this.sun.specular.copyFrom(this.sunc); Color3.LerpToRef(a[5], b[5], t, this.amb.diffuse); Color3.LerpToRef(a[6], b[6], t, this.amb.groundColor);
    const k = this.gloom = (this.gloom || 0) + ((this.wet || 0) - (this.gloom || 0)) * Math.min(1, dt * .4); if (k > .01) { const g = (c, a) => { const m = (c.r + c.g + c.b) / 3 * a; c.r += (m * .94 - c.r) * k * .85; c.g += (m - c.g) * k * .85; c.b += (m * 1.06 - c.b) * k * .85; }; g(this.zen, .95); g(this.hor, .8); g(this.sunc, .9); this.sun.intensity *= 1 - .72 * k; } this.scene.fogDensity = .0052 + .005 * k;
    const w = (h - 6) / 12 * Math.PI, up = Math.sin(w); this.dir.set(Math.cos(w), up * .92, .42).normalize(); this.night = Math.max(0, Math.min(1, (-up + .02) * 5));
    const l = this.dir.clone(); if (up < .06) { if (up < -.02) l.set(-this.dir.x * .6, .62, -this.dir.z + .3); else l.y = .06; l.normalize(); } l.y = Math.max(l.y, .16); l.normalize();
    this.sun.intensity *= up > -.02 && up < .03 ? .4 : 1; this.sun.direction.set(-l.x, -l.y, -l.z);
    // move the shadow window in whole texels so shadows do not crawl
    const tx = 2 * this.R / this.size, z = l, r = Vector3.Cross(new Vector3(0, 1, 0), z).normalize(), u = Vector3.Cross(z, r), x = Math.round(Vector3.Dot(focus, r) / tx) * tx, y = Math.round(Vector3.Dot(focus, u) / tx) * tx, d = Vector3.Dot(focus, z) + 80; this.sun.position.set(r.x * x + u.x * y + z.x * d, r.y * x + u.y * y + z.y * d, r.z * x + u.z * y + z.z * d);
    const m = this.mat; m.setVector3('sun', this.dir); m.setColor3('zen', this.zen); m.setColor3('hor', this.hor); m.setColor3('sunc', this.sunc); m.setFloat('t', this.time); m.setFloat('night', this.night); this.scene.fogColor.copyFrom(this.hor); this.scene.clearColor.set(this.hor.r, this.hor.g, this.hor.b, 1);
  }
  get period() { const h = this.hour; return h < 4.5 || h >= 19.5 ? ['රාත්‍රිය', 'Night'] : h < 6 ? ['අලුයම', 'Before dawn'] : h < 11 ? ['උදෑසන', 'Morning'] : h < 14 ? ['මද්දහන', 'Midday'] : h < 17.5 ? ['සවස', 'Afternoon'] : ['හැන්දෑව', 'Dusk']; }
}
