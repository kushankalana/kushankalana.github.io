// Shared materials, the wind effect and the water shader.
const { Color3, StandardMaterial, Texture } = BABYLON, W = 'assets/world/';
export const wind = { t: 0 };
class WindPlugin extends BABYLON.MaterialPluginBase {
  constructor(m, k) { super(m, 'Wind', 200, { WIND: false }); this.k = k; this._enable(true); }
  prepareDefines(d) { d.WIND = true; } getClassName() { return 'WindPlugin'; }
  getUniforms() { return { ubo: [{ name: 'windT', size: 1, type: 'float' }, { name: 'windK', size: 1, type: 'float' }], vertex: 'uniform float windT;uniform float windK;' }; }
  bindForSubMesh(u) { u.updateFloat('windT', wind.t); u.updateFloat('windK', this.k); }
  getCustomCode(s) { return s !== 'vertex' ? null : { CUSTOM_VERTEX_UPDATE_WORLDPOS: 'float wA=min(positionUpdated.y,9.)*windK;float wP=worldPos.x*.35+worldPos.z*.28;worldPos.x+=wA*(sin(windT*1.3+wP)+.45*sin(windT*3.7+wP*3.1+positionUpdated.x*2.));worldPos.z+=wA*.6*(cos(windT*1.1+wP*1.3)+.4*sin(windT*4.1+wP*2.7));' }; }
}
export function materials(scene, q) {
  const M = {}, tx = (n, s = 1) => { const t = new Texture(W + n, scene); t.anisotropicFilteringLevel = q.high ? 8 : 4; t.uScale = t.vScale = s; return t; };
  const solid = (n, tex, bump, spec = .04, lvl = 1, em = 0) => { const m = M[n] = new StandardMaterial(n, scene); m.diffuseTexture = tx(tex + '.jpg'); if (bump && q.bump) { m.bumpTexture = tx(tex + '_n.jpg'); m.bumpTexture.level = lvl; m.invertNormalMapX = false; } m.specularColor = new Color3(spec, spec, spec); m.specularPower = 24; return m; };
  solid('mud', 'mud', 1, .02); solid('thatch', 'thatch', 1, .03, 1.2).backFaceCulling = false; solid('wood', 'wood', 1, .06); solid('bark', 'bark', 1, .02, 1.3); solid('stone', 'stone', 1, .06); solid('tile', 'tile', 1, .04, 1.1).backFaceCulling = false; solid('brick', 'brick', 1, .03); solid('plaster', 'plaster', 0, .05); solid('weave', 'weave', 0, .04).backFaceCulling = false;
  const pot = M.pot = new StandardMaterial('pot', scene); pot.specularColor = new Color3(.16, .13, .1); pot.specularPower = 30; pot.diffuseTexture = M.plaster.diffuseTexture;
  const cloth = M.cloth = new StandardMaterial('clothp', scene); cloth.specularColor = Color3.Black(); cloth.diffuseTexture = tx('weave.jpg', 1); cloth.backFaceCulling = false;
  const ember = M.ember = new StandardMaterial('ember', scene); ember.emissiveColor = new Color3(1, .36, .08); ember.disableLighting = true;
  const flame = M.flame = new StandardMaterial('flame', scene); flame.emissiveColor = new Color3(1, .72, .3); flame.disableLighting = true;
  const leaf = (n, k, cut = .42) => { const m = M[n] = new StandardMaterial(n, scene), t = tx(n + '.png'); t.hasAlpha = true; t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE; m.diffuseTexture = t; m.transparencyMode = 1; m.alphaCutOff = cut; m.useAlphaFromDiffuseTexture = true; m.backFaceCulling = false; m.twoSidedLighting = false; m.specularColor = Color3.Black(); if (k) m.windPlugin = new WindPlugin(m, k); return m; };
  leaf('leaves', .012); leaf('leaves_nuga', .008); leaf('frond', .016); leaf('banana', .03); leaf('grass', .13, .35); leaf('paddy', .09, .35); leaf('lilypad', 0);
  return M;
}
const VS = 'precision highp float;attribute vec3 position;attribute vec4 color;uniform mat4 world,viewProjection;varying vec3 p;varying float dp;void main(){vec4 w=world*vec4(position,1.);p=w.xyz;dp=color.a;gl_Position=viewProjection*w;}';
const FS = `precision highp float;varying vec3 p;varying float dp;uniform vec3 eye,sun,zen,hor,sunc,deep,shal;uniform float t,amp,fog,lit;
vec2 g(vec2 q,vec2 d,float f,float s){return d*f*cos(dot(q,d)*f+t*s);}
void main(){vec3 e=eye-p;float D=length(e);e/=D;float k=amp*clamp(26./D,.12,1.);vec2 q=p.xz+.35*sin(p.zx*.31+t*.2);
vec2 s=g(q,vec2(.8,.6),1.7,1.1)*.22+g(q,vec2(-.55,.83),2.9,1.6)*.13+g(q,vec2(.2,-.98),5.3,2.3)*.06+g(q,vec2(-.93,-.36),9.1,3.1)*.028+g(q,vec2(.7,-.7),15.7,4.2)*.013;
vec3 n=normalize(vec3(-s.x*k,1.,-s.y*k));float f=.03+.97*pow(1.-max(dot(n,e),0.),5.);vec3 r=reflect(-e,n);r.y=abs(r.y);
vec3 sky=mix(hor,zen,pow(clamp(r.y*1.35,0.,1.),.55));sky=mix(mix(vec3(.12,.16,.09)*(.6+hor),hor*.8,.45)*lit,sky,smoothstep(-.02,.42,r.y));
vec3 b=mix(shal,deep,clamp(dp*1.3,0.,1.))*lit;vec3 c=mix(b,sky,clamp(f*1.05,0.,.94));c+=sunc*pow(max(dot(r,sun),0.),260.)*2.2*lit;float a=clamp(dp*5.,0.,1.)*mix(.72,.96,clamp(dp*1.2+f,0.,1.));
float F=exp(-pow(D*fog,2.));c=mix(hor,c,F);gl_FragColor=vec4(c,a);}`;
export function waterMaterial(scene, name, deep, shal, amp) {
  const m = new BABYLON.ShaderMaterial(name, scene, { vertexSource: VS, fragmentSource: FS }, { attributes: ['position', 'color'], uniforms: ['world', 'viewProjection', 'eye', 'sun', 'zen', 'hor', 'sunc', 'deep', 'shal', 't', 'amp', 'fog', 'lit'], needAlphaBlending: true });
  m.setColor3('deep', Color3.FromHexString(deep)); m.setColor3('shal', Color3.FromHexString(shal)); m.setFloat('amp', amp); m.backFaceCulling = false;
  m.tick = sky => { m.setVector3('eye', scene.activeCamera.globalPosition); m.setVector3('sun', sky.dir); m.setColor3('zen', sky.zen); m.setColor3('hor', sky.hor); m.setColor3('sunc', sky.sunc); m.setFloat('t', sky.time); m.setFloat('fog', scene.fogDensity); m.setFloat('lit', .22 + .78 * (1 - sky.night)); }; return m;
}
