/* Gökyüzü Jeti: görüntü hattı. Katı sahne -> su (SSR) -> bulut -> ateş, duman, buhar -> ışın, parlama, mercek, film tonu */
import * as T from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { GOK_FS } from './grafik.js';
import { U, GUR, sinir, yum, cx, irtifa, YOL, pl, araziYap, ormanYap, sehirYap } from './jet-dunya.js';

const rast = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new T.Vector3(x, y, z);
export const S = new T.Scene(), P = new T.Scene(), K = new T.PerspectiveCamera(60, 9 / 16, 1, 4000); export let R;
const suS = new T.Scene();
export const AC = { su: 1, bulut: 1, isin: 1, mercek: 1, buhar: 1, duman: 1, cicek: 1 };      // deneme için katman anahtarları

/* ---------- tam ekran geçişler ---------- */
const KARE = new T.BufferGeometry(); KARE.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const tamK = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tamAg = new T.Mesh(KARE), tamS = new T.Scene(); tamAg.frustumCulled = false; tamS.add(tamAg);
const gecis = (fs, u = {}, ek = {}) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v && v.ortak ? v.ortak : { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vU;\n' + fs, ...ek });
function gec(m, hedef) { tamAg.material = m; R.setRenderTarget(hedef); R.render(tamS, tamK); }

/* ---------- gün batımı göğü ---------- */
const GA = .105; const uA = { value: new T.Vector2(1, 0) }, uGok = { value: null };
const GOK = `uniform sampler2D uGok; uniform vec2 uA; vec3 gok(vec3 y){ vec3 l=vec3(y.x*uA.x-y.z*uA.y,y.y,y.x*uA.y+y.z*uA.x); return texture2D(uGok,vec2(atan(l.z,l.x)*.15915494+.5,asin(clamp(l.y,-1.,1.))*.31830989+.5)).rgb; }\n`;
const ufuk = { on: [1.5, .62, .26], yan: [.55, .36, .33], arka: [.30, .28, .38] }; let HAVA = '';
function gokKur() {
  const g0 = V(0, .050, -1).normalize(), rt = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, depthBuffer: false });
  const fs = GOK_FS.replace('vec3(.34,.19,.10)*1.15', 'vec3(.10,.065,.07)').replace('gl_FragColor=', `{ float s=max(0.,dot(normalize(vec3(y.x,0.,y.z)),vec3(0.,0.,-1.))); u=mix(u,u*vec3(1.35,.66,.60),smoothstep(.55,.0,y.y)*(.55+.45*s)); u=mix(u,u*vec3(.95,.82,1.28),smoothstep(.1,.6,y.y)*.8); u+=vec3(.16,.035,.10)*smoothstep(.0,.10,y.y)*smoothstep(.42,.10,y.y)*(1.-s*.5); } gl_FragColor=`);
  gec(gecis(fs, { uG: g0 }), rt); uGok.value = rt.texture;
  try { const b = new Uint16Array(512 * 4); R.readRenderTargetPixels(rt, 0, 133, 512, 1, b); const al = ac => { const i = Math.floor(((Math.atan2(Math.sin(ac), Math.cos(ac)) / (2 * Math.PI) + .5) % 1) * 511) * 4; return [0, 1, 2].map(k => T.DataUtils.fromHalfFloat(b[i + k])); }, g = -Math.PI / 2, [o, y, a] = [al(g), al(g + Math.PI / 2), al(g + Math.PI)]; if (o[0] > .01 && [...o, ...y, ...a].every(isFinite)) Object.assign(ufuk, { on: o, yan: y, arka: a }); } catch (e) {}
  const v = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`;
  HAVA = `vec3 hava(vec3 c, vec3 w, vec2 gy){ float m=length(w); vec2 y=normalize(w.xz+1e-4); float s=dot(y,gy); vec3 u=s<0.?mix(${v(ufuk.yan)},${v(ufuk.arka)},-s):mix(${v(ufuk.yan)},${v(ufuk.on)},pow(s,4.)); vec3 t=exp(-max(0.,m-60.)*vec3(.00085,.00105,.00135)); return c*t+u*.92*(1.-t); }\n`;
  T.ShaderChunk.fog_pars_vertex = 'varying vec3 vHava;'; T.ShaderChunk.fog_vertex = 'vHava = mvPosition.xyz * mat3( viewMatrix );';
  T.ShaderChunk.fog_pars_fragment = 'uniform vec3 fogColor; varying vec3 vHava;\n' + HAVA; T.ShaderChunk.fog_fragment = 'gl_FragColor.rgb = hava( gl_FragColor.rgb, vHava, fogColor.xy );'; S.fog = new T.Fog(0, 1, 1000);
  const kure = new T.SphereGeometry(1, 32, 20), d = new T.Mesh(kure, new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, uniforms: { uGok, uA, uG: U.uG },
    vertexShader: 'varying vec3 vY; void main(){ vY=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform vec3 uG; varying vec3 vY; ${GOK} void main(){ vec3 y=normalize(vY); float s=dot(y,uG); vec3 c=gok(y); c+=vec3(1.,.50,.19)*(smoothstep(.99885,.99925,s)*34.*smoothstep(-.005,.02,y.y)+pow(max(s,0.),700.)*2.5+pow(max(s,0.),60.)*.16); gl_FragColor=vec4(c,1.); }` })); d.frustumCulled = false; d.renderOrder = -10; S.add(d);
  const eS = new T.Scene(), e = new T.Mesh(kure, new T.ShaderMaterial({ side: T.BackSide, uniforms: { uGok, uA: { value: new T.Vector2(1, 0) } }, vertexShader: 'varying vec3 vY; void main(){ vY=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vY; ${GOK} void main(){ gl_FragColor=vec4(gok(normalize(vY)),1.); }` })); e.scale.setScalar(10); eS.add(e);
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(eS, 0, .1, 100).texture; S.environmentIntensity = 1.7; pm.dispose();
}
const G = new T.DirectionalLight('#ff9650', 8.5); G.castShadow = true; G.shadow.mapSize.set(2048, 2048); G.shadow.bias = -.0008; G.shadow.normalBias = .12; const GB = 85; Object.assign(G.shadow.camera, { left: -GB, right: GB, top: GB, bottom: -GB, near: 1, far: 620 }); S.add(G, G.target);
/* rota kıvrıldıkça güneş de yer değiştirir: kanyonda yandan vurur, denizde tam karşıda durur */
const aci = dd => { const d = pl(dd), k = (a, b, x, y) => x + (y - x) * yum(a, b, d); return d < 1500 ? k(1050, 1500, .78, .60) : d < 3000 ? k(2300, 2700, .60, .46) : k(3450, 3900, .46, .07); };
function gunes(d, x, y) {
  const a = aci(d), g = U.uG.value.set(Math.sin(a) * Math.cos(GA), Math.sin(GA), -Math.cos(a) * Math.cos(GA)); uA.value.set(Math.cos(a), -Math.sin(a)); S.fog.color.r = Math.sin(a); S.fog.color.g = -Math.cos(a); S.environmentRotation.y = -a;
  const s = V().crossVectors(g, V(0, 1, 0)).normalize(), u = V().crossVectors(s, g), c = V(x, y - 6, -d - 52), t = 2 * GB / G.shadow.mapSize.x, q = c.dot(s), w = c.dot(u); c.addScaledVector(s, Math.round(q / t) * t - q).addScaledVector(u, Math.round(w / t) * t - w); G.target.position.copy(c); G.position.copy(c).addScaledVector(g, 300);
}

/* ---------- 7. dalga tayfı: JONSWAP + ters Fourier, her karede ---------- */
const N = 64, LB = 130; let dT, dV, h0, kx, kz, om; const BR = new Uint8Array(N), CO = new Float32Array(N / 2), SI = new Float32Array(N / 2), re = new Float32Array(N * N), im = new Float32Array(N * N), r2 = new Float32Array(N * N), i2 = new Float32Array(N * N);
function dalgaKur() {
  for (let i = 0; i < N; i++) { let b = 0; for (let k = 0; k < 6; k++) if (i >> k & 1) b |= 32 >> k; BR[i] = b; } for (let i = 0; i < N / 2; i++) { CO[i] = Math.cos(2 * Math.PI * i / N); SI[i] = Math.sin(2 * Math.PI * i / N); }
  h0 = new Float32Array(N * N * 2); kx = new Float32Array(N * N); kz = new Float32Array(N * N); om = new Float32Array(N * N); const g = 9.81, U10 = 9.5, F = 60000, a = .076 * (U10 * U10 / (F * g)) ** .22, wp = 22 * (g * g / (U10 * F)) ** (1 / 3), dk = 2 * Math.PI / LB, gaus = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, x = (i < N / 2 ? i : i - N) * dk, z = (j < N / 2 ? j : j - N) * dk, k = Math.hypot(x, z); kx[q] = x; kz[q] = z; if (k < 1e-4) continue; const w = om[q] = Math.sqrt(g * k), s = w < wp ? .07 : .09, J = a * g * g / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** Math.exp(-(((w - wp) / (s * wp)) ** 2) / 2), cs = (x * .35 + z * .94) / k, yon = (cs > 0 ? 1 : .12) * cs * cs * 2 / Math.PI, A = Math.sqrt(2 * J * yon * (g / (2 * w)) / k) * dk * .5; h0[q * 2] = gaus() * A; h0[q * 2 + 1] = gaus() * A; }
  dV = new Uint16Array(N * N * 4); dT = new T.DataTexture(dV, N, N, T.RGBAFormat, T.HalfFloatType); dT.wrapS = dT.wrapT = T.RepeatWrapping; dT.minFilter = T.LinearMipmapLinearFilter; dT.magFilter = T.LinearFilter; dT.generateMipmaps = true; dT.anisotropy = 4;
}
function fft(a, b) {
  const sat = (o, s) => { for (let i = 0; i < N; i++) { const j = BR[i]; if (j > i) { const p = o + i * s, q = o + j * s; let t = a[p]; a[p] = a[q]; a[q] = t; t = b[p]; b[p] = b[q]; b[q] = t; } } for (let m = 2; m <= N; m <<= 1) { const y = m >> 1, ad = N / m; for (let i = 0; i < N; i += m) for (let k = 0; k < y; k++) { const c = CO[k * ad], n = SI[k * ad], p = o + (i + k) * s, q = p + y * s, x = a[q] * c - b[q] * n, z = a[q] * n + b[q] * c; a[q] = a[p] - x; b[q] = b[p] - z; a[p] += x; b[p] += z; } } };
  for (let j = 0; j < N; j++) sat(j * N, 1); for (let i = 0; i < N; i++) sat(i, N);
}
function dalgaGuncel(t) {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, m = ((N - j) % N) * N + (N - i) % N, k = Math.hypot(kx[q], kz[q]) || 1, c = Math.cos(om[q] * t), s = Math.sin(om[q] * t), a = h0[q * 2], b = h0[q * 2 + 1], e = h0[m * 2], f = h0[m * 2 + 1], hr = a * c - b * s + e * c - f * s, hi = a * s + b * c - (e * s + f * c), ux = kx[q] / k, uz = kz[q] / k;
    re[q] = hr - ux * hr; im[q] = hi - ux * hi;                       // h + i·Dx, Dx = i·ux·h
    r2[q] = -uz * hi; i2[q] = uz * hr; }
  fft(re, im); fft(r2, i2); const H = T.DataUtils.toHalfFloat, dx = LB / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, sg = j * N + (i + 1) % N, so = j * N + (i + N - 1) % N, yu = ((j + 1) % N) * N + i, as = ((j + N - 1) % N) * N + i, J = (1 - 1.15 * (im[sg] - im[so]) / (2 * dx)) * (1 - 1.15 * (r2[yu] - r2[as]) / (2 * dx)); dV[q * 4] = H(-1.15 * im[q]); dV[q * 4 + 1] = H(re[q]); dV[q * 4 + 2] = H(-1.15 * r2[q]); dV[q * 4 + 3] = H(Math.max(0, 1 - J)); }
  dT.needsUpdate = true;
}
const DALGA = GUR + `uniform sampler2D uDa; float dalga(float d){ d=pl(d); return .030+.215*smoothstep(3480.,3640.,d)+.755*smoothstep(3600.,3860.,d); }
  const mat2 D2=mat2(.80,.60,-.60,.80), D3=mat2(-.38,.925,-.925,-.38);\n`;

/* ---------- 6. su: yansıma önce ekrandaki görüntüde ışın izlenerek aranır (SSR), bulunmazsa gökten gelir ---------- */
const DER = 'uniform sampler2D uD; uniform vec4 uK; float uz(vec2 u){ float d=texture2D(uD,u).x; return uK.z*uK.w/(uK.w-d*(uK.w-uK.z)); }\n', uK = { value: new T.Vector4() }, uD = { value: null }, uT = { value: null }, uDa = { value: null };
let su;
function suKur() {
  const xs = [], zs = []; for (let i = -58; i <= 58; i++) { const t = Math.abs(i) / 58; xs.push(Math.sign(i) * (t * 95 + 1500 * Math.pow(t, 4.2))); } for (let j = 0; j < 150; j++) { const t = j / 149; zs.push(45 - t * 330 - 2900 * Math.pow(t, 5)); }
  const p = [], id = [], w = xs.length; for (const z of zs) for (const x of xs) p.push(x, 0, z); for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; id.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id);
  su = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uD, uK, uT, uDa, uGok, uA, uG: U.uG, uZ: U.uZ, uSimsek: U.uSimsek },
    vertexShader: DALGA + `varying vec3 vW; varying vec3 vE; varying float vH; void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float u=length(p-cameraPosition), a=dalga(-p.z)*smoothstep(900.,250.,u); vec3 k=texture2DLodEXT(uDa,p.xz/130.,u*.004).xyz, l=texture2DLodEXT(uDa,(D2*p.xz)/51.,u*.008).xyz; vec3 o=k+vec3(l.x*D2[0][0]+l.z*D2[0][1],l.y,l.x*D2[1][0]+l.z*D2[1][1])*.30; p+=o*a; vH=o.y*a; vW=p; vec4 e=viewMatrix*vec4(p,1.); vE=e.xyz; gl_Position=projectionMatrix*e; }`.replaceAll('texture2DLodEXT', 'textureLod'),
    fragmentShader: DALGA + DER + GOK + HAVA + `uniform sampler2D uT; uniform vec3 uG; uniform float uZ,uSimsek; varying vec3 vW,vE; varying float vH;
      vec2 egim(vec2 u, float L){ float e=1./64.; return vec2(texture2D(uDa,u+vec2(e,0.)).y-texture2D(uDa,u-vec2(e,0.)).y,texture2D(uDa,u+vec2(0.,e)).y-texture2D(uDa,u-vec2(0.,e)).y)/(2.*e*L); }
      vec2 ek(vec3 p){ return p.xy/(-p.z*uK.xy)*.5+.5; }
      vec4 ssr(vec3 o, vec3 y, float j, int M){ float bu=M<20?1.75:1.28, t=.6+j*1.2, s=1.3, e=0.; for(int i=0;i<26;i++){ if(i>=M) break; vec3 p=o+y*t; if(p.z>-1.) break; vec2 u=ek(p); if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) break; float f=-p.z-uz(u);
          if(f>0.&&f<max(s*2.4,3.+t*.06)){ float a=e,b=t; for(int k=0;k<5;k++){ float m=(a+b)*.5; vec3 q=o+y*m; if(-q.z-uz(ek(q))>0.) b=m; else a=m; } u=ek(o+y*b); vec2 k=smoothstep(vec2(0.),vec2(.07,.05),u)*smoothstep(vec2(0.),vec2(.07,.05),1.-u); return vec4(min(texture2D(uT,u).rgb,vec3(12.)),k.x*k.y*smoothstep(1400.,900.,t)); } e=t; s*=bu; t+=s; } return vec4(0.); }
      void main(){ vec2 eu=gl_FragCoord.xy/vec2(textureSize(uT,0)); float zw=-vE.z, zs=uz(eu); if(zs<zw) discard; float d=pl(-vW.z), am=dalga(-vW.z), m=length(vE);
        vec2 p=vW.xz, a=egim(p/130.,130.), b=egim((D2*p)/51.,51.)*.42, c=egim((D3*p+uZ*.9)/15.,15.)*.17; vec2 g=(a+b*D2)*am+c*D3*mix(.085,1.15,am); g/=1.+m*.0016; vec3 n=normalize(vec3(-g.x,1.,-g.y)), W=normalize(cameraPosition-vW); float nv=max(.02,dot(n,W)), f0=mix(.13,.02,smoothstep(3500.,3800.,d)), fr=f0+(1.-f0)*pow(1.-nv,mix(3.2,5.,smoothstep(3500.,3800.,d)));
        vec3 y=reflect(-W,n); y.y=max(y.y,.015); y=normalize(y); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec4 sr=ssr(vE,normalize((viewMatrix*vec4(y,0.)).xyz),j,am>.5?11:26); vec3 yan=gok(y); yan=mix(yan,sr.rgb,sr.a);
        float kal=zs-zw; vec2 ku=eu+n.xz*.05*min(1.,kal*.2)*vec2(1.,.6); float zk=uz(ku); if(zk<zw){ ku=eu; zk=zs; } kal=min((zk-zw)*max(.25,W.y*1.2),60.); vec3 T2=exp(-kal*vec3(.34,.16,.13)); float de=smoothstep(3600.,3900.,d); vec3 dip=mix(vec3(.030,.034,.022),vec3(.004,.022,.034),de);
        vec3 alt=texture2D(uT,ku).rgb*T2*step(zk,1500.)+dip*(1.-T2); float te=smoothstep(.1,2.1,vH); alt+=vec3(.03,.20,.17)*te*te*pow(max(0.,dot(-W,normalize(vec3(uG.x,0.,uG.z)))),3.)*de*1.3;
        vec3 h=normalize(W+uG); float pr=.055+m*.00010, nh=max(0.,dot(n,h)), q=pr*pr, dd=nh*nh*(q-1.)+1.; float golge=1.; vec3 par=vec3(1.,.46,.17)*min(q/(3.1416*dd*dd)*fr*5.5,26.);
        vec3 col=mix(alt,yan,fr)+par*golge*(1.-sr.a*.9);
        float kp=texture2D(uDa,p/130.).w*1.0+texture2D(uDa,(D2*p)/51.).w*.30, ko=gur(p*.55+uZ*.2)*.6+gur(p*1.9)*.4; float kpk=smoothstep(.52,.95,kp*(.55+.75*ko)+te*.16)*am*de, kiyi=smoothstep(1.5+ko*1.6,.1,kal)*mix(.16,.75,de)*step(zs,1500.); col=mix(col,vec3(.72,.50,.40)*(.45+.55*max(0.,dot(n,uG))+.3),clamp(kpk*.85+kiyi,0.,1.)*smoothstep(1300.,300.,m));
        col+=vec3(.25,.3,.5)*uSimsek*fr*.5; gl_FragColor=vec4(hava(col,vW-cameraPosition,vec2(uG.x,uG.z)),1.); }` })); su.frustumCulled = false; suS.add(su);
}

/* ---------- 9. bulutlar: 3B gürültü içinde adım adım yürünen ışın ---------- */
let b3, bulM; const uKam = { value: new T.Matrix4() }, uKp = { value: V() };
function bulutDoku(img) { const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0); const v = q.getImageData(0, 0, 512, 512).data, o = new Uint8Array(64 ** 3 * 2); let k = 0; for (let z = 0; z < 64; z++) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = (((z >> 3) * 64 + y) * 512 + (z & 7) * 64 + x) * 4; o[k++] = v[i]; o[k++] = v[i + 1]; } b3 = new T.Data3DTexture(o, 64, 64, 64); b3.format = T.RGFormat; b3.minFilter = b3.magFilter = T.LinearFilter; b3.wrapS = b3.wrapT = b3.wrapR = T.RepeatWrapping; b3.unpackAlignment = 1; b3.needsUpdate = true; }
function bulutKur() {
  bulM = gecis(DER + GOK + HAVA + GUR + `precision highp sampler3D; uniform sampler3D uB; uniform mat4 uKam; uniform vec3 uKp,uG; uniform float uZ,uSimsek,uAdim,uKare; uniform vec4 uYol;
    float firt(float d){ return smoothstep(4350.,5000.,pl(d)); }
    float yog(vec3 p, bool ince){ float f=firt(-p.z), al=mix(265.,135.,f), us=mix(430.,520.,f), h=(p.y-al)/(us-al); if(h<0.||h>1.) return 0.; vec3 w=p+vec3(uZ*6.,0.,uZ*2.);
      float hv=texture(uB,vec3(w.xz*.00075,.31)).r, kap=mix(.30,.56,f)+(hv-.40)*.85; float ta=texture(uB,w*vec3(.0019,.0023,.0019)).r; float gr=smoothstep(0.,.10,h)*smoothstep(1.,mix(.35,.62,f),h); float s=ta*gr; s=(s-(1.-kap))/max(kap,.05); if(s<=0.) return 0.;
      if(ince){ float i=texture(uB,w*.0105).g*.7+texture(uB,w*.034).g*.3; s-=(1.-i)*mix(.36,.52,f)*(1.-s*.8); }
      s*=mix(.05,1.,smoothstep(16.,95.,length((p.xy-uYol.xy)*vec2(1.,1.15))+min(0.,uYol.z+p.z+150.)*-.0)); return max(0.,s); }
    float hg(float c, float g){ return .0796*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
    void main(){ vec3 e=vec3((vU*2.-1.)*uK.xy,-1.); float uzn=length(e), sah=uz(vU)*uzn; vec3 y=normalize((uKam*vec4(e,0.)).xyz); if(y.y<0.) sah=min(sah,-uKp.y/y.y); if(sah>3400.) sah=3400.;
      float a=0., b=sah; if(y.y>.0005){ a=max(0.,(135.-uKp.y)/y.y); b=min(b,(520.-uKp.y)/y.y); } else if(y.y<-.0005){ a=max(0.,(520.-uKp.y)/y.y); b=min(b,(135.-uKp.y)/y.y); }
      if(b<=a){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uKare,vec2(.06711056,.00583715)))), c=dot(y,uG), faz=min(mix(hg(c,.62),hg(c,-.12),.5)*1.15+.03,.40); vec3 ufk=min(gok(normalize(vec3(y.x,.16,y.z))),vec3(1.3)), zen=gok(vec3(0.,1.,0.)); vec3 L=vec3(0.); float Tr=1., t=a, mt=0., mw=0.;
      float ad=(b-a)/uAdim, ilk=max(5.,a*.018), or=1.;
      for(int i=0;i<72;i++){ if(float(i)>=uAdim||t>b||Tr<.02) break; float q=(float(i)+1.)/uAdim; float dt=min(ad,ilk)+max(0.,ad-ilk)*q*q*3.; dt=min(dt,b-t+1.); vec3 p=uKp+y*(t+dt*j); float s=yog(p,true); s=max(0.,s-((1.-smoothstep(.0,.040,1.-c))*.25+(1.-smoothstep(.0010,.0075,1.-c))*.75)*smoothstep(150.,420.,t));      // güneşin önü açık kalır
        if(s>.004){ float od=0., sl=9.; vec3 r=p; for(int k=0;k<4;k++){ r+=uG*sl; od+=yog(r,false)*sl; sl*=1.9; } od*=.052; float f=firt(-p.z), ok=od*(1.+2.2*f), isk=exp(-ok)*mix(1.,1.15,f)+.30*exp(-ok*.30)+mix(.10,.035,f)*exp(-ok*.07), pud=1.-.65*exp(-s*9.), hh=clamp((p.y-150.)/300.,0.,1.);
          vec3 cv=mix(ufk*mix(.30,.14,f)+vec3(.030,.024,.045)*(1.+2.*f),zen*.9+vec3(.05,.045,.09)*(1.+f)+vec3(-.005,.02,.10)*f,hh)*mix(1.,.30,f*(1.-.6*hh))*mix(.55,1.,hh); vec3 I=vec3(1.,mix(.47,.36,f),mix(.24,.15,f))*mix(17.,13.,f)*isk*faz*pud+cv; I+=vec3(.55,.65,1.)*uSimsek*5.*exp(-length(p-vec3(uYol.x+90.,210.,-uYol.w))*.011);
          float si=s*mix(.060,.085,firt(-p.z)), tr=exp(-si*dt); L+=Tr*I*(1.-tr); mt+=t*Tr*(1.-tr); mw+=Tr*(1.-tr); Tr*=tr; }
        t+=dt; }
      if(mw>.001){ float m=mt/mw; L=mix(L,hava(vec3(0.),y*m,vec2(uG.x,uG.z))*mw+L*(hava(vec3(1.),y*m,vec2(uG.x,uG.z))-hava(vec3(0.),y*m,vec2(uG.x,uG.z))),smoothstep(200.,900.,m)*(1.-.62*firt(uYol.z))); }
      gl_FragColor=vec4(L,Tr); }`, { uD: { ortak: uD }, uK: { ortak: uK }, uGok: { ortak: uGok }, uA: { ortak: uA }, uB: b3, uKam: { ortak: uKam }, uKp: { ortak: uKp }, uG: { ortak: U.uG }, uZ: { ortak: U.uZ }, uSimsek: { ortak: U.uSimsek }, uAdim: 46, uKare: 0, uYol: new T.Vector4() });
  /* bulut kareler arasında birikir: önceki kare kameranın hareketine göre kaydırılıp yenisiyle harmanlanır */
  P2.bir = gecis(`uniform sampler2D uC,uE; uniform mat4 uKam,uOn; uniform vec3 uKp; uniform vec2 uF,uF0,uP; uniform float uVar; void main(){ vec4 c=texture2D(uC,vU), o=vec4(0.), k=vec4(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec4 q=texture2D(uC,vU+vec2(x,y)*uP); o+=q; k+=q*q; } o/=9.; vec4 s=sqrt(max(k/9.-o*o,0.))*1.4+.004;
    vec3 y=normalize((uKam*vec4((vU*2.-1.)*uF,-1.,0.)).xyz); float a=y.y>.0005?(200.-uKp.y)/y.y:y.y<-.0005?(520.-uKp.y)/y.y:3000.; vec3 p=uKp+y*clamp(a+90.,130.,3000.); vec4 e=uOn*vec4(p,1.); vec2 u=e.xy/max(.001,-e.z)/uF0*.5+.5; float w=uVar*step(e.z,-.01)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
    vec4 g=clamp(texture2D(uE,u),o-s,o+s); gl_FragColor=mix(mix(c,o,.5*(1.-w)),g,w*.88); }`, { uC: null, uE: null, uKam: { ortak: uKam }, uKp: { ortak: uKp }, uOn: new T.Matrix4(), uF: new T.Vector2(), uF0: new T.Vector2(), uP: new T.Vector2(), uVar: 0 });
  P2.bul = gecis(DER + `uniform sampler2D uC; uniform vec2 uP; void main(){ float z=uz(vU), w=0.; vec4 c=vec4(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 u=vU+vec2(x,y)*uP; float g=uz(u), k=1./(.05+abs(g-z)/(z*.12+2.)); c+=texture2D(uC,u)*k; w+=k; } c/=w; gl_FragColor=vec4(c.rgb,1.-c.a); }`, { uD: { ortak: uD }, uK: { ortak: uK }, uC: null, uP: new T.Vector2() }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
}

/* ---------- 4. ateş ve duman: hacimli topak bir kez pişirilir, parçacıklar onu taşır ---------- */
const DN = 560, dz = [...Array(DN)].map(() => ({ o: 0 })); let di = 0, dAg, A1, A2, A3; const ATL = 6;
function dumanKur() {
  const rt = new T.WebGLRenderTarget(1152, 1152, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  gec(gecis(`precision highp sampler3D; uniform sampler3D uB; const float A=${ATL}.; float yg(vec3 p, float f, float s){ float r=length(p); vec3 q=p*.17+vec3(s*.37,-f*.16,s*.61); float n=texture(uB,q).r*.50+texture(uB,q*2.7+f*.1).g*.33+texture(uB,q*6.1).g*.17; return clamp((.80-r*.92+(n-.52)*(1.05+f*.85)-f*.10)*3.2,0.,1.); }
    void main(){ vec2 h=vU*A, i=floor(h); vec2 u=(fract(h)*2.-1.)*1.06; float f=((A-1.-i.y)*A+i.x)/(A*A-1.), s=1.; float T=1., L=0., I=0.; vec3 g=normalize(vec3(.55,.65,.50)); for(int k=0;k<26;k++){ vec3 p=vec3(u,1.-float(k)*.08); if(dot(p,p)>1.2) continue; float y=yg(p,f,s); if(y<.01) continue; float o=0.; for(int m=1;m<5;m++) o+=yg(p+g*float(m)*.15,f,s); float a=1.-exp(-y*.55); L+=T*a*(exp(-o*.55)*.85+.15); I+=T*a*smoothstep(.25,.95,y)*texture(uB,p*.4+vec3(f*.5)).g; T*=1.-a; }
      float k=smoothstep(1.,.86,max(abs(u.x),abs(u.y))); float al=(1.-T)*k; gl_FragColor=vec4(L/max(1.-T,.01),al,clamp(I*1.6/max(1.-T,.01),0.,1.),1.); }`, { uB: b3 }), rt); R.setRenderTarget(null);
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); [A1, A2, A3] = [4, 4, 4].map(n => new T.InstancedBufferAttribute(new Float32Array(DN * n), n).setUsage(T.DynamicDrawUsage)); g.setAttribute('a1', A1); g.setAttribute('a2', A2); g.setAttribute('a3', A3);
  dAg = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uS: { value: rt.texture }, uD, uK, uG: U.uG, uGok, uA },
    vertexShader: 'attribute vec4 a1,a2,a3; varying vec2 vU,vR; varying vec4 v2,v3; varying vec3 vW; varying float vz,vb; void main(){ vU=position.xy; v2=a2; v3=a3; float c=cos(a2.y),s=sin(a2.y); vec4 v=viewMatrix*vec4(a1.xyz,1.); mat2 m=mat2(c,s,-s,c); vR=vec2(c,s); v.xy+=m*position.xy*a1.w; vW=v.xyz*mat3(viewMatrix); vz=-v.z; vb=a1.w; gl_Position=projectionMatrix*v; }',
    fragmentShader: DER + GOK + HAVA + `uniform sampler2D uS; uniform vec3 uG; varying vec2 vU,vR; varying vec4 v2,v3; varying vec3 vW; varying float vz,vb;
      vec4 kare(float f){ float i=floor(f); vec2 h=vec2(mod(i,${ATL}.),${ATL - 1}.-floor(i/${ATL}.)); return texture2D(uS,(h+vU*.49+.5)/${ATL}.); }
      vec3 kor(float t){ return vec3(1.,.17,.018)*smoothstep(.05,.40,t)*1.1+vec3(1.,.36,.05)*smoothstep(.35,.8,t)*2.2+vec3(1.,.62,.22)*smoothstep(.85,1.25,t)*3.2; }
      void main(){ vec2 e=gl_FragCoord.xy/vec2(textureSize(uD,0)); float yu=clamp((uz(e)-vz)/max(vb*.5,.3),0.,1.)*smoothstep(12.,62.,vz); if(yu<=0.) discard;
        if(v3.w>.5){ float r=length(vU); float a=smoothstep(1.,.0,r); gl_FragColor=vec4(v3.rgb*a*a*v2.x*yu,0.); return; }
        float f=clamp(v2.z,0.,1.)*${ATL * ATL - 1}.; vec4 k=mix(kare(floor(f)),kare(min(floor(f)+1.,${ATL * ATL - 1}.)),fract(f)); float a=k.g*v2.x*yu; if(a<.004) discard;
        float gs=max(0.,dot(normalize(vW),uG)); vec3 ort=gok(vec3(0.,.7,.7))*.55+gok(normalize(vec3(vW.x,.1,vW.z)))*.16; vec3 c=v3.rgb*(ort+vec3(1.,.50,.23)*(k.r*1.5+(1.-k.g)*gs*gs*2.6)); float s=v2.w*(.12+1.05*k.b)*smoothstep(0.,.5,k.g+.25); c+=kor(s)*(.35+.65*k.b);
        gl_FragColor=vec4(hava(c,vW,vec2(uG.x,uG.z))*a,a*mix(1.,.45,clamp(v2.w*1.3-.3,0.,1.))); }` })); dAg.frustumCulled = false; P.add(dAg);
}
/* o: yer, hız, boy, ömür, ısı (1 ateş, 0 duman), renk, kıvılcım */
export function parca(x, y, z, o) { const p = dz[di]; di = (di + 1) % DN; Object.assign(p, { o: 1, x, y, z, vx: 0, vy: 0, vz: 0, b: 1, bu: 2.2, s: 1, isi: 0, r: [.20, .19, .19], k: 0, kal: 3, al: 1, don: rast(0, 6.28), dv: rast(-.6, .6), f0: rast(0, .18), surt: 1.6 }, o); return p; }
export function patla(x, y, z, g = 1, vz = 0) {
  const bl = yum(4350, 4800, pl(-z)), dr = [.060 + .30 * bl, .052 + .25 * bl, .050 + .25 * bl];      // bulutların içinde duman açık renkli
  for (let i = 0; i < 16 * Math.sqrt(g); i++) { const a = rast(0, 6.28), e = rast(-.6, 1), h = rast(3, 15) * g, c = Math.sqrt(1 - e * e); parca(x + Math.cos(a) * g, y + e * g, z + Math.sin(a) * g, { vx: Math.cos(a) * c * h, vy: e * h + 3, vz: Math.sin(a) * c * h + vz, b: rast(1.8, 3.4) * g, bu: rast(1.9, 2.8), s: rast(1.3, 2.6), isi: rast(.95, 1.35), r: dr, al: 1 - .35 * bl, kal: 5.5 }); }
  for (let i = 0; i < 24; i++) { const a = rast(0, 6.28), h = rast(14, 46) * Math.sqrt(g); parca(x, y, z, { vx: Math.cos(a) * h, vy: rast(-10, 34), vz: Math.sin(a) * h + vz, b: rast(.25, .55), bu: .4, s: rast(.5, 1.5), k: 1, r: [9, 3.6, .9], kal: -22, surt: .8 }); }
  for (let i = 0; i < 5; i++) { const a = rast(0, 6.28), h = rast(12, 26); dz[di].o = 0; parca(x, y, z, { vx: Math.cos(a) * h, vy: rast(4, 24), vz: Math.sin(a) * h + vz, b: .5, bu: .6, s: 1.5, k: 1, r: [6, 2.2, .5], kal: -24, surt: .5, iz: 1 }); }
  parca(x, y, z, { b: 5.5 * g, bu: 1.3, s: .12, k: 1, r: [3.4, 1.7, .65], kal: 0, vz });
}
let dZ = 0;
function dumanGuncel(dt) {
  dZ += dt; const c = []; for (const p of dz) { if (p.o <= 0) continue; p.o -= dt / p.s; if (p.o <= 0) continue; const f = Math.exp(-dt * p.surt), tu = p.k ? 0 : 9 * dt; p.vx = p.vx * f + tu * Math.sin(p.y * .35 + dZ * 2.1 + p.don); p.vz = p.vz * f + tu * Math.sin(p.x * .31 + dZ * 1.7); p.vy = p.vy * f + p.kal * dt + tu * .5 * Math.sin(p.z * .4 + dZ); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.don += p.dv * dt; p.uz = (p.x - K.position.x) ** 2 + (p.y - K.position.y) ** 2 + (p.z - K.position.z) ** 2; c.push(p); if (p.iz && Math.random() < dt * 45) parca(p.x, p.y, p.z, { b: .8, bu: 2.4, s: .9, isi: .55 * p.o, r: [.11, .10, .10], al: .8 }); }
  c.sort((a, b) => b.uz - a.uz); let n = 0; for (const p of c) { if (n >= DN) break; const u = 1 - p.o; A1.setXYZW(n, p.x, p.y, p.z, p.b * (1 + (p.bu - 1) * Math.sqrt(u))); A2.setXYZW(n, p.k ? p.o : p.al * Math.min(1, u * 14 + .25) * Math.pow(p.o, .8), p.don, p.f0 + u * (1 - p.f0), p.isi * Math.max(0, 1 - u * 2.3)); A3.setXYZW(n++, p.r[0], p.r[1], p.r[2], p.k); }
  dAg.geometry.instanceCount = n; A1.needsUpdate = A2.needsUpdate = A3.needsUpdate = true;
}

/* bulutun içinde kalan hedef ve halkalar: bulutun üstüne aynı biçim bir kez daha, koyu kenarlı ve parlak çizilir */
const netler = [], uNet = { value: 0 };
export function netYap(ag, renk, isik = 0) {
  const m = new T.InstancedMesh(ag.geometry, new T.ShaderMaterial({ ...KAT, uniforms: { uD, uK, uNet, uR: { value: new T.Color(...renk) }, uI: { value: isik } }, vertexShader: 'varying vec3 vN2,vP; varying float vz; void main(){ mat4 m=modelViewMatrix*instanceMatrix; vN2=mat3(m)*normal; vec4 e=m*vec4(position,1.); vP=e.xyz; vz=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: DER + 'uniform vec3 uR; uniform float uNet,uI; varying vec3 vN2,vP; varying float vz; void main(){ vec2 e=gl_FragCoord.xy/vec2(textureSize(uD,0)); if(uz(e)<vz-max(.6,vz*.012)) discard; vec3 n=normalize(vN2); float k=dot(n,normalize(-vP)); if(k<0.) discard; vec3 c=uR*mix(.40+.75*max(0.,n.y*.7+.35),1.,uI)*mix(.12,1.,mix(smoothstep(.10,.50,k),1.,uI)); float a=uNet*.88*smoothstep(900.,620.,vz); gl_FragColor=vec4(c*a,a); }' }), ag.instanceMatrix.count); m.instanceMatrix = ag.instanceMatrix; m.frustumCulled = false; m.renderOrder = -1; P.add(m); netler.push([m, ag]);
}

/* ---------- egzoz alevi ve 8. buhar konisi ---------- */
let alevM, buharM, buhar; export const jetler = [];
const KAT = { transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
function buharKur() {
  buharM = new T.ShaderMaterial({ ...KAT, side: T.BackSide, uniforms: { uD, uK, uG: U.uG, uGok, uA, uB: { value: b3 }, uTers: { value: new T.Matrix4() }, uZ: U.uZ, uGuc: { value: 0 } }, vertexShader: 'varying vec3 vL; varying float vz; void main(){ vL=position; vec4 e=modelViewMatrix*vec4(position,1.); vz=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: DER + GOK + `precision highp sampler3D; uniform sampler3D uB; uniform mat4 uTers; uniform vec3 uG; uniform float uZ,uGuc; varying vec3 vL; varying float vz;
      float yg(vec3 p){ float r=length(p.xy*vec2(1.,1.12)), q=p.z+.55; if(q<-.5||q>3.6) return 0.;                       // uca doğru açılan kabuk: basınç düşünce nem yoğuşur
        float yr=.50+2.35*sqrt(max(0.,q)*.42), kl=.13+.13*q; float ko=exp(-pow((r-yr)/kl,2.)); float ic=smoothstep(yr+.2,yr*.35,r)*.045; float u=smoothstep(-.35,.25,q)*smoothstep(3.0,1.1,q); float a=atan(p.y,p.x);
        float n=texture(uB,vec3(a*.48,q*.16-uZ*1.9,r*.10)).r*.65+texture(uB,vec3(a*1.9,q*.55-uZ*3.4,r*.3)).g*.35; float k=(ko+ic)*u*smoothstep(.22,.72,n+.18*ko);
        float q2=p.z-.4; vec2 kn=vec2(abs(p.x)-(1.15+q2*.16),p.y-.18); k*=.55*smoothstep(.55,-.15,p.y); k+=exp(-dot(kn,kn)*9.)*smoothstep(0.,.5,q2)*smoothstep(3.,.8,q2)*.5*n; return k; }
      void main(){ vec3 o=(uTers*vec4(cameraPosition,1.)).xyz, y=normalize(vL-o); vec3 iy=1./y, a=(vec3(-4.2,-4.2,-1.3)-o)*iy, b=(vec3(4.2,4.2,3.3)-o)*iy, mn=min(a,b), mx=max(a,b); float t0=max(0.,max(mn.x,max(mn.y,mn.z))), t1=min(mx.x,min(mx.y,mx.z)); vec2 e=gl_FragCoord.xy/vec2(textureSize(uD,0)); float or=length(vL-o)/vz; t1=min(t1,uz(e)*or); if(t1<=t0) discard;
        float dt=(t1-t0)/34., j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1.; vec3 L=vec3(0.); vec3 g=normalize((uTers*vec4(uG,0.)).xyz); float gs=max(0.,dot(normalize(mat3(uTers)*vec3(0.)+y),g)); vec3 ort=gok(vec3(0.,.8,.6))*.9+gok(vec3(uG.x,.1,uG.z))*.20;
        for(int i=0;i<34;i++){ vec3 p=o+y*(t0+(float(i)+j)*dt); float s=yg(p); if(s>.003){ float od=yg(p+g*.35)+yg(p+g*.8); float a2=1.-exp(-s*dt*1.55*uGuc); L+=T*a2*(ort+vec3(1.,.55,.28)*(1.4+5.*gs*gs*gs)*exp(-od*.7)); T*=1.-a2; } }
        gl_FragColor=vec4(L,1.-T); }` });
  buhar = new T.Mesh(new T.BoxGeometry(8.4, 8.4, 4.6), buharM); buhar.geometry.translate(0, 0, 1); buhar.frustumCulled = false; buhar.renderOrder = 6; buhar.visible = false; P.add(buhar);
  alevM = new T.ShaderMaterial({ ...KAT, side: T.DoubleSide, uniforms: { uD, uK, uZ: U.uZ, uBoy: { value: 1 } }, vertexShader: 'uniform float uZ; varying float vB,vz; varying vec3 vN2,vP; void main(){ vB=position.z; vec3 p=position; float r=(1.+.10*sin(vB*24.-uZ*9.))*mix(1.,.10,vB*vB); p.xy*=r*(1.+.05*sin(uZ*61.+vB*13.)); vN2=normalMatrix*normalize(vec3(position.xy,.3)); vec4 e=modelViewMatrix*vec4(p,1.); vP=e.xyz; vz=-e.z; gl_Position=projectionMatrix*e; }',
    fragmentShader: DER + 'uniform float uBoy; varying float vB,vz; varying vec3 vN2,vP; void main(){ vec2 e=gl_FragCoord.xy/vec2(textureSize(uD,0)); if(uz(e)<vz-.05) discard; float f=pow(abs(dot(normalize(vN2),normalize(-vP))),1.7), s=pow(clamp(1.-vB,0.,1.),1.5), el=pow(.5+.5*cos(vB*26.),5.)*smoothstep(.95,.2,vB); vec3 c=mix(vec3(1.5,.34,.16),vec3(5.,1.7,.28),smoothstep(1.,.15,vB)*f); c+=vec3(7.,4.2,2.2)*el*f*f; c+=vec3(9.,6.,3.5)*smoothstep(.16,.0,vB)*f; gl_FragColor=vec4(c*s*(f*1.5+.04)*uBoy,0.); }' });
}
/* ---------- 1. jet: pişirilmiş metal ve boya (PBR) ---------- */
const MOD = {};
export function jetYap(renk) {
  const g = new T.Group(), m = MOD.jet.material.clone(), u = { uRenk: { value: new T.Color(renk) }, uGuc: { value: 1 } }; g.rotation.order = 'YXZ'; m.emissiveMap.colorSpace = T.NoColorSpace; m.emissive.set(0xffffff); m.envMapIntensity = 1.5;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = 'uniform vec3 uRenk; uniform float uGuc;\n' + s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'vec3 mk=texture2D(emissiveMap,vEmissiveMapUv).rgb; diffuseColor.rgb*=mix(vec3(1.),uRenk*1.2,smoothstep(.05,.9,mk.r)); totalEmissiveRadiance=vec3(3.,1.1,.35)*3.5*uGuc*mk.g*mk.g;'); };
  const a = new T.Mesh(MOD.jet.geometry, m); a.castShadow = a.receiveShadow = true; g.add(a); g.scale.setScalar(1.9); S.add(g);
  const ge = new T.CylinderGeometry(.10, 1, 1, 18, 26, true); ge.rotateX(Math.PI / 2); ge.scale(1, 1, 1); { const p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + .5, r = Math.hypot(p.getX(i), p.getY(i)) || 1; p.setXYZ(i, p.getX(i) / r, p.getY(i) / r, z); } }
  const al = [-1, 1].map(s => { const q = new T.Mesh(ge, alevM); q.position.set(s * .60, -.02, 3.42); q.frustumCulled = false; q.renderOrder = 4; return q; }); const ag = new T.Group(); ag.rotation.order = 'YXZ'; ag.scale.setScalar(1.9); ag.add(...al); P.add(ag);
  return { g, u, al, ag, renk: c => u.uRenk.value.set(c), alev(b) { ag.position.copy(g.position); ag.quaternion.copy(g.quaternion); for (const q of al) q.scale.set(.235, .235, b * rast(.93, 1.07)); alevM.uniforms.uBoy.value = .55 + b * .16; u.uGuc.value = .8 + b * .2; },
    buhar(k) { buhar.visible = AC.buhar && k > .01; if (!buhar.visible) return; buhar.position.copy(g.position); buhar.quaternion.copy(g.quaternion); buhar.scale.setScalar(1.9); buhar.updateMatrixWorld(); buharM.uniforms.uTers.value.copy(buhar.matrixWorld).invert(); buharM.uniforms.uGuc.value = k; } };
}

/* ---------- son işlemler: 10. güneş ışınları, 11. anamorfik mercek, parlama, film tonu ---------- */
const P2 = {}; let rA, rB, rC, rI, rI2, cicek = [], ser = [], rH = [], gecmis = 0, kareNo = 0; const onK = new T.Matrix4(), onP = V(), onF = new T.Vector2(1, 1); export const kalite = { olcek: 1, msaa: 4, bulut: 3, adim: 34, ad: 'yüksek' }; let boyutXY = [405, 720];
function sonKur() {
  P2.kopya = gecis('uniform sampler2D uT; void main(){ gl_FragColor=texture2D(uT,vU); }', { uT: null });
  P2.esik = gecis('uniform sampler2D uT; uniform vec2 uP; vec3 al(vec2 o){ vec3 c=min(texture2D(uT,vU+o*uP).rgb,vec3(18.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(2.6,5.5,l)/(1.+l*.10); } void main(){ gl_FragColor=vec4((al(vec2(-1,-1))+al(vec2(1,-1))+al(vec2(-1,1))+al(vec2(1,1)))*.25,1.); }', { uT: null, uP: new T.Vector2() });
  P2.in = gecis('uniform sampler2D uT; uniform vec2 uP; void main(){ vec3 c=texture2D(uT,vU).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(uT,vU+o*uP).rgb; } gl_FragColor=vec4(c/8.,1.); }', { uT: null, uP: new T.Vector2() });
  P2.cik = gecis('uniform sampler2D uT,uU; uniform vec2 uP; void main(){ vec3 c=texture2D(uT,vU+vec2(-2,0)*uP).rgb+texture2D(uT,vU+vec2(2,0)*uP).rgb+texture2D(uT,vU+vec2(0,2)*uP).rgb+texture2D(uT,vU+vec2(0,-2)*uP).rgb; c+=2.*(texture2D(uT,vU+vec2(-1,1)*uP).rgb+texture2D(uT,vU+vec2(1,1)*uP).rgb+texture2D(uT,vU+vec2(1,-1)*uP).rgb+texture2D(uT,vU+vec2(-1,-1)*uP).rgb); gl_FragColor=vec4(texture2D(uU,vU).rgb+c/12.*.85,1.); }', { uT: null, uU: null, uP: new T.Vector2() });
  P2.mas = gecis(DER + 'uniform sampler2D uC; uniform vec2 uS; uniform float uO; void main(){ float g=step(3000.,uz(vU))*texture2D(uC,vU).a; vec2 q=(vU-uS)*vec2(uO,1.); gl_FragColor=vec4(vec3(g*exp(-dot(q,q)*26.)),1.); }', { uD: { ortak: uD }, uK: { ortak: uK }, uC: null, uS: new T.Vector2(), uO: .56 });
  P2.rad = gecis('uniform sampler2D uT; uniform vec2 uS; uniform float uL; void main(){ vec2 y=(uS-vU)*uL/10.; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), w=0.,c=0.; for(int i=0;i<10;i++){ float k=1.-float(i)*.055; c+=texture2D(uT,vU+y*(float(i)+j)).r*k; w+=k; } gl_FragColor=vec4(vec3(c/w),1.); }', { uT: null, uS: new T.Vector2(), uL: .8 });
  P2.ser = gecis('uniform sampler2D uT; uniform float uP,uE; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-4;i<5;i++){ float k=exp(-float(i*i)*.10); c+=max(texture2D(uT,vU+vec2(float(i)*uP,0.)).rgb-uE,0.)*k; w+=k; } gl_FragColor=vec4(c/w,1.); }', { uT: null, uP: 0, uE: 0 });
  P2.son = gecis(`uniform sampler2D uT,uB,uI,uM; uniform vec3 uIs; uniform float uMg,uOr,uFl; uniform vec2 uS;
    vec3 film(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
    void main(){ vec2 m=vU-.5; vec2 k=m*dot(m,m)*.012*uMg; vec3 c=min(texture2D(uT,vU).rgb,vec3(40.)); c.r=min(texture2D(uT,vU+k).r,40.); c.b=min(texture2D(uT,vU-k).b,40.);
      { float i=max(0.,texture2D(uI,vU).r-.035); vec2 q=(vU-uS)*vec2(uOr,1.); float a=atan(q.y,q.x), e=.5+.5*(sin(a*7.+uS.x*9.)*.45+sin(a*17.-uS.y*14.+1.)*.33+sin(a*31.+uS.x*21.)*.22); e=mix(.55,smoothstep(.30,.78,e)*2.1,smoothstep(.04,.16,length(q))); c*=1.-.14*smoothstep(.05,.5,i)*(1.-min(e,1.)); c+=i*i/(i+.08)*uIs*.50*e; } c+=texture2D(uB,vU).rgb*.20; vec3 s=texture2D(uM,vU).rgb; float l=dot(s,vec3(.3,.5,.2)); c+=mix(s,l*vec3(.22,.50,1.35),.72)*.28*uMg;
      vec3 h=vec3(0.); for(int i=0;i<4;i++){ float f=i==0?-.55:i==1?-1.05:i==2?.45:-1.6, b=i==0?.045:i==1?.085:i==2?.03:.12; vec2 q=(vU-.5)-(uS-.5)*f; q.y/=uOr; float r=length(q*vec2(1.,.62)); h+=(smoothstep(b,b*.88,r)*.25+smoothstep(.014,.0,abs(r-b))*.5)*(i==1?vec3(.25,.5,1.):i==2?vec3(1.,.55,.25):vec3(.35,.8,.75)); } float go=uFl*clamp(texture2D(uI,clamp(uS,.01,.99)).r*1.6,0.,1.); vec2 z=abs(vU-uS); c+=h*go*.13*uMg+uMg*go*(vec3(.16,.42,1.25)*exp(-z.y*150.)*exp(-z.x*1.5)*1.5+vec3(.7,.85,1.2)*exp(-z.y*520.)*exp(-z.x*3.2)*2.2);
      c=film(c*.98); float y=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(y),c,1.12); c*=mix(vec3(.86,.95,1.20),vec3(1.),smoothstep(0.,.36,y)); c*=mix(vec3(1.),vec3(1.06,1.,.90),smoothstep(.4,.95,y)); c*=1.-dot(m,m)*.45; c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/190.; gl_FragColor=vec4(c,1.); }`, { uT: null, uB: null, uI: null, uM: null, uIs: V(0, 0, 0), uMg: 1, uOr: .5625, uFl: 0, uS: new T.Vector2() });
}
export function boyut(w, h) {
  boyutXY = [w, h]; const pr = Math.min(devicePixelRatio || 1, 2) * kalite.olcek; R.setPixelRatio(pr); R.setSize(w, h, false); const X = Math.max(2, Math.round(w * pr)), Y = Math.max(2, Math.round(h * pr)); K.aspect = w / h; K.zoom = K.aspect > 1 ? 1.22 : Math.min(1, K.aspect * 16 / 9);      // uzun ekranda yanlar kırpılmaz, üstü ve altı açılır; yatayda görüş boydan daralır ki araç küçülmesin
  K.updateProjectionMatrix();
  for (const t of [rA, rB, rC, ...rH, rI, rI2, ...cicek, ...ser]) if (t) { t.depthTexture && t.depthTexture.dispose(); t.dispose(); }
  const y = (x, z, o = {}) => new T.WebGLRenderTarget(Math.max(1, Math.round(x)), Math.max(1, Math.round(z)), { type: T.HalfFloatType, depthBuffer: false, ...o });
  rA = new T.WebGLRenderTarget(X, Y, { type: T.HalfFloatType, samples: kalite.msaa, depthTexture: new T.DepthTexture(X, Y, T.UnsignedIntType) }); rB = y(X, Y, { depthBuffer: true }); const b = kalite.bulut * (pr > 1.3 ? 1.35 : 1); { const g = Math.min(X, Math.max(X / b, kalite.adim > 30 ? 210 : kalite.adim > 26 ? 190 : 170)); rC = y(g, g * Y / X); rH = [y(g, g * Y / X), y(g, g * Y / X)]; gecmis = 0; }      // bulut, kalite düşse de bu genişliğin altına inmez
  rI = y(X / 4, Y / 4); rI2 = y(X / 4, Y / 4); cicek = [1, 2, 3, 4, 5, 1, 2, 3, 4].map(n => y(X >> n, Y >> n)); ser = [y(X / 4, Y / 4), y(X / 4, Y / 4)];
}
const gp = V(); let sonZ = 0;
export function goruntu(dt, d, o) {
  uNet.value = yum(4150, 4500, pl(d)); for (const [m, a] of netler) { m.count = a.count; m.visible = uNet.value > .01 && a.count > 0; }
  U.uZ.value += dt; const t = U.uZ.value; dunya.forEach(f => f(d)); gunes(d, o.x, o.y); K.updateMatrixWorld(); dumanGuncel(dt); if (pl(d) > 2900 || t - sonZ > .05) { sonZ = t; dalgaGuncel(t); }
  const h = Math.tan(K.fov * Math.PI / 360) / K.zoom; uK.value.set(h * K.aspect, h, K.near, K.far); uD.value = rA.depthTexture; uT.value = rA.texture; uKam.value.copy(K.matrixWorld); uKp.value.copy(K.position); uDa.value = dT;
  R.setRenderTarget(rA); R.render(S, K); const cz = { ...R.info.render }; R.shadowMap.autoUpdate = false;
  P2.kopya.uniforms.uT.value = rA.texture; gec(P2.kopya, rB); R.autoClear = false;
  if (AC.su) { su.position.set(Math.round(K.position.x / 3) * 3, 0, Math.round(K.position.z / 3) * 3); R.setRenderTarget(rB); R.clearDepth(); R.render(suS, K); }
  if (AC.bulut) { bulM.uniforms.uAdim.value = kalite.adim; bulM.uniforms.uYol.value.set(o.yx, o.yy, d, o.simD || d); bulM.uniforms.uKare.value = ++kareNo % 64; gec(bulM, rC);
    const q = P2.bir.uniforms, yaz = rH[kareNo & 1]; q.uC.value = rC.texture; q.uE.value = rH[1 - (kareNo & 1)].texture; q.uOn.value.copy(onK); q.uF.value.set(uK.value.x, uK.value.y); q.uF0.value.copy(onF); q.uP.value.set(1 / rC.width, 1 / rC.height); q.uVar.value = gecmis && onP.distanceTo(K.position) < 25 ? 1 : 0; gec(P2.bir, yaz); gecmis = 1; onK.copy(K.matrixWorldInverse); onP.copy(K.position); onF.copy(q.uF.value);
    P2.bul.uniforms.uC.value = yaz.texture; P2.bul.uniforms.uP.value.set(1 / rC.width, 1 / rC.height); gec(P2.bul, rB); }
  R.setRenderTarget(rB); dAg.visible = !!AC.duman; R.render(P, K);
  gp.copy(K.position).addScaledVector(U.uG.value, 1000).project(K); const on = gp.z < 1, gx = gp.x * .5 + .5, gy = gp.y * .5 + .5, gor = on ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(gp.x), Math.abs(gp.y)) - .85) / .9) : 0, is = AC.isin && AC.bulut && gor > .01;
  if (is) { P2.mas.uniforms.uC.value = rH[kareNo & 1].texture; P2.mas.uniforms.uS.value.set(gx, gy); P2.mas.uniforms.uO.value = K.aspect; gec(P2.mas, rI); P2.rad.uniforms.uS.value.set(gx, gy); P2.rad.uniforms.uT.value = rI.texture; P2.rad.uniforms.uL.value = .94; gec(P2.rad, rI2); P2.rad.uniforms.uT.value = rI2.texture; P2.rad.uniforms.uL.value = .22; gec(P2.rad, rI); }
  const g = (m, s, q) => { m.uniforms.uT.value = s.texture; m.uniforms.uP.value.set(1 / s.width, 1 / s.height); gec(m, q); }; g(P2.esik, rB, cicek[0]); for (let i = 0; i < 4; i++) g(P2.in, cicek[i], cicek[i + 1]);
  let a = cicek[4]; for (let i = 3; i >= 0; i--) { P2.cik.uniforms.uU.value = cicek[i].texture; P2.cik.uniforms.uT.value = a.texture; P2.cik.uniforms.uP.value.set(.5 / a.width, .5 / a.height); gec(P2.cik, cicek[5 + i]); a = cicek[5 + i]; }
  if (AC.mercek) { let s = cicek[1]; [1, 4, 15, 40].forEach((p, i) => { P2.ser.uniforms.uT.value = s.texture; P2.ser.uniforms.uP.value = p / ser[0].width; P2.ser.uniforms.uE.value = i ? 0 : 5; gec(P2.ser, ser[i % 2]); s = ser[i % 2]; }); }
  const u = P2.son.uniforms; u.uT.value = rB.texture; u.uB.value = a.texture; u.uI.value = rI.texture; u.uIs.value.set(1, .47, .19).multiplyScalar(is ? (1.15 - .55 * yum(4300, 4900, pl(d))) * gor : 0); u.uM.value = ser[1].texture; u.uMg.value = AC.mercek ? 1 : 0; u.uOr.value = K.aspect; u.uS.value.set(gx, gy); u.uFl.value = on && Math.abs(gp.x) < 1.05 && Math.abs(gp.y) < 1.05 ? 1 : 0;
  gec(P2.son, null); R.autoClear = true; R.shadowMap.autoUpdate = true; return cz;
}
/* yavaş cihazda görüntü kademe kademe hafifler */
const KADEME = [{ olcek: .8, adim: 30 }, { bulut: 4, adim: 26 }, { olcek: .66, msaa: 2, golge: 1024 }, { msaa: 0 }, { olcek: .5 }], ol = { kil: 0, n: 0, t: 0, k: 0, once: 0, dur: false };
export function hizOlc(ms) {
  if (ol.dur || ms > 250) return; ol.n++; if (Math.abs(ms - 33.3) < 2.5) ol.kil++; if (ol.n < 20) return; ol.t += ms; if (ol.n < 70) return; const ort = ol.t / 50; const kil = ol.kil > 60; ol.n = ol.t = ol.kil = 0; kalite.ms = ort;
  if (ol.k === 2 && kil && ol.once > 32 && ol.once < 35) {      // telefon 30 kareye kilitliyse (pil tasarrufu) kaliteyi düşürmek işe yaramaz
    kalite.olcek = 1; kalite.adim = 34; kalite.bulut = 3; kalite.ad = '30 kilit'; ol.dur = true; boyut(...boyutXY); return; }
  if (ort < 25 || ol.k >= KADEME.length) return; ol.once = ort; const a = KADEME[ol.k++]; Object.assign(kalite, a); kalite.ad = 'kademe ' + ol.k; if (a.golge) { G.shadow.mapSize.set(a.golge, a.golge); G.shadow.map && G.shadow.map.dispose(); G.shadow.map = null; } boyut(...boyutXY);
}
const dunya = [];
export async function yukle(tuval, ilerle) {
  R = new T.WebGLRenderer({ canvas: tuval, antialias: false, alpha: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace;
  let n = 0; const TOP = 7, ad = () => ilerle(++n / TOP), say = p => p.then(x => { ad(); return x; }), tl = new T.TextureLoader(), nefes = () => new Promise(r => setTimeout(r));
  const [j, ka, bu] = await Promise.all([say(new GLTFLoader().loadAsync('model/jet.glb')), say(tl.loadAsync('doku/kaya.webp')), say(new T.ImageLoader().loadAsync('doku/bulut.webp'))]);
  j.scene.traverse(o => { if (o.isMesh) { MOD.jet = o; for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) if (o.material[k]) o.material[k].anisotropy = 8; } }); ka.wrapS = ka.wrapT = T.RepeatWrapping; ka.anisotropy = 4; U.uKaya.value = ka;
  gokKur(); bulutDoku(bu); await nefes(); dunya.push(araziYap(S)); ad(); await nefes(); dunya.push(ormanYap(S, R)); ad(); await nefes(); dunya.push(sehirYap(S)); dalgaKur(); dalgaGuncel(0); suKur(); bulutKur(); dumanKur(); buharKur(); sonKur(); ad(); await nefes();
  return { agac: dunya[1].say };
}
export { irtifa, cx, YOL, sinir, G, kalite as kal };
