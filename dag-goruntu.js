/* Yağmurlu Dağ: görüntü. Oyun kuralları dag.js, yol ve arazi dag-yol.js, orman dag-orman.js içinde.
   Çizim sırası: A (yol hariç dünya) → B (A + ıslak yol, yansımalar A'dan okunur) → sis (küçük boy) → C (B + sis + yağmur) → parlama → renk → kenar yumuşatma */
import * as T from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import * as Y from './dag-yol.js';
import { ormanKur, ormanGuncel } from './dag-orman.js';
import { yagmurKur, yagmurGuncel, parcacik } from './dag-yagmur.js';
export const S = new T.Scene(), YOL = new T.Scene(), K = new T.PerspectiveCamera(60, 9 / 16, .4, 2400);
export let R; const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
export const kalite = { olcek: 1, adim: 14, yans: 24, sis: 3, yagmur: 1, ad: 'tam' };
const v3 = (x, y, z) => new T.Vector3(x, y, z), v4 = (...a) => new T.Vector4(...a);

/* ---------- bütün gölgelendiricilerin paylaştığı değerler ---------- */
export const U = {
  uT: { value: 0 }, uKam: { value: v3() }, uGok: { value: null }, uG3: { value: null }, uZemin: { value: null }, uKaya: { value: null }, uKayaN: { value: null }, uDal: { value: null }, uAsf: { value: null }, uDamla: { value: null },
  uSH: { value: [...Array(9)].map(() => v3()) }, uGun: { value: v3(-.47, .42, -.81).normalize() }, uGunR: { value: new T.Color(.50, .50, .48) }, uSisR: { value: new T.Color(.34, .39, .44) },
  uAr: { value: [...Array(6)].map(() => v4()) }, uYon: { value: [...Array(6)].map(() => v4(0, 0, 0, 0)) },      // araba: konum + yön açısı; yön (x,z), fren, far gücü
  uVP: { value: new T.Matrix4() }, uTV: { value: new T.Matrix4() }, uTP: { value: new T.Matrix4() }, uBoy: { value: new T.Vector2() }, uNF: { value: new T.Vector2() },
};
export const ORT = `
precision highp float; precision highp sampler3D;
uniform float uT; uniform vec3 uKam, uGun, uGunR, uSisR, uSH[9]; uniform vec4 uAr[6], uYon[6]; uniform sampler3D uG3;
float doy(float x){return clamp(x,0.,1.);}
vec3 sh(vec3 n){return max(vec3(0),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y));}
vec3 gunes(vec3 n){return uGunR*doy(dot(n,uGun)*.8+.2);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* farlar ve stoplar: gerçek ışık yerine hesapla; bütün arabalar */
vec3 farlar(vec3 p,vec3 n){ vec3 t=vec3(0);
  for(int i=0;i<6;i++){ vec3 a=uAr[i].xyz; vec3 q=p-a; float uz=dot(q,q); if(uz>6400.) continue; vec3 f=vec3(uYon[i].x,0,uYon[i].y);
    vec3 L=q-f*2.1-vec3(0,.62,0); float d=length(L); vec3 l=L/max(d,.01); float k=smoothstep(.86,.985,dot(l,normalize(f-vec3(0,.05,0))))*smoothstep(.10,-.03,l.y);
    t+=vec3(1.,.93,.80)*uYon[i].w*k*26./(d*d+26.)*(.18+.82*doy(dot(n,-l)))*exp(-d*.022);
    L=q+f*2.25-vec3(0,.80,0); d=length(L); l=L/max(d,.01); t+=vec3(1.,.035,.015)*(.16+uYon[i].z*.9)*smoothstep(-.1,.75,dot(l,-f))/(d*d+.7)*(.25+.75*doy(dot(n,-l))); }
  return t; }
/* sis yoğunluğunun kabası (yansıma gibi ucuz yerler için) */
float sisUz(float d){return 1.-exp(-d*.0011);}
`;
const GOKF = `uniform sampler2D uGok; vec3 gok(vec3 d){ float y=asin(clamp(d.y,-1.,1.)),e=(1.5707963-y)/3.1415927*1024./560.; vec2 u=vec2(atan(d.x,-d.z)/6.2831853+.5+.14,1.-min(e,.995)); vec3 c=texture2D(uGok,u).rgb; c=pow(c,vec3(2.4))*6.; return c; }`;
const ucgen = new T.BufferGeometry(); ucgen.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); ucgen.boundingSphere = new T.Sphere(v3(), 1e9);
const KOSE = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }';
const tam = (frag, un = {}, ek = {}) => { const m = new T.Mesh(ucgen, new T.ShaderMaterial({ vertexShader: KOSE, fragmentShader: ORT + 'varying vec2 vU;\n' + frag, uniforms: { ...U, ...un }, depthTest: false, depthWrite: false, toneMapped: false, ...ek })); m.frustumCulled = false; return m; };
const kamO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/* ---------- standart malzemelere ek: farların ışığı, damlalar, köşe karartması ---------- */
export function isikli(m, ek = {}) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, ek.un || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP,vDN,vLP,vLN;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.); vec3 n=objectNormal; vLP=position; vLN=normal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
      #endif
      vDP=(modelMatrix*q).xyz; vDN=mat3(modelMatrix)*n; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP,vDN,vLP,vLN; uniform sampler2D uDamla;\n' + ORT.replace('precision highp float;', '') + (ek.bas || ''))
      .replace('#include <color_fragment>', (ek.renk || '#include <color_fragment>')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (ek.normal || ''))
      .replace('#include <clearcoat_normal_fragment_maps>', '\n#ifdef USE_CLEARCOAT\n clearcoatNormal=normal;\n#endif\n').replace('#include <opaque_fragment>', `float gk=${ek.ao ? 'vColor.r' : '1.'}; reflectedLight.indirectSpecular*=mix(1.,gk*gk,.9); outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular+totalEmissiveRadiance;
      #ifdef USE_CLEARCOAT
        outgoingLight=outgoingLight*(1.-material.clearcoat*Fcc)+(clearcoatSpecularDirect+clearcoatSpecularIndirect*mix(1.,gk*gk,.9))*material.clearcoat;
      #endif
      outgoingLight=min(outgoingLight,vec3(18.));
      outgoingLight+=diffuseColor.rgb*farlar(vDP,normalize(vDN))*${ek.far ?? '1.'}; ${ek.son || ''}
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => ek.ad || 'i'; m.fog = false; return m;
}

/* ---------- yol boyunca şerit ---------- */
export function serit(us, yuk, s0, s1, ad = 2) {
  const n = Math.round((s1 - s0) / ad), m = us.length, P = new Float32Array((n + 1) * m * 3), Q = new Float32Array((n + 1) * m * 2), I = [], o = {};
  for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) { const s = s0 + i * ad, u = us[k], q = i * m + k; Y.nokta(s, u, o); P[q * 3] = o.x; P[q * 3 + 1] = yuk ? yuk(s, k, o) : o.y; P[q * 3 + 2] = o.z; Q[q * 2] = u; Q[q * 2 + 1] = s; if (i < n && k < m - 1) I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/* ---------- arazi ---------- */
const H = 8, KEN = [5.6, 6.4, 7.3, 8.3, 9.3, 10.6, 12.2, 14.2, 17, 20.5, 25, 30, 36], IZ = { };      // KEN: yol kenarı şeridinin yana örnekleri
function araziHesap() {
  const [a, b, c, d] = Y.kutu(), p = 620, x0 = a - p, z0 = c - p, w = Math.ceil((b - a + 2 * p) / H), h = Math.ceil((d - c + 2 * p) / H), y = new Float32Array((w + 1) * (h + 1)), uz = new Float32Array((w + 1) * (h + 1)), q = {};
  for (let j = 0, n = 0; j <= h; j++) for (let i = 0; i <= w; i++, n++) { Y.arazi(x0 + i * H, z0 + j * H, q); y[n] = q.y; uz[n] = q.uz; } Object.assign(IZ, { x0, z0, w, h, y, uz });
  const n = Math.round((Y.SON - Y.BAS) / 2) + 1, m = KEN.length; IZ.ken = [-1, 1].map(s => { const e = new Float32Array(n * m), o = {}; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const S = Y.BAS + i * 2; Y.nokta(S, s * KEN[k], o); if (k < 3) { e[i * m + k] = o.y - [.3, .3, .05][k]; continue; } const y = Y.arazi(o.x, o.z, q).y, eg = sinir(Y.yan(S) * s * 2 - .2, 0, 1), d = KEN[k] - 7.3, zf = sinir(d / 2.5, 0, 1) * sinir((36 - KEN[k]) / 9, 0, 1);      // kayalık: çıkıntılar, basamaklar
      const r1 = Y.fbm(o.x * .085 + 50, o.z * .085 + y * .06, 3), r2 = Y.fbm(o.x * .31, o.z * .31 + y * .2, 2), b = Math.abs(2 * r1 - 1); e[i * m + k] = y + zf * eg * ((.34 - b) * 5.2 + (r2 - .5) * 2.1) + zf * (1 - eg) * (r1 - .5) * 1.4; } return e; });
}
export const yer = (x, z, o = {}) => { const fx = sinir((x - IZ.x0) / H, 0, IZ.w - 1.001), fz = sinir((z - IZ.z0) / H, 0, IZ.h - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, n = j * (IZ.w + 1) + i, m = IZ.w + 1, g = t => { const a = t[n], b = t[n + 1], c = t[n + m], d = t[n + m + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }; o.y = g(IZ.y); o.uz = g(IZ.uz); o.eg = Math.hypot(IZ.y[n + 1] - IZ.y[n], IZ.y[n + m] - IZ.y[n]) / H; return o; };
export const kenarY = (yn, s, u) => { const e = IZ.ken[yn > 0 ? 1 : 0], m = KEN.length, f = sinir((s - Y.BAS) / 2, 0, e.length / m - 1.001), i = f | 0, a = f - i; let k = 0; while (k < m - 2 && KEN[k + 1] < u) k++; const b = sinir((u - KEN[k]) / (KEN[k + 1] - KEN[k]), 0, 1), q = i * m + k; return (e[q] * (1 - b) + e[q + 1] * b) * (1 - a) + (e[q + m] * (1 - b) + e[q + m + 1] * b) * a; };
const parcalar = [];
function araziYap() {
  const mt = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP,vN; varying float vU; attribute float yu; void main(){ vP=position; vN=normal; vU=yu; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: ORT + `varying vec3 vP,vN; varying float vU; uniform sampler2D uZemin,uKaya,uKayaN;
    void main(){ vec3 n=normalize(vN); float d=distance(vP,uKam); vec2 b=abs(n.zx)+.001; b*=b; b/=b.x+b.y; float gr=texture(uG3,vP*.011).r, g2=texture(uG3,vP*.047+.3).r;
      vec2 u1=vec2(vP.x,vP.y*1.05)*.111,u2=vec2(vP.z,vP.y*1.05)*.111+.37; vec3 k=texture2D(uKaya,u1).rgb*b.x+texture2D(uKaya,u2).rgb*b.y; vec3 kn=(texture2D(uKayaN,u1).rgb-.5)*b.x+(texture2D(uKayaN,u2).rgb-.5)*b.y;
      vec2 ub=(b.x>b.y?u1:u2)*.23+.1; vec3 ku=texture2D(uKaya,ub).rgb, kb=texture2D(uKayaN,ub).rgb-.5; k=mix(vec3(.085,.080,.073),k*k*1.15,.62)*(.45+2.6*ku.g); kn=kn*.75+kb*1.3; { float ak=texture(uG3,vP*vec3(.21,.018,.21)).r, by=texture(uG3,vP*vec3(.035,.09,.035)+.6).r; k*=mix(1.,.42,smoothstep(.52,.72,ak)); k*=.68+.65*by; } k=mix(k,k*vec3(1.25,1.02,.78),smoothstep(.45,.75,gr)); vec3 z=texture2D(uZemin,vP.xz*.2).rgb; z*=z; vec3 z2=texture2D(uZemin,vP.zx*.037+.2).rgb; z*=.55+z2*2.2;
      float e=1.-n.y; float kay=smoothstep(.25,.44,e+(gr-.5)*.28+(g2-.5)*.16+kn.z*.12); vec3 c=mix(z*mix(vec3(1.25,1.1,.8),vec3(.8,1.05,.75),gr),k*1.25,kay);
      float ck=smoothstep(8.6,7.2,vU+(g2-.5)*1.6); vec3 cak=vec3(.085,.082,.075)*(.45+1.3*texture2D(uKaya,vP.xz*.9).g)*(.7+g2*.6); c=mix(c,cak,ck*(1.-kay));       // yol kenarı çakılı
      c*=mix(1.,.62,smoothstep(40.,140.,vU)*(1.-kay)); c=mix(c,vec3(.030,.040,.022)*(.5+1.1*g2),smoothstep(150.,420.,vU)*.75); { float uzk=smoothstep(140.,420.,d); float tp=texture(uG3,vP*vec3(.085,.05,.085)).r, ty=texture(uG3,vP*vec3(.019,.011,.019)+.4).r; c*=mix(1.,.35+1.5*smoothstep(.30,.72,tp*.6+ty*.4),uzk); c=mix(c,vec3(.10,.10,.095)*(.5+ty),uzk*smoothstep(.30,.48,1.-n.y)*.7); }       // ormanın altı koyu
      float yk=smoothstep(160.,20.,d); vec3 tx=vec3(-n.z,0,n.x); tx=normalize(tx+1e-4); vec3 ty=cross(n,tx); vec3 N=normalize(n+(tx*kn.x+ty*kn.y)*1.5*kay*yk);
      vec3 L=sh(N)*mix(.62,1.,doy(n.y))+gunes(N); vec3 o=c*L; vec3 V=normalize(uKam-vP); float F=pow(1.-doy(dot(N,V)),5.); o+=sh(reflect(-V,N))*(.02+.30*F)*mix(.35,1.,kay)*yk;      // ıslak parıltı
      o+=c*farlar(vP,N)*1.3; gl_FragColor=vec4(o,1.); }` });
  const { w, h, y, uz, x0, z0 } = IZ, DZ = 24, DX = Math.ceil(w / 3), m = w + 1, ekle = g => { const o = new T.Mesh(g, mt); o.matrixAutoUpdate = false; g.computeBoundingSphere(); S.add(o); parcalar.push(o); return o; };
  const yy = n => y[n] - (uz[n] < 31 ? 3.5 : 0);
  for (let j0 = 0; j0 < h; j0 += DZ) for (let i0 = 0; i0 < w; i0 += DX) { const a = Math.min(DX, w - i0), b = Math.min(DZ, h - j0), P = [], Nn = [], uu = [], I = [];
    for (let j = j0; j <= j0 + b; j++) for (let i = i0; i <= i0 + a; i++) { const n = j * m + i, l = y[n - (i ? 1 : 0)], r = y[n + (i < w ? 1 : 0)], t = y[n - (j ? m : 0)], e = y[n + (j < h ? m : 0)], nx = l - r, nz = t - e, q = Math.hypot(nx, 2 * H, nz); P.push(x0 + i * H, yy(n), z0 + j * H); Nn.push(nx / q, 2 * H / q, nz / q); uu.push(uz[n]); if (i < i0 + a && j < j0 + b) { const k = (j - j0) * (a + 1) + i - i0; I.push(k, k + a + 1, k + 1, k + 1, k + a + 1, k + a + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('yu', new T.Float32BufferAttribute(uu, 1)); g.setIndex(I); ekle(g); }
  const m2 = KEN.length; for (const s of [-1, 1]) { const e = IZ.ken[s > 0 ? 1 : 0]; for (let a = Y.BAS; a < Y.SON - 1; a += 180) { const b = Math.min(Y.SON, a + 180), a1 = Math.max(Y.BAS, a - 2), b1 = Math.min(Y.SON, b + 2), us = s > 0 ? KEN : [...KEN].reverse().map(x => -x), g = serit(us, (S, k) => { const q = s > 0 ? k : m2 - 1 - k; return e[Math.round((S - Y.BAS) / 2) * m2 + q] - (q === m2 - 1 ? 2.5 : 0); }, a1, b1); const uv = g.attributes.uv, yu = new Float32Array(uv.count); for (let i = 0; i < uv.count; i++) yu[i] = Math.abs(uv.getX(i)); g.setAttribute('yu', new T.BufferAttribute(yu, 1)); ekle(g); } }
}

/* ---------- korkuluk, duvar, levhalar, başlangıç ve bitiş ---------- */
function kenarlar(cevre) {
  const dm = new T.Matrix4(), q = {}, celik = isikli(new T.MeshStandardMaterial({ color: 0x8e9498, metalness: .75, roughness: .42, envMap: cevre, side: T.DoubleSide, envMapIntensity: .9 }), { ad: 'celik', far: '.8', bas: '', renk: '{ float g=texture(uG3,vDP*.35).r,h=texture(uG3,vDP*vec3(1.7,.25,1.7)).r; diffuseColor.rgb*=.55+.6*g; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.055,.03),smoothstep(.66,.80,h*.6+g*.4)*.8); }' });
  const tasM = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP,vN; varying vec2 vV; void main(){ vP=position; vN=normal; vV=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', side: T.DoubleSide,
    fragmentShader: ORT + `varying vec3 vP,vN; varying vec2 vV; uniform sampler2D uKaya,uKayaN;
    void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec2 p=vec2(vV.y*1.55,vV.x*3.1); p.x+=.5*mod(floor(p.y),2.)+.15*sin(floor(p.y)*9.); p.x+=.08*sin(p.y*7.+p.x*3.); vec2 h=floor(p),f=fract(p); float r=fract(sin(dot(h,vec2(12.98,78.23)))*43758.5); vec2 e=min(f,1.-f)*vec2(1.,.5); float d=min(e.x,e.y), uz=distance(vP,uKam); float a=mix(smoothstep(.0,.055,d),.9,smoothstep(20.,70.,uz));
      vec3 c=texture2D(uKaya,vec2(vV.y*.35,vV.x*.35+r)).rgb; c*=c; c=c*(1.1+r*1.5)*mix(.22,1.,a); float yo=smoothstep(.5,.72,texture(uG3,vP*.16).r+.18*n.y); c=mix(c,vec3(.035,.045,.012),yo*.75); n=normalize(n+vec3(0,(f.y-.5)*.35,0)*a);
      vec3 V=normalize(uKam-vP); float F=pow(1.-doy(dot(n,V)),5.); gl_FragColor=vec4(c*(sh(n)*mix(.55,1.,doy(vV.x*1.6))+gunes(n))+sh(reflect(-V,n))*(.02+.25*F)+c*farlar(vP,n)*1.2,1.); }` });
  const dir = [], yans = [], ok = []; let i0;
  for (const s of [-1, 1]) for (let a = Y.BAS; a < Y.SON - 8; a += 120) {
    const b = Math.min(Y.SON - 2, a + 120), duvar = x => Y.yan(x) * s > -.12, ray = x => Y.yan(x) * s < .12;
    for (const [f, pr, mt] of [[ray, [[7.34, .46], [7.24, .50], [7.24, .56], [7.33, .61], [7.33, .65], [7.24, .70], [7.24, .76], [7.34, .80]], celik], [duvar, [[7.20, -.3], [7.26, .50], [7.28, .58], [7.34, .62], [7.66, .62], [7.74, .5], [7.80, -.3]], tasM]]) {
      let x = a; while (x < b) { while (x < b && !f(x)) x += 2; const c = x; while (x < b && f(x)) x += 2; if (x - c < 2) continue; const g = serit(pr.map(p => s * p[0]), null, c, x), P = g.attributes.position, uv = g.attributes.uv; let t = 0; for (let i = 0; i < P.count; i++) { const k = i % pr.length; Y.nokta(uv.getY(i), s * 7.2, q); P.setY(i, q.y + pr[k][1]); if (!k) t = 0; else t += Math.hypot(pr[k][0] - pr[k - 1][0], pr[k][1] - pr[k - 1][1]); uv.setX(i, t); } if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; } g.computeVertexNormals(); g.computeBoundingSphere(); const o = new T.Mesh(g, mt); o.matrixAutoUpdate = false; S.add(o); parcalar.push(o); } }
  }
  const mat = (s, u, y, don = 0) => { Y.nokta(s, u, q); const y0 = q.y; return new T.Matrix4().makeRotationY(-q.a + don).setPosition(q.x, y0 + y, q.z); };
  for (let s = Y.BAS + 2; s < Y.SON - 8; s += 4) for (const n of [-1, 1]) if (Y.yan(s) * n < .12) { dir.push(mat(s, n * 7.42, .30)); if (s % 12 < 4) yans.push(mat(s, n * 7.30, .88)); }
  for (let s = 60; s < Y.BOY; s += 10) { const k = Y.egri(s); if (Math.abs(k) > .0062) { const n = -Math.sign(k); ok.push([mat(s, n * 8.15, 0), n]); } }
  const cok = (g, mt, l, ayri = 220) => { const kv = {}; for (const m of l) (kv[Math.floor(m.elements[14] / ayri)] ||= []).push(m); for (const k in kv) { const o = new T.InstancedMesh(g, mt, kv[k].length); kv[k].forEach((m, i) => o.setMatrixAt(i, m)); o.computeBoundingSphere(); o.matrixAutoUpdate = false; S.add(o); parcalar.push(o); } };
  cok(new T.BoxGeometry(.07, 1.02, .13), celik, dir); const par = new T.MeshBasicMaterial({ color: new T.Color(1.3, .42, .08) }); cok(new T.BoxGeometry(.10, .10, .035), par, yans);
  const tv = document.createElement('canvas'); tv.width = tv.height = 128; const c = tv.getContext('2d'); c.fillStyle = '#15161a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f2c31b'; c.beginPath(); c.moveTo(22, 8); c.lineTo(62, 8); c.lineTo(110, 64); c.lineTo(62, 120); c.lineTo(22, 120); c.lineTo(70, 64); c.fill(); const dt = new T.CanvasTexture(tv); dt.colorSpace = T.SRGBColorSpace; dt.anisotropy = 4;
  for (const n of [-1, 1]) { const g = new T.PlaneGeometry(.78, .78); if (n > 0) for (let i = 0; i < 4; i++) g.attributes.uv.setX(i, 1 - g.attributes.uv.getX(i)); cok(g, isikli(new T.MeshStandardMaterial({ map: dt, roughness: .35, envMap: cevre, side: T.DoubleSide }), { ad: 'levha', far: '3.' }), ok.filter(o => o[1] === n).map(o => o[0].clone().multiply(dm.makeTranslation(0, 1.55, .06)))); } cok(new T.CylinderGeometry(.035, .035, 2.2, 8), celik, ok.map(o => o[0].clone().multiply(dm.makeTranslation(0, .85, 0))));
  for (const [s, yz, rk] of [[6, 'BAŞLA', '#0e5fc4'], [Y.BOY, 'BİTİŞ', '#c4161c']]) {      // takın ayakları bariyerin dışında
    const g = new T.Group(); Y.nokta(s, 0, q); g.position.set(q.x, q.y, q.z); g.rotation.y = -q.a; const k = (x, y, w, h, d) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), celik); o.position.set(x, y, 0); g.add(o); }; for (const n of [-1, 1]) { for (const e of [-.3, .3]) k(n * 8.3 + e, 2.9, .09, 7.4, .09); for (let y = 0; y < 7; y++) { const o = new T.Mesh(new T.BoxGeometry(.05, .8, .05), celik); o.position.set(n * 8.3, y + .2, 0); o.rotation.z = y % 2 ? .75 : -.75; g.add(o); } }
    const t2 = document.createElement('canvas'); t2.width = 1024; t2.height = 96; const e = t2.getContext('2d'); e.fillStyle = rk; e.fillRect(0, 0, 1024, 96); for (let i = 0; i < 22; i++) for (let j = 0; j < 6; j++) { e.fillStyle = (i + j) & 1 ? '#f4f4f4' : '#111'; const w = 16; e.fillRect(i < 11 ? i * w : 1024 - (i - 10) * w, j * w, w, w); } e.fillStyle = '#fff'; e.font = '900 74px system-ui, sans-serif'; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(yz, 512, 52); const tt = new T.CanvasTexture(t2); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 8;
    const o = new T.Mesh(new T.BoxGeometry(17.2, 1.5, .25), isikli(new T.MeshStandardMaterial({ map: tt, roughness: .5, envMap: cevre, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: .25 }), { ad: 'tak', far: '1.' })); o.position.set(0, 6.0, 0); g.add(o); S.add(g); }
}

/* ---------- ıslak yol: yansımalar ekrandan (A) okunur ---------- */
function yolYap() {
  const mt = new T.ShaderMaterial({ uniforms: { ...U, tA: { value: null }, tD: { value: null }, uYans: { value: kalite.yans } }, vertexShader: 'varying vec3 vP,vN; varying vec2 vV; void main(){ vP=position; vN=normal; vV=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: ORT + GOKF + `varying vec3 vP,vN; varying vec2 vV; uniform sampler2D tA,tD,uAsf; uniform int uYans; uniform mat4 uVP; uniform vec2 uBoy,uNF;
    float uzak(float z){ z=z*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
    vec2 halka(vec2 p,float t){ vec2 h=floor(p),f=fract(p)-.5; vec3 r=fract(sin(vec3(dot(h,vec2(127.1,311.7)),dot(h,vec2(269.5,183.3)),dot(h,vec2(419.2,371.9))))*43758.5453); float q=fract(t*1.25+r.z); vec2 d=f-(r.xy-.5)*.42; float l=length(d),w=l-q*.34; return d/max(l,.01)*sin(w*62.)*exp(-w*w*900.)*(1.-q)*(1.-q)*step(r.x+r.y,1.55); }
    void main(){ vec3 g=uKam-vP; float d=length(g); vec3 V=g/d; float au=abs(vV.x); vec3 n0=normalize(vN);
      float b1=texture(uG3,vec3(vP.xz*.021,.2)).r,b2=texture(uG3,vec3(vP.xz*.11,.7)).r,b3=texture(uG3,vec3(vV.x*.16,vV.y*.012,.4)).r;
      float iz=exp(-pow((abs(au-2.35)-.80)/.34,2.)); float su=smoothstep(.50,.67,b1*.62+b2*.25+b3*.14+iz*.085+smoothstep(4.4,5.6,au)*.05);      // su birikintisi: çukurlar, teker izleri, kenarlar
      vec3 as=texture2D(uAsf,vP.xz*.3846).rgb; float ya=smoothstep(38.,6.,d); vec2 an=(as.xy-.502)*ya*(1.-su*.96);
      vec3 c=vec3(.030,.031,.034)*(.55+.9*mix(.5,as.b,ya))*(.75+.5*b2); c*=1.-iz*.18; float ek=smoothstep(.022,.008,abs(vV.x-.9-.35*sin(vV.y*.021)+(b2-.5)*.5))*smoothstep(.50,.56,b1); c*=1.-.6*ek*ya;
      float fw=max(fwidth(vV.x)*.75,.004); float ky=1.-smoothstep(.055-fw,.055+fw,abs(au-5.18)); float kes=step(.5,fract(vV.y/9.)); float so=(1.-smoothstep(.05-fw,.05+fw,abs(au-.13))); float asin_=smoothstep(.30,.50,as.b*.5*ya+b2*.5+.14); c=mix(c,vec3(.42,.43,.42),ky*asin_*.85); c=mix(c,vec3(.50,.25,.018),so*asin_*.85);
      for(int i=0;i<2;i++){ float s0=i==0?6.:${Y.BOY}.; if(abs(vV.y-s0)<1.2&&au<5.1){ float q=mod(floor(vV.x/.6)+floor((vV.y-s0)/.6),2.); c=mix(c,vec3(.5),q*.8); } }
      vec3 N=n0; float yh=smoothstep(26.,5.,d); if(yh>0.){ vec2 r=halka(vP.xz*3.1,uT)+halka(vP.zx*4.3+7.3,uT+.37)*.8; N=normalize(N+vec3(r.x,0,r.y)*yh*mix(.05,.20,su)); }
      vec2 du=vec2(texture(uG3,vec3(vP.xz*.55,uT*.35)).r,texture(uG3,vec3(vP.zx*.55+.5,uT*.35)).r)-.5; N=normalize(N+vec3(du.x,0,du.y)*.030*smoothstep(90.,15.,d)); float cak=smoothstep(6.15,6.95,au+(b2-.5)*.9)*(1.-su*.6); c=mix(c,vec3(.075,.072,.066)*(.4+1.2*as.b),cak); vec3 Ny=N; N=normalize(N+vec3(an.x,0,-an.y)*(.40+cak*.5)); float go=1.;
      for(int i=0;i<6;i++){ vec3 q=vP-uAr[i].xyz; if(dot(q,q)>40.) continue; vec2 f=uYon[i].xy; vec2 l=vec2(dot(q.xz,vec2(-f.y,f.x)),dot(q.xz,f)); vec2 k=abs(l)-vec2(.62,1.75); float m=length(max(k,0.))+min(max(k.x,k.y),0.); go*=.12+.88*smoothstep(-.75,1.35,m); }
      float gd=smoothstep(7.25,6.6,au)*.4+.6; vec3 dif=c*(1.-su*.45)*((sh(N)+gunes(N))*go*gd+farlar(vP,N)*2.2);
      /* yansıma ışını */
      float nv=doy(dot(N,V)); vec3 Rr=reflect(-V,Ny); Rr.y=max(Rr.y,.012); Rr=normalize(Rr); float kaba=mix(.34,.03,su); float F=.02+.98*pow(1.-doy(dot(n0,V)),5.)*mix(.66,.96,su)*(1.-cak*.75);
      vec3 yn=vec3(0); float top=0.; 
      { float j=ign(gl_FragCoord.xy); float t=.30+.12*j, on=0., ok=0., guv=1.; vec2 uv=vec2(0); vec3 p=vP+n0*.02;
        for(int i=0;i<24;i++){ if(i>=uYans) break; vec3 q=p+Rr*t; vec4 h=uVP*vec4(q,1.); uv=h.xy/h.w*.5+.5; if(h.w<.1||uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.) { ok=-1.; break; } float z=uzak(texture2D(tD,uv).r); float fa=h.w-z; if(fa>0.&&fa<max(1.6,(t-on)*2.6)&&z<900.){ float a=on,b=t; for(int k=0;k<5;k++){ float m=(a+b)*.5; h=uVP*vec4(p+Rr*m,1.); uv=h.xy/h.w*.5+.5; if(h.w>uzak(texture2D(tD,uv).r)) b=m; else a=m; } h=uVP*vec4(p+Rr*b,1.); guv=smoothstep(1.,.25,abs(h.w-uzak(texture2D(tD,h.xy/h.w*.5+.5).r))/(.30+h.w*.016)); if(guv>.3){ ok=1.; t=b; break; } guv=1.; } on=t; t*=1.27; }
        float ke=1.; float gol=mix(.10,1.,smoothstep(.25,.97,go)); vec3 gk=gol*mix(gok(normalize(vec3(Rr.x,max(Rr.y,.03),Rr.z)))*.9,uSisR,smoothstep(.45,.02,Rr.y)*.75);
        if(ok<0.){ yn=gk; } else { if(ok<.5){ vec4 h=uVP*vec4(p+Rr*420.,1.); uv=h.xy/h.w*.5+.5; t=420.; ok=h.w>0.?1.:0.; } ke=ok*guv*(1.-(1.-su)*smoothstep(1.,14.,t)*(1.-step(400.,t))*.45)*smoothstep(0.,.07,uv.x)*smoothstep(1.,.93,uv.x)*smoothstep(1.,.90,uv.y);
          float lod=log2(1.+kaba*min(t,40.)/max(d+t,1.)*uBoy.y*.32); vec3 s=vec3(0); float w=0.; for(int k=-3;k<=3;k++){ float a=float(k)/3.; float g=exp(-a*a*1.6); vec2 q=uv+vec2(an.x*.05,an.y*.09)*smoothstep(1.,8.,t)+vec2(sin(a*9.+1.)*kaba*(.010+.05*min(t,8.)/(d+4.)),a*kaba*(.055+.05*min(t,30.)/(d+4.))); s+=min(texture2D(tA,clamp(q,.002,.998),lod).rgb,vec3(14.))*g; w+=g; } s/=w; s=mix(s,uSisR,sisUz(d+t)*.9); yn=mix(gk,s,ke); } }
      for(int i=0;i<6;i++){ vec3 q=uAr[i].xyz-vP; if(dot(q,q)>8100.) continue; vec3 f=vec3(uYon[i].x,0,uYon[i].y),sa=vec3(-f.z,0,f.x); if(dot(q-f*2.2,f)<-.05) continue;      // stop lambalarının ıslak yolda uzayan izi
        for(int k=-1;k<2;k+=2){ vec3 L=q-f*2.25+vec3(0,.80,0)+sa*float(k)*.52; float l=length(L); L/=l; vec3 h=normalize(L+V); vec3 hn=h-N*dot(h,N); float yn2=dot(hn,normalize(cross(N,V)+1e-4)), bo=dot(hn,normalize(V-N*dot(V,N)+1e-4)); float a2=mix(.034,.024,su); float D=exp(-(yn2*yn2/(a2*a2*.5)+bo*bo/(a2*a2*26.))*.5); dif+=vec3(1.,.045,.02)*D*(1.35+6.*uYon[i].z)*(.05+.95*pow(1.-doy(dot(h,V)),5.))*1.6/(1.+l*.05); } }
      float sg=mix(.42,1.,go); vec3 H=normalize(uGun+V); float gs=pow(doy(dot(N,H)),mix(60.,500.,su))*mix(.4,3.,su); vec3 o=dif*(1.-F)+yn*F*sg+uGunR*gs*.25*go; gl_FragColor=vec4(o,1.); }`, side: T.DoubleSide });
  const us = [-5.6, -4.6, -3.4, -2.2, -1, 0, 1, 2.2, 3.4, 4.6, 5.6], us2 = [-7.1, ...us, 7.1]; for (let a = Y.BAS; a < Y.SON - 1; a += 180) { const g = serit(us2, null, a, Math.min(Y.SON, a + 180)); g.computeBoundingSphere(); const o = new T.Mesh(g, mt); o.matrixAutoUpdate = false; YOL.add(o); } return mt;
}

/* ---------- araba ---------- */
const MOD = {}; let cevre, carMat;
function arabaMalzeme() {
  const E = { envMap: cevre, vertexColors: true }, st = o => new T.MeshStandardMaterial({ ...E, ...o }), DAM = k => `{ vec3 a=abs(vLN); vec2 u=a.x>a.y&&a.x>a.z?vLP.zy:a.y>a.z?vLP.xz:vLP.xy; vec3 w=texture2D(uDamla,u*3.1).rgb; float m=smoothstep(.15,.6,w.b); vec3 b=vec3((w.xy-.502)*m*${k},0.); b*=smoothstep(26.,5.,length(vViewPosition)); normal=normalize(normal+b); }`;
  const boya = c => isikli(new T.MeshPhysicalMaterial({ ...E, color: c, metalness: .35, roughness: .38, clearcoat: 1, clearcoatRoughness: .04, map: null }), { ad: 'boya', ao: 1, normal: DAM('1.1') });
  const govde = (c, serit) => { const m = new T.MeshPhysicalMaterial({ ...E, color: c, metalness: .35, roughness: .38, clearcoat: 1, clearcoatRoughness: .04 }); m.userData.s = { value: new T.Color(serit) }; m.userData.v = { value: 0 }; m.defines = { ...m.defines, USE_UV: '' }; return isikli(m, { ad: 'govde', ao: 1, un: { uMas: { value: MOD.maske }, uSer: m.userData.s, uSv: m.userData.v }, bas: 'uniform sampler2D uMas; uniform vec3 uSer; uniform float uSv;',
    renk: '#include <color_fragment>\n vec3 ms=texture2D(uMas,vUv).rgb; vec2 fw=clamp(fwidth(ms.rg),.02,.5); float cam=smoothstep(.5-fw.x,.5+fw.x,ms.r), si=smoothstep(.45-fw.y,.45+fw.y,ms.g)*(1.-cam); diffuseColor.rgb=mix(diffuseColor.rgb,uSer*vColor.r,smoothstep(.3,.7,ms.b)*uSv); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),max(cam,si));',
    normal: DAM('1.1') }); };
  const o = { siyah: isikli(st({ color: 0x08090a, roughness: .6, envMapIntensity: .55 }), { ad: 'duz', ao: 1 }), krom: isikli(st({ color: 0xc8ccd0, metalness: 1, roughness: .16 }), { ad: 'duz', ao: 1 }), lastik: isikli(st({ color: 0x0c0c0d, roughness: .62 }), { ad: 'lastik', ao: 1, normal: '{ float r=length(vLP.yz); if(r>.325){ float a=atan(vLP.z,vLP.y)*26.; float x=vLP.x*30.; float g=smoothstep(.75,1.,abs(sin(a+abs(x)*1.1)))+smoothstep(.82,1.,abs(cos(x*1.55))); diffuseColor.rgb*=1.-.75*min(g,1.); } else if(abs(vLP.x)>.09&&r>.24){ diffuseColor.rgb*=1.+.5*step(.72,sin(r*420.)); } }' }), jant: isikli(st({ color: 0x3a3d42, metalness: .9, roughness: .28 }), { ad: 'duz', ao: 1 }), disk: isikli(st({ color: 0x77797c, metalness: 1, roughness: .35 }), { ad: 'duz', ao: 1 }), kaliper: isikli(st({ color: 0xc01810, roughness: .4 }), { ad: 'duz', ao: 1 }), reflektor: isikli(st({ color: 0x8a0806, roughness: .2, emissive: 0x300000 }), { ad: 'duz', ao: 1, far: '4.' }), far: new T.MeshBasicMaterial({ color: new T.Color(5, 4.8, 4.3) }), gunduz: new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.8, 3.1) }), plakaisik: new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.5, 1.25) }) };
  return { o, boya, govde, st };
}
const plaka = y => { const c = document.createElement('canvas'); c.width = 512; c.height = 116; const e = c.getContext('2d'); e.fillStyle = '#eceeee'; e.fillRect(0, 0, 512, 116); e.strokeStyle = '#111'; e.lineWidth = 6; e.strokeRect(5, 5, 502, 106); e.fillStyle = '#1746a8'; e.fillRect(8, 8, 46, 100); e.fillStyle = '#fff'; e.font = '700 26px system-ui'; e.textAlign = 'center'; e.fillText('TR', 31, 98); e.fillStyle = '#111'; e.font = '700 84px "Arial Narrow",system-ui'; e.textBaseline = 'middle'; e.fillText(y, 282, 62, 420); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const arabalar = [];
export function arabaYap(renk) {
  const no = arabalar.length, g = new T.Group(), gv = new T.Group(); g.rotation.order = 'YXZ'; g.add(gv); carMat ||= arabaMalzeme(); const M = carMat, gm = M.govde(renk, '#f2f3f4'), bm = M.boya(renk);
  const stop = new T.MeshBasicMaterial({ color: new T.Color(4.2, .10, .05) }), fren = new T.MeshBasicMaterial({ color: new T.Color(.10, .004, .003) }), pm = isikli(M.st({ vertexColors: false, map: plaka(['34 DAĞ 01', '06 YOL 07', '61 SİS 53', '35 SU 1923', '07 ÇAM 14', '16 KAR 16'][no]), roughness: .4, emissive: 0xffffff, emissiveIntensity: 0 }), { ad: 'plaka' }), sec = { govde: gm, boya: bm, stop, fren, plaka: pm };
  const al = (ad, ust) => { const k = MOD.araba[ad].clone(true); k.position.set(0, 0, 0); k.traverse(o => { if (o.isMesh) { o.material = sec[o.material.name] || M.o[o.material.name] || M.o.siyah; o.frustumCulled = true; } }); ust.add(k); return k; };
  al('govde', gv); al('parca', gv); if (no % 2 === 0) al('kanat', gv); if (no % 3 === 1 || no === 5) gm.userData.v.value = 1;
  const t = []; for (const z of [-1.35, 1.35]) for (const s of [-1, 1]) { const y = new T.Group(); y.position.set(s * .835, .340, z); y.rotation.order = 'YXZ'; const ic = al('teker', y); if (s < 0) ic.rotation.y = Math.PI; const k = al('kaliper', g); k.position.set(s * .835 + (s < 0 ? .02 : -.02), .34, z); if (s < 0) k.rotation.y = Math.PI; g.add(y); t.push(y); }
  S.add(g); const a = { g, t, govde: gv, f: 0, renk(c) { gm.color.set(c); bm.color.set(c); const l = gm.color.getHSL({}).l; gm.userData.s.value.set(l > .6 ? '#15171b' : '#f2f3f4'); }, fren(f) { a.f += (f - a.f) * .35; fren.color.setRGB(.25 + 15 * a.f, .008 + .5 * a.f, .005 + .25 * a.f); stop.color.setRGB(4.2 + 4 * a.f, .10 + .1 * a.f, .05 + .05 * a.f); } }; arabalar.push(a); return a;
}

/* ---------- gökyüzü, gürültü, ekran aşamaları ---------- */
function gurultu3() {
  const N = 48, d = new Uint8Array(N * N * N), ok = [6, 12, 24].map((n, o) => { let t = 11 + o * 97; const a = new Float32Array(n * n * n); for (let i = 0; i < a.length; i++) a[i] = (t = (t * 16807) % 2147483647) / 2147483647; return [n, a, [.55, .3, .15][o]]; }), s = new Float32Array(N * N * N);
  for (const [n, a, g] of ok) { const ix = [], f = []; for (let i = 0; i < N; i++) { const q = i * n / N, k = Math.floor(q), e = q - k; ix.push([k, (k + 1) % n]); f.push(e * e * (3 - 2 * e)); } for (let z = 0, q = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, q++) { const [x0, x1] = ix[x], [y0, y1] = ix[y], [z0, z1] = ix[z], l = (a, b, t) => a + (b - a) * t, h = (i, j, k) => a[(k * n + j) * n + i]; s[q] += g * l(l(l(h(x0, y0, z0), h(x1, y0, z0), f[x]), l(h(x0, y1, z0), h(x1, y1, z0), f[x]), f[y]), l(l(h(x0, y0, z1), h(x1, y0, z1), f[x]), l(h(x0, y1, z1), h(x1, y1, z1), f[x]), f[y]), f[z]); } }
  for (let i = 0; i < s.length; i++) d[i] = sinir((s[i] - .5) * 1.75 + .5, 0, 1) * 255; const t = new T.Data3DTexture(d, N, N, N); t.format = T.RedFormat; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; U.uG3.value = t;
}
function gokSH(im) {      // gökyüzünün ışığı 9 katsayıya indirilir; ağaç, arazi ve taş bundan aydınlanır
  const c = document.createElement('canvas'); c.width = 128; c.height = 35; const e = c.getContext('2d', { willReadFrequently: true }); e.drawImage(im, 0, 0, 128, 35); const p = e.getImageData(0, 0, 128, 35).data, k = [...Array(9)].map(() => [0, 0, 0]); let w = 0;
  for (let j = 0; j < 64; j++) for (let i = 0; i < 128; i++) { const th = (j + .5) / 64 * Math.PI, ph = ((i + .5) / 128 - .5 - .14) * 2 * Math.PI, y = Math.cos(th), x = Math.sin(th) * Math.sin(ph), z = -Math.sin(th) * Math.cos(ph), a = Math.sin(th), q = (Math.min(j, 34) * 128 + i) * 4; w += a; const B = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y]; for (let h = 0; h < 3; h++) { const L = y > -.03 ? (p[q + h] / 255) ** 2.4 * 6 : [.050, .056, .045][h]; for (let b = 0; b < 9; b++) k[b][h] += L * B[b] * a; } }
  const C = [1, 2, 2, 2, 3.75, 3.75, .3125, 3.75, .9375]; k.forEach((v, i) => U.uSH.value[i].set(...v.map(x => x / w * C[i])));
}
const AS = {}, RT = {};
function asamalar() {
  AS.gok = tam(GOKF + 'uniform mat4 uTP,uTV; void main(){ vec4 h=uTP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize((uTV*vec4(h.xyz/h.w,0.)).xyz); vec3 c=gok(d); float l=dot(c,vec3(.3,.6,.1)); c*=mix(.60,1.10,smoothstep(.35,1.3,l))/(1.+.34*l); gl_FragColor=vec4(c,1.); }', {}, { depthTest: true, depthFunc: T.LessEqualDepth }); AS.gok.renderOrder = 50; S.add(AS.gok);
  AS.kop = tam('uniform sampler2D tA,tD; void main(){ gl_FragColor=vec4(texture2D(tA,vU,0.).rgb,1.); gl_FragDepth=texture2D(tD,vU).r; }', { tA: { value: null }, tD: { value: null } }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth }); AS.kop.renderOrder = -10; YOL.add(AS.kop);
  /* hacimli sis: ışın boyunca 3 boyutlu gürültü; vadide yoğun, yukarıda seyrek. Araba ışıklarının sisteki payı ışın üzerinde kapalı biçimde toplanır */
  AS.sis = tam(GOKF + `uniform sampler2D tD; uniform mat4 uTP,uTV; uniform vec2 uNF; uniform float uYer; uniform int uAdim;
    float yog(vec3 p,float t){ float y=p.y-uYer; float a=texture(uG3,p*vec3(.0042,.0075,.0042)+vec3(uT*.004,0,uT*.0022)).r, b=texture(uG3,p*vec3(.017,.026,.017)+vec3(uT*.012,-uT*.004,0)).r; float k=smoothstep(.47,.80,a*.72+b*.28); float al=exp(-max(y+6.,0.)*.022); return (.00014+.00050*al)*exp(-max(y-30.,0.)*.016)+k*.0066*(.10+1.05*al)*smoothstep(8.,70.,t)*exp(-max(y-15.,0.)*.024); }
    float cz(vec3 o,vec3 d,vec3 p,float m,float k){ vec3 q=p-o; float b=dot(q,d),h=sqrt(max(dot(q,q)-b*b,0.)+k); return (atan((m-b)/h)-atan(-b/h))/h; }
    void main(){ float z=texture2D(tD,vU).r; vec4 h=uTP*vec4(vU*2.-1.,z*2.-1.,1.); vec3 v=h.xyz/h.w; float uz=length(v); vec3 d=normalize((uTV*vec4(v,0.)).xyz); if(z>.99999) uz=620.; uz=min(uz,1500.);
      float j=ign(gl_FragCoord.xy), T=1., on=0.; vec3 I=vec3(0); float gu=doy(dot(d,uGun)); vec3 ust=mix(uSisR,gok(normalize(vec3(d.x,max(d.y,.06)+.12,d.z))),.35)*(.92+.55*pow(gu,6.));
      for(int i=0;i<14;i++){ if(i>=uAdim) break; float a=(float(i)+1.)/float(uAdim); float t1=uz*a*a*(.35+.65*a), tt=mix(on,t1,j); float s=yog(uKam+d*tt,tt); float e=exp(-s*(t1-on)); vec3 p=uKam+d*tt; I+=T*(1.-e)*ust*mix(.80,1.06,smoothstep(-40.,45.,p.y-uYer)); T*=e; on=t1; if(T<.01) break; }
      vec3 is=vec3(0); for(int i=0;i<6;i++){ vec3 f=vec3(uYon[i].x,0,uYon[i].y), a=uAr[i].xyz; if(distance(a,uKam)>220.) continue; is+=vec3(1.,.04,.02)*(.0022+.014*uYon[i].z)*cz(uKam,d,a-f*2.5+vec3(0,.8,0),uz,.25); is+=vec3(1.,.93,.8)*.020*uYon[i].w*cz(uKam,d,a+f*5.+vec3(0,.6,0),uz,5.); }
      gl_FragColor=vec4(I+is,T); }`, { tD: { value: null }, uYer: { value: 0 }, uAdim: { value: kalite.adim } });
  AS.bir = tam(`uniform sampler2D tA,tS,tD; uniform vec2 uSb,uNF; float uzak(float z){ z=z*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
    void main(){ float z=uzak(texture2D(tD,vU).r); vec4 t=vec4(0); float w=0.; vec2 p=vU/uSb-.5,b=floor(p),f=p-b; for(int i=-1;i<3;i++) for(int j=-1;j<3;j++){ vec2 o=vec2(float(i),float(j)),u=(b+o+.5)*uSb; vec2 q=abs(o-f); float a=max(0.,2.-q.x)*max(0.,2.-q.y); a*=.002+1./(1.+abs(uzak(texture2D(tD,u).r)-z)/(z*.06+.3)*8.); t+=texture2D(tS,u)*a; w+=a; } t/=w; gl_FragColor=vec4(texture2D(tA,vU).rgb*t.a+t.rgb,1.); }`, { tA: { value: null }, tS: { value: null }, tD: { value: null }, uSb: { value: new T.Vector2() } });
  AS.in = tam('uniform sampler2D tA; uniform vec2 uP; uniform float uIlk; vec3 o(vec2 d){ vec3 c=min(texture2D(tA,vU+d*uP).rgb,vec3(24.)); if(uIlk>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.4,l); c/=1.+l*.05; } return c; } void main(){ vec3 a=o(vec2(0))*4.; a+=o(vec2(-1,-1))+o(vec2(1,-1))+o(vec2(-1,1))+o(vec2(1,1)); gl_FragColor=vec4(a/8.,1.); }', { tA: { value: null }, uP: { value: new T.Vector2() }, uIlk: { value: 0 } });
  AS.cik = tam('uniform sampler2D tA; uniform vec2 uP; uniform float uK; void main(){ vec3 a=vec3(0); a+=texture2D(tA,vU+uP*vec2(-2,0)).rgb+texture2D(tA,vU+uP*vec2(2,0)).rgb+texture2D(tA,vU+uP*vec2(0,2)).rgb+texture2D(tA,vU+uP*vec2(0,-2)).rgb; a+=2.*(texture2D(tA,vU+uP*vec2(1,1)).rgb+texture2D(tA,vU+uP*vec2(-1,1)).rgb+texture2D(tA,vU+uP*vec2(1,-1)).rgb+texture2D(tA,vU+uP*vec2(-1,-1)).rgb); gl_FragColor=vec4(a/12.*uK,1.); }', { tA: { value: null }, uP: { value: new T.Vector2() }, uK: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
  AS.renk = tam(`uniform sampler2D tA,tB; uniform float uPoz; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c=texture2D(tA,vU).rgb+texture2D(tB,vU).rgb*.55; c*=uPoz; vec2 q=vU-.5; c*=1.-dot(q,q)*.55; c=aces(c*.86); float l=dot(c,vec3(.25,.65,.10)); c=mix(vec3(l),c,1.06); c=mix(c,c*vec3(.95,1.,1.05),1.-l); c=pow(c,vec3(1./2.2)); gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`, { tA: { value: null }, tB: { value: null }, uPoz: { value: .5 } });
  AS.son = tam(`uniform sampler2D tA; uniform vec2 uP; void main(){ vec4 m=texture2D(tA,vU); float a=texture2D(tA,vU+uP*vec2(-.5,-.5)).a,b=texture2D(tA,vU+uP*vec2(.5,-.5)).a,c=texture2D(tA,vU+uP*vec2(-.5,.5)).a,d=texture2D(tA,vU+uP*vec2(.5,.5)).a; float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d))); vec3 o=m.rgb;
    if(mx-mn>max(.035,mx*.09)){ vec2 g=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)); g=clamp(g*r,-8.,8.)*uP; vec3 A=.5*(texture2D(tA,vU+g*(1./3.-.5)).rgb+texture2D(tA,vU+g*(2./3.-.5)).rgb); vec3 B=A*.5+.25*(texture2D(tA,vU-g*.5).rgb+texture2D(tA,vU+g*.5).rgb); float l=dot(B,vec3(.299,.587,.114)); o=l<mn||l>mx?A:B; } else { vec3 y=.25*(texture2D(tA,vU+vec2(uP.x,0)).rgb+texture2D(tA,vU-vec2(uP.x,0)).rgb+texture2D(tA,vU+vec2(0,uP.y)).rgb+texture2D(tA,vU-vec2(0,uP.y)).rgb); o=clamp(o+(o-y)*.45,0.,1.); }
    gl_FragColor=vec4(o+(ign(gl_FragCoord.xy)-.5)/255.,1.); }`, { tA: { value: null }, uP: { value: new T.Vector2() } });
}
const hedef = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: T.HalfFloatType, depthBuffer: false, ...o });
let boyutXY = [405, 876], yolM;
export function boyut(w, h) {
  boyutXY = [w, h]; const pr = Math.min(devicePixelRatio || 1, 2) * kalite.olcek; R.setPixelRatio(pr); R.setSize(w, h, false); K.aspect = w / h; K.updateProjectionMatrix(); const W = R.domElement.width, E = R.domElement.height; for (const k in RT) [].concat(RT[k]).forEach(r => r.dispose());
  const dr = () => { const t = new T.DepthTexture(W, E, T.UnsignedIntType); return t; }; RT.A = hedef(W, E, { depthBuffer: true, depthTexture: dr(), generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); RT.B = hedef(W, E, { depthBuffer: true, depthTexture: dr() }); RT.S = hedef(W / kalite.sis, E / kalite.sis); RT.C = hedef(W, E); RT.P = [2, 4, 8, 16, 32, 64].map(k => hedef(W / k, E / k)); RT.L = hedef(W, E, { type: T.UnsignedByteType }); U.uBoy.value.set(W, E);
}
const gec = (o, h) => { R.setRenderTarget(h); R.render(o, kamO); };
const ileri = v3();
export function goruntu(dt = 0, d) {
  U.uT.value = (d ? d.zaman : 0) + (goruntu.ek = (goruntu.ek || 0) + (d && d.durum === 'menu' ? dt : 0)); K.updateMatrixWorld(); U.uKam.value.copy(K.position); U.uVP.value.multiplyMatrices(K.projectionMatrix, K.matrixWorldInverse); U.uTV.value.copy(K.matrixWorld); U.uTP.value.copy(K.projectionMatrixInverse); U.uNF.value.set(K.near, K.far);
  if (d) d.hep.forEach((m, i) => { const g = m.m.g; g.updateMatrixWorld(); ileri.set(0, 0, -1).applyQuaternion(g.quaternion); const a = Math.hypot(ileri.x, ileri.z); U.uAr.value[i].set(g.position.x, g.position.y, g.position.z, 0); U.uYon.value[i].set(ileri.x / a, ileri.z / a, m.m.f, i ? .8 : 1.15); AS.sis.material.uniforms.uYer.value = d.ben.m.g.position.y; });
  const kz = K.position; for (const p of parcalar) { const b = p.geometry.boundingSphere && !p.isInstancedMesh ? p.geometry.boundingSphere : p.boundingSphere; p.visible = b.center.distanceTo(kz) - b.radius < 1250; }
  ormanGuncel(kz); yagmurGuncel(dt, d, K, RT);
  R.setRenderTarget(RT.A); R.render(S, K); const yu = yolM.uniforms; yu.tA.value = AS.kop.material.uniforms.tA.value = RT.A.texture; yu.tD.value = AS.kop.material.uniforms.tD.value = RT.A.depthTexture; R.setRenderTarget(RT.B); R.render(YOL, K);
  const su = AS.sis.material.uniforms; su.tD.value = RT.B.depthTexture; gec(AS.sis, RT.S); const b = AS.bir.material.uniforms; b.tA.value = RT.B.texture; b.tS.value = RT.S.texture; b.tD.value = RT.B.depthTexture; b.uSb.value.set(1 / RT.S.width, 1 / RT.S.height); gec(AS.bir, RT.C); R.autoClear = false; parcacik.tD.value = RT.B.depthTexture; R.render(parcacik.S, K); R.autoClear = true;
  let on = RT.C; const iu = AS.in.material.uniforms; RT.P.forEach((p, i) => { iu.tA.value = on.texture; iu.uP.value.set(1 / on.width, 1 / on.height); iu.uIlk.value = i ? 0 : 1; gec(AS.in, p); on = p; }); R.autoClear = false; const cu = AS.cik.material.uniforms; for (let i = RT.P.length - 1; i; i--) { cu.tA.value = RT.P[i].texture; cu.uP.value.set(.5 / RT.P[i].width, .5 / RT.P[i].height); cu.uK.value = .82; gec(AS.cik, RT.P[i - 1]); } R.autoClear = true;
  const r = AS.renk.material.uniforms; r.tA.value = RT.C.texture; r.tB.value = RT.P[0].texture; gec(AS.renk, RT.L); const s = AS.son.material.uniforms; s.tA.value = RT.L.texture; s.uP.value.set(1 / RT.L.width, 1 / RT.L.height); gec(AS.son, null);
}
export const ayar = { poz: v => AS.renk.material.uniforms.uPoz.value = v, RT, AS, U };

/* ---------- yavaş cihazda kalite kademeli düşer; her yarışın geri sayımında bir kademe yükselmeyi yeniden dener ---------- */
const KADEME = [{ adim: 10, yans: 16 }, { olcek: .85, yagmur: .7 }, { olcek: .76, sis: 4, yans: 13 }, { olcek: .66, yagmur: .5 }], ol = { n: 0, t: 0, k: 0, kil: 0, once: 0 };
export function hizOlc(ms) {
  if (ol.dur || ms > 250) return; ol.n++; if (Math.abs(ms - 33.3) < 2.5) ol.kil++; if (ol.n < 20) return; ol.t += ms; if (ol.n < 70) return; const ort = ol.t / 50, kil = ol.kil > 60; ol.n = ol.t = ol.kil = 0; kalite.ms = ort;
  if (ol.k === 2 && kil && ol.once > 32 && ol.once < 35) { kalite.olcek = 1; kalite.ad = '30 kilit'; ol.dur = true; boyut(...boyutXY); return; }      // telefon 30 kareye kilitliyse kaliteyi düşürmek işe yaramaz
  if (ort < 25 || ol.k >= KADEME.length) return; ol.once = ort; Object.assign(kalite, KADEME[ol.k++]); kalite.ad = 'kademe ' + ol.k; yolM.uniforms.uYans.value = kalite.yans; AS.sis.material.uniforms.uAdim.value = kalite.adim; boyut(...boyutXY);
}
const TAM = { ...kalite }; export function kaliteDene() { if (ol.dur || !ol.k) return; ol.k--; ol.n = ol.t = ol.kil = 0; Object.assign(kalite, TAM); for (let i = 0; i < ol.k; i++) Object.assign(kalite, KADEME[i]); kalite.ad = 'kademe ' + ol.k; yolM.uniforms.uYans.value = kalite.yans; AS.sis.material.uniforms.uAdim.value = kalite.adim; boyut(...boyutXY); }
export async function yukle(tuval, ilerle) {
  R = new T.WebGLRenderer({ canvas: tuval, antialias: false, alpha: false, powerPreference: 'high-performance' }); R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.info.autoReset = true;
  let n = 0; const ad = () => ilerle(++n / 13), tl = new T.TextureLoader(), nefes = () => new Promise(r => setTimeout(r)), dk = (a, srgb) => tl.loadAsync('doku/' + a + '.webp').then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; ad(); return t; });
  const [gl, gk, ma, da, as, ka, kn, ze, dl] = await Promise.all([new GLTFLoader().loadAsync('model/araba.glb').then(x => (ad(), x)), dk('gok'), dk('araba'), dk('damla'), dk('asfalt'), dk('kaya2'), dk('kaya2n'), dk('zemin'), dk('dal')]);
  gk.wrapT = T.ClampToEdgeWrapping; gk.generateMipmaps = false; gk.minFilter = T.LinearFilter; gk.anisotropy = 1; Object.assign(MOD, { maske: ma, araba: {} }); gl.scene.traverse(o => { if (['govde', 'parca', 'kanat', 'teker', 'kaliper'].includes(o.name)) MOD.araba[o.name] = o; }); ma.flipY = false; ma.needsUpdate = true; ma.wrapS = ma.wrapT = T.ClampToEdgeWrapping;
  U.uGok.value = gk; U.uDamla.value = da; U.uAsf.value = as; U.uKaya.value = ka; U.uKayaN.value = kn; U.uZemin.value = ze; dl.wrapS = dl.wrapT = T.ClampToEdgeWrapping; U.uDal.value = dl; gurultu3(); gokSH(gk.image); await nefes();
  { const s = new T.Scene(), pm = new T.PMREMGenerator(R), m = new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, uniforms: U, toneMapped: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; varying vec3 vD;' + GOKF + 'void main(){ vec3 d=normalize(vD); float o=smoothstep(.20,.06,d.y+.05*sin(atan(d.x,d.z)*7.)+.03*sin(atan(d.x,d.z)*23.)); vec3 c=mix(gok(d)*1.15,vec3(.055,.068,.062),o*.9); c=mix(c,vec3(.040,.043,.045),smoothstep(.02,-.06,d.y)); gl_FragColor=vec4(c,1.); }' })); s.add(m); cevre = pm.fromScene(s, 0, .1, 100).texture; }
  const gun = new T.DirectionalLight(0xffffff, 1); gun.color.copy(U.uGunR.value); gun.intensity = .9; gun.position.copy(U.uGun.value).multiplyScalar(50); S.add(gun); await nefes(); araziHesap(); ad(); await nefes(); araziYap(); ad(); await nefes(); kenarlar(cevre); yolM = yolYap(); ad(); await nefes(); ormanKur(S, R, parcalar, { yer, kenarY }); yagmurKur(); asamalar(); ad();
}
