import * as T from './three.module.min.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  yol: 2000,                                   // yarışın uzunluğu
  duraklar: [.1, .26, .42, .58, .74, .9],      // yarışın neresinde soru çıkar (0-1)
  soruSayisi: 1,                               // her durakta kaç soru sorulur
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 34, turbo: 54,
};
const W = 6;                                   // yolun yarı genişliği
const RENK = ['#e4572e', '#1f6feb', '#ffd23f', '#1f9d55', '#a24bd0', '#f4f4f4'];

const $ = s => document.querySelector(s);
const rast = (a, b) => a + Math.random() * (b - a);
const tam = (a, b) => Math.floor(rast(a, b + 1));
const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = tam(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bekle = ms => new Promise(r => setTimeout(r, ms));

/* ---------- konuşma (Osman) ---------- */
const SESLER = ['n1','n2','n3','n4','n5','n6','n7','n8','n9','n10','arti','eksi','kaceder','olsun','ovgu2','ovgu3','ovgu4','ovgu5'];
const kaynak = {};
SESLER.forEach(async a => { try { const r = await fetch('ses/' + a + '.mp3'); if (!r.ok) throw 0; kaynak[a] = URL.createObjectURL(await r.blob()); } catch (e) {} });
const calar = new Audio(); let soz = 0;
function sus() { soz++; calar.pause(); }
function cal(ad) {
  return new Promise(bit => {
    let t; const son = () => { clearTimeout(t); if (calar.onended === son) calar.onended = calar.onerror = null; bit(); };
    calar.onended = calar.onerror = son;
    calar.src = kaynak[ad] || 'ses/' + ad + '.mp3';
    t = setTimeout(son, 5000);                 // ses takılırsa oyun durmasın
    calar.play().catch(() => { clearTimeout(t); t = setTimeout(son, calar.onended === son ? 600 : 0); });
  });
}
async function de(...adlar) { sus(); const ben = soz; for (const a of adlar) { await cal(a); if (ben !== soz) return false; } return true; }

/* ---------- efekt sesleri ---------- */
let ac, motorSes, motorOsc;
function sesAc() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      motorOsc = ac.createOscillator(); motorOsc.type = 'sawtooth'; motorOsc.frequency.value = 60;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
      motorSes = ac.createGain(); motorSes.gain.value = 0;
      motorOsc.connect(f).connect(motorSes).connect(ac.destination); motorOsc.start();
    }
    ac.resume();
  } catch (e) { ac = null; }
}
function bip(f0, f1, s, tur = 'square', g = .06, gec = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), k = ac.createGain(), t = ac.currentTime + gec;
  o.type = tur; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + s);
  k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.001, t + s);
  o.connect(k).connect(ac.destination); o.start(t); o.stop(t + s);
}
const fx = {
  carp: () => bip(180, 50, .3, 'square', .09), turbo: () => bip(200, 900, .5, 'sawtooth', .05),
  gurle: () => bip(70, 32, 1.3, 'sawtooth', .16), dogru: () => [523, 659, 784, 1047].forEach((f, i) => bip(f, f, .18, 'triangle', .13, i * .08)),
  yanlis: () => bip(260, 170, .3, 'triangle', .13), dur: () => bip(700, 300, .25, 'triangle', .13),
};

/* ---------- sahne: her şey tek bir küpten ---------- */
const tuval = $('#c');
let R;
try { R = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true }); } catch (e) { $('#hata').hidden = false; $('#menu').hidden = true; throw e; }
R.shadowMap.enabled = true;
const S = new T.Scene(); S.fog = new T.Fog('#ffd59a', 70, 210);
const K = new T.PerspectiveCamera(72, 9 / 16, .1, 400);
S.add(new T.HemisphereLight('#fff1d6', '#c07a45', 1.9));
const G = new T.DirectionalLight('#ffe2b0', 2.3); G.castShadow = true;
G.shadow.mapSize.set(1024, 1024); Object.assign(G.shadow.camera, { left: -26, right: 26, top: 44, bottom: -26, near: 1, far: 120 });
S.add(G, G.target);

const KUP = new T.BoxGeometry(1, 1, 1), MAT = {};
const mat = (r, isik) => MAT[r + !!isik] ||= isik ? new T.MeshBasicMaterial({ color: r }) : new T.MeshLambertMaterial({ color: r });
function kutu(ana, r, [gx, gy, gz], [x, y, z], o = {}) {
  const m = new T.Mesh(KUP, mat(r, o.isik)); m.scale.set(gx, gy, gz); m.position.set(x, y, z);
  if (o.dx) m.rotation.x = o.dx; if (o.dy) m.rotation.y = o.dy; if (o.dz) m.rotation.z = o.dz;
  m.castShadow = o.golge !== false; m.receiveShadow = !!o.alir; ana.add(m); return m;
}

/* zemin, güneş */
const zemin = new T.Group(); S.add(zemin);
kutu(zemin, '#e2a05a', [500, 1, 520], [0, -.55, -150], { golge: false, alir: true });
kutu(zemin, '#cf8546', [W * 2 + 3, 1, 520], [0, -.5, -150], { golge: false, alir: true });
const gunes = new T.Mesh(KUP, new T.MeshBasicMaterial({ color: '#fff0b8', fog: false })); gunes.scale.set(34, 34, 1); gunes.rotation.z = Math.PI / 4; S.add(gunes);

/* tekrar tekrar kullanılan manzara */
const MANZARA = 336, manzara = [];
function ekle(d, x, kur) { const g = new T.Group(); g.position.x = x; kur(g); S.add(g); manzara.push({ g, d }); }
for (let i = 0; i < 28; i++) for (const y of [-1, 1]) ekle(i * 12, y * (W + 1.6), g => kutu(g, i % 2 ? '#fff4e0' : '#e4572e', [.5, .5, 5], [0, .2, 0]));
for (let i = 0; i < 34; i++) { const y = i % 2 ? 1 : -1; ekle(i * 10 + rast(0, 6), y * rast(12, 32), g => { const h = rast(2, 4.5); kutu(g, '#3f8f5b', [.9, h, .9], [0, h / 2, 0]); kutu(g, '#3f8f5b', [1.5, .6, .6], [.9, h * .5, 0]); kutu(g, '#3f8f5b', [.6, 1.4, .6], [1.4, h * .5 + .6, 0]); if (i % 3) { kutu(g, '#357a4d', [1.5, .6, .6], [-.9, h * .35, 0]); kutu(g, '#357a4d', [.6, 1.1, .6], [-1.4, h * .35 + .5, 0]); } }); }
for (let i = 0; i < 24; i++) ekle(i * 14, (i % 2 ? 1 : -1) * rast(16, 46), g => { const w = rast(8, 18); kutu(g, '#eab06c', [w, 1.4, w * .7], [0, 0, 0], { dy: rast(-.4, .4), alir: true }); kutu(g, '#f0bd7d', [w * .55, 1.5, w * .4], [0, .9, 0], { dy: rast(-.4, .4) }); });
for (let i = 0; i < 12; i++) ekle(i * 28, (i % 2 ? 1 : -1) * rast(46, 78), g => { const h = rast(12, 30), w = rast(12, 22); kutu(g, '#b9603a', [w, h, w], [0, h / 2, 0], { golge: false }); kutu(g, '#d17d4c', [w * 1.04, h * .16, w * 1.04], [0, h * .62, 0], { golge: false }); kutu(g, '#a65231', [w * .6, h * .3, w * .6], [0, h * 1.1, 0], { golge: false }); });
for (let i = 0; i < 8; i++) ekle(i * 42, rast(-60, 60), g => { const y = rast(38, 54); g.position.y = y; kutu(g, '#fff4e0', [16, 3, 6], [0, 0, 0], { golge: false }); kutu(g, '#ffffff', [9, 3.4, 5], [1, 2, 0], { golge: false }); });

/* ---------- motor ---------- */
function motorYap(renk) {
  const g = new T.Group(), i = new T.Group(); g.add(i);
  kutu(i, renk, [.9, .55, 3], [0, 0, 0]); kutu(i, renk, [.6, .35, 1.3], [0, -.05, -2]); kutu(i, '#3b2418', [.7, .25, 1.1], [0, .38, .35]);
  kutu(i, '#3b2418', [1.7, .16, .16], [0, .62, -.9]); kutu(i, '#3b2418', [.16, .5, .16], [0, .4, -.9]);
  const alev = [];
  for (const y of [-1, 1]) {
    kutu(i, '#5a4a42', [.5, .5, 2], [y * .95, -.12, .6]); kutu(i, renk, [.6, .2, 1.2], [y * .95, .2, .6]); kutu(i, '#5a4a42', [.9, .14, .5], [y * .5, -.1, .4]);
    alev.push(kutu(i, '#7ff0ff', [.34, .34, .8], [y * .95, -.12, 1.9], { isik: true, golge: false }));
    kutu(i, '#7ff0ff', [.4, .1, 1.4], [y * .95, -.42, .6], { isik: true, golge: false });
  }
  kutu(i, '#fff4e0', [.75, .85, .5], [0, .95, .25], { dx: -.25 });                       // sürücü
  kutu(i, renk, [.72, .66, .72], [0, 1.68, .05]); kutu(i, '#26323f', [.6, .26, .1], [0, 1.7, -.34]);
  for (const y of [-1, 1]) { kutu(i, '#fff4e0', [.2, .2, 1], [y * .5, .85, -.38], { dx: -.25 }); kutu(i, '#26323f', [.25, .3, .9], [y * .45, .45, .1]); }
  S.add(g); return { g, i, alev, renk };
}
const motorlar = RENK.map(motorYap);
const beyaz = new T.Group(); kutu(beyaz, '#ffffff', [.55, .55, .55], [0, 0, 0], { isik: true, golge: false, dz: Math.PI / 4 }); S.add(beyaz);   // çocuğun motorunu gösteren işaret

/* ---------- toz ve konfeti ---------- */
const TN = 240, toz = new T.InstancedMesh(KUP, new T.MeshLambertMaterial(), TN), tozlar = [...Array(TN)].map(() => ({ o: 0 })); let ti = 0;
toz.frustumCulled = false; S.add(toz); const tmp = new T.Object3D(), rk = new T.Color(); for (let i = 0; i < TN; i++) toz.setColorAt(i, rk.set('#fff'));
function tozAt(x, y, z, r, n, g = 1, hy = 6) {
  for (let k = 0; k < n; k++) { const p = tozlar[ti]; Object.assign(p, { o: 1, x: x + rast(-g, g), y: y + rast(0, .5), z: z + rast(-g, g), vx: rast(-4, 4) * g, vy: rast(.3, 1) * hy, vz: rast(-3, 3) * g, b: rast(.25, .7) * Math.min(g, 2), s: rast(.8, 1.5) }); toz.setColorAt(ti, rk.set(r)); ti = (ti + 1) % TN; }
  toz.instanceColor.needsUpdate = true;
}
function tozGuncel(dt) {
  tozlar.forEach((p, i) => {
    if (p.o > 0) { p.o -= dt / p.s; p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0) { p.y = 0; p.vy = 0; } }
    const b = p.o > 0 ? p.b * Math.min(1, p.o * 2) : 0; tmp.position.set(p.x || 0, p.y || 0, p.z || 0); tmp.rotation.set(p.o * 4, p.o * 3, 0); tmp.scale.setScalar(b || .0001); tmp.updateMatrix(); toz.setMatrixAt(i, tmp.matrix);
  });
  toz.instanceMatrix.needsUpdate = true;
}

/* ---------- dev solucan ---------- */
function solucanYap(n, boy, r1 = '#c65b7c', r2 = '#e88ca0') {
  const par = [];
  for (let k = 0; k < n; k++) {
    const g = new T.Group(), b = boy * (1 - .55 * Math.max(0, k / n - .35)); g.visible = false; S.add(g); par.push(g);
    kutu(g, k % 2 ? r1 : r2, [b, b, b * .82], [0, 0, 0]);
    if (k) { kutu(g, '#f7c9a8', [b * .7, .3, b * .6], [0, -b * .5, 0]); continue; }
    kutu(g, r1, [b * 1.12, b * .5, b * .7], [0, b * .34, b * .55]); kutu(g, r1, [b * 1.02, b * .28, b * .6], [0, -b * .44, b * .5], { dx: .3 });   // baş ileri = +z
    kutu(g, '#5b1f33', [b * .8, b * .5, .4], [0, -.1 * b, b * .5]);
    for (const x of [-.36, -.12, .12, .36]) { kutu(g, '#fff', [b * .13, b * .2, b * .13], [x * b, .04 * b, b * .84]); }
    for (const x of [-1, 1]) { kutu(g, '#fff', [b * .34, b * .4, b * .34], [x * b * .36, b * .72, b * .55]); kutu(g, '#26323f', [b * .18, b * .22, b * .12], [x * b * .36, b * .72, b * .74]); }
  }
  return par;
}
const v1 = new T.Vector3();
function dizilt(par, yer) {   // yer(k) -> [x,y,z] ya da null
  const p = par.map((g, k) => yer(k)); par.forEach((g, k) => {
    const q = p[k]; g.visible = !!q && q[1] > -5; if (!g.visible) return; g.position.set(...q);
    const o = k ? p[k - 1] : yer(-.5); if (o) { v1.set(...o); if (v1.distanceToSquared(g.position) > .001) g.lookAt(v1); }
  });
}
const yakin = solucanYap(24, 4.2), uzak = solucanYap(30, 6, '#8f5bb0', '#b98ad0');
let sol = null, solSay = 0;                    // yoldaki solucan olayı
const tepe = new T.Group(); [[5.5, .8], [4, 1.5], [2.4, 2.2]].forEach(([w, h]) => kutu(tepe, '#eab06c', [w, h, w], [0, h / 2 - .2, 0])); tepe.visible = false; S.add(tepe);
function solucanCikar() {
  const tur = solSay++ % 2 ? 'kule' : 'kemer', x = tur === 'kule' ? [-3.6, 3.6, 0][tam(0, 2)] : (Math.random() < .5 ? -1 : 1);
  sol = { tur, x, d: ben.d + (tur === 'kule' ? 120 : 140), t: 0, y: -14, ses: 0 };
}
function solucanGuncel(dt) {
  if (!sol) return; const s = sol; s.t += dt; const z = -s.d;
  if (s.tur === 'kemer') {                     // yolun üstünden atlar, altından geçilir
    const A = 21, H = 15, u = (s.t - .6) * 30, yon = s.x;
    if (s.t < .7) { if (Math.random() < .5) tozAt(-yon * A, 0, z, '#eab06c', 2, 2.4, 9); } else if (!s.ses) { s.ses = 1; fx.gurle(); sarsinti = .5; tozAt(-yon * A, 0, z, '#eab06c', 34, 3, 16); }
    dizilt(yakin, k => { const q = (u - k * 2.9) / 58; return q < -.06 || q > 1.06 ? null : [yon * (-A + 2 * A * q), Math.sin(Math.PI * q) * H - 1.5, z]; });
    if (u - 24 * 2.9 > 62) solucanBit();
  } else {                                     // yoldan kule gibi çıkar, yanından geçilir
    tepe.visible = true; tepe.position.set(s.x, 0, z);
    const cik = s.t > .9 && ben.d < s.d + 7; s.y += ((cik ? 12 : -16) - s.y) * Math.min(1, dt * (cik ? 4.5 : 2.5));
    if (s.t < .9) { if (Math.random() < .5) tozAt(s.x, 1, z, '#eab06c', 2, 1.6, 8); } else if (!s.ses) { s.ses = 1; fx.gurle(); sarsinti = .5; tozAt(s.x, 0, z, '#eab06c', 40, 2.5, 16); }
    dizilt(yakin, k => { const y = s.y - Math.max(0, k) * 3.1; const e = Math.max(0, y) / 12; if (k < 0) return [s.x + Math.sin(s.t * 2.2) * 1.3, y - .5, z + 3]; return y < -4 ? null : [s.x + Math.sin(s.t * 2.2 - k * .5) * 1.3 * e, y, z]; });
    if (!cik && s.t > 2 && s.y < -13) solucanBit();
  }
}
function solucanBit() { sol = null; tepe.visible = false; yakin.forEach(g => g.visible = false); }

/* ---------- yarış ---------- */
let durum = 'menu', zaman = 0, sarsinti = 0, durakNo = 0, sonrakiSol = 0, ilkte = 0, hedefX = 0, secili = 0, bitenler = [], kamYan = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}
let ben, rakip, engeller = []; const pist = new T.Group(); S.add(pist);

function kur() {
  pist.clear(); engeller = []; solucanBit(); solSay = 0; durakNo = 0; ilkte = 0; hedefX = 0; bitenler = []; sonrakiSol = 130;
  const kalan = karistir(motorlar.map((_, i) => i).filter(i => i !== secili));
  const kur1 = (no, x, d, o) => ({ m: motorlar[no], no, x, d, v: 0, hx: x, yat: 0, carp: 0, turbo: 0, faz: rast(0, 9), bitti: 0, ...o });
  ben = kur1(secili, 0, 0, { ben: true });
  rakip = kalan.map((no, i) => kur1(no, [-4.4, 4.4, -2.4, 2.4, 0][i], [2, 2, 7, 7, 10][i], { ofs: [-9, 0, 8, 16, 24][i] }));
  for (let d = 90; d < AYAR.yol - 60; d += rast(28, 42)) {
    const s = karistir([-4, 0, 4]);
    if (Math.random() < .42) { const g = new T.Group(); [0, 1, 2].forEach(k => { for (const y of [-1, 1]) kutu(g, '#7ff0ff', [.4, .16, 1.7], [y * .55, .1, 1.6 - k * 1.6], { dy: y * .75, isik: true, golge: false }); }); g.position.set(s[0], 0, -d); pist.add(g); engeller.push({ tur: 'turbo', x: s[0], d, g }); }
    else for (let k = 0; k < (Math.random() < .3 ? 2 : 1); k++) { const g = new T.Group(); kutu(g, '#8a5a44', [2.3, 1.7, 2], [0, .7, 0], { dy: rast(-.5, .5) }); kutu(g, '#a26d50', [1.4, 1, 1.3], [rast(-.5, .5), 1.7, 0], { dy: rast(-.6, .6) }); kutu(g, '#79503d', [1, .9, 1], [1.4, .3, .5], { dy: .4 }); g.position.set(s[k], 0, -d); pist.add(g); engeller.push({ tur: 'kaya', x: s[k], d, g }); }
  }
  const b = new T.Group(); b.position.z = -AYAR.yol; for (const y of [-1, 1]) kutu(b, '#e4572e', [1.2, 11, 1.2], [y * (W + 2), 5.5, 0]);
  for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) { kutu(b, (i + k) % 2 ? '#26323f' : '#ffffff', [1, 1, .8], [i - 7.5, 9.5 + k, 0]); kutu(b, (i + k) % 2 ? '#26323f' : '#ffffff', [1, .1, 1], [i - 7.5, .05, k], { golge: false }); }
  pist.add(b);
}
function sirala() { return [...bitenler, ...[ben, ...rakip].filter(m => !m.bitti).sort((a, b) => b.d - a.d)]; }

function surus(m, dt) {
  m.carp = Math.max(0, m.carp - dt); m.turbo = Math.max(0, m.turbo - dt);
  let hv;
  if (m.ben) { hv = m.carp ? AYAR.hiz * .45 : m.turbo ? AYAR.turbo : AYAR.hiz; m.hx = sinir(hedefX, -W + .8, W - .8); }
  else {
    const kay = m.ofs - ilkte * 5.5 + Math.sin(zaman * .35 + m.faz) * 6;                  // ilk denemede bilinen her soru çocuğu öne geçirir
    hv = m.bitti ? AYAR.hiz : sinir(AYAR.hiz + (ben.d + kay - m.d) * .55, 20, 50);
    if (zaman > (m.karar || 0)) { m.karar = zaman + rast(.8, 2); m.hx = rast(-W + 1, W - 1); }
    for (const e of engeller) if (e.tur === 'kaya' && e.d > m.d && e.d - m.d < 24 && Math.abs(e.x - m.hx) < 2.4) m.hx = e.x + (e.x > 0 ? -3.4 : 3.4);
    if (sol && sol.tur === 'kule' && sol.d > m.d && sol.d - m.d < 45 && Math.abs(sol.x - m.hx) < 4) m.hx = sol.x > 0 ? sol.x - 5 : sol.x + 5;
    m.hx = sinir(m.hx, -W + .8, W - .8);
  }
  m.v += (hv - m.v) * Math.min(1, dt * (m.turbo ? 5 : 2.6)); m.d += m.v * dt;
  const eski = m.x; m.x += (m.hx - m.x) * Math.min(1, dt * (m.ben ? 8 : 2.6)); m.yat += (sinir((m.x - eski) / dt * -.05, -.6, .6) - m.yat) * Math.min(1, dt * 9);
}
function carpisma(dt) {
  for (const e of engeller) {
    if (e.vur || Math.abs(e.d - ben.d) > 2.4) continue;
    if (Math.abs(e.x - ben.x) < (e.tur === 'kaya' ? 1.8 : 2)) {
      e.vur = true;
      if (e.tur === 'turbo') { ben.turbo = 1.3; fx.turbo(); } else { ben.carp = .8; ben.turbo = 0; sarsinti = .35; fx.carp(); e.g.visible = false; tozAt(e.x, 1, -e.d, '#8a5a44', 16, 1.2, 9); }
    }
  }
  if (sol && sol.tur === 'kule' && !sol.vur && sol.y > -1 && Math.abs(sol.d - ben.d) < 3.4 && Math.abs(sol.x - ben.x) < 3) { sol.vur = 1; ben.carp = 1; ben.turbo = 0; sarsinti = .6; fx.carp(); hedefX = sol.x > 0 ? -3.5 : 3.5; }
  for (const r of rakip) if (Math.abs(r.d - ben.d) < 3 && Math.abs(r.x - ben.x) < 1.9) { const y = Math.sign(r.x - ben.x) || 1; r.x += y * 9 * dt; r.hx = sinir(r.x + y * 2, -W, W); if (Math.abs(r.x) > W) { r.x = Math.sign(r.x) * W; r.d -= 6 * dt; } }
  for (let i = 0; i < 5; i++) for (let k = i + 1; k < 5; k++) { const a = rakip[i], b = rakip[k]; if (Math.abs(a.d - b.d) < 3 && Math.abs(a.x - b.x) < 1.9) { const y = Math.sign(a.x - b.x) || 1; a.x = sinir(a.x + y * 5 * dt, -W, W); b.x = sinir(b.x - y * 5 * dt, -W, W); b.d -= 4 * dt; } }
}

function adim(dt) {
  if (window.DENE?.dur) return;
  zaman += dt; const gider = durum === 'yaris' || durum === 'bitis';
  if (gider) {
    if (durum === 'bitis') hedefX = 0;
    [ben, ...rakip].forEach(m => surus(m, dt)); if (durum === 'yaris') carpisma(dt);
    for (const m of [ben, ...rakip].sort((a, b) => b.d - a.d)) if (!m.bitti && m.d >= AYAR.yol) { m.bitti = 1; bitenler.push(m); }
    solucanGuncel(dt);
    [ben, ...rakip].forEach(m => { if (Math.random() < dt * (m.turbo ? 45 : 14)) tozAt(m.x, .1, -m.d + 2, m.turbo ? '#7ff0ff' : '#eab06c', 1, .7, 3); });
    if (durum === 'yaris') {
      if (!sol && ben.d > sonrakiSol && ben.d < AYAR.yol - 190) { solucanCikar(); sonrakiSol = ben.d + rast(200, 270); }
      if (durakNo < AYAR.duraklar.length && ben.d > AYAR.duraklar[durakNo] * AYAR.yol) { durakNo++; soruAc(); }
      else if (ben.bitti) bitir();
    }
    if (durum === 'bitis' && Math.random() < dt * 14) tozAt(rast(-6, 6), 12, -ben.d - rast(4, 14), RENK[tam(0, 5)], 5, 1.4, 5);
  }
  sarsinti = Math.max(0, sarsinti - dt); if (durum !== 'soru') tozGuncel(dt);
}
function ciz(dt) {
  const menu = durum === 'menu';
  [ben, ...rakip].forEach((m, i) => {
    const { g, i: ic, alev } = m.m; g.position.set(menu && !m.ben ? [-3.4, 3.4, -4.6, 4.6, 0][i - 1] : m.x, 1.15 + Math.sin(zaman * 3 + m.faz) * .13, menu && !m.ben ? -[5, 5, 10, 10, 13][i - 1] : -m.d);
    g.visible = menu || m.ben || m.d > ben.d - 5.5;   // arkada kalan motor kamerayı kapatmasın
    ic.rotation.set(m.carp ? Math.sin(zaman * 40) * .12 : 0, m.yat * -.5, m.yat); alev.forEach(a => { a.scale.z = (m.turbo ? 2.4 : durum === 'yaris' ? 1.1 : .5) * rast(.8, 1.2); a.position.z = 1.6 + a.scale.z / 2; });
  });
  beyaz.visible = durum === 'yaris' || durum === 'geri'; beyaz.position.set(ben.x, 4.1 + Math.sin(zaman * 5) * .2, -ben.d);
  for (const o of manzara) { while (o.d < ben.d - 22) o.d += MANZARA; while (o.d > ben.d - 22 + MANZARA) o.d -= MANZARA; o.g.position.z = -o.d; }
  zemin.position.z = -ben.d; gunes.position.set(26, 34, -ben.d - 260); G.target.position.set(0, 0, -ben.d - 12); G.position.set(22, 40, -ben.d + 8);
  const u = menu ? zaman * 14 : ben.d * .35 + zaman * 12;
  dizilt(uzak, k => { const q = u - k * 4.4; return [27 + Math.sin(q * .02) * 5, Math.sin(q * .075) * 15 - 3, -ben.d - 62 - ((q - u) + 70)]; });
  const s = sarsinti * 1.2;
  if (menu) { const a = Math.sin(zaman * .4) * .5; K.position.set(ben.x + Math.sin(a) * 9, 3.6, -ben.d - Math.cos(a) * 9 + 14 * 0); K.position.z = -ben.d + 8 + Math.cos(a) * 1.5; K.lookAt(0, 1.2, -ben.d - 4); }
  else { kamYan += (ben.x * .55 - kamYan) * Math.min(1, dt * 6); K.position.set(kamYan + rast(-s, s), 7 + rast(-s, s), -ben.d + 12.5); K.lookAt(kamYan * .85, 2.4, -ben.d - 12); }
  const f = menu ? 62 : ben.turbo ? 84 : 72; if (Math.abs(K.fov - f) > .05) { K.fov += (f - K.fov) * Math.min(1, dt * 5); K.updateProjectionMatrix(); }
  if (motorSes) { motorSes.gain.value += ((durum === 'yaris' ? .05 : 0) - motorSes.gain.value) * Math.min(1, dt * 8); motorOsc.frequency.value = 38 + ben.v * 1.5; }
  if (durum === 'yaris') { const no = sirala().indexOf(ben) + 1; if ($('#sira').textContent !== '' + no) $('#sira').textContent = no; [ben, ...rakip].forEach(m => m.nokta.style.left = sinir(m.d / AYAR.yol, 0, 1) * 100 + '%'); }
  R.render(S, K);
}

/* ---------- soru ekranı: doğru cevap gelmeden kapanmaz ---------- */
let sorulan = [], tekrarSor = [];
function soruSec() {
  if (tekrarSor.length && Math.random() < .6) return tekrarSor.shift();                   // zorlandığı soru geri gelir
  const kolay = ilkte < 1 && durakNo <= 2 ? 5 : AYAR.enBuyuk; let q;
  for (let i = 0; i < 40; i++) {
    if (Math.random() < .55) { const c = tam(2, kolay), a = tam(1, c - 1); q = { a, b: c - a, i: '+', c }; }
    else { const a = tam(2, kolay), b = tam(1, a - 1); q = { a, b, i: '-', c: a - b }; }
    q.k = q.a + q.i + q.b; if (!sorulan.includes(q.k)) break;
  }
  sorulan.push(q.k); if (sorulan.length > 14) sorulan.shift(); return q;
}
let kacinci = 0, Q = null, kilit = false, no = 0;
function soruAc() { durum = 'soru'; kacinci = 0; fx.dur(); $('#soru').hidden = false; soruGoster(); }
const oku = () => de('n' + Q.a, Q.i === '+' ? 'arti' : 'eksi', 'n' + Q.b, 'kaceder');
function soruGoster() {
  Q = { ...soruSec(), yanlis: 0 }; kilit = false; const p = $('#soru>div'); p.style.animation = 'none'; p.offsetWidth; p.style.animation = '';
  $('#islem').innerHTML = `<span class="a">${Q.a}</span><span>${Q.i === '+' ? '+' : '−'}</span><span class="b">${Q.b}</span><span>=</span><span class="so">?</span>`;
  const g = (n, s, git = 0) => `<div class="grup ${n < 5 ? 'az' : ''}" style="--n:${n}">` + [...Array(n)].map((_, i) => i >= n - git ? '<span class="kt"></span>' : `<button class="kt ${s}" aria-label="Kutu"></button>`).join('') + '</div>';
  $('#nesne').innerHTML = Q.i === '+' ? g(Q.a, 'a') + g(Q.b, 'b') : g(Q.a, 'a', Q.b);
  if (Q.i === '-') { const q = Q; document.querySelectorAll('#nesne span.kt').forEach((e, i) => setTimeout(() => { if (q === Q) e.classList.add('git'); }, 700 + i * 160)); }
  const s = new Set([Q.c]); for (const f of karistir([-1, 1, 2, -2, 3, -3, 4, 5])) if (s.size < 4 && Q.c + f >= 1 && Q.c + f <= AYAR.enBuyuk) s.add(Q.c + f);
  $('#cevap').innerHTML = [...s].sort((a, b) => a - b).map(x => `<button class="cev kutu" data-x="${x}">${x}</button>`).join('');
  no = 0; document.querySelectorAll('button.kt').forEach(b => b.onclick = () => { if (kilit || b.textContent) return; sayKutu(b); });
  document.querySelectorAll('.cev').forEach(b => b.onclick = () => cevapla(b)); oku();
}
function sayKutu(b) { b.textContent = ++no; b.classList.add('say'); setTimeout(() => b.classList.remove('say'), 350); return de('n' + no); }
async function cevapla(b) {
  if (kilit || b.classList.contains('yan')) return; const q = Q; kilit = true;
  if (+b.dataset.x === q.c) {
    b.classList.add('dog'); const so = $('#islem .so'); so.textContent = q.c; so.classList.add('tm'); fx.dogru();
    if (!q.yanlis) ilkte += 1 / AYAR.soruSayisi; else { ilkte += .35 / AYAR.soruSayisi; tekrarSor.push({ a: q.a, b: q.b, i: q.i, c: q.c, k: q.k }); }
    await Promise.race([de(q.yanlis > 1 ? 'ovgu5' : 'ovgu' + tam(2, 4)), bekle(2600)]); await bekle(150); if (durum !== 'soru') return;
    if (++kacinci < AYAR.soruSayisi) soruGoster(); else { $('#soru').hidden = true; Q = null; durum = 'yaris'; ben.turbo = 2.4; ben.v = AYAR.hiz; fx.turbo(); }
  } else {                                     // yanlışta ceza yok: kutuları birlikte say, sonra yeniden dene
    q.yanlis++; b.classList.add('yan', 'sal'); fx.yanlis(); await de('olsun');
    no = 0; const kt = [...document.querySelectorAll('button.kt')]; kt.forEach(k => k.textContent = '');
    for (const k of kt) { if (Q !== q) return; await sayKutu(k); await bekle(130); }
    kilit = false;
  }
}
$('#tekrar').onclick = () => { if (!kilit) oku(); };

/* ---------- akış ---------- */
const goster = (...a) => ['#menu', '#ust', '#geri', '#soru', '#son'].forEach(s => $(s).hidden = !a.includes(s));
function noktalar() { $('#yol').innerHTML = ''; [...rakip, ben].forEach(m => { const e = document.createElement('i'); e.style.background = m.m.renk; if (m.ben) e.className = 'ben'; $('#yol').append(e); m.nokta = e; }); }
function hazirla() { durum = 'menu'; kur(); noktalar(); }
async function basla() {
  if (durum === 'geri') return; sesAc(); sus(); kur(); noktalar(); kamYan = 0; durum = 'geri'; $('#sira').textContent = '6'; goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([de('n' + n), bekle(850)]); }
  goster('#ust'); durum = 'yaris'; fx.turbo();
}
function bitir() {
  durum = 'bitis'; const yer = bitenler.indexOf(ben) + 1; solucanBit(); const s = sirala();
  $('#kur').textContent = yer + '.'; const yl = Math.round(ilkte);
  $('#yildiz').innerHTML = AYAR.duraklar.map((_, i) => `<svg class="${i < yl ? 'v' : ''}" viewBox="0 0 24 24"><path d="M12 1l3.300 7.200 7.700.900-5.700 5.300 1.500 7.800L12 18.300 5.200 22.200l1.500-7.800L1 9.100l7.700-.900z"/></svg>`).join('');
  $('#kursu').innerHTML = s.map((m, i) => `<div class="${m.ben ? 'ben' : ''}" style="height:${100 - i * 14}%;background:${m.m.renk};animation-delay:${.9 - i * .15}s;${/f4f4f4|ffd23f/.test(m.m.renk) ? 'color:#3b2418' : ''}">${i + 1}</div>`).join('');
  fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(yl >= 4 ? 'ovgu3' : 'ovgu5'); } }, 1300);
}
$('#basla').onclick = $('#yine').onclick = basla;
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Turuncu', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} hazirla(); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(); renkSec(i); });

/* parmak nereye giderse motor oraya gider */
const sahne = $('#sahne'); let basili = false;
const git = e => { const r = sahne.getBoundingClientRect(); hedefX = sinir(((e.clientX - r.left) / r.width - .5) * 2 * W * 1.25, -W, W); };
sahne.addEventListener('pointerdown', e => { if (durum !== 'yaris' && durum !== 'geri') return; basili = true; git(e); });
addEventListener('pointermove', e => { if (basili && durum !== 'soru') git(e); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => basili = false);
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { sus(); ac && ac.suspend(); } else { ac && ac.resume(); if (durum === 'soru' && !kilit) oku(); } });

function boyut() { const r = sahne.getBoundingClientRect(); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(r.width, r.height, false); K.aspect = r.width / r.height; K.updateProjectionMatrix(); }
addEventListener('resize', boyut); boyut(); renkSec(secili);
let onceki = 0;
function dongu(t) {
  const dt = Math.min(.05, (t - onceki) / 1000 || .016); onceki = t;
  const y = (tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0); if (y && durum === 'yaris') hedefX = sinir(hedefX + y * 16 * dt, -W, W);
  adim(dt); ciz(dt); requestAnimationFrame(dongu);
}
requestAnimationFrame(dongu);
if (location.search.includes('dene')) window.DENE = { adim, ciz, bilgi: () => ({ durum, d: ben.d, x: ben.x, v: ben.v, Q, ilkte, sol, sira: sirala().indexOf(ben) + 1, kilit, cizim: R.info.render }), git: x => hedefX = x, engeller: () => engeller, soruSec, solucanCikar };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
