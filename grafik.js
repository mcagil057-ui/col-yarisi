/* Çöl Yarışı: görüntü. Oyun kuralları oyun.js içinde. Dünya: ileri = -z, yani z = -d */
import * as T from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

const sinir = (x, a, b) => Math.max(a, Math.min(b, x)), rast = (a, b) => a + Math.random() * (b - a);
const yumusa = (a, b, x) => { x = sinir((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const YON = new T.Vector3(.22, .235, -1).normalize();            // güneşe doğru

/* ---------- 1. kum tepeleri: aynı formül hem burada hem gölgelendiricide ---------- */
export function yuk(x, d) {
  const a = Math.abs(x), k = yumusa(8.5, 30, a), u = d * .03 + .9 * Math.sin(x * .045 + .5) + x * .02;
  return 2.4 * Math.sin(d * .0165) + 1.1 * Math.sin(d * .043 + 1.7) + .55 * Math.exp(-(((a - 8.4) / 1.3) ** 2))
    + k * (7 * Math.pow(Math.max(0, .5 + .5 * Math.sin(u + .45 * Math.sin(u))), 1.5) + 1.75 * (1 + Math.sin(x * .11 + d * .017 + 2 * Math.sin(d * .011))) - 1.5);
}
const YUK = `float yuk(vec2 q){ float x=q.x, d=q.y, a=abs(x), k=smoothstep(8.5,30.,a), u=d*.03+.9*sin(x*.045+.5)+x*.02, b=(a-8.4)/1.3;
  return 2.4*sin(d*.0165)+1.1*sin(d*.043+1.7)+.55*exp(-b*b)+k*(7.*pow(max(.5+.5*sin(u+.45*sin(u)),1e-4),1.5)+1.75*(1.+sin(x*.11+d*.017+2.*sin(d*.011)))-1.5); }`;
const GUR = `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
  float gur(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;

/* ---------- çizici ---------- */
export const S = new T.Scene(), K = new T.PerspectiveCamera(72, 9 / 16, .3, 700);
export let R; const V = (x, y, z) => new T.Vector3(x, y, z);
const KARE = new T.BufferGeometry(); KARE.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const tamKam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tamAg = new T.Mesh(KARE); tamAg.frustumCulled = false; const tamS = new T.Scene(); tamS.add(tamAg);
const gecis = (fs, u = {}) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vU;\n' + fs });
function gec(m, hedef) { tamAg.material = m; R.setRenderTarget(hedef); R.render(tamS, tamKam); }

/* ---------- 7. gökyüzü: Rayleigh + Mie saçılması, bir kez hesaplanıp dokuya yazılır ---------- */
export const GOK_FS = `uniform vec3 uG;
const float RD=6371e3, RA=6451e3; const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6); const vec3 BMs=vec3(17e-6,16e-6,13.5e-6), BMe=vec3(18.5e-6,20e-6,22e-6);
float kes(vec3 o, vec3 y, float r){ float b=dot(o,y); return -b+sqrt(max(0.,b*b-dot(o,o)+r*r)); }
vec2 yog(vec3 p){ float h=max(0.,length(p)-RD); return vec2(exp(-h/8000.),exp(-h/1400.)); }
vec3 gok(vec3 y){
  vec3 o=vec3(0.,RD+300.,0.); float L=kes(o,y,RA); float yer=dot(o,y)<0.?dot(o,y)*dot(o,y)-dot(o,o)+RD*RD:-1.; if(yer>0.) L=min(L,-dot(o,y)-sqrt(yer));
  vec2 od=vec2(0.); vec3 r=vec3(0.), m=vec3(0.); float t0=0.;
  for(int i=0;i<24;i++){ float f=float(i+1)/24.; float t1=L*f*f; float dt=t1-t0; vec3 p=o+y*(t0+dt*.5); t0=t1; vec2 q=yog(p)*dt; od+=q*.5;
    float ls=kes(p,uG,RA)/8.; vec2 g=vec2(0.); for(int k=0;k<8;k++) g+=yog(p+uG*(float(k)+.5)*ls)*ls;
    vec3 a=exp(-(BR*(od.x+g.x)+BMe*(od.y+g.y))); r+=a*q.x; m+=a*q.y; od+=q*.5; }
  float c=dot(y,uG), g=.74, pr=.0597*(1.+c*c), pm=.1194*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
  return 20.*(r*BR*(pr+.012)+m*BMs*(min(pm,.62)+.02)); }
void main(){ float a=(vU.x-.5)*6.2831853, e=(vU.y-.5)*3.14159265; vec3 y=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
  vec3 u=gok(normalize(vec3(y.x,max(y.y,.012),y.z))); if(y.y<0.) u=mix(u,vec3(.34,.19,.10)*1.15,smoothstep(0.,-.12,y.y)); gl_FragColor=vec4(min(u,vec3(6.)),1.); }`;
let gokRT;
const ufuk = { on: [1.25, .82, .48], yan: [.60, .52, .46], arka: [.42, .44, .50] };
function gokKur() {
  gokRT = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, depthBuffer: false });
  gec(gecis(GOK_FS, { uG: YON }), gokRT);
  try {                                        // 8. uzaklık rengi doğrudan bu gökyüzünün ufkundan alınır
    const b = new Uint16Array(512 * 4); R.readRenderTargetPixels(gokRT, 0, 132, 512, 1, b);
    const al = ac => { const i = Math.floor(((Math.atan2(Math.sin(ac), Math.cos(ac)) / (2 * Math.PI) + .5) % 1) * 511) * 4; return [0, 1, 2].map(k => T.DataUtils.fromHalfFloat(b[i + k])); }, g = Math.atan2(YON.z, YON.x);
    const [o, y, a] = [al(g), al(g + Math.PI / 2), al(g + Math.PI)]; if (o[0] > .01 && [...o, ...y, ...a].every(isFinite)) Object.assign(ufuk, { on: o, yan: y, arka: a });
  } catch (e) {}
  R.setRenderTarget(null);
  const dom = new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: { uT: { value: gokRT.texture }, uG: { value: YON }, uZ: { value: 0 }, uDisk: { value: 1 } },
    vertexShader: 'varying vec3 vY; void main(){ vY=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform sampler2D uT; uniform vec3 uG; uniform float uZ,uDisk; varying vec3 vY; ${GUR}
      void main(){ vec3 y=normalize(vY); vec3 c=texture2D(uT,vec2(atan(y.z,y.x)*.15915494+.5,asin(clamp(y.y,-1.,1.))*.31830989+.5)).rgb;
        float s=dot(y,uG); if(y.y>.03){ vec2 q=y.xz/(y.y+.18); float b=gur(q*vec2(1.1,3.2)+uZ*.012)*.55+gur(q*vec2(2.6,8.)+3.1)*.3+gur(q*vec2(6.,17.))*.15;
          c=mix(c,c*1.15+vec3(.55,.36,.25)*(.35+.9*pow(max(s,0.),6.)),smoothstep(.52,.86,b)*.65*smoothstep(.03,.16,y.y)); }
        c+=uDisk*vec3(1.,.72,.40)*(smoothstep(.99895,.99935,s)*26.+pow(max(s,0.),900.)*2.2); gl_FragColor=vec4(c,1.); }` });
  const kubbe = new T.Mesh(new T.SphereGeometry(1, 32, 20), dom); kubbe.frustumCulled = false; kubbe.renderOrder = -10; S.add(kubbe);
  const eS = new T.Scene(), ek = kubbe.clone(); ek.material = dom.clone(); ek.material.uniforms.uDisk.value = 0; ek.material.uniforms.uT.value = gokRT.texture; ek.material.vertexShader = 'varying vec3 vY; void main(){ vY=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'; ek.scale.setScalar(10); eS.add(ek);
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(eS, 0, .1, 100).texture; pm.dispose();
  return dom;
}
/* ---------- 8. uzak nesneler gökyüzü rengine karışır (sis parçalarının yerine) ---------- */
let HAVA = '';
function havaKur() {
  const v = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`, g = new T.Vector2(YON.x, YON.z).normalize();
  HAVA = `vec3 hava(vec3 c, vec3 w){ float m=length(w); vec2 y=normalize(w.xz+1e-5); float s=dot(y,vec2(${g.x.toFixed(4)},${g.y.toFixed(4)}));
    vec3 u=s<0.?mix(${v(ufuk.yan)},${v(ufuk.arka)},-s):mix(${v(ufuk.yan)},${v(ufuk.on)},pow(s,5.)); vec3 t=exp(-max(0.,m-22.)*vec3(.0030,.0037,.0048)); return c*t+u*(1.-t); }`;
  T.ShaderChunk.fog_pars_vertex = 'varying vec3 vHava;'; T.ShaderChunk.fog_vertex = 'vHava = mvPosition.xyz * mat3( viewMatrix );';
  T.ShaderChunk.fog_pars_fragment = 'varying vec3 vHava;\n' + HAVA; T.ShaderChunk.fog_fragment = 'gl_FragColor.rgb = hava( gl_FragColor.rgb, vHava );';
  S.fog = new T.Fog(0xffffff, 1, 1000);
}

/* ---------- 5. ışık ve kamerayı izleyen net gölge ---------- */
const G = new T.DirectionalLight('#ffbd80', 7.5), GB = 27; G.castShadow = true; G.shadow.mapSize.set(2048, 2048); G.shadow.bias = -.0006; G.shadow.normalBias = .035;
Object.assign(G.shadow.camera, { left: -GB, right: GB, top: GB, bottom: -GB, near: 1, far: 190 }); S.add(G, G.target);
const gs = new T.Vector3().crossVectors(YON, V(0, 1, 0)).normalize(), gu = new T.Vector3().crossVectors(gs, YON);
function golgeIzle(x, y, z) {                  // ışık uzayında tam doku noktasına oturt: gölge kenarı titremez
  const c = V(x, y, z), a = 2 * GB / G.shadow.mapSize.x, s = c.dot(gs), u = c.dot(gu); c.addScaledVector(gs, Math.round(s / a) * a - s).addScaledVector(gu, Math.round(u / a) * a - u);
  G.target.position.copy(c); G.position.copy(c).addScaledVector(YON, 95);
}

/* ---------- 3. kum: rüzgâr izi + kurumuş çatlak ---------- */
const ADIM = 3; let zemin;
function zeminKur(rz, ct) {
  const xs = []; for (let i = -56; i <= 56; i++) { const t = i / 56; xs.push(Math.sign(t) * (Math.abs(t) * 26 + 150 * Math.pow(Math.abs(t), 3.4))); }
  const nz = 122, p = [], id = [], w = xs.length; for (let j = 0; j < nz; j++) for (const x of xs) p.push(x, 0, 27 - j * ADIM);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; id.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(id);
  const m = new T.MeshStandardMaterial({ roughness: .92, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uR = { value: rz }; s.uniforms.uC = { value: ct };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD; varying vec3 vN; ' + YUK)
      .replace('#include <beginnormal_vertex>', `vec3 dw=(modelMatrix*vec4(position,1.)).xyz; vec2 dq=vec2(dw.x,-dw.z); float dh=yuk(dq); vec3 objectNormal=normalize(vec3(dh-yuk(dq+vec2(.6,0.)),.6,yuk(dq+vec2(0.,.6))-dh)); vN=objectNormal; vD=vec3(dw.x,dh,dw.z);`)
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,dh,position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uR,uC; varying vec3 vD; varying vec3 vN; float kAO;' + GUR)
      .replace('#include <color_fragment>', `
        vec2 q=vD.xz; float g1=gur(q*.09), g2=gur(q*.31+7.), g3=gur(q*1.7), uz=length(vViewPosition);
        float yl=1.-smoothstep(5.6,8.2,abs(q.x)+(g2-.5)*2.4), ck=yl*smoothstep(.40,.62,g1*.7+g2*.3);
        mat2 dn=mat2(.93,.36,-.36,.93); vec2 a=dn*q; vec3 r1=texture2D(uR,a*.115).rgb, r2=texture2D(uR,(a+vec2(3.,1.))*.031).rgb, c1=texture2D(uC,q*.125).rgb;
        vec2 e1=(r1.xy*2.-1.)*dn, e2=(r2.xy*2.-1.)*dn, ec=c1.xy*2.-1.; float rg=mix(1.,.30,yl)*(1.-ck*.8);
        vec2 eg=e1*rg*.85+e2*mix(.55,.12,yl)+ec*ck*1.15; float ca=(1.-c1.b)*ck*smoothstep(110.,20.,uz);
        vec3 ks=mix(vec3(.55,.265,.105),vec3(.74,.43,.20),smoothstep(.2,.8,g1*.5+g2*.3+r1.b*.35)); ks=mix(ks,vec3(.40,.185,.082)*(.85+.35*g2),yl*.62); ks=mix(ks,vec3(.52,.285,.15)*(.8+.4*c1.b),ck*.75);
        ks*=.90+.2*g3; ks=mix(ks,vec3(.10,.042,.02),smoothstep(.55,.95,ca)*.85); kAO=(1.-ca*.6)*mix(1.,.72+.28*r1.b,rg); diffuseColor.rgb=ks;`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(normalize(vN)+vec3(eg.x,0.,eg.y)),0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=kAO; reflectedLight.directDiffuse*=mix(1.,kAO,.5); reflectedLight.indirectSpecular*=kAO;');
  };
  zemin = new T.Mesh(g, m); zemin.frustumCulled = false; zemin.receiveShadow = true; S.add(zemin);
}

/* ---------- 2, 4, 6. Blender modelleri: boya, pas, AO dokuda ---------- */
const MOD = {};
function boyaYamasi(m, kaynak) {               // maske: R = takım rengi boyanacak yer, G = ışık
  m.emissiveMap.colorSpace = T.NoColorSpace; m.emissive.set(0xffffff); const u = { uRenk: { value: new T.Color(1, 1, 1) }, uGuc: { value: 1 } }; m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform vec3 uRenk; uniform float uGuc;\n' + s.fragmentShader.replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', `vec3 mk=texture2D(emissiveMap,vEmissiveMapUv).rgb; diffuseColor.rgb*=mix(vec3(1.),${kaynak}*1.15,smoothstep(.05,.9,mk.r)); totalEmissiveRadiance=vec3(.25,1.5,2.3)*3.2*uGuc*mk.g*mk.g;`); };
  m.customProgramCacheKey = () => kaynak; return m;
}
const dogrusal = r => { const c = new T.Color(r); return c; };
export function motorYap(renk) {
  const g = new T.Group(), i = new T.Group(); g.rotation.order = 'YXZ'; g.add(i); const m = boyaYamasi(MOD.motor.material.clone(), 'uRenk'); m.userData.u.uRenk.value = dogrusal(renk); m.envMapIntensity = 1.15;
  const a = new T.Mesh(MOD.motor.geometry, m); a.castShadow = a.receiveShadow = true; i.add(a); S.add(g); return { g, i, m, renk };
}
export function kayaYap(tur, olc = 1) { const m = new T.Mesh(MOD['kaya' + tur].geometry, MOD.kaya1.material); m.castShadow = m.receiveShadow = true; m.scale.setScalar(olc); return m; }

/* alevler: 12 huni, tek çizimde */
const alevU = { uZ: { value: 0 } }; let alevler;
function alevKur() {
  const g = new T.CylinderGeometry(.03, 1, 1, 14, 6, true); g.rotateX(-Math.PI / 2); g.rotateX(Math.PI); g.translate(0, 0, .5);   // z: 0 (meme) -> 1 (uç)
  const m = new T.ShaderMaterial({ uniforms: alevU, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `uniform float uZ; varying float vB; varying vec3 vN2,vP; void main(){ vB=position.z; vec3 p=position; float r=mix(1.,.05,vB*vB); p.xy=normalize(position.xy)*r*(1.+.12*sin(uZ*55.+vB*17.+float(gl_InstanceID)*2.)); mat4 m=modelViewMatrix*instanceMatrix; vN2=mat3(m)*normalize(vec3(p.xy,.4)); vec4 q=m*vec4(p,1.); vP=q.xyz; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `varying float vB; varying vec3 vN2,vP; void main(){ float f=pow(abs(dot(normalize(vN2),normalize(-vP))),1.6), s=pow(clamp(1.-vB,0.,1.),1.7); vec3 c=mix(vec3(.05,.45,1.9),vec3(1.4,3.4,4.2),s*f); gl_FragColor=vec4(c*s*(f*2.6+.12),1.); }` });
  alevler = new T.InstancedMesh(g, m, 12); alevler.frustumCulled = false; S.add(alevler);
}
const gecM = new T.Matrix4(), yerM = new T.Matrix4(), DQ = new T.Quaternion();
export function alevGuncel(liste) {
  liste.forEach((q, k) => { q.i.updateWorldMatrix(true, false); for (let s = 0; s < 2; s++) { const b = q.g.visible ? q.alev * rast(.85, 1.15) : 0; yerM.compose(V((s ? 1 : -1) * .98, -.16, 1.58), DQ, b ? V(.17 + b * .015, .17 + b * .015, b) : V(1e-5, 1e-5, 1e-5)); alevler.setMatrixAt(k * 2 + s, gecM.multiplyMatrices(q.i.matrixWorld, yerM)); } });
  alevler.instanceMatrix.needsUpdate = true;
}

/* manzara: çizgi taşları, kaktüsler, kayalar, mesalar; geçilen öne taşınır */
const MANZARA = 336, kumeler = [], egim = (x, d) => Math.atan2(yuk(x, d + 1.5) - yuk(x, d - 1.5), 3), tmp = new T.Object3D(); tmp.rotation.order = 'YXZ';
function kume(ad, yerler, golge = true, renk) {
  const m = new T.InstancedMesh(MOD[ad].geometry, renk ? boyaYamasi(MOD[ad].material.clone(), 'vColor') : MOD.kaya1.material, yerler.length); m.castShadow = golge; m.receiveShadow = true; m.frustumCulled = false;
  if (renk) yerler.forEach((y, i) => m.setColorAt(i, dogrusal(y.r))); S.add(m); kumeler.push({ m, yerler, ilk: true });
}
function manzaraKur() {
  const n = (k, f) => [...Array(k)].map((_, i) => f(i, i % 2 ? 1 : -1));
  kume('sinir', n(84, (i, y) => ({ d: Math.floor(i / 2) * 8, x: y * 7.7, o: 1, g: -.12, eg: 1, r: Math.floor(i / 2) % 2 ? '#f1e3c4' : '#d8331c' })), true, true);
  kume('kaktus', n(40, (i, y) => ({ d: i * 8.4 + rast(0, 5), x: y * rast(11.5, 34), o: rast(.8, 1.45), a: rast(0, 6), g: 0 })));
  for (const t of [1, 2, 3]) kume('kaya' + t, n(16, (i, y) => ({ d: i * 21 + rast(0, 12), x: y * rast(11, 46), o: rast(.5, 2.4), a: rast(0, 6), g: -.25 })));
  for (const t of [1, 2]) kume('mesa' + t, n(9, (i, y) => ({ d: i * 37 + t * 14, x: (t === 1 ? y : -y) * rast(58, 118), o: rast(1, 2.3), a: rast(0, 6), g: -2.5 })), false);
}
function manzaraIzle(d) {
  for (const k of kumeler) {
    let y = k.ilk; k.ilk = false;
    k.yerler.forEach((o, i) => { let c = false; const arka = d - (Math.abs(o.x) > 55 ? 44 : 22); while (o.d < arka) { o.d += MANZARA; c = true; } while (o.d > arka + MANZARA) { o.d -= MANZARA; c = true; }
      if (c || o.yaz === undefined) { o.yaz = 1; y = true; tmp.position.set(o.x, yuk(o.x, o.d) + o.g * o.o, -o.d); tmp.rotation.set(o.eg ? egim(o.x, o.d) : 0, o.a || 0, 0); tmp.scale.setScalar(o.o); tmp.updateMatrix(); k.m.setMatrixAt(i, tmp.matrix); } });
    if (y) k.m.instanceMatrix.needsUpdate = true;
  }
}
/* turbo okları ve bitiş kapısı */
let okG, okM;
export function okYap(x, d) {
  if (!okG) { const p = []; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const z = 1.7 - k * 1.7, A = [0, 0, z - .8], B = [s * 1.25, 0, z + .35], C = [s * 1.25, 0, z + .85], D = [0, 0, z - .3]; p.push(...(s > 0 ? [A, D, C, A, C, B] : [A, C, D, A, B, C]).flat()); } okG = new T.BufferGeometry(); okG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); okG.computeVertexNormals(); okM = new T.MeshBasicMaterial({ color: new T.Color(.35, 2.6, 3.6), side: T.DoubleSide }); }
  const m = new T.Mesh(okG, okM); m.position.set(x, yuk(x, d) + .16, -d); m.rotation.x = egim(x, d); return m;
}
export function kapiYap(d, W) {
  const g = new T.Group(), y0 = yuk(0, d); g.position.set(0, y0, -d);
  for (const s of [-1, 1]) { const m = new T.Mesh(MOD.sinir.geometry, boyaYamasi(MOD.sinir.material.clone(), 'uRenk')); m.material.userData.u.uRenk.value = dogrusal('#d8331c'); m.rotation.x = Math.PI / 2; m.scale.set(2.2, 3.3, 2.2); m.position.set(s * (W + 2.2), 5, 0); m.scale.set(2, 2, 3.3); m.castShadow = true; g.add(m); }
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { q.fillStyle = (i + k) % 2 ? '#171311' : '#e9dfcb'; q.fillRect(i * 32, k * 32, 32, 32); } q.globalAlpha = .16; q.fillStyle = '#a5683a'; for (let i = 0; i < 260; i++) q.fillRect(Math.random() * 512, Math.random() * 128, rast(2, 40), rast(1, 5));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const mt = new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .85 });
  const b = new T.Mesh(new T.PlaneGeometry(W * 2 + 4.4, 3, 24, 1), mt), p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + (x * x) * .012); p.setZ(i, Math.sin(x * 1.1) * .22); } b.geometry.computeVertexNormals(); b.position.y = 8.4; b.castShadow = true; g.add(b);
  const z = new T.Mesh(new T.PlaneGeometry(W * 2 + 2, 3, 20, 2), mt); z.geometry.rotateX(-Math.PI / 2); const r = z.geometry.attributes.position; for (let i = 0; i < r.count; i++) r.setY(i, yuk(r.getX(i), d - r.getZ(i)) - y0 + .06); z.receiveShadow = true; g.add(z); return g;
}

/* ---------- 9. solucan: gövde bir spline boyunca kayar ---------- */
const HK = 60, CS = 18; let deriD;
export class Solucan {
  constructor(r, boy) {
    this.r = r; this.boy = boy; const g = this.g = new T.BufferGeometry(), n = (HK + 1) * (CS + 1), uv = new Float32Array(n * 2), id = [];
    this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.n, 3).setUsage(T.DynamicDrawUsage));
    for (let i = 0; i <= HK; i++) for (let k = 0; k <= CS; k++) uv.set([k / CS, i / HK * boy / (r * 1.05)], (i * (CS + 1) + k) * 2);
    for (let i = 0; i < HK; i++) for (let k = 0; k < CS; k++) { const a = i * (CS + 1) + k, b = a + CS + 1; id.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(id);
    const m = new T.MeshStandardMaterial({ roughness: .58, normalMap: deriD, normalScale: new T.Vector2(1.1, 1.1) });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `vec3 dt3=texture2D(normalMap,vNormalMapUv).rgb; vec3 mapN=vec3(dt3.xy*2.-1.,0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); mapN.xy*=normalScale; vec3 gN=normal; normal=normalize(tbn*mapN);
      float ust=(vec4(gN,0.)*viewMatrix).y; vec3 dr=mix(vec3(.13,.022,.03),mix(vec3(.40,.085,.09),vec3(.60,.19,.14),smoothstep(.62,1.,dt3.b)),smoothstep(.12,.62,dt3.b)); dr=mix(vec3(.66,.38,.24)*(.35+.65*dt3.b),dr,smoothstep(-.75,-.1,ust)); diffuseColor.rgb=mix(dr,vec3(.60,.32,.15),smoothstep(.55,1.,ust)*.45*dt3.b); roughnessFactor=mix(.85,.48,dt3.b);`); };
    this.ag = new T.Mesh(g, m); this.ag.castShadow = this.ag.receiveShadow = true; this.ag.frustumCulled = false; this.ag.visible = false; S.add(this.ag);
    this.bas = new T.Mesh(MOD.bas.geometry, MOD.bas.material); this.bas.castShadow = this.bas.receiveShadow = true; this.bas.scale.setScalar(r); this.bas.visible = false; this.bas.matrixAutoUpdate = false; S.add(this.bas);
  }
  yolKur(nokta) {                              // nokta: [x, yerden yükseklik, d]
    const e = new T.CatmullRomCurve3(nokta.map(([x, y, d]) => V(x, y + yuk(x, d), -d)), false, 'centripetal'), M = this.M = 260; e.arcLengthDivisions = 500; this.L = e.getLength(); this.Y = e.getSpacedPoints(M); this.Tt = []; this.Sg = []; this.delik = [];
    for (let i = 0; i <= M; i++) this.Tt.push(V().subVectors(this.Y[Math.min(M, i + 1)], this.Y[Math.max(0, i - 1)]).normalize());
    for (let i = 0; i <= M; i++) { const h = V(0, 0, 0); for (let k = -30; k <= 30; k += 3) { const t = this.Tt[sinir(i + k, 0, M)]; h.x += t.x; h.z += t.z; } h.normalize(); const s = V(-h.z, 0, h.x), t = this.Tt[i]; s.addScaledVector(t, -s.dot(t)).normalize(); this.Sg.push(s); }
    for (let i = 1; i <= M; i++) { const a = this.Y[i - 1], b = this.Y[i], fa = a.y - yuk(a.x, -a.z), fb = b.y - yuk(b.x, -b.z); if (fa * fb < 0) this.delik.push({ s: i / M * this.L, x: b.x, z: b.z, y: yuk(b.x, -b.z), cik: fb > 0 }); }
    this.u = 0;
  }
  bul(s, o) { const f = sinir(s / this.L, 0, 1) * this.M, i = Math.min(this.M - 1, Math.floor(f)); o.lerpVectors(this.Y[i], this.Y[i + 1], f - i); return i; }
  guncel(u, z) {
    this.u = u; this.ag.visible = this.bas.visible = true; const c = V(), up = V(); let q = 0;
    for (let i = 0; i <= HK; i++) {
      const s = u - i / HK * this.boy, j = this.bul(s, c), t = this.Tt[j], y = this.Sg[j]; up.crossVectors(y, t); const f = i / HK, kv = Math.sin(f * 16 - z * 5) * .10 * this.r;
      const r = this.r * (i ? .97 : .90) * Math.pow(Math.max(0, 1 - Math.max(0, f - .45) / .56), .62) * (1 + .035 * Math.sin(f * 26 - z * 7));
      for (let k = 0; k <= CS; k++) { const a = k / CS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = y.x * ca + up.x * sa, ny = y.y * ca + up.y * sa, nz = y.z * ca + up.z * sa; this.p[q] = c.x + nx * r + y.x * kv; this.n[q++] = nx; this.p[q] = c.y + ny * r; this.n[q++] = ny; this.p[q] = c.z + nz * r + y.z * kv; this.n[q++] = nz; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
    const j = this.bul(u + this.r * .9, c), t = this.Tt[j], y = this.Sg[j]; up.crossVectors(y, t); this.bas.matrix.makeBasis(y, up, V().copy(t).negate()).scale(this.bas.scale).setPosition(c);
    for (const d of this.delik) { const ic = d.s < u + this.r && d.s > u - this.boy; if (ic && !d.pat) { d.pat = 1; toz(d.x, d.y, d.z, 46, this.r * 1.3, 11); d.yeni = 1; } else if (ic && Math.random() < .55) toz(d.x, d.y, d.z, 2, this.r * 1.05, 6); }
  }
  carpar(x, y, z, pay) { const c = V(); for (let i = 0; i <= HK; i += 2) { this.bul(this.u - i / HK * this.boy, c); const r = this.r * Math.pow(Math.max(0, 1 - Math.max(0, i / HK - .45) / .56), .62); if (r > .6 && Math.abs(c.z - z) < 2.2 && Math.abs(c.x - x) < r + pay && c.y + r > yuk(c.x, -c.z) + .8 && c.y - y < r + .8) return true; } return false; }
  /* yere yakın gövde halkaları: f(x, d, yarıçap) */
  kesit(y0, f) { const c = V(); for (let i = 0; i <= HK; i++) { this.bul(this.u - i / HK * this.boy, c); const r = this.r * Math.pow(Math.max(0, 1 - Math.max(0, i / HK - .45) / .56), .62), h = c.y - y0 - 1, q = r * r - Math.max(0, Math.abs(h) - .5) ** 2; if (r > .2 && q > .03) f(c.x, -c.z, Math.sqrt(q)); } }
  bitti() { return this.u > this.L + this.boy; }
  gizle() { this.ag.visible = this.bas.visible = false; }
}

/* ---------- 10. toz ---------- */
const TN = 460, tz = [...Array(TN)].map(() => ({ o: 0 })); let ti = 0, tozAg, tA, tB, tC;
function tozKur(dok) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  tA = new T.InstancedBufferAttribute(new Float32Array(TN * 4), 4); tB = new T.InstancedBufferAttribute(new Float32Array(TN * 4), 4); tC = new T.InstancedBufferAttribute(new Float32Array(TN * 3), 3); for (const [k, a] of [['aA', tA], ['aB', tB], ['aC', tC]]) { a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uD: { value: dok }, uG: { value: YON } },
    vertexShader: `attribute vec4 aA,aB; attribute vec3 aC; varying vec2 vU; varying float vO,vT,vF; varying vec3 vC,vW; void main(){ vU=position.xy*.5+.5; vO=aB.x; vT=aB.z; vF=aB.w; vC=aC; float c=cos(aB.y),s=sin(aB.y); vec4 v=viewMatrix*vec4(aA.xyz,1.); v.xy+=mat2(c,s,-s,c)*position.xy*aA.w; vW=v.xyz*mat3(viewMatrix); gl_Position=projectionMatrix*v; vec4 yk=projectionMatrix*vec4(v.xy,min(v.z+aA.w*.9,-.5),1.); gl_Position.z=yk.z/yk.w*gl_Position.w; }`,
    fragmentShader: `uniform sampler2D uD; uniform vec3 uG; varying vec2 vU; varying float vO,vT,vF; varying vec3 vC,vW; ${HAVA} vec2 kare(float i){ vec2 h=vec2(mod(i,6.),5.-floor(i/6.)); return texture2D(uD,(h+(vU-.5)*.98+.5)/6.).rg; }      // 36 karelik hacimli bulut: R ışık, G örtme
      void main(){ float rr=length(vU*2.-1.), f=clamp(vF,0.,1.)*35.; vec2 kr=mix(kare(floor(f)),kare(min(floor(f)+1.,35.)),fract(f)); float a=kr.g*smoothstep(1.,.9,max(abs(vU.x*2.-1.),abs(vU.y*2.-1.))); float k=smoothstep(.95,.6,rr); a=mix(a,k*smoothstep(4.,9.,length(vW)),vT)*vO*smoothstep(1.5,7.,length(vW)); if(a<.004) discard; float s=max(0.,dot(normalize(vW),uG)); float is=mix(.55+.95*kr.r,1.,vT); vec3 c=vC*is*(vec3(.62,.55,.55)+vec3(1.5,1.0,.62)*(.35+.65*s*s*s)*mix(1.,1.+(1.-kr.g)*1.2*s*s,1.-vT)); gl_FragColor=vec4(hava(c,vW),a); }` });
  tozAg = new T.Mesh(g, m); g.instanceCount = 0; tozAg.frustumCulled = false; tozAg.renderOrder = 5; S.add(tozAg);
}
export const KUM = [.70, .40, .20];
export function toz(x, y, z, n, g = 1, hy = 3, renk = KUM, tane = .4, vz = 0) {
  for (let k = 0; k < n; k++) { const t = Math.random() < tane, a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * g; Object.assign(tz[ti], { o: 1, t, x: x + Math.cos(a) * r, y: y + rast(0, .4), z: z + Math.sin(a) * r, vx: Math.cos(a) * rast(.3, 1) * g * (t ? 2.4 : 1.1), vz: Math.sin(a) * rast(.3, 1) * g * (t ? 2.4 : 1.1) + vz * rast(.5, 1), vy: rast(.35, 1) * hy * (t ? 1.25 : .5), b: t ? rast(.03, .07) * Math.max(1, g * .6) : rast(.5, 1) * Math.max(.7, g * .8), s: t ? rast(.7, 1.3) : rast(.9, 1.9), don: t ? rast(0, 6) : rast(-.5, .5), dv: t ? rast(-.7, .7) : rast(-.2, .2), f0: rast(0, .3), r: renk, k: rast(.8, 1.15) }); ti = (ti + 1) % TN; }
}
export function tozGuncel(dt) {
  let n = 0; for (const p of tz) { if (p.o <= 0) continue; p.o -= dt / p.s; if (p.o <= 0) continue; if (p.t) p.vy -= 17 * dt; else { const f = Math.exp(-dt * 1.7); p.vx *= f; p.vz *= f; p.vy *= f; p.vx += dt * 1.1; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.don += p.dv * dt; const u = 1 - p.o;
    tA.setXYZW(n, p.x, p.y, p.z, p.t ? p.b : p.b * (.55 + 1.9 * Math.sqrt(u))); tB.setXYZW(n, p.t ? Math.min(1, p.o * 3) : .62 * Math.min(1, u * 9) * p.o ** 1.4, p.don, p.t ? 1 : 0, p.f0 + u * (1 - p.f0)); tC.setXYZ(n++, p.r[0] * p.k, p.r[1] * p.k, p.r[2] * p.k); }
  tozAg.geometry.instanceCount = n; tA.needsUpdate = tB.needsUpdate = tC.needsUpdate = true;
}

/* ---------- 6, 11, 12. son işlem: SSAO, bloom, film tonu ---------- */
let sahneRT, aoRT, aoB, cicek = []; export const kalite = { olcek: 1, ao: true, msaa: 4, ad: 'yüksek' }; let boyutXY = [360, 640], P = {};
const KUR_D = 'uniform sampler2D uD; uniform vec4 uK; float uz(vec2 u){ float d=texture2D(uD,u).x; return uK.z*uK.w/(uK.w-d*(uK.w-uK.z)); } vec3 yer(vec2 u){ float z=uz(u); return vec3((u*2.-1.)*uK.xy*z,-z); }\n';
function islemKur() {
  P.ao = gecis(KUR_D + `uniform vec2 uP; void main(){ vec3 p=yer(vU); if(-p.z>75.){ gl_FragColor=vec4(1.); return; }
    vec3 a=yer(vU+vec2(uP.x,0.))-p,b=p-yer(vU-vec2(uP.x,0.)),c=yer(vU+vec2(0.,uP.y))-p,d=p-yer(vU-vec2(0.,uP.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float R=.95, g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, t=0.; vec2 s=R/(uK.xy*2.*-p.z); s=min(s,vec2(.16));
    for(int i=0;i<11;i++){ float f=(float(i)+.6)/11., q=g+float(i)*2.3999632; vec3 v=yer(vU+vec2(cos(q),sin(q))*s*f)-p; float l=dot(v,v); t+=max(0.,dot(v,n)-.035+p.z*.0009)/(l+.03)*step(l,R*R*2.2)*(1.-l/(R*R*2.2)); }
    float o=clamp(1.-t*2.1/11.*R,0.,1.); gl_FragColor=vec4(vec3(mix(o,1.,smoothstep(45.,75.,-p.z))),1.); }`, { uD: null, uK: new T.Vector4(), uP: new T.Vector2() });
  P.aoB = gecis(KUR_D + `uniform sampler2D uA; uniform vec2 uP; void main(){ float z=uz(vU), t=0., w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=vU+(vec2(x,y)+.5)*uP; float k=1./(.02+abs(uz(u)-z)/(z*.02+.05)); t+=texture2D(uA,u).x*k; w+=k; } gl_FragColor=vec4(vec3(t/w),1.); }`, { uD: null, uK: P.ao.uniforms.uK.value, uA: null, uP: P.ao.uniforms.uP.value });
  P.esik = gecis('uniform sampler2D uT; uniform vec2 uP; vec3 al(vec2 o){ vec3 c=min(texture2D(uT,vU+o*uP).rgb,vec3(14.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(2.2,3.6,l)/(1.+l*.12); } void main(){ gl_FragColor=vec4((al(vec2(-1,-1))+al(vec2(1,-1))+al(vec2(-1,1))+al(vec2(1,1)))*.25,1.); }', { uT: null, uP: new T.Vector2() });
  P.in = gecis('uniform sampler2D uT; uniform vec2 uP; void main(){ vec3 c=texture2D(uT,vU).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(uT,vU+o*uP).rgb; } gl_FragColor=vec4(c/8.,1.); }', { uT: null, uP: new T.Vector2() });
  P.cik = gecis('uniform sampler2D uT,uU; uniform vec2 uP; void main(){ vec3 c=vec3(0.); c+=texture2D(uT,vU+vec2(-2,0)*uP).rgb+texture2D(uT,vU+vec2(2,0)*uP).rgb+texture2D(uT,vU+vec2(0,2)*uP).rgb+texture2D(uT,vU+vec2(0,-2)*uP).rgb; c+=2.*(texture2D(uT,vU+vec2(-1,1)*uP).rgb+texture2D(uT,vU+vec2(1,1)*uP).rgb+texture2D(uT,vU+vec2(1,-1)*uP).rgb+texture2D(uT,vU+vec2(-1,-1)*uP).rgb); gl_FragColor=vec4(texture2D(uU,vU).rgb+c/12.*.85,1.); }', { uT: null, uU: null, uP: new T.Vector2() });
  P.son = gecis(`uniform sampler2D uT,uA,uB; uniform float uAO,uPoz;
    vec3 film(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
    void main(){ vec3 c=min(texture2D(uT,vU).rgb,vec3(30.)); float a=mix(1.,texture2D(uA,vU).x,uAO); c*=mix(vec3(a),vec3(1.),.12*(1.-a)*vec3(1.,.5,.2)); c+=texture2D(uB,vU).rgb*.42;
      c=film(c*uPoz); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10);
      c*=mix(vec3(.84,.96,1.20),vec3(1.),smoothstep(0.,.38,l)); c*=mix(vec3(1.),vec3(1.07,1.0,.88),smoothstep(.40,.95,l)); c+=vec3(.000,.004,.012)*(1.-smoothstep(0.,.25,l));
      vec2 v=vU-.5; c*=1.-dot(v,v)*.42; c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }`, { uT: null, uA: null, uB: null, uAO: 1, uPoz: 1 });
}
export function boyut(w, h) {
  boyutXY = [w, h]; const pr = Math.min(devicePixelRatio || 1, 2) * kalite.olcek; R.setPixelRatio(pr); R.setSize(w, h, false); const X = Math.max(2, Math.round(w * pr)), Y = Math.max(2, Math.round(h * pr)); K.aspect = w / h; K.zoom = K.aspect > 1 ? 1.32 : Math.min(1, K.aspect * 16 / 9);      // uzun ekranda yanlar kırpılmaz, üstü ve altı açılır; yatayda görüş boydan daralır ki araç küçülmesin
  K.updateProjectionMatrix();
  for (const t of [sahneRT, aoRT, aoB, ...cicek]) if (t) { t.depthTexture && t.depthTexture.dispose(); t.dispose(); }
  sahneRT = new T.WebGLRenderTarget(X, Y, { type: T.HalfFloatType, samples: kalite.msaa, depthTexture: new T.DepthTexture(X, Y, T.UnsignedIntType) });
  const y = (n, o) => new T.WebGLRenderTarget(Math.max(1, X >> n), Math.max(1, Y >> n), { depthBuffer: false, ...o }); aoRT = y(1); aoB = y(1); cicek = [1, 2, 3, 4, 5].map(n => y(n, { type: T.HalfFloatType })); cicek.push(...[1, 2, 3, 4].map(n => y(n, { type: T.HalfFloatType })));
}
let dom, zaman = 0;
export function goruntu(dt, d, bx) {
  zaman += dt; dom.uniforms.uZ.value = zaman; alevU.uZ.value = zaman; zemin.position.z = -Math.floor(d / ADIM) * ADIM; manzaraIzle(d); golgeIzle(bx * .4, yuk(0, d + 12), -d - 13);
  R.setRenderTarget(sahneRT); R.render(S, K); const cz = { ...R.info.render }; R.shadowMap.autoUpdate = false;
  const h = Math.tan(K.fov * Math.PI / 360) / K.zoom, dt3 = sahneRT.depthTexture;
  if (kalite.ao) { P.ao.uniforms.uD.value = P.aoB.uniforms.uD.value = dt3; P.ao.uniforms.uK.value.set(h * K.aspect, h, K.near, K.far); P.ao.uniforms.uP.value.set(1 / aoRT.width, 1 / aoRT.height); gec(P.ao, aoRT); P.aoB.uniforms.uA.value = aoRT.texture; gec(P.aoB, aoB); }
  const g = (m, src, hedef) => { m.uniforms.uT.value = src.texture; m.uniforms.uP.value.set(1 / src.width, 1 / src.height); gec(m, hedef); };
  g(P.esik, sahneRT, cicek[0]); for (let i = 0; i < 4; i++) g(P.in, cicek[i], cicek[i + 1]);
  let a = cicek[4]; for (let i = 3; i >= 0; i--) { P.cik.uniforms.uU.value = cicek[i].texture; P.cik.uniforms.uT.value = a.texture; P.cik.uniforms.uP.value.set(.5 / a.width, .5 / a.height); gec(P.cik, cicek[5 + i]); a = cicek[5 + i]; }
  Object.assign(P.son.uniforms, { uT: { value: sahneRT.texture }, uA: { value: aoB.texture }, uB: { value: a.texture }, uAO: { value: kalite.ao ? 1 : 0 } }); P.son.uniforms.uPoz.value = AYARG.poz; gec(P.son, null); R.shadowMap.autoUpdate = true; return cz;
}
export const AYARG = { poz: 1.0, P: () => P, G, S, sahne: () => sahneRT, ufuk };

/* cihaz yavaşsa görüntüyü kademe kademe hafiflet */
const KADEME = [{ olcek: .8 }, { ao: false }, { olcek: .62 }, { msaa: 0, golge: 1024 }, { olcek: .48 }]; let olc = { n: 0, t: 0, k: 0, once: 0, dur: false };
export function hizOlc(ms) {
  if (olc.dur || ms > 250) return; olc.n++; if (olc.n < 25) return; olc.t += ms; if (olc.n < 85) return; const ort = olc.t / 60; olc.n = 0; olc.t = 0; kalite.ms = ort;
  if (olc.k === 1 && ort > olc.once * .97 && ort < 36) { kalite.olcek = 1; olc.dur = true; boyut(...boyutXY); return; }      // pil tasarrufu 30 kareye sabitlemiş: kaliteyi geri ver
  if (ort < 24 || olc.k >= KADEME.length) return; olc.once = ort; const a = KADEME[olc.k++]; Object.assign(kalite, a); kalite.ad = 'kademe ' + olc.k; if (a.golge) { G.shadow.mapSize.set(a.golge, a.golge); G.shadow.map && G.shadow.map.dispose(); G.shadow.map = null; } boyut(...boyutXY);
}

/* ---------- yükleme ---------- */
export async function yukle(tuval, ilerle) {
  R = new T.WebGLRenderer({ canvas: tuval, antialias: false, alpha: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.info.autoReset = true;
  let n = 0; const TOP = 7, say = p => p.then(x => { ilerle(++n / TOP); return x; }), gl = new GLTFLoader(), tl = new T.TextureLoader();
  const dk = a => say(tl.loadAsync('doku/' + a + '.webp')).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.flipY = false; return t; });
  const [mo, ce, so, rz, ct, de, tzd] = await Promise.all([say(gl.loadAsync('model/motor.glb')), say(gl.loadAsync('model/cevre.glb')), say(gl.loadAsync('model/solucan.glb')), dk('ruzgar'), dk('catlak'), dk('deri'), say(tl.loadAsync('doku/toz.webp'))]);
  for (const g of [mo, ce, so]) g.scene.traverse(o => { if (o.isMesh) { MOD[o.name] = o; const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 4; m.aoMapIntensity = 1; } });
  boyaYamasi(MOD.kaya1.material, 'vec3(1.)'); boyaYamasi(MOD.bas.material, 'vec3(1.)'); deriD = de;
  dom = gokKur(); havaKur(); zeminKur(rz, ct); alevKur(); manzaraKur(); tozKur(tzd); islemKur();
}
