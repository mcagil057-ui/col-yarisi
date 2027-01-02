/* Gökyüzü Jeti: oyun kuralları. Görüntü jet-goruntu.js, dünya jet-dunya.js içinde. */
import * as T from './three.module.min.js';
import { S, K, R, AC, yukle, jetYap, netYap, parca, patla, goruntu, boyut as grBoyut, hizOlc, kalite, irtifa, cx, YOL } from './jet-goruntu.js';
import { U, yum, pl, Dn, yer as arazi } from './jet-dunya.js';
import { $, rast, tam, sinir, bekle, sesYukle, sus, de, sesAc, ac, motorSes, motorOsc, bip, fx, soru, soruAc, yildizlar, kapat, alan } from './ortak.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  duraklar: [.1, .3, .48, .68, .88],           // uçuşun neresinde soru çıkar (0-1): kanyon, orman, şehir, deniz, bulut
  soruSayisi: 2,                               // her durakta kaç soru sorulur
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 88, turbo: 135, nitro: 175,             // hızlar; rotanın uzunluğu jet-dunya.js içindeki EK satırında
  nisanX: 14, nisanY: 12, menzil: 310,         // otomatik nişan: robot en çok kaç metre yanda, yukarıda ve ileride vurulur
  yanHiz: 150, yatHiz: 7,                      // jet yana en çok kaç m/sn kayar, kaç radyan/sn yatar: ani parmak hareketinde ışınlanmasın
  nitroSure: 2.8, nitroDol: 7,                 // nitro kaç saniye sürer, kaç saniyede yeniden dolar
};
const RENK = ['#e0401c', '#1f6feb', '#ffb81f', '#1f9d55', '#9a45cc', '#f1ece0'], XS = 17, YA = -8, YU = 13;
let durum = 'menu', zaman = 0, d = 0, v = 0, x = 0, y = 0, hx = 0, hy = 0, yat = 0, bur = 0, yon = 0, turbo = 0, sars = 0, durakNo = 0, vurulan = 0, secili = 0, jet, buhar = 0, buharT = 0, menuD = Dn(4060), nit = 0, yakit = 1, yakitY = -1, sim = 0, simD = 0, kx = 0, ky = 0, atis = 0, bitZ = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}
const V = (a, b, c) => new T.Vector3(a, b, c), yer = (dd, a, b, o = V()) => o.set(cx(dd) + a, irtifa(dd) + b, -dd);

/* ---------- hedefler: insansız yuvarlak robotlar ve altın halkalar ---------- */
let hedefler = [], halkalar = [], mermiler = [], fuzeler = []; const HN = 14; let robot, goz, halka, mermi, fuze; const gz = new T.Object3D();
function nesneKur() {
  const gov = new T.SphereGeometry(1.5, 22, 16), m = new T.MeshStandardMaterial({ color: '#b9bdc4', metalness: .9, roughness: .28 }), p = gov.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < .30) { p.setX(i, p.getX(i) * .93); p.setZ(i, p.getZ(i) * .93); } gov.computeVertexNormals();
  const ko = new T.MeshStandardMaterial({ color: '#c8321c', metalness: .25, roughness: .38, emissive: '#c01808', emissiveIntensity: .7 }), ha = new T.TorusGeometry(2.5, .30, 10, 30); ha.rotateX(Math.PI / 2);
  robot = [[gov, m], [ha, ko]].map(([g, a]) => { const q = new T.InstancedMesh(g, a, HN); q.castShadow = true; q.frustumCulled = false; q.count = 0; S.add(q); return q; });
  goz = new T.InstancedMesh(new T.SphereGeometry(.52, 12, 10), new T.MeshBasicMaterial({ color: new T.Color(7, .9, .25) }), HN); goz.frustumCulled = false; goz.count = 0; S.add(goz);
  halka = new T.InstancedMesh(new T.TorusGeometry(5.2, .42, 12, 44), new T.MeshStandardMaterial({ color: '#ffbe3c', metalness: 1, roughness: .2, emissive: '#ff6a08', emissiveIntensity: 1.1 }), 8); halka.frustumCulled = false; halka.count = 0; S.add(halka);
  mermi = new T.InstancedMesh(new T.BoxGeometry(.16, .16, 5), new T.MeshBasicMaterial({ color: new T.Color(9, 5.5, 1.6) }), 40); mermi.frustumCulled = false; mermi.count = 0; S.add(mermi);
  const f = new T.CylinderGeometry(.14, .14, 2.6, 8); f.rotateX(Math.PI / 2); fuze = new T.InstancedMesh(f, new T.MeshStandardMaterial({ color: '#dcdcd6', roughness: .4, metalness: .3 }), 12); fuze.frustumCulled = false; fuze.count = 0; S.add(fuze);
  netYap(robot[0], [.34, .37, .45]); netYap(robot[1], [1.5, .10, .04]); netYap(goz, [7, .9, .25], 1); netYap(halka, [2.4, .95, .08], .7);
}
function kur() {
  hedefler = []; halkalar = []; mermiler = []; fuzeler = []; d = v = x = y = hx = hy = yat = bur = yon = turbo = sars = durakNo = vurulan = buhar = atis = nit = 0; yakit = 1; soru.ilkte = 0; soru.sayi = AYAR.soruSayisi; soru.enBuyuk = AYAR.enBuyuk; jet.renk(RENK[secili]);
  for (let q = 330, i = 0; q < YOL - 320; q += rast(150, 200), i++) {
    if (AYAR.duraklar.some(s => Math.abs(s * YOL - q) < 90)) continue;
    const a = rast(-11, 11), b = rast(-4, 9); if (i % 3 === 2) { for (let k = 0; k < 3; k++) halkalar.push({ d: q + k * 34, x: a + Math.sin(k) * 2, y: b }); }
    else for (let k = 0, n = tam(1, 3); k < n; k++) hedefler.push({ d: q + k * 9, x: sinir(a + (k - (n - 1) / 2) * 9, -15, 15), y: b + (k % 2) * 3.5, f: rast(0, 6), can: 1 });
  }
  for (let k = 0; k < 3; k++) halkalar.push({ d: YOL - 130 + k * 60, x: 0, y: 3, b: 2.6 });      // bitiş: üç büyük halka
}
/* jetin uç noktaları (yan, yukarı, arka): kanatlar, çift kuyruk yüzgeci, burun, kuyruk. Jet yatınca, burnunu kaldırınca birlikte döner */
const KANAT = [[-6.3, 0, 2], [-4.2, 0, 1], [-2.1, 0, 0], [0, 0, 0], [2.1, 0, 0], [4.2, 0, 1], [6.3, 0, 2], [-2.2, 1.8, 5], [2.2, 1.8, 5], [-2.3, 3.4, 6], [2.3, 3.4, 6], [-3.4, 0, 7], [3.4, 0, 7], [0, 0, 5], [0, .5, -5], [0, 0, -8]].map(a => V(...a)), kq = V();
const uclar = () => KANAT.map(k => { kq.copy(k).applyQuaternion(jet.g.quaternion); return [kq.x, kq.y, -kq.z]; });
const robY = h => h.y + Math.sin(zaman * 1.6 + h.f) * .45;      // robot havada hafifçe salınır
let yuz = null;                                // jetin çizilen yüzeyinden noktalar: robot ancak gerçekten değince patlar
function yuzKur() { let go; jet.g.updateMatrixWorld(true); jet.g.traverse(o => { if (!go && o.isMesh && o.geometry.attributes.position.count > 500) go = o; }); const p = go.geometry.attributes.position, ix = go.geometry.index, M = jet.g.matrixWorld.clone().invert().premultiply(new T.Matrix4().makeScale(...jet.g.scale.toArray())).multiply(go.matrixWorld), H = new Map(), n = ix ? ix.count : p.count, al = i => V().fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M);
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [al(i), al(i + 1), al(i + 2)], m = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .7); for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const q = a.clone().multiplyScalar(1 - (u + w) / m).addScaledVector(b, u / m).addScaledVector(c, w / m), k = [q.x, q.y, q.z].map(e => Math.round(e / .8)).join(); if (!H.has(k)) H.set(k, q); } } yuz = [...H.values()]; }
function robotaDeg(h, yol) {                   // gövdesi top (1,73), çevresinde halka (2,88); yol = bu karede gidilen metre
  const X = h.x - x, Y = robY(h) - y, Z = h.d - d; if (Math.abs(X) > 11 || Math.abs(Y) > 10 || Z > 14 || Z < -14 - yol) return false; yuz || yuzKur();
  for (const k of yuz) { kq.copy(k).applyQuaternion(jet.g.quaternion); const a = kq.x - X, b = kq.y - Y; if (Math.hypot(a, b) > 3.6) continue; for (let g = 0; g <= yol; g += .8) { const c = -kq.z - g - Z; if (Math.hypot(a, b, c) < 2 || Math.hypot(Math.hypot(a, c) - 2.88, b) < .6) return true; } } return false;
}
const ates = { x: 0, y: 0 };
function vur(h, g = 1) { if (!h.can) return; h.can = 0; vurulan++; const p = yer(h.d, h.x, h.y); patla(p.x, p.y, p.z, 1.25 * g, -v * .35); sars = Math.max(sars, .22 * g); bip(110, 30, .7, 'sawtooth', .17); bip(900, 80, .28, 'square', .035); $('#sira').textContent = vurulan; const s = $('#sira'); s.classList.remove('pat'); s.offsetWidth; s.classList.add('pat'); }
function salvo() {                             // sorular bilinince: füzeler en yakın robotlara gider
  let l = hedefler.filter(h => h.can && h.d > d + 70).slice(0, 4); if (l.length < 3 || l[2].d > d + 420) { const e = [-9, 0, 9].map((a, i) => ({ d: d + 300 + i * 12, x: a, y: i % 2 * 5, f: i, can: 1 })); hedefler.push(...e); hedefler.sort((a, b) => a.d - b.d); l = e; }
  l.slice(0, 4).forEach((h, i) => setTimeout(() => { if (durum !== 'ucus') return; const s = i % 2 ? 1 : -1; fuzeler.push({ p: V(s * 3.6, -.6, 0).applyQuaternion(jet.g.quaternion).add(jet.g.position), h, s, t: 0, v: V(s * 9, -7, -v - 10) }); bip(1400, 180, .5, 'sawtooth', .05); }, 180 + i * 190));
}
function dumanIz(p, n, b, isi = .5) { for (let k = 0; k < n; k++) parca(p.x + rast(-.1, .1), p.y + rast(-.1, .1), p.z + k * .9 + 1.6, { b: b * rast(.8, 1.2), bu: 4.2, s: rast(.9, 1.6), isi, r: [.27, .25, .25], al: .5, kal: .8 }); }

/* jetle robot arasında kaya ya da tepe varsa ateş etme: mermi dağın içinden geçmesin */
const acik = h => { const p = jet.g.position, q = yer(h.d, h.x, h.y); for (let i = 1; i < 8; i++) { const k = i / 8, z = p.z + (q.z - p.z) * k; if (arazi(p.x + (q.x - p.x) * k, -z) > p.y + (q.y - p.y) * k - 1) return false; } return true; };

function adim(dt) {
  if (window.DENE?.dur) return 0; zaman += dt; sim = Math.max(0, sim - dt * (sim > .6 ? 9 : 4)); sars = Math.max(0, sars - dt);
  if (durum === 'menu') { menuD = Dn(4000) + (menuD - Dn(4000) + dt * 55) % 360; buhar = .0; return dt; }
  if (durum === 'soru' || durum === 'geri') return durum === 'geri' ? dt : 0;
  if (durum === 'bitis') { hx = 0; hy = 2; bitZ += dt; } turbo = Math.max(0, turbo - dt); nit = Math.max(0, nit - dt); if (!nit) yakit = Math.min(1, yakit + dt / AYAR.nitroDol); v += ((nit ? AYAR.nitro : turbo ? AYAR.turbo : AYAR.hiz) - v) * Math.min(1, dt * (nit ? 3.4 : turbo ? 2.4 : 1.2)); d += v * dt;
  const ex = x, ey = y, yk = 1 - Math.exp(-dt * (durum === 'bitis' ? 3 : 14)); { const ax = (hx - x) * yk, ay = (hy - y) * yk, q = Math.min(1, AYAR.yanHiz * dt / (Math.hypot(ax, ay) || 1)); x += ax * q; y += ay * q; } const sl = (cx(d + 12) - cx(d - 12)) / 24, sl2 = (cx(d + 60) - cx(d)) / 60 - (cx(d) - cx(d - 60)) / 60;
  yat += sinir((sinir(-(x - ex) / dt * .045 - sl2 * 4.5, -1.15, 1.15) - yat) * Math.min(1, dt * 8), -AYAR.yatHiz * dt, AYAR.yatHiz * dt); bur += (sinir((y - ey) / dt * .022 + (irtifa(d + 20) - irtifa(d - 20)) / 40 * .9, -.5, .6) - bur) * Math.min(1, dt * 5);
  yon += (sinir(-(x - ex) / dt / v * .6, -.3, .3) - yon) * Math.min(1, dt * 8);      // burun gittiği yana döner
  const ses = turbo > .25 && v > 104 ? 1 : 0; if (ses && buhar < .05) bip(60, 28, .9, 'sawtooth', .14); buharT = ses ? buharT + dt : 0; buhar += (ses * (.10 + .55 * Math.exp(-buharT * 4.5)) - buhar) * Math.min(1, dt * (ses ? 10 : 4));
  yer(d, x, y, jet.g.position); const jp = jet.g.position; if (pl(d) > 3750 && pl(d) < 4560 && jp.y < 15 && Math.random() < dt * 50) parca(jp.x + rast(-3, 3), .6, jp.z + 12, { vx: rast(-7, 7), vy: rast(4, 11), b: rast(.8, 1.5), bu: 3, s: rast(.6, 1.1), r: [.62, .60, .62], al: .42, kal: -9 });
  if (durum === 'ucus') {
    atis -= dt; const yolda = h => mermiler.reduce((n, m) => n + (m.h === h), 0), he = atis <= 0 && hedefler.find(h => h.can && h.d > d + 14 && h.d < d + AYAR.menzil && Math.abs(h.x - x) < AYAR.nisanX && Math.abs(h.y - y) < AYAR.nisanY && yolda(h) < 6 && acik(h));   // mermisi yolda olanı bırakır, sıradakine geçer
    if (he) { atis = .085; for (const s of [-1, 1]) mermiler.push({ p: V(s * 1.9, .2, -6).applyQuaternion(jet.g.quaternion).add(jp), h: he, t: 0 }); bip(520, 130, .07, 'square', .028); parca(jp.x, jp.y, jp.z - 8, { b: 1.4, bu: .6, s: .06, k: 1, r: [6, 3.6, 1.2], kal: 0, vz: -v }); }
    const ky = Math.abs(Math.sin(jet.g.rotation.z)) * 5;      // yatınca kanat ucu yukarı aşağı uzanır
    const uc = uclar(); for (const h of halkalar) if (!h.al && Math.abs(h.d - d) < 9 && (uc.some(([a, b]) => Math.hypot(x + a - h.x, y + b - h.y) < 5.2 * (h.b || 1) + 1.2) || Math.hypot(Math.max(0, Math.abs(h.x - x) - 6.3), Math.max(0, Math.abs(h.y - y) - 2.5 - ky)) < 5.2 * (h.b || 1) + .6)) { h.al = 1; turbo = Math.max(turbo, .9); yakit = Math.min(1, yakit + .35); [660, 880, 1320].forEach((f, i) => bip(f, f, .14, 'triangle', .1, i * .06)); const p = yer(h.d, h.x, h.y); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; parca(p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 5, p.z, { vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, vz: -v * .8, b: .5, bu: .3, s: .7, k: 1, r: [7, 4, .8], kal: 0 }); } }
    for (const h of hedefler) if (h.can && robotaDeg(h, v * dt)) { vur(h); sars = .5; fx.carp(); }
    if (durakNo < AYAR.duraklar.length && d > AYAR.duraklar[durakNo] * YOL) { soru.durakNo = ++durakNo; durum = 'soru'; soruAc(() => { durum = 'ucus'; turbo = 2.6; fx.turbo(); salvo(); }); }
    else if (d >= YOL) bitir();
  }
  for (const m of mermiler) { m.t += dt; if (m.h.d < d + 4) { m.bit = 1; continue; } const h = m.h,      // yanından geçilen robot arkada vurulmaz
    q = yer(h.d, h.x, h.y), e = q.clone().sub(m.p), l = e.length(), s = (v + 330) * dt; if (l < s + 2 || m.t > 1.2) { m.bit = 1; if (l < s + 2) vur(h); } else { m.y = e.normalize(); m.p.addScaledVector(m.y, s); if (m.p.y < arazi(m.p.x, -m.p.z) + .2) { m.bit = 1; for (let i = 0; i < 5; i++) parca(m.p.x, m.p.y, m.p.z, { vx: rast(-9, 9), vy: rast(4, 16), vz: rast(0, 12), b: .25, bu: .3, s: .5, k: 1, r: [6, 4, 1.6], kal: 0 }); } } } mermiler = mermiler.filter(m => !m.bit);
  for (const f of fuzeler) { f.t += dt; if (f.t < .25) { f.p.set(f.s * 3.6, -.6 - f.t * 8, -10 * f.t - 200 * f.t * f.t).applyQuaternion(jet.g.quaternion).add(jet.g.position); f.v.set(0, -4, -v - 110); dumanIz(f.p, 1, .42); if (f.p.y < arazi(f.p.x, -f.p.z) + .5) { f.bit = 1; patla(f.p.x, f.p.y, f.p.z, 1, -v * .3); } continue; }      // önce kanadın altından düz çıkar, burnu geçince hedefe döner; yoksa yana kaçan jetin içinden geçiyordu
    if (!f.h.can || f.h.d < d + 12) { const y = hedefler.find(h => h.can && h.d > d + 60 && h.d < d + 420 && !fuzeler.some(o => o !== f && o.h === h)); if (y) f.h = y; else { f.bit = 1; patla(f.p.x, f.p.y, f.p.z, 1, -v * .3); continue; } }      // hedefi geçildiyse öndekine döner, yoksa önde patlar
    const q = yer(f.h.d, f.h.x, f.h.y), e = q.clone().sub(f.p), l = e.length(), hz = v + 40 + f.t * 210; e.normalize(); f.v.lerp(e.multiplyScalar(hz), Math.min(1, dt * (1.5 + f.t * 7))); if (l < hz * dt + 3 || f.t > 4) { f.bit = 1; f.h.can ? vur(f.h, 1.7) : patla(f.p.x, f.p.y, f.p.z, 1, -v * .3); } else { f.p.addScaledVector(f.v, dt); if (f.p.y < arazi(f.p.x, -f.p.z) + .5) { f.bit = 1; patla(f.p.x, f.p.y, f.p.z, 1, -v * .3); } dumanIz(f.p, Math.min(4, 1 + Math.round(f.v.length() * dt / 1.6)), .42); } } fuzeler = fuzeler.filter(f => !f.bit);
  if (pl(d) > 4780 && Math.random() < dt * .32) { sim = 1; simD = d + rast(120, 420); bip(55, 24, 2.2, 'sawtooth', .10, .35); }
  return dt;
}
const koy = (ag, l, f) => { let n = 0; for (const e of l) { if (n >= ag.instanceMatrix.count) break; f(e, gz); gz.updateMatrix(); ag.setMatrixAt(n++, gz.matrix); } ag.count = n; ag.instanceMatrix.needsUpdate = true; };
let kgr = 23.5;      // kameranın jete uzaklığı, yumuşak değişir
function yerles(dt) {      // her şeyi yerine koyar, çizmez (fizik testi de bunu kullanır)
  const menu = durum === 'menu', D = menu ? menuD : d, g = jet.g, jp = g.position; yer(D, menu ? 0 : x, menu ? 6 : y + Math.sin(zaman * 1.7) * .18, jp); const sl = (cx(D + 12) - cx(D - 12)) / 24;
  g.rotation.set(menu ? .03 : bur, -Math.atan(sl) + (menu ? 0 : yon), menu ? Math.sin(zaman * .6) * .22 : yat + Math.sin(zaman * 1.3) * .015); g.updateMatrixWorld(); jet.alev(menu ? 2.1 : nit ? 6.4 : turbo ? 4.6 : durum === 'geri' ? 1.2 : 2.4); jet.buhar(buhar * .9);
  const yk = l => l.filter(h => (h.can ?? !h.al) && h.d > D - 20 && h.d < D + 900), h0 = menu ? [] : yk(hedefler);
  const rk = (h, o) => { yer(h.d, h.x, robY(h), o.position); o.rotation.set(0, 0, Math.sin(zaman * 2 + h.f) * .25); o.scale.setScalar(1.15); }; koy(robot[0], h0, rk); koy(robot[1], h0, rk); koy(goz, h0, (h, o) => { rk(h, o); o.position.z += 1.45; o.position.y += .35; o.scale.setScalar(1.15 * (.85 + .15 * Math.sin(zaman * 9 + h.f))); });
  koy(halka, menu ? [] : yk(halkalar).filter(h => h.d > D - 2), (h, o) => { yer(h.d, h.x, h.y, o.position); o.rotation.set(0, -Math.atan((cx(h.d + 5) - cx(h.d - 5)) / 10), zaman); o.scale.setScalar(h.b || 1); });
  koy(mermi, mermiler.filter(m => m.y), (m, o) => { o.position.copy(m.p); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.lookAt(m.p.clone().add(m.y)); }); koy(fuze, fuzeler, (f, o) => { o.position.copy(f.p); o.scale.setScalar(1); o.lookAt(f.p.clone().add(f.v)); });
  const s = sars * 1.3, oy = window.DENE?.kam;
  if (menu) { const a = .55 + Math.sin(zaman * .22) * .5; K.position.set(jp.x + Math.sin(a) * 36, jp.y + 7 + Math.sin(zaman * .3), jp.z + Math.cos(a) * 36); K.lookAt(jp.x, jp.y + .5, jp.z); }
  else if (oy) { K.position.set(jp.x + oy[0], jp.y + oy[1], jp.z + oy[2]); K.lookAt(jp.x + (oy[3] || 0), jp.y + (oy[4] || 0), jp.z + (oy[5] || 0)); }
  else { kgr += ((turbo ? 27 : 23.5) - kgr) * Math.min(1, dt * 4); const arka = D - kgr, kt = 1 - Math.exp(-dt * 11); kx += (x * .93 - kx) * kt; ky += (y * .88 - ky) * kt; kx = sinir(kx, x * .93 - 3.2, x * .93 + 3.2); { const p = K.aspect > 1 ? 3.2 : 6; ky = sinir(ky, y * .88 - p, y * .88 + p); }      /* jet hızlı kaçınca ekrandan çıkmasın */ K.position.set(cx(arka) * .75 + cx(D) * .25 + kx + s * .8 * Math.sin(zaman * 43), irtifa(arka) * .5 + irtifa(D) * .5 + ky + 6.6 + s * .8 * Math.sin(zaman * 57 + 1), -arka); const il = D + 55; K.lookAt(cx(il) * .8 + cx(D) * .2 + kx * .8, irtifa(il) * .55 + irtifa(D) * .45 + ky * .82 + 1.6, -il); K.rotateZ(yat * .13); }
  const f = menu ? 50 : nit ? 84 : turbo ? 72 : 60; if (Math.abs(K.fov - f) > .05) { K.fov += (f - K.fov) * Math.min(1, dt * 3.5); K.updateProjectionMatrix(); }
  if (motorSes) { motorSes.gain.value += ((durum === 'ucus' && !kapat.acik ? turbo ? .10 : .06 : 0) - motorSes.gain.value) * Math.min(1, (dt || .016) * 6); motorOsc.frequency.value = 42 + v * .55; }
  const yy = nit ? nit / AYAR.nitroSure : yakit; if (Math.abs(yy - yakitY) > .015 || (yy === 1 && yakitY !== 1)) { yakitY = yy; const n = $('#nitro'); n.style.setProperty('--y', yy * 360 + 'deg'); n.classList.toggle('hazir', yy === 1 && !nit); n.classList.toggle('yaniyor', !!nit); }
  if (durum === 'ucus') nokta.style.left = sinir(d / YOL, 0, 1) * 100 + '%';
  U.uSimsek.value = sim; return [dt, D, { x: jp.x, y: jp.y, yx: cx(D), yy: irtifa(D), simD }];
}
const ciz = dt => goruntu(...yerles(dt));

/* ---------- akış ---------- */
const goster = (...a) => { ['#menu', '#ust', '#geri', '#soru', '#son'].forEach(s => $(s).hidden = !a.includes(s)); $('#nitro').hidden = a.length !== 1 || a[0] !== '#ust'; kapat.goster(a.includes('#menu')); }; const nokta = document.createElement('i'); nokta.className = 'ben'; $('#yol').append(nokta);
async function basla() {
  if (durum === 'geri') return; sesAc(520); sus(); kur(); durum = 'geri'; kx = ky = 0; $('#sira').textContent = 0; nokta.style.background = RENK[secili]; nokta.style.left = 0; goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'ucus'; v = 60; turbo = 1.6; fx.turbo();
}
function bitir() { durum = 'bitis'; bitZ = 0; for (let k = 0; k < 7; k++) setTimeout(() => { if (durum !== 'bitis') return; const p = yer(d + 120, rast(-20, 20), rast(12, 34)), r = [[8, 2, .6], [1, 3, 9], [8, 6, 1], [1.5, 7, 2], [7, 1.5, 8]][k % 5]; bip(140, 40, .5, 'square', .05); for (let i = 0; i < 46; i++) { const a = rast(0, 6.28), e = rast(-1, 1), c = Math.sqrt(1 - e * e), h = rast(20, 30); parca(p.x, p.y, p.z, { vx: Math.cos(a) * c * h * .7, vy: e * h * .7, vz: Math.sin(a) * c * h * .7 - v, b: rast(.9, 1.5), bu: .4, s: rast(1, 1.8), k: 1, r, kal: -9, surt: 0 }); } }, 250 + k * 420); nit = 0; $('#nitro').hidden = true; const yl = Math.round(soru.ilkte); $('#kur').textContent = vurulan; $('#yildiz').hidden = soru.kapali; $('#yildiz').innerHTML = yildizlar(AYAR.duraklar.length, yl); fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(yl >= 4 || soru.kapali ? 'ovgu3' : 'ovgu5'); } }, 1500); }
$('#basla').onclick = $('#yine').onclick = basla;
function nitroBas() { if (durum !== 'ucus' || kapat.acik || nit || yakit < 1) return; nit = AYAR.nitroSure; turbo = Math.max(turbo, nit); yakit = 0; sars = .35; fx.turbo(); bip(90, 420, 1.1, 'sawtooth', .10); }
$('#nitro').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); nitroBas(); });
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Turuncu', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} jet.renk(RENK[i]); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(520); renkSec(i); });

/* jet parmağın hareketini izler: parmak ne kadar kayarsa jet o kadar gider, dokununca yerinden sıçramaz. Yalnız ilk parmak yön verir, ikinci parmak nitroya basabilir. */
const sahne = $('#sahne'); let pr = null;
sahne.addEventListener('pointerdown', e => { if ((durum !== 'ucus' && durum !== 'geri') || kapat.acik || (pr && !e.isPrimary)) return; pr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const { c: r, ref, yatay } = alan(), a = (e.clientX - pr.x) / ref, b = (e.clientY - pr.y) / r.height / (yatay ? 1.5 : 1); pr.x = e.clientX; pr.y = e.clientY; if (durum !== 'ucus' || kapat.acik) return; hx = sinir(hx + a * 52, -XS, XS); hy = sinir(hy - b * 56, YA, YU); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (pr && e.pointerId === pr.id) pr = null; });
addEventListener('keydown', e => { if (e.key === ' ' && durum === 'ucus' && !kapat.acik) { e.preventDefault(); nitroBas(); } });
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
function boyut() { const r = alan().c; if (!(r.width > 0)) return; grBoyut(r.width, r.height); }
let onceki = 0, cz;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t; if (document.hidden) return; if (durum !== 'geri' && !window.DENE?.dur) hizOlc(ms);
  if (durum === 'ucus' && !kapat.acik) { const a = (tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0), b = (tus.ArrowUp || tus.w ? 1 : 0) - (tus.ArrowDown || tus.s ? 1 : 0); hx = sinir(hx + a * 42 * dt, -XS, XS); hy = sinir(hy + b * 34 * dt, YA, YU); }
  cz = ciz(kapat.acik ? 0 : adim(dt));
}
yukle($('#c'), o => $('#dolu').style.width = o * 100 + '%').then(b => {
  nesneKur(); jet = jetYap(RENK[secili]); kur(); boyut(); addEventListener('resize', boyut); addEventListener('orientationchange', () => setTimeout(boyut, 350)); renkSec(secili); $('#yukle').hidden = true; goster('#menu'); sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { robY, yuz: () => yuz, simsek: (a, b) => { sim = a; simD = d + b; }, T, K, S, R, AC, kalite, hizOlc, patla, salvo, adim, ciz, yerles, mermiler: () => mermiler, fuzeler: () => fuzeler, halkalar: () => halkalar, nitroBas, parca, jet, agac: b.agac, git: (a, c) => { hx = a; hy = c; }, koy: (D, o = {}) => { d = D; v = o.v ?? AYAR.hiz; x = hx = o.x ?? 0; y = hy = o.y ?? 0; kx = x * .84; ky = y * .80; buhar = o.buhar ?? 0; turbo = o.turbo ?? 0; nit = o.nit ?? 0; yakit = o.yakit ?? 1; sim = o.sim ?? 0; simD = D + 250; durum = 'ucus'; durakNo = AYAR.duraklar.filter(s => s * YOL <= D).length; goster('#ust'); }, AYAR, soru, kur, hedefler: () => hedefler, bilgi: () => ({ durum, d, x, y, v, hx, hy, kx, nit, yakit, kapat: kapat.acik, kapali: soru.kapali, YOL, vurulan, Q: soru.Q, kilit: soru.kilit, ilkte: soru.ilkte, cizim: cz, kalite }) };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
