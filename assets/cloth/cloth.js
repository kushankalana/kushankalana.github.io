/* One living piece of batik behind the page. The cloth waves, ripples where it is touched, and when you reach
   a new part of the page a new dye soaks through it and brings a new pattern. No library is used.
   Created by Kushan Kalana. */
(() => {
const HERE = new URL('.', document.currentScript.src).href, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ground, first dye, second dye, and the pattern drawn in wax */
const LOOKS = {
  home: ['#14246b', '#d8344e', '#f2ae1c', 'peacock'], bills: ['#0c5a45', '#f0a91b', '#7fc24a', 'leaf'], job: ['#8a2f12', '#f3ad22', '#f7d9a0', 'elephant'], biz: ['#0f3f7a', '#ff8a3c', '#ffd34d', 'star'],
  photo: ['#046877', '#ff7350', '#ffd04a', 'fish'], study: ['#3f2a86', '#ff9d2e', '#f05c8a', 'lotus'], daily: ['#a01c3a', '#ffbe2e', '#ff7a3a', 'sun'], write: ['#125a9c', '#ffce45', '#58cfe0', 'hansa'],
  ai: ['#241a5e', '#e63e7f', '#31c4b2', 'star'], help: ['#0a5f63', '#f5b52b', '#e85d3a', 'lotus'], fun: ['#a3246f', '#ffb42c', '#37c0c8', 'butterfly'],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform float T,S,Z,Q,D,I;uniform sampler2D A,B,N;uniform vec3 a0,a1,a2,b0,b1,b2;uniform vec2 O;uniform vec4 P[6];uniform vec4 C;
vec4 nz(vec2 p){return texture2D(N,p);}
/* height of the cloth: long soft folds, and wind running over them */
float H(vec2 p){float w=sin(p.y*.62+p.x*.21+T*.11)*1.25+sin(p.x*.47-p.y*.36-T*.07+1.7)*1.1;
 float h=sin(p.x*3.1+p.y*.7+w*1.2+T*.4)*.3+sin(p.x*1.2-p.y*1.25+w-T*.28)*.4+sin(p.y*2.3+p.x*.7+w*1.6+T*.5)*.15+sin(p.x*6.2+p.y*1.5+w*2.4-T*.55)*.06;
 for(int i=0;i<6;i++){float t=P[i].z;if(t<3.2){vec2 q=p-P[i].xy;float d=length(q);h+=sin((d-t*1.35)*9.)*exp(-abs(d-t*1.35)*3.2)*exp(-t*1.5)*.34*P[i].w;}}return h;}
vec3 dye(sampler2D m,vec2 u,vec3 g,vec3 c1,vec3 c2,vec3 n,out float wax){vec3 t=texture2D(m,u).rgb;float s=max(t.r,max(t.g,t.b));
 vec3 k=g*(.80+.42*n.g);vec3 e1=c1*(.86+.26*n.b),e2=c2*(.86+.26*n.g);
 wax=t.b;vec3 w=vec3(1.,.975,.915);
 k=mix(k,e1,smoothstep(.25,.75,t.r));k=mix(k,e2,smoothstep(.25,.75,t.g));
 /* the wax breaks and the dye runs into it: the fine lines that every batik has */
 float cr=n.r*smoothstep(.2,.7,s+.42);
 k=mix(k,w,smoothstep(.3,.7,t.b));k=mix(k,g*.62,cr*(.34+.34*t.b));return k;}
void main(){vec2 f=gl_FragCoord.xy;f.y=R.y-f.y;vec2 p=f/Z;vec2 pw=p+vec2(0.,S*.55);
 float e=.02,h=H(pw);vec2 g=vec2(H(pw+vec2(e,0.))-h,H(pw+vec2(0.,e))-h)/e;g*=I;
 vec2 u=(pw+g*.045)*.62;vec2 cu=u*1.7;vec3 n=nz(cu).rgb;n.g=nz(u*1.05).g*.55+nz(u*2.3+.4).g*.45;n.b=nz(u*1.5+.3).g;
 float wa,wb,md=0.;vec3 ca=dye(A,u,a0,a1,a2,n,wa),col=ca;
 if(D<1.){vec2 q=p-O;float d=length(q)+(nz(u*.7).g-.5)*.8+(nz(u*2.3).g-.5)*.3;float r=D*D*(3.-2.*D)*(length(R/Z)+1.3)-.55;
  if(d<r+.3){vec3 cb=dye(B,u,b0,b1,b2,n,wb);float m=smoothstep(r,r-.10,d-wa*.05);md=m;float rim=smoothstep(r-.36,r-.04,d)*m;cb=mix(cb,b0*.42,rim*.62);col=mix(ca,cb,m);col=mix(col,b0*.75,smoothstep(r+.3,r,d)*(1.-m)*.5);}}
 /* calm ground behind words */
 vec2 cq=(f-C.xy)/max(C.zw,1.);float cl=C.z>1.?1.-smoothstep(.62,1.12,length(cq)):0.;vec3 gd=mix(a0,b0,md);float lt=smoothstep(.55,.8,dot(gd,vec3(.33)));col=mix(col,gd*(.62+.2*n.g),cl*.88*(1.-lt));
 /* light on the folds, and the shine of silk */
 vec3 N3=normalize(vec3(-g*.62,1.));vec3 l=normalize(vec3(-.45,-.62,.72));float df=dot(N3,l);float sp=pow(max(dot(N3,normalize(l+vec3(0.,0.,1.))),0.),34.);
 float v=.42+.8*df;col*=v;col+=vec3(1.,.93,.8)*sp*.2;
 float wv=sin(f.x*Q)*sin(f.y*Q);col*=1.+wv*.035;
 float vg=length((f/R-.5)*vec2(.9,.8));col*=1.-vg*vg*.42;gl_FragColor=vec4(col,1.);}`;

let gl, U, W, H, Z, dpr, cv, tex = {}, noise, cur = 'home', nxt = null, D = 1, t0 = 0, last = 0, still = false, org = [0, 0], big = innerWidth > 900, slow = 0, box = null, looks = LOOKS, quiet = false;
const drops = Array.from({ length: 6 }, () => [0, 0, 99, 0]); let di = 0;
function shader(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
/* cracks in the wax (red) and a soft cloud (green), made once, without an edge */
function grain() { const n = 512, d = new Uint8Array(n * n * 4), G = 9, r = (x, y, s) => { const v = Math.sin((x + 17) * 127.1 + (y + 5) * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, m = (a, b) => ((a % b) + b) % b, sm = t => t * t * (3 - 2 * t);
  const val = (x, y, k, s) => { const X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y), q = (i, j) => r(m(X + i, k), m(Y + j, k), s); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }, cloud = (u, v, s) => { let o = 0, a = .5; for (let k = 4; k <= 64; k *= 2) { o += a * val(u * k, v * k, k, s + k); a *= .52; } return o; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, c = cloud(u, v, 1), c2 = cloud(u, v, 9), px = (u + (c - .5) * .09) * G, py = (v + (c2 - .5) * .09) * G, X = Math.floor(px), Y = Math.floor(py); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = Math.hypot(X + i + r(m(X + i, G), m(Y + j, G), 2) - px, Y + j + r(m(X + i, G), m(Y + j, G), 3) - py); if (e < a) { b = a; a = e; } else if (e < b) b = e; } const i = (y * n + x) * 4, w = .016 + .03 * c2; d[i] = 255 * Math.max(0, 1 - (b - a) / w) * Math.min(1, Math.max(0, (c - .34) * 5)); d[i + 1] = Math.min(255, Math.max(0, (c - .5) * 1.7 + .5) * 255); d[i + 2] = c2 * 255; d[i + 3] = 255; } return d; }
function load(name) { if (tex[name]) return tex[name]; const o = tex[name] = { t: gl.createTexture(), ok: false }; o.p = new Promise(done => { const i = new Image(); i.onload = () => { const s = big ? 1024 : 512, c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(i, 0, 0, s, s); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); o.ok = true; done(true); }; i.onerror = () => done(false); i.src = `${HERE}m-${name}.svg`; }); return o; }
function fit() { W = innerWidth; H = innerHeight; const lim = big ? 1500 : 760, small = slow && !still; dpr = Math.min(devicePixelRatio || 1, big ? 1.25 : 1.4, lim / Math.max(1, Math.min(W, big ? 9999 : W))) * (small ? .62 : 1); if (big) dpr = Math.min(dpr, lim / W); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); Z = Math.max(300, Math.min(560, W * .4)) * dpr; paint(performance.now()); }
const set3 = (n, h) => gl.uniform3fv(U[n], rgb(h));
let S = 0, frames = 0, spent = 0;
function paint(now) { if (!gl || !tex[looks[cur][3]] || !tex[looks[cur][3]].ok) return; const t = now / 1000, a = looks[cur], b = looks[nxt || cur];
  gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, calm ? 4 : t % 5000); gl.uniform1f(U.S, S * dpr / Z); gl.uniform1f(U.Z, Z); gl.uniform1f(U.Q, 1.9 / Math.max(1, dpr)); gl.uniform1f(U.D, D); gl.uniform1f(U.I, 1); gl.uniform2f(U.O, org[0] * dpr / Z, org[1] * dpr / Z);
  ['a0', 'a1', 'a2'].forEach((n, i) => set3(n, a[i])); ['b0', 'b1', 'b2'].forEach((n, i) => set3(n, b[i])); const q = []; drops.forEach(d => q.push(d[0] * dpr / Z, (d[1] + d[4] * .55) * dpr / Z, d[2] > 9 ? 99 : t - d[5], d[3])); gl.uniform4fv(U.P, q);
  const r = box && box.getBoundingClientRect(); if (r && r.bottom > -80 && r.top < H + 80) gl.uniform4f(U.C, (r.left + r.width / 2) * dpr, (r.top + r.height / 2) * dpr, Math.min(r.width * .66, W * .62) * dpr, Math.max(r.height * .82, 120) * dpr); else gl.uniform4f(U.C, 0, 0, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[a[3]].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (tex[b[3]].ok ? tex[b[3]] : tex[a[3]]).t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, noise); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function loop(now) { if (still) return; requestAnimationFrame(loop); if (document.hidden) return; if (now - last < (quiet ? 48 : big ? 12 : 30)) return; const raw = now - last, dt = Math.min(60, raw); last = now; S = scrollY;
  if (nxt) { D = Math.min(1, D + dt / 1700); if (D >= 1) { cur = nxt; nxt = null; if (wait) { const w = wait; wait = null; go(w[0], w[1], w[2]); } } }
  paint(now);
  /* a slow phone gets a smaller picture, and a very slow one gets a still cloth */
  if (slow < 2 && raw < 1500) { frames++; spent += raw; if (frames >= 5 && spent / frames > 140 || frames >= 45 && !nxt) { const m = spent / frames; if (m > 140 || slow && m > (quiet ? 95 : 62)) { slow = 2; if (nxt) { cur = nxt; nxt = null; D = 1; } rest(); fit(); } else if (m > (quiet ? 80 : 46)) { slow = 1; fit(); } frames = 0; spent = 0; } } }
function rest() { still = true; KK_CLOTH.still = true; document.documentElement.classList.add('stillcloth'); }
let wait = null;
function go(look, x, y) { if (!gl || !looks[look]) return; if (nxt) { if (look === nxt) wait = null; else wait = [look, x, y]; return; } if (look === cur) return; const o = load(looks[look][3]); o.p.then(ok => { if (!ok || nxt || look === cur) return; if (calm || still) { cur = look; S = 0; paint(performance.now()); return; } org = [x == null ? W * (.2 + Math.random() * .6) : x, y == null ? H * .6 : y]; D = 0; nxt = look; }); }
function ripple(x, y, k = 1) { if (!gl || still || calm) return; const d = drops[di++ % 6]; d[0] = x; d[1] = y; d[2] = 0; d[3] = k; d[4] = scrollY; d[5] = performance.now() / 1000; }
function start(el, o = {}) { cv = el; if (o.looks) looks = { ...LOOKS, ...o.looks }; cur = o.look || 'home'; box = o.calm || null; quiet = !!o.quiet; big = innerWidth > 900;
  try { const op = { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }; gl = cv.getContext('webgl', op); if (!gl) { /* no graphics chip: one still picture of the cloth */ gl = cv.getContext('webgl', { ...op, failIfMajorPerformanceCaveat: false }); let f = 0; try { f = sessionStorage.getItem('kk-cloth'); } catch (e) {} if (!f) rest(); } else { const x = gl.getExtension('WEBGL_debug_renderer_info'); let f = 0; try { f = sessionStorage.getItem('kk-cloth'); } catch (e) {} if (!f && x && /swiftshader|llvmpipe|softpipe|basic render/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL))) rest(); } if (!gl) throw 0; const pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(pr);
    U = Object.fromEntries(['R', 'T', 'S', 'Z', 'Q', 'D', 'I', 'A', 'B', 'N', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2', 'O', 'P', 'C'].map(n => [n, gl.getUniformLocation(pr, n)])); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.N, 2);
    noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } catch (e) { gl = null; return false; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; still = true; document.documentElement.classList.remove('gl'); });
  load(looks[cur][3]).p.then(ok => { if (!ok || !gl) return; if (!calm && !still && o.intro) { /* white cloth first, then the first dye */ looks = { ...looks, raw: ['#cdc4b0', '#c2b698', '#b9ab8a', looks[cur][3]] }; const l = cur; cur = 'raw'; fit(); org = [W / 2, H * .42]; D = 0; nxt = l; } else fit(); document.documentElement.classList.add('gl'); if (o.ready) o.ready(); if (!calm && !still) requestAnimationFrame(n => { last = n; loop(n); }); });
  let rz; addEventListener('resize', () => { const nw = innerWidth; if (nw === W && !big && Math.abs(innerHeight - H) < 160) return; clearTimeout(rz); rz = setTimeout(() => gl && fit(), 120); }); if (calm) addEventListener('scroll', () => { S = scrollY; requestAnimationFrame(paint); }, { passive: true });
  let lx = 0, ly = 0, lt = 0; addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const n = performance.now(); if (n - lt > 150 && Math.hypot(e.clientX - lx, e.clientY - ly) > 60) { ripple(e.clientX, e.clientY, .42); lx = e.clientX; ly = e.clientY; lt = n; } }, { passive: true }); addEventListener('pointerdown', e => ripple(e.clientX, e.clientY, 1.25), { passive: true }); return true; }
window.KK_CLOTH = { start, go, ripple, LOOKS, still: false };
})();
