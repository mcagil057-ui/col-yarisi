/* Gökyüzü Jeti: dünya (kanyon, orman, şehir). Rota -z yönünde, d = -z. Su hep y = 0. */
import * as T from './three.module.min.js';

export const sinir = (x, a, b) => Math.max(a, Math.min(b, x)), yum = (a, b, x) => { x = sinir((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new T.Vector3(x, y, z);
/* tekrarlanabilir rastgele ve değer gürültüsü */
export const tohum = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TB = new Float32Array(65536); { const r = tohum(11); for (let i = 0; i < 65536; i++) TB[i] = r(); }
const gur = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (i & 255) | (j & 255) << 8, b = ((i + 1) & 255) | (j & 255) << 8, c = (i & 255) | ((j + 1) & 255) << 8, e = ((i + 1) & 255) | ((j + 1) & 255) << 8; return (TB[a] * (1 - f) + TB[b] * f) * (1 - g) + (TB[c] * (1 - f) + TB[e] * f) * g; };
const fbm = (x, y, n) => { let t = 0, g = .5; for (let i = 0; i < n; i++) { t += g * gur(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; g *= .5; } return t; };
/* sırtlı fraktal: her kat öncekinin sırtında güçlenir */
const sirt = (x, y, n) => { let t = 0, g = .5, w = 1; for (let i = 0; i < n; i++) { let s = 1 - Math.abs(2 * gur(x, y) - 1); s *= s * w; w = sinir(s * 1.9, 0, 1); t += s * g; x = x * 2.07 + 31.7; y = y * 2.07 + 5.3; g *= .52; } return t; };

/* ---------- rota ---------- */
/* EK: [bölge ortası, oraya eklenen metre]. Bölge geçişleri kısa rotaya göre yazılı; pl(d) uzun rotayı kısaya, Dn(e) kısayı uzuna çevirir.
   Kanyon + orman eki ve şehir eki 36'nın katı olmalı, yoksa binalar sokaklara oturmaz. */
const EK = [[700, 612], [1850, 504], [3100, 504], [4150, 600], [5300, 780]];
export const YOL = 6000 + EK.reduce((t, e) => t + e[1], 0);
export const Dn = e => EK.reduce((t, [p, l]) => t + (p < e ? l : 0), e), pl = d => { let t = 0, o = d; for (const [p, l] of EK) { o -= sinir(d - p - t, 0, l); t += l; } return o; };
const PL = `float pl(float d){ return d${(() => { let t = 0; return EK.map(([p, l]) => { const s = `-clamp(d-${p + t}.,0.,${l}.)`; t += l; return s; }).join(''); })()}; }\n`;
export const cx = d => { const k = pl(d), e = yum(0, 260, k) * (1 - .55 * yum(1000, 1500, k)) * (1 - yum(2050, 2420, k)); return e * (40 * Math.sin(d * .0052) + 17 * Math.sin(d * .0117 + 1) - 14.3); };
export const irtifa = dd => { const d = pl(dd), k = (a, b, x0, x1) => x0 + (x1 - x0) * yum(a, b, d); return d < 1400 ? k(1000, 1400, 27, 33) : d < 2600 ? k(2250, 2600, 33, 36) : d < 3900 ? k(3500, 3900, 36, 19) : k(4480, 5080, 19, 262); };

export function yer(x, d) {
  const u = x - cx(d), a = Math.abs(u), e = pl(d), ko = yum(1100, 1330, e), os = yum(2330, 2470, e), sd = yum(3560, 3690, e); let h = 0;
  if (ko < 1) {                                // kanyon: nehir, moloz yamacı, basamaklı sarp duvar, plato
    const n = fbm(x * .013, d * .013, 4), r = sirt(x * .0085 + 3, d * .0085, 6), ol = sirt(x * .027 + 7, d * .027, 4), g = Math.max(26, 31 + 24 * n - 13 * r - 19 * ol), t = yum(g, g + 27 + 30 * n, a), b = 7;
    let y = -6 + 9.5 * yum(13, 30, a) + 6 * yum(22, 45, a) * fbm(x * .07, d * .07, 3) + t * (74 + 74 * r + 30 * fbm(x * .006 + 9, d * .006, 3)) + 44 * yum(90, 330, a) * r;
    const bs = y / 17 + n * 1.4, k = Math.floor(bs), f = bs - k; y += (k + Math.pow(f, 3.2) - bs) * 17 * .62 * t;                       // tabaka basamakları
    y += (sirt(x * .045, d * .045, 4) - .45) * b * (t * 1.5 + .12 * yum(24, 50, a)); h += y * (1 - ko);
  }
  if (ko > 0 && os < 1) h += ko * (1 - os) * (-5 + 7.5 * yum(13, 25 + 8 * gur(d * .02, 3), a) + yum(20, 80, a) * 13 * fbm(x * .02, d * .02, 4) + yum(70, 400, a) * (30 + 120 * sirt(x * .0042, d * .0042 + 7, 5)));
  if (os > 0 && sd < 1) h += os * (1 - sd) * (a < 27 ? -6 : 2.4);
  if (sd > 0) {                                // deniz: kıyısı uçurum, tepesi yarık yarık adalar
    const m = Math.max(0, sirt(x * .0068 + 1.3, d * .0068 + 4, 6) - .50) * yum(75, 190, a) * (1 - yum(4900, 5200, e)), k = yum(.0, .05, m), n = fbm(x * .021, d * .021, 3);
    h += sd * (-16 + k * (20 + 16 * n) + 150 * Math.pow(m, .9) * (.75 + .5 * n) + k * 34 * (sirt(x * .031 + 2, d * .031, 5) - .42) + k * 9 * (sirt(x * .11, d * .11 + 5, 3) - .4));
  }
  return h;
}

/* ---------- ortak değerler: hepsi aynı uniform nesnelerini paylaşır ---------- */
export const U = { uZ: { value: 0 }, uG: { value: V(0, .16, -1).normalize() }, uBen: { value: V(0, 0, 0) }, uKaya: { value: null }, uSimsek: { value: 0 } };
export const GUR = PL + `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
  float gur(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }\n`;
const DUNYA_V = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vD; varying vec3 vDN;').replace('#include <project_vertex>', `#include <project_vertex>
  vec4 dP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n dP=instanceMatrix*dP;\n#endif\n vD=(modelMatrix*dP).xyz; vDN=normal;`);

/* ---------- 2. arazi: bir kez üretilir, dilim dilim çizilir ---------- */
export function araziYap(S) {
  const xs = []; for (let i = -62; i <= 62; i++) { const t = Math.abs(i) / 62; xs.push(Math.sign(i) * (t < .1 ? t * 200 : t < .72 ? 20 + (t - .1) * 150 : 113 + Math.pow((t - .72) / .28, 1.6) * 340)); }
  const w = xs.length, DIL = 120, m = new T.MeshStandardMaterial({ roughness: .93, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uKaya: U.uKaya, uZ: U.uZ }); s.vertexShader = DUNYA_V(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uKaya; varying vec3 vD; varying vec3 vDN; float kAO; vec3 kN; float kP; ${GUR}
      vec3 uc(vec3 p, vec3 w, out vec3 n){ vec3 a=texture2D(uKaya,p.zy).rgb, b=texture2D(uKaya,p.xz).rgb, c=texture2D(uKaya,p.xy).rgb; n=vec3(0.,a.y*2.-1.,a.x*2.-1.)*w.x+vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y+vec3(c.x*2.-1.,c.y*2.-1.,0.)*w.z; return vec3(a.b*w.x+b.b*w.y+c.b*w.z); }`)
      .replace('#include <color_fragment>', `
        vec3 N=normalize(vDN), w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; float d=-vD.z, uzak=length(vViewPosition); vec3 n1,n2; float k1=uc(vD*vec3(.021,.030,.021),w,n1).x, k2=uc(vD*vec3(.085,.11,.085),w,n2).x; float g=gur(vD.xz*.05), g2=gur(vD.xz*.21+3.);
        kN=n1*.85+n2*.8*smoothstep(500.,60.,uzak); kAO=mix(.55,1.,smoothstep(.10,.50,k1))*mix(.75,1.,smoothstep(.1,.5,k2)); kP=.93; float dik=smoothstep(.80,.55,N.y);
        float y=vD.y+(k1-.4)*7.+(g-.5)*9.; float bant=gur(vec2(y*.21,1.7))*.6+gur(vec2(y*.62,8.))*.4;
        vec3 kaya=mix(vec3(.36,.115,.050),vec3(.66,.31,.155),smoothstep(.25,.75,bant)); kaya=mix(kaya,vec3(.78,.54,.36),smoothstep(.68,.80,bant)*.8); kaya=mix(kaya,vec3(.20,.070,.045),smoothstep(.55,.9,gur(vec2(vD.x*.09+vD.z*.09,vD.y*.018)))*.55*dik);
        vec3 kum=mix(vec3(.50,.25,.125),vec3(.66,.38,.21),g2); vec3 c=mix(kum,kaya*(.80+.35*k2),max(dik,.35*smoothstep(.4,.7,k1)));
        float e0=pl(d), ko=smoothstep(1100.,1330.,e0+(g-.5)*90.), os=smoothstep(2350.,2440.,e0), sd=smoothstep(3560.,3690.,e0);
        vec3 ot=mix(vec3(.030,.045,.012),vec3(.10,.095,.028),g2*.7+k2*.4); ot=mix(ot,vec3(.15,.085,.040),smoothstep(.62,.8,g)*.7); vec3 gk=mix(vec3(.17,.155,.14),vec3(.34,.31,.28),k2); vec3 o=mix(ot,gk,dik*.9); o=mix(o,vec3(.13,.095,.06),smoothstep(3.,.4,vD.y)); c=mix(c,o,ko);
        vec2 sk=abs(fract(vec2(abs(vD.x)-28.,d)/vec2(40.,36.))-.5); float cad=step(.41,max(sk.x,sk.y)); vec3 be=mix(vec3(.16,.155,.15),vec3(.035,.035,.038),cad)*(.75+.5*g2); be=mix(be,vec3(.6,.5,.3),cad*step(.492,max(sk.x,sk.y))*step(.5,fract((sk.x>sk.y?d:vD.x)*.16))*.5); c=mix(c,be,os*(1.-sd)); kN*=1.-.8*os*(1.-sd); kAO=mix(kAO,1.,os*(1.-sd));
        vec3 dk=mix(vec3(.085,.075,.070),vec3(.24,.20,.17),k2*k1*2.); dk=mix(dk,vec3(.05,.07,.02),smoothstep(.75,.9,N.y)*smoothstep(8.,30.,vD.y)*.9); c=mix(c,dk,sd);
        float is=smoothstep(2.2,.2,vD.y); c*=1.-.55*is; kP=mix(kP,.28,is); diffuseColor.rgb=c*mix(.55,1.,kAO);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kP;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(normalize(vDN)+kN),0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=kAO; reflectedLight.indirectSpecular*=kAO; reflectedLight.directDiffuse*=mix(1.,kAO,.4);')
      .replace('#include <emissivemap_fragment>', `{ float e=os*(1.-sd); vec2 f=fract(vec2(abs(vD.x)-28.,d)/vec2(40.,18.)); totalEmissiveRadiance+=vec3(1.,.50,.17)*e*.55*exp(-9.*length((f-vec2(.5-.5*sign(.5-f.x)*1.,.5))*vec2(2.2,1.))); }`);
  };
  const dilim = [];
  for (let d0 = -240; d0 < YOL + 1000; d0 += DIL) {
    const e0 = pl(d0); if (e0 > 5160) break; const ad = e0 < 1320 ? 2.9 : e0 < 2400 ? 6 : pl(d0 + DIL) < 3600 ? 30 : e0 < 3720 ? 6 : 4, n = Math.round(DIL / ad) + 1, st = DIL / (n - 1), sat = n + 2, h = new Float32Array(sat * w), p = new Float32Array(n * w * 3), nr = new Float32Array(n * w * 3), id = [];
    for (let j = 0; j < sat; j++) { const d = d0 + (j - 1) * st, c = cx(d); for (let i = 0; i < w; i++) h[j * w + i] = yer(c + xs[i], d); }
    let ust = -99; for (let j = 0; j < n; j++) { const d = d0 + j * st, c = cx(d), cc = (cx(d + st) - cx(d - st)) / (2 * st); for (let i = 0; i < w; i++) { const q = (j * w + i) * 3, k = (j + 1) * w + i, a = Math.max(0, i - 1), b = Math.min(w - 1, i + 1), hx = (h[k - i + b] - h[k - i + a]) / (xs[b] - xs[a]), hd = (h[k + w] - h[k - w]) / (2 * st) - hx * cc, l = 1 / Math.hypot(hx, 1, hd); p[q] = c + xs[i]; p[q + 1] = h[k]; p[q + 2] = -d; nr[q] = -hx * l; nr[q + 1] = l; nr[q + 2] = hd * l; ust = Math.max(ust, h[k]); } }
    if (ust < -1) continue;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; if (Math.max(p[a * 3 + 1], p[a * 3 + 4], p[(a + w) * 3 + 1], p[(a + w) * 3 + 4]) < -9) continue; id.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3)); g.setIndex(id); g.computeBoundingSphere();
    const a = new T.Mesh(g, m); a.receiveShadow = true; a.castShadow = e0 < 1320; S.add(a); dilim.push({ a, d0, d1: d0 + DIL });
  }
  return d => { for (const q of dilim) q.a.visible = q.d1 > d - 60 && q.d0 < d + 1500; };
}

/* ---------- 3. orman: ağaçlar kodla büyür; yakın ağaç gerçek dallı, uzak ağaç onun fotoğrafı ---------- */
function dalDokusu() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const q = c.getContext('2d'), r = tohum(3);
  const igne = (x, y, a, b, n) => { for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.cos(a) * b * t, py = y + Math.sin(a) * b * t; for (const s of [-1, 1]) { const ac = a + s * (.75 + r() * .45), l = (1 - t * .55) * (15 + r() * 15); q.strokeStyle = `hsl(${88 + r() * 32} ${30 + r() * 22}% ${11 + r() * 17}%)`; q.lineWidth = 2.1; q.beginPath(); q.moveTo(px, py); q.lineTo(px + Math.cos(ac) * l, py + Math.sin(ac) * l); q.stroke(); } } };
  q.strokeStyle = '#3a2817'; q.lineWidth = 7; q.beginPath(); q.moveTo(256, 508); q.lineTo(256, 40); q.stroke();                         // çam dalı (kök altta)
  igne(256, 500, -Math.PI / 2, 480, 150); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const t = .05 + i / 16, b = 215 * Math.pow(1 - t, .75) * (.8 + r() * .35) + 18, a = -Math.PI / 2 + s * (.95 - t * .3), y = 500 - t * 470; q.strokeStyle = '#33230f'; q.lineWidth = 3; q.beginPath(); q.moveTo(256, y); q.lineTo(256 + Math.cos(a) * b, y + Math.sin(a) * b); q.stroke(); igne(256, y, a, b, Math.round(b / 3)); }
  for (let i = 0; i < 620; i++) { const a = r() * 6.28, m = Math.pow(r(), .6) * 205, x = 768 + Math.cos(a) * m, y = 256 + Math.sin(a) * m, l = 15 + r() * 15, e = r() * 6.28; q.fillStyle = `hsl(${58 + r() * 40} ${38 + r() * 25}% ${14 + r() * 22}%)`; q.beginPath(); q.ellipse(x, y, l, l * .48, e, 0, 7); q.fill(); q.strokeStyle = 'rgba(20,18,4,.35)'; q.lineWidth = 1; q.beginPath(); q.moveTo(x - Math.cos(e) * l, y - Math.sin(e) * l); q.lineTo(x + Math.cos(e) * l, y + Math.sin(e) * l); q.stroke(); }
  const v = q.getImageData(0, 0, 1024, 512), a = v.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { const o = i % 4096 < 2048; a[i] = o ? 34 : 70; a[i + 1] = o ? 46 : 66; a[i + 2] = o ? 20 : 22; } q.putImageData(v, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function agacGeo(tur) {
  const P = [], N = [], UV = [], C = [], I = [], r = tohum(tur ? 21 : 9);
  const dort = (k, n, uv, c) => { const b = P.length / 3; k.forEach((p, i) => { P.push(p.x, p.y, p.z); const m = n(p); N.push(m.x, m.y, m.z); UV.push(...uv[i]); C.push(...c(p)); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const H = tur ? 9 : 15, govde = (r0, r1, h) => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283; dort([V(Math.cos(a) * r0, -1, Math.sin(a) * r0), V(Math.cos(b) * r0, -1, Math.sin(b) * r0), V(Math.cos(b) * r1, h, Math.sin(b) * r1), V(Math.cos(a) * r1, h, Math.sin(a) * r1)], p => V(p.x, .05, p.z).normalize(), [[.2485, .1], [.2515, .1], [.2515, .5], [.2485, .5]], () => tur ? [1.5, 1.2, 1] : [1.3, 1, .9]); } };
  if (!tur) { govde(.34, .05, H); for (let k = 0; k < 15; k++) { const t = k / 15, y = 1.7 + t * (H - 2.1), b = 4.1 * Math.pow(1 - t, .82) + .5, n = k < 10 ? 6 : 5; for (let i = 0; i < n; i++) { const a = (i + k * .41 + r() * .3) / n * 6.283, o = V(Math.cos(a), 0, Math.sin(a)), s = V(-o.z, 0, o.x), l = b * (.85 + r() * .3), e = -.22 - .30 * (1 - t) + r() * .12, g = l * .46, k0 = V(0, y, 0), k1 = V(o.x * l, y + e * l, o.z * l), eg = (r() - .5) * .5; dort([k0.clone().addScaledVector(s, -g), k0.clone().addScaledVector(s, g), k1.clone().addScaledVector(s, g).add(V(0, eg - .5, 0)), k1.clone().addScaledVector(s, -g).add(V(0, -eg - .5, 0))], p => V(p.x, 1.1 + (p.y - y), p.z).normalize(), [[.01, 0], [.49, 0], [.49, 1], [.01, 1]], p => { const q = .38 + .75 * Math.min(1, Math.hypot(p.x, p.z) / (b + .3)) * (.6 + .4 * t); return [q, q, q]; }); } } }
  else { govde(.42, .16, 5); const m = V(0, 6.1, 0); for (let i = 0; i < 66; i++) { const y = 1 - 2 * (i + .5) / 66, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = V(Math.cos(a) * q, y, Math.sin(a) * q), g = i % 3 ? 1 : .55, c = V(n.x * 3.7 * g, n.y * 2.8 * g, n.z * 3.7 * g).multiplyScalar(.85 + r() * .25).add(m), w = V(r() - .5, r() - .5, r() - .5).add(n.clone().multiplyScalar(.7)).normalize(), s = V().crossVectors(w, V(0, 1, .01)).normalize(), u = V().crossVectors(s, w), b = 1.5 + r() * .6; dort([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => c.clone().addScaledVector(s, x * b).addScaledVector(u, z * b)), p => p.clone().sub(m).add(V(0, .6, 0)).normalize(), [[.52, .02], [.98, .02], [.98, .98], [.52, .98]], p => { const q = .42 + .62 * sinir((p.distanceTo(m) - 1) / 3.6, 0, 1) * (.72 + .28 * sinir((p.y - 3) / 5, 0, 1)); return [q, q, q]; }); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const yaprak = (harita, uzak) => {
  const m = new T.MeshStandardMaterial({ map: harita, alphaTest: .42, side: T.DoubleSide, roughness: .78, vertexColors: !uzak, envMapIntensity: .8 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uZ: U.uZ, uG: U.uG, uBen: U.uBen });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZ; uniform vec3 uBen;').replace('#include <begin_vertex>', `vec3 transformed=position; { vec3 o=instanceMatrix[3].xyz; float e=max(0.,position.y); transformed.xz+=vec2(sin(uZ*1.7+o.x*.1+o.z*.07),cos(uZ*1.3+o.z*.1))*e*e*.0022; transformed.y+=sin(uZ*3.1+position.x*2.+o.x)*.03*length(position.xz);
      ${uzak ? 'vec3 f=o-uBen; if(-f.z<YAKIN && abs(f.x)<115.) transformed*=0.;' : ''} }`.replace('YAKIN', '150.'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uG;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <map_fragment>', uzak ? '#ifdef USE_MAP\n vec4 sm=texture2D(map,vMapUv); sm.rgb/=max(sm.a,.05); diffuseColor*=sm;\n#endif' : '#include <map_fragment>')
      .replace('#include <emissivemap_fragment>', `{ vec3 L=(viewMatrix*vec4(uG,0.)).xyz; float a=max(0.,dot(normalize(-vViewPosition),L)); totalEmissiveRadiance+=diffuseColor.rgb*vec3(3.2,1.9,.75)*(pow(a,3.)*1.5+.10)*(.35+.65*max(0.,dot(normal,L)*.5+.5)); }`); };
  return m;
};
export function ormanYap(S, R) {
  const dok = dalDokusu(), geo = [agacGeo(0), agacGeo(1)], yak = yaprak(dok, false), BOY = [[5.2, 16.5], [5.4, 11]];
  const rt = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 4 }), cS = new T.Scene(), eski = R.getClearColor(new T.Color()), ea = R.getClearAlpha(); rt.texture.anisotropy = 4;
  geo.forEach((g, i) => { const a = new T.Mesh(g, new T.MeshBasicMaterial({ map: dok, alphaTest: .42, side: T.DoubleSide, vertexColors: true })), [w, h] = BOY[i], k = new T.OrthographicCamera(-w, w, h, -1, .1, 60); k.position.z = 30; cS.clear(); cS.add(a); rt.viewport.set(i * 512, 0, 512, 1024); rt.scissor.set(i * 512, 0, 512, 1024); rt.scissorTest = true; R.setRenderTarget(rt); R.setClearColor(i ? 0x201c08 : 0x0c1006, 0); R.clear(); R.render(cS, k); });
  rt.viewport.set(0, 0, 1024, 1024); rt.scissorTest = false; R.setRenderTarget(null); R.setClearColor(eski, ea);
  const kart = geo.map((_, i) => { const P = [], N = [], UVt = [], I = [], [w, h] = BOY[i]; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + .3, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * x * w, -1 + y * (h + 1), s * x * w); const n = V(c * x * 1.1, .25 + y * .9, s * x * 1.1 + .4).normalize(); N.push(n.x, n.y, n.z); UVt.push((i + (x + 1) / 2) / 2, y); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UVt, 2)); g.setIndex(I); return g; }), uzm = yaprak(rt.texture, true);
  /* dikim */
  const r = tohum(77), o = new T.Object3D(), ren = new T.Color(), ag = [[], []], ARA = 8.6;
  for (let d = Dn(1150); d < Dn(2440); d += ARA) for (let u = -340; u <= 340; u += ARA) {
    const dd = d + (r() - .5) * ARA, x = cx(dd) + u + (r() - .5) * ARA, a = Math.abs(u), k = r(), y = yer(x, dd); if (a < 20 || y < 1.4 || k > yum(1180, 1380, pl(dd)) * (1 - yum(2310, 2400, pl(dd))) || gur(x * .018 + 40, dd * .018) < .20) continue;
    const t = gur(x * .012, dd * .012) + (r() - .5) * .35 > .56 ? 1 : 0, c = t ? [r() * .09 + .045, .55 + r() * .3, .50 + r() * .12] : [.24 + r() * .06, .12 + r() * .2, .50 + r() * .12], ol = Math.min(a < 32 ? 1 : 9, (.75 + r() * .75) * (r() < .1 ? .4 : 1)); o.position.set(x, y - .2, -dd); o.rotation.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08); o.scale.set(ol, ol * (.85 + r() * .35), ol); o.updateMatrix(); ren.setHSL(...c); ag[t].push({ d: dd, a: Math.abs(u), m: o.matrix.toArray(), c: [ren.r * 2.6, ren.g * 2.6, ren.b * 2.6] });
  }
  const DIL = 130, dil = [], NY = 210, yk = ag.map((l, t) => { l.sort((a, b) => a.d - b.d); for (let d = Dn(1100); d < Dn(2460); d += DIL) { const q = l.filter(e => e.d >= d && e.d < d + DIL); if (!q.length) continue; const m = new T.InstancedMesh(kart[t], uzm, q.length); q.forEach((e, i) => { m.instanceMatrix.array.set(e.m, i * 16); m.setColorAt(i, ren.setRGB(...e.c)); }); m.computeBoundingSphere(); m.receiveShadow = false; S.add(m); dil.push({ m, d0: d }); }
    const m = new T.InstancedMesh(geo[t], yak, NY); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NY * 3), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: dok, alphaTest: .42, side: T.DoubleSide }); S.add(m); return m; });
  let son = -99; const say = ag[0].length + ag[1].length;
  return Object.assign(d => {
    const acik = d > 0 && pl(d) < 2480; for (const q of dil) q.m.visible = q.d0 + DIL > d - 30 && q.d0 < d + 1300; yk.forEach(m => m.visible = acik && pl(d) > 940);
    if (Math.abs(d - son) < 7 || !acik) return; son = d; U.uBen.value.set(cx(d), 0, -d);
    yk.forEach((m, t) => { let n = 0; for (const e of ag[t]) { if (e.d < d - 30) continue; if (e.d > d + 158 || n >= NY) break; if (Math.abs(e.m[12] - U.uBen.value.x) > 118) continue; m.instanceMatrix.array.set(e.m, n * 16); m.instanceColor.array.set(e.c, n * 3); n++; } m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
  }, { say });
}

/* ---------- 5. şehir: her pencerenin arkasında, ışın izlenen küçük bir oda ---------- */
export function sehirYap(S) {
  const r = tohum(42), B = [], o = new T.Object3D(), kutu = new T.BoxGeometry(1, 1, 1); kutu.translate(0, .5, 0);
  for (let d = Dn(2452); d < Dn(3560); d += 36) for (const s of [-1, 1]) [[46, 26], [87, 28], [127, 29], [167, 30], [208, 31], [250, 32], [300, 34]].forEach(([u, g], i) => {
    if (i > 2 && r() < .08) return; const merkez = Math.exp(-(((pl(d) - 3020) / 330) ** 2)), h = (14 + 30 * r() + (i > 0 ? 62 : 12) * Math.pow(r(), 1.8) + merkez * (i > 0 ? 74 : 20) * r()) * (1 - .25 * (i > 4)), w = g * (.72 + .28 * r()), t = 25 * (.78 + .22 * r()), x = s * (u + 7), y0 = 2.4, z = -(d + 18), to = r() * 97 + 1, st = r();
    B.push([x, y0, z, w, h, t, to, st]); if (h > 62 && r() < .75) { const k = .55 + r() * .2; B.push([x, y0 + h, z, w * k, h * (.18 + r() * .25), t * k, to + 1, st]); }
    for (let k = 0; k < 3; k++) { const a = 2 + r() * 4; B.push([x + (r() - .5) * w * .6, y0 + h, z + (r() - .5) * t * .6, a, 1.5 + r() * 3, a * (.6 + r()), 0, st]); }
  });
  const m = new T.MeshStandardMaterial({ roughness: .8 }); m.onBeforeCompile = s => { s.uniforms.uKaya = U.uKaya;
    s.vertexShader = DUNYA_V(s.vertexShader).replace('#include <common>', '#include <common>\nattribute vec4 aB; varying vec4 vB; varying vec3 vO; varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aB; vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vO=position*vS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD; varying vec3 vDN; varying vec4 vB; varying vec3 vO; varying vec3 vS; uniform sampler2D uKaya; float cam=0.; vec3 oda=vec3(0.); ${GUR}
      float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      vec3 odaIzle(vec2 f, vec3 y, vec3 no, float gen, float yks){          // f: pencere içi 0..1, y: odaya bakan ışın (sağ, yukarı, içeri)
        float de=5.5; vec3 p=vec3(f.x*gen,f.y*yks,0.), b=vec3(gen,yks,de), iy=1./(y+vec3(1e-4)); vec3 t=max((b-p)*iy,-p*iy); float q=min(t.x,min(t.y,t.z)); vec3 v=p+y*q, u=v/b;
        float a=h3(no), b2=h3(no+7.1), c=h3(no+3.7), e=h3(no+11.3); float lit=step(.40,a); vec3 is=mix(vec3(1.,.56,.24),vec3(.86,.88,1.),step(.80,b2))*mix(.55,1.5,c);
        vec3 du=mix(mix(vec3(.72,.58,.42),vec3(.42,.52,.50),step(.5,c)),vec3(.66,.34,.26),step(.78,e)), r; float lamba=exp(-5.*length(u.xz-vec2(.5,.45)));
        if(t.z<=min(t.x,t.y)){ r=du; vec2 tb=abs(u.xy-vec2(.3+.4*b2,.62)); if(tb.x<.13&&tb.y<.13) r=mix(vec3(.10,.25,.34),vec3(.75,.4,.12),h3(no+floor(u.xyy*14.))); if(u.y<.72&&abs(u.x-.84)<.09) r=vec3(.18,.10,.06); }
        else if(t.y<=t.x){ if(y.y>0.) { r=vec3(.80,.77,.72)+step(abs(u.x-.5),.13)*step(abs(u.z-.45),.13)*7.; } else r=mix(vec3(.30,.17,.09),vec3(.42,.25,.14),step(.5,fract(u.x*5.)))*(.6+lamba); }
        else { r=du*.82; if(u.y<.66&&u.y>.06&&abs(u.z-.6)<.24) r=mix(vec3(.22,.12,.07),vec3(h3(no+floor(vec3(u.z*26.,u.y*6.,2.))),.3,.25)*.7,step(.15,fract(u.y*6.))); }
        float tz=de*.46; if(tz/y.z<q&&y.z>0.){ vec2 m=(p+y*(tz/y.z)).xy/b.xy; float kx=.25+.5*e; if(m.y<.30&&abs(m.x-kx)<.24) r=mix(vec3(.30,.09,.07),vec3(.10,.17,.25),step(.5,b2))*(.7+.5*step(.16,m.y)); else if(b2>.55){ vec2 g=m-vec2(kx,.47); if(length(g*vec2(gen/yks,1.))<.075||(m.y<.42&&abs(g.x)<.07)) r=vec3(.05,.04,.045); } else if(c>.5&&m.y<.5&&abs(m.x-.12)<.06+.05*sin(m.y*40.)) r=vec3(.05,.13,.04); }
        r*=(.30+.70*exp(-1.6*length(u-vec3(.5,.95,.45))))*(1.-.35*u.z); float pr=step(.64,e)*smoothstep(.16+.3*b2,.15+.3*b2,min(f.x,1.-f.x)); r=mix(r,vec3(.62,.42,.28)*(.55+.3*sin(f.x*90.)),pr);
        return r*(lit>.5?is*2.3:vec3(.035,.04,.055)); }`)
      .replace('#include <color_fragment>', `
        vec3 N=normalize(vDN); float cati=step(.5,N.y), g=gur(vD.xz*.3+vD.y*.2), uzak=length(vViewPosition); float st=vB.y; vec3 be=mix(mix(vec3(.34,.30,.27),vec3(.46,.33,.24),step(.35,st)),mix(vec3(.13,.145,.17),vec3(.55,.52,.48),step(.85,st)),step(.62,st)); diffuseColor.rgb=be*(.72+.4*g);
        float ky=.8, kadet=step(.5,vB.x)*(1.-cati);
        if(kadet>.5){
          bool xy=abs(N.x)>.5; float u=xy?vO.z+vS.z*.5:vO.x+vS.x*.5, gn=xy?vS.z:vS.x; bool dv=st>.62&&st<.85; float G=gn/max(1.,floor(gn/(dv?3.1:4.2))), Y=vS.y/max(1.,floor(vS.y/3.7)); vec2 h=vec2(u/G,vO.y/Y), i=floor(h), f=h-i; vec2 fw=fwidth(h);
          vec2 kn=dv?vec2(.035,.075):vec2(.17,.20), k0=smoothstep(kn-fw,kn+fw,f)*smoothstep(kn-fw,kn+fw,1.-f); cam=k0.x*k0.y; if(!dv&&i.y<1.) cam*=step(.2,f.y); float uzk=smoothstep(.35,1.1,max(fw.x,fw.y));
          vec3 W=normalize(vD-cameraPosition); vec3 sg=xy?vec3(0.,0.,1.):vec3(1.,0.,0.); vec3 y=vec3(dot(W,sg),W.y,-dot(W,N)); vec2 fi=clamp((f-kn)/(1.-2.*kn),0.,1.); vec3 no=vec3(i,floor(vB.x*13.)+(xy?3.:0.)+(N.x+N.z>0.?50.:0.));
          vec3 or=vec3(.5,.29,.15)*.50; oda=uzk<.98?mix(odaIzle(fi,y,no,G,Y),or*step(.40,h3(no))*2.,uzk):or; cam=mix(cam,.55,uzk); float c2=1.-cam;
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*step(f.y,.08)),vec3(.02,.025,.03),cam); ky=mix(ky,.06,cam); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ky;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
      .replace('#include <emissivemap_fragment>', '{ float fr=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),4.); totalEmissiveRadiance+=oda*cam*(1.-fr)*1.15; }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=mix(material.specularColor,vec3(.20),cam);');
  };
  const a = new T.InstancedMesh(kutu, m, B.length), ab = new Float32Array(B.length * 4); B.forEach(([x, y, z, w, h, t, to, st], i) => { o.position.set(x, y, z); o.scale.set(w, h, t); o.updateMatrix(); a.setMatrixAt(i, o.matrix); ab.set([to, st, 0, 0], i * 4); }); kutu.setAttribute('aB', new T.InstancedBufferAttribute(ab, 4)); a.castShadow = a.receiveShadow = true; a.frustumCulled = false; S.add(a);
  /* rıhtım lambaları, kırmızı uçak uyarı ışıkları, köprüler */
  const L = []; for (let d = Dn(2460); d < Dn(3590); d += 18) for (const s of [-1, 1]) L.push([s * 28.5, 7.6, -d, .42, 1, .58, .22, 9]); for (const b of B) if (b[4] > 60 && b[6]) L.push([b[0], b[1] + b[4] + 1, b[2], .5, 1, .08, .04, 7]);
  const lm = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial(), L.length); L.forEach(([x, y, z, b, k, l, n, g], i) => { o.position.set(x, y, z); o.scale.setScalar(b); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); lm.setColorAt(i, new T.Color(k * g, l * g, n * g)); }); lm.frustumCulled = false; S.add(lm);
  const bt = new T.MeshStandardMaterial({ color: '#57514c', roughness: .85 }), dr = []; for (let d = Dn(2460); d < Dn(3590); d += 18) for (const s of [-1, 1]) dr.push([s * 28.5, 5, -d, .16, 5.2, .16]);
  for (const d of [Dn(2740), Dn(3100) + 220, Dn(3330)]) { dr.push([0, 11.4, -d, 66, 1.3, 9]); for (const s of [-1, 1]) { dr.push([s * 17, 5.4, -d, 3, 11, 7], [0, 12.5, -d + s * 4.4, 66, .9, .35]); } }
  const dm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), bt, dr.length); dr.forEach(([x, y, z, w, h, t], i) => { o.position.set(x, y, z); o.scale.set(w, h, t); o.updateMatrix(); dm.setMatrixAt(i, o.matrix); }); dm.castShadow = dm.receiveShadow = true; dm.frustumCulled = false; S.add(dm);
  return d => { a.visible = lm.visible = dm.visible = pl(d) > 1050 && pl(d) < 3620; };
}
