import * as T from './three.module.min.js';
import { S, K, yukle, yuk, motorYap, kayaYap, okYap, kapiYap, alevGuncel, Solucan, toz, KUM, tozGuncel, goruntu, boyut as grBoyut, hizOlc, kalite, AYARG } from './grafik.js';
import { $, rast, tam, sinir, karistir, bekle, sesYukle, sus, de, sesAc, ac, motorSes, motorOsc, fx, soru, soruSec, soruAc, yildizlar, kapat, alan } from './ortak.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  yol: 3000,                                   // yarışın uzunluğu
  duraklar: [.12, .3, .48, .66, .84],      // yarışın neresinde soru çıkar (0-1)
  soruSayisi: 2,                               // her durakta kaç soru sorulur
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 34, turbo: 54,
};
const EN = 2.74, BOY = 5.07, ONE = .82;        // motorun ekranda görünen eni, boyu ve gövdenin öne taşması
const W = 6;                                   // yolun yarı genişliği
const RENK = ['#e0401c', '#1f6feb', '#ffb81f', '#1f9d55', '#9a45cc', '#f1ece0'];

/* ---------- dev solucan ---------- */
let motorlar, yakin, uzak, beyaz;
let sol = null, solSay = 0;                    // yoldaki solucan olayı
function solucanCikar() {
  const tur = solSay++ % 2 ? 'kule' : 'kemer';
  if (tur === 'kemer') {                       // pistin üstünden atlar, öbür yanda bir kez daha zıplar
    const y = Math.random() < .5 ? -1 : 1, d = ben.d + 128;
    yakin.yolKur([[-34, -9, d - 6], [-25, -4, d - 4], [-17, 5, d - 2], [-8, 12.5, d], [0, 15, d + 2], [8, 12.5, d + 4], [17, 4, d + 7], [24, -4, d + 11], [30, -7, d + 18], [34, -3, d + 26], [36, 4, d + 35], [37, 6, d + 44], [38, 2, d + 53], [40, -6, d + 60], [42, -10, d + 66]].map(([a, b, c]) => [a * y, b, c]));
    sol = { tur, x: 0, d, t: 0, hiz: 31 };
  } else {                                     // çocuğa doğru atlayıp yolun bir şeridine dalar, öbür yan boş
    const x = [-3.7, 3.7][tam(0, 1)], q = Math.sign(x); let d = ben.d + 118; for (let i = 0; i < 6 && engeller.some(e => e.tur === 'kaya' && !e.vur && e.x * q < 1 && Math.abs(e.d - d) < 15); i++) d += 6;      // boş bıraktığı yana taş denk gelmesin
    yakin.yolKur([[x + q * 2, -12, d + 46], [x + q, -5, d + 42], [x + q * .5, 3, d + 38], [x, 9.5, d + 30], [x, 12, d + 20], [x, 9.5, d + 10], [x, 3, d + 2.5], [x, -5, d], [x, -14, d - 2]]);
    sol = { tur, x, d, t: 0, hiz: 26 };
  }
}
let guru = 0;
function solucanGuncel(dt) {
  if (uzak.bitti() || !uzak.L || uzak.son < ben.d - 10) {                                   // uzaktaki mor solucan hep gezinir
    const y = Math.random() < .5 ? -1 : 1, d = ben.d + 60; uzak.son = d + 210; uzak.yolKur([0, 1, 2, 3].flatMap(i => [[44, -9, 0], [43, 1, 12], [46, 13, 26], [47, 1, 41], [45, -9, 52]].map(([a, b, c]) => [a * y, b, d + i * 56 + c]))); uzak.t = 0;
  }
  uzak.t += dt; uzak.guncel(uzak.t * 38, zaman);
  if (!sol) return; sol.t += dt * (sol.tur === 'kule' && ben.d < sol.d ? sinir(ben.v / AYAR.hiz, 1, 1.7) : 1); yakin.guncel(sol.t * sol.hiz, zaman);
  if (!guru && sol.t > .45) { guru = 1; fx.gurle(); sarsinti = .18; }
  if (yakin.bitti() || sol.d + 50 < ben.d) solucanBit();
}
function solucanBit() { sol = null; guru = 0; yakin && yakin.gizle(); }

/* ---------- yarış ---------- */
let durum = 'menu', zaman = 0, sarsinti = 0, durakNo = 0, sonrakiSol = 0, hedefX = 0, secili = 0, bitenler = [], kamYan = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}
let ben, rakip, engeller = []; const pist = new T.Group(); S.add(pist);

function kur() {
  pist.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.geometry.dispose(); }); pist.clear(); engeller = []; solucanBit(); solSay = 0; durakNo = 0; soru.ilkte = 0; soru.sayi = AYAR.soruSayisi; soru.enBuyuk = AYAR.enBuyuk; hedefX = 0; bitenler = []; sonrakiSol = 130;
  const kalan = karistir(RENK.map((_, i) => i).filter(i => i !== secili));
  const kur1 = (no, x, d, o) => ({ m: motorlar[no], no, x, d, v: 0, hx: x, yat: 0, vx: 0, it: 0, carp: 0, turbo: 0, faz: rast(0, 9), bitti: 0, ...o });
  ben = kur1(secili, 0, 0, { ben: true });
  rakip = kalan.map((no, i) => kur1(no, [-4.4, 4.4, -2.4, 2.4, 0][i], [2, 2, 7, 7, 10][i], { tempo: [-1, -.5, 0, .5, 1][i], usta: [.3, .4, .5, .6, .7][i] }));
  for (let d = 90; d < AYAR.yol - 60; d += rast(28, 42)) {
    const s = karistir([-4, 0, 4]), durakta = AYAR.duraklar.some(a => d > a * AYAR.yol - 12 && d < a * AYAR.yol + 130);   // sorudan sonra hızlanırken önüne taş çıkmasın
    if (durakta || Math.random() < .42) { const g = okYap(s[0], d); pist.add(g); engeller.push({ tur: 'turbo', x: s[0], d, g }); }
    else for (let k = 0; k < (Math.random() < .3 ? 2 : 1); k++) { const o = rast(1.05, 1.3), g = kayaYap([1, 2, 1][tam(0, 2)], o); g.rotation.y = rast(0, 6.3); g.position.set(s[k], yuk(s[k], d) - .3, -d); pist.add(g); engeller.push({ tur: 'kaya', x: s[k], d, g, s: o }); }
  }
  engeller.forEach((e, i) => e.no = i); pist.add(kapiYap(AYAR.yol, W));
}
function sirala() { return [...bitenler, ...[ben, ...rakip].filter(m => !m.bitti).sort((a, b) => b.d - a.d)]; }

function surus(m, dt) {
  m.carp = Math.max(0, m.carp - dt); m.koru = Math.max(0, (m.koru || 0) - dt); m.sek = Math.max(0, (m.sek || 0) - dt); m.turbo = Math.max(0, m.turbo - dt);
  let hv;
  if (m.ben) { hv = m.carp ? AYAR.hiz * .6 : m.turbo ? AYAR.turbo : AYAR.hiz; m.hx = sinir(hedefX, -W + .8, W - .8); }
  else {
    const fark = ben.d - m.d;                   // rakip kendi hızıyla gider: geride kalınca ışınlanır gibi yetişmez, çok öne geçerse çocuğu bekler
    hv = m.carp ? AYAR.hiz * .6 : m.turbo ? AYAR.turbo : AYAR.hiz + m.tempo + Math.sin(zaman * .35 + m.faz) * 1.2 + sinir(fark * .02, 0, 1.5); if (fark < -14) { hv = Math.min(hv, AYAR.hiz) - sinir((-fark - 14) * .25, 0, 11); }
    if (zaman > (m.karar || 0)) { m.karar = zaman + rast(1, 2.4); m.ist = rast(-W + 1, W - 1); } m.hx = m.ist ?? m.x;
    const on = engeller.filter(e => e.d > m.d - 2.5 && e.d < m.d + 38), tas = on.filter(e => e.tur === 'kaya' && !e.vur), ok = on.find(e => e.tur === 'turbo' && (e.no * 7 + m.no * 3) % 10 < m.usta * 10); if (ok) m.hx = ok.x;
    const ilk = tas[0], dolu = ilk ? tas.filter(e => e.d < ilk.d + 5) : []; if (sol && sol.tur === 'kule' && sol.d > m.d - 4 && sol.d - m.d < 60) dolu.push({ x: sol.x, pay: 4.4 });
    const bos = x => dolu.every(e => Math.abs(e.x - x) >= (e.pay || 3.1)); if (!bos(m.hx)) m.hx = [-5, -4, -.8, 0, .8, 4, 5].filter(bos).sort((a, b) => Math.abs(a - m.x) - Math.abs(b - m.x))[0] ?? m.hx;
    for (const o of [ben, ...rakip]) if (o !== m && o.d > m.d && o.d - m.d < 15 && Math.abs(o.x - m.hx) < EN && m.v > o.v - 2) { const y = [o.x + 3, o.x - 3].filter(x => Math.abs(x) <= W - .8 && bos(x)).sort((a, b) => Math.abs(a - m.x) - Math.abs(b - m.x))[0]; if (y !== undefined) m.hx = y; if (o.d - m.d < BOY + 2.5 && Math.abs(o.x - m.x) < EN) hv = Math.min(hv, o.v - 1); }
    m.hx = sinir(m.hx, -W + .8, W - .8);
  }
  m.v += (hv - m.v) * Math.min(1, dt * (m.turbo ? 5 : 2.6)); m.d += m.v * dt;
  const [tut, en, yum] = m.ben ? [11, 24, 34] : [3.6, 9, 9], kv0 = sinir((m.hx - m.x) * tut, -en, en), kv = m.eng && zaman < m.engZ && kv0 * m.eng > 0 ? sinir(kv0, -2.5, 2.5) : kv0; m.vx += (kv - m.vx) * (1 - Math.exp(-dt * yum)); m.it = sinir(m.it * Math.exp(-dt * 5), -10, 10);      // yana hızı sınırlı; it: çarpışmadan kalan savrulma
  m.x = sinir(m.x + (m.vx + m.it) * dt, -W, W); m.yat += (sinir((m.vx + m.it) * -.05, -.6, .6) - m.yat) * Math.min(1, dt * 9);
}
/* taşa çarpan motor yavaşlar, nitrosu söner, sekip yalpalar; az önce çarpan (koru) ikinci kez yavaşlamaz ama yine seker */
function tasaVur(m) { m.sek = .5; if (m.koru) return; m.turbo = 0; m.carp = .55; m.koru = 2; }
/* parçalanan taş: küçük taşlar saçılır, yerde seker */
const KN = 48, kirikler = []; let kirikM = null; const kirO = new T.Object3D();
function kirik(e, m) {
  if (!kirikM) return; for (let i = 0; i < 16; i++) { if (kirikler.length >= KN) kirikler.shift(); const a = rast(-.9, .9) + (i % 2) * Math.PI; kirikler.push({ x: e.x + Math.cos(a) * 1.1, y: yuk(e.x, e.d) + rast(.4, 1.6), d: e.d + rast(0, .8), vx: Math.cos(a) * rast(4, 13) + m.vx * .2, vy: rast(5, 14), vd: m.v * rast(.6, 1.1), o: rast(.18, .48), t: rast(1, 1.5), r: rast(0, 6), w: rast(-11, 11) }); }
}
function kirikGuncel(dt) {
  if (!kirikM) return; for (let i = kirikler.length; i--;) { const k = kirikler[i]; k.t -= dt; if (k.t <= 0) { kirikler.splice(i, 1); continue; } k.vy -= 24 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.d += k.vd * dt; k.r += k.w * dt; const y = yuk(k.x, k.d) + k.o * .5; if (k.y < y) { k.y = y; k.vy = Math.abs(k.vy) * .42; k.vx *= .7; k.vd *= .7; k.w *= .7; } }
  kirikler.forEach((k, i) => { kirO.position.set(k.x, k.y, -k.d); kirO.rotation.set(k.r, k.r * .7, k.r * .4); kirO.scale.setScalar(k.o * Math.min(1, k.t * 4)); kirO.updateMatrix(); kirikM.setMatrixAt(i, kirO.matrix); }); kirikM.count = kirikler.length; kirikM.instanceMatrix.needsUpdate = true;
}
/* solucan da katıdır: gövdesine değen motor yanından kayar */
function solucanDeg(m) { let en = 0, yan = 0; yakin.kesit(yuk(m.x, m.d), (x, d, r) => { if (Math.abs(d - m.d) > 9) return; const p = engelDeg(m, x, d, r, r, 1, 0, 2 + m.v * .05); if (p > en) { en = p; yan = Math.sign(m.x - x) || 1; if (Math.abs(x) > 2) yan = -Math.sign(x); } }); if (en) { if (en > 1.3 && m.solV !== sol) { m.solV = sol; m.v = Math.min(m.v, 12); } yanaCek(m, yan, en, .2); } return en > 0; }      // tam önünden çarpan duvara çarpmış gibi yavaşlar
function carpisma(dt) {
  ben.m && [ben, ...rakip].forEach(kutula);
  if (durum === 'yaris') {
  for (const e of engeller) {
    const on = e.d - ben.d; if (e.vur || on > 9 || on < -6) continue;
    if (e.tur === 'turbo') { if (on < 2.4 && on > -2.4 && Math.abs(e.x - ben.x) < 2) { e.vur = true; ben.turbo = 1.3; fx.turbo(); } }
    else { const c = tasaDeg(ben, e); if (!c) continue; e.vur = true; if (c === 2) { ben.ezdi = zaman; sarsinti = .15; } else { tasaVur(ben); sarsinti = ben.v > 42 ? .55 : .35; } fx.carp(); fx.parca(); e.g.visible = false; kirik(e, ben); toz(e.x, yuk(e.x, e.d) + .8, -e.d, 34, 1.3, 9, [.42, .22, .13], .6); }
  }
  if (sol && solucanDeg(ben) && !sol.vur && !ben.koru) { sol.vur = 1; ben.carp = .7; ben.koru = 2; ben.turbo = 0; sarsinti = .6; fx.carp(); toz(ben.x, yuk(ben.x, ben.d) + 1, -ben.d - 1, 20, 1.2, 6); hedefX = sol.x > 0 ? -3.5 : 3.5; }
  }
  if (durum === 'yaris' || durum === 'bitis') for (const r of rakip) {                      // rakip de taşa ve solucana çarpar, oktan hızlanır
    if (r.bitti) continue; for (const e of engeller) { const on = e.d - r.d; if (on > 9 || on < -6) continue; if (e.tur === 'turbo') { if (on < 2.4 && on > -1.6 && Math.abs(e.x - r.x) < 1.6 && r.ok !== e) { r.ok = e; r.turbo = 1.3; } } else if (!e.vur && tasaDeg(r, e)) { e.vur = true; e.g.visible = false; tasaVur(r); if (Math.abs(r.d - ben.d) < 120) kirik(e, r), toz(e.x, yuk(e.x, e.d) + .8, -e.d, 24, 1.2, 8, [.42, .22, .13], .6); } }
    if (sol && Math.abs(sol.d - r.d) < 55 && solucanDeg(r) && !r.koru) { r.carp = .7; r.koru = 2; r.turbo = 0; }
  }
  /* motorlar katıdır: iç içe geçen çift aynı adımda ayrılır. Çocuğun motoru yavaşlatılmaz; yalnız yandaki motor yol kenarına dayanınca yana daha fazla gidemez */
  const hep = [ben, ...rakip]; hep.forEach(kutula); for (let tur = 0; tur < 16; tur++) { let var_ = 0; for (let i = 0; i < 6; i++) for (let k = i + 1; k < 6; k++) {
    const a = hep[i], b = hep[k]; if (Math.abs(a.d - b.d) > BOY + 1 || !degme(a, b)) continue; var_ = 1; const { p, l, d } = tm, y = Math.sign(l) || (k % 2 ? 1 : -1), yan = Math.abs(l) > Math.abs(d), sikis = a.ben && yan && a.x * -y < W - .05 && dolu(b, y, hep), pa = a.ben ? (sikis ? 1 : tur > 10 ? .5 : 0) : .5;
    a.x -= l * p * pa; a.d -= d * p * pa; b.x += l * p * (1 - pa); b.d += d * p * (1 - pa);
    if (sikis) { a.eng = y; a.engZ = zaman + .05; if (a.vx * y > 0) a.vx = 0; if (a.it * y > 0) a.it = 0; }
    else if (yan) { const hiz = (a.vx + a.it - b.vx - b.it) * y; if (hiz > 0) { b.it += y * hiz * (1 - pa) * 1.1; a.it -= y * hiz * pa * 1.1; } }
    else { const on = d > 0 ? b : a, ar = d > 0 ? a : b; if (ar.ben || ar.itZ === zaman) { on.itZ = zaman; on.v = Math.max(on.v, Math.min(ar.v, AYAR.turbo)); on.it += ((on.x - ar.x) || rast(-1, 1)) > 0 ? .5 : -.5; } else if (on.ben) ar.v = Math.min(ar.v, on.v); else { const o = (on.v + ar.v) / 2; if (ar.v > on.v) { on.v = o + .4; ar.v = o - .4; } on.it += on.x > ar.x ? .2 : -.2; } }
    for (const m of [a, b]) { if (Math.abs(m.x) > W) { m.x = Math.sign(m.x) * W; if (m.it * m.x > 0) m.it = 0; } kutula(m); } }
    if (!var_) break; }
}
/* motorun ekranda görünen dönük gövdesi: orta nokta (gövde öne taşar) ve baktığı yön */
function kutula(m) { m.yaw = -m.yat * .5; m.kc = Math.cos(m.yaw); m.ks = Math.sin(m.yaw); m.ox = m.x + m.ks * ONE; m.od = m.d + m.kc * ONE; }
const tm = { p: 0, l: 0, d: 0 };      // değme: derinlik, a'dan b'ye yön (yana, ileri)
function degme(a, b) {
  const dx = b.ox - a.ox, dd = b.od - a.od; let en = 1e9;
  for (let i = 0; i < 4; i++) { const m = i < 2 ? a : b, ex = i % 2 ? m.ks : m.kc, ed = i % 2 ? m.kc : -m.ks, u = dx * ex + dd * ed, p = (Math.abs(a.kc * ex - a.ks * ed) + Math.abs(b.kc * ex - b.ks * ed)) * EN / 2 + (Math.abs(a.ks * ex + a.kc * ed) + Math.abs(b.ks * ex + b.kc * ed)) * BOY / 2 - Math.abs(u); if (p <= 0) return false; if (p < en) { en = p; const y = u < 0 ? -1 : 1; tm.l = ex * y; tm.d = ed * y; } }
  tm.p = en; return true;
}
/* m, y yönünde gidemez mi: yol kenarına dayanmış ya da kenara dayanmış bir başkasına yaslanmış */
const dolu = (m, y, l, k = 0) => m.x * y >= W - .02 || (m.eng === y && zaman < m.engZ) || (k < 4 && l.some(o => o !== m && !o.ben && (o.x - m.x) * y > 0 && Math.abs(o.x - m.x) < EN + .25 && Math.abs(o.d - m.d) < BOY - .3 && dolu(o, y, l, k + 1)));
/* motorun gövdesi yerdeki bir yuvarlağa (taş: yatık elips, solucan: daire) değiyor mu; dönen: yana ne kadar çekilmeli (0: değmiyor) */
function engelDeg(m, x, d, ra, rb, c, s, pay = 0) {
  const dx = x - m.ox, dd = d - m.od, yan = dx * m.kc - dd * m.ks, on = dx * m.ks + dd * m.kc, r = (ex, ed) => Math.hypot(ra * (ex * c + ed * s), rb * (ex * s - ed * c));
  const py = EN / 2 + r(m.kc, -m.ks) - Math.abs(yan), po = BOY / 2 + pay + r(m.ks, m.kc) - Math.abs(on); if (py <= 0 || po <= 0) return 0;
  const qx = dx - m.kc * sinir(yan, -EN / 2, EN / 2) - m.ks * sinir(on, -BOY / 2, BOY / 2 + pay), qd = dd + m.ks * sinir(yan, -EN / 2, EN / 2) - m.kc * sinir(on, -BOY / 2, BOY / 2 + pay), q = Math.hypot(qx, qd); return q > .001 && q >= r(qx / q, qd / q) ? 0 : py;      // köşesinden geçiyorsa değmez
}
const tasDeg = (m, e, pay) => engelDeg(m, e.x, e.d, 1.3 * e.s, .9 * e.s, Math.cos(e.g.rotation.y), Math.sin(e.g.rotation.y), pay);
/* motoru yana çeker; yan: engelin hangi yanında kalacağı */
function yanaCek(m, yan, ne, en = .15) { m.x = sinir(m.x + yan * Math.min(ne, Math.max(0, en - Math.max(0, (m.vx + m.it) * yan) / 120)), -W, W); if (m.vx * yan < 0) m.vx = 0; if (m.it * yan < 0) m.it = 0; m.eng = -yan; m.engZ = zaman + .05; kutula(m); }
/* taş: burnu ortadan değen çarpar (1); yandan değen ya da sıyıran taşın içinden geçmez, yanından kayar (0) */
function tasaDeg(m, e) {
  const on = e.d - m.d, a = Math.abs(m.x - e.x), yan = Math.sign(m.x - e.x) || 1, yandan = on < 2.4 || m.sy === e || a >= 1.6; const p = tasDeg(m, e, yandan ? m.v * .05 : 0); if (!p) return 0;
  if (!yandan || (!m.ben && a < 1.1 && on > -1)) return 1; if (on > -2 && (!m.ben || on < 1.8 || (m.sy === e && zaman - m.syZ > .05)) && tasDeg(m, e, 0) > (yan * e.x > 2 && W - Math.abs(m.x) < .05 ? .1 : .45)) return m.ben ? 2 : 1; if (m.sy !== e) { m.sy = e; m.syZ = zaman; } yanaCek(m, yan, p); return 0;      // başka motor onu taşın üstüne ittiyse ya da taşla yol kenarı arasına sıkıştıysa taş kırılır
}

function adim(dt) {
  if (window.DENE?.dur) return;
  zaman += dt; const gider = durum === 'yaris' || durum === 'bitis';
  if (gider) {
    if (durum === 'bitis') hedefX = 0;
    { const n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { [ben, ...rakip].forEach(m => surus(m, h)); if (sol) yakin.u = (sol.t + (i + 1) * h) * sol.hiz; carpisma(h); } }
    for (const m of [ben, ...rakip].sort((a, b) => b.d - a.d)) if (!m.bitti && m.d >= AYAR.yol) { m.bitti = 1; bitenler.push(m); }
    [ben, ...rakip].forEach(m => { if (m.m.g.visible && Math.abs(m.d - ben.d) < 110 && Math.random() < dt * (m.turbo ? 60 : 38)) { const s = Math.random() < .5 ? -1 : 1; toz(m.x + s * rast(.7, 1.1), yuk(m.x, m.d) + .1, -m.d + 2.4, 1, 1, 2.6, KUM, .25, -m.v * .35); } });
    if (durum === 'yaris') {
      if (!sol && ben.d > sonrakiSol && ben.d < AYAR.yol - 190) { solucanCikar(); sonrakiSol = ben.d + rast(200, 270); }
      if (durakNo < AYAR.duraklar.length && ben.d > AYAR.duraklar[durakNo] * AYAR.yol) { soru.durakNo = ++durakNo; durum = 'soru'; const bil = soru.ilkte; soruAc(() => { durum = 'yaris'; const iyi = soru.kapali ? .5 : sinir(soru.ilkte - bil, 0, 1); rakip.forEach(r => { r.turbo = Math.max(r.turbo, rast(1.6, 2.4) - iyi * 1.5); });   // ilk denemede bilmek öne geçirir
        ben.turbo = 2.4; ben.v = AYAR.hiz; fx.turbo(); }); }
      else if (ben.bitti) bitir();
    }
    if (durum === 'bitis' && Math.random() < dt * 14) { const r = new T.Color(RENK[tam(0, 5)]); toz(rast(-6, 6), yuk(0, ben.d + 9) + 11, -ben.d - rast(4, 14), 6, 1.6, 5, [r.r * 1.3, r.g * 1.3, r.b * 1.3], 1); }
  }
  if (durum !== 'soru') solucanGuncel(dt);
  sarsinti = Math.max(0, sarsinti - dt); if (durum !== 'soru') { tozGuncel(dt); kirikGuncel(dt); }
}
let kamY = 0;
/* ---------- mini harita: önündeki 105 m ile arkandaki 35 m ---------- */
const hrt = $('#harita'), hc = hrt.getContext('2d'); let hG = 0, hY = 0;
function haritaBoy() { const r = $('#sahne').getBoundingClientRect(), p = Math.min(devicePixelRatio || 1, 2); hG = hrt.width = Math.round(r.width * .22 * p); hY = hrt.height = Math.round(r.width * .36 * p); }
function haritaCiz() {
  const c = hc, b = hG / 22, X = x => hG / 2 + x / W * hG * .36, Y = d => hY - (d - ben.d + 35) / 140 * hY, ic = d => d > ben.d - 40 && d < ben.d + 110; c.clearRect(0, 0, hG, hY);
  c.fillStyle = '#c98a52'; c.fillRect(0, 0, hG, hY); c.fillStyle = '#e9b87f'; c.fillRect(X(-W), 0, X(W) - X(-W), hY);
  c.fillStyle = '#fff4e0'; for (let d = Math.ceil((ben.d - 40) / 14) * 14; d < ben.d + 110; d += 14) { c.fillRect(X(-W) - b * .4, Y(d), b * .8, b * 1.4); c.fillRect(X(W) - b * .4, Y(d), b * .8, b * 1.4); }
  const daire = (x, d, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(X(x), Y(d), r * b, 0, 7); c.fill(); };
  for (const e of engeller) if (!e.vur && ic(e.d)) { if (e.tur === 'kaya') daire(e.x, e.d, 1.5, '#6b3a22'); else { c.fillStyle = '#19b5d6'; c.beginPath(); c.moveTo(X(e.x), Y(e.d) - b * 1.7); c.lineTo(X(e.x) + b * 1.7, Y(e.d) + b * 1.3); c.lineTo(X(e.x) - b * 1.7, Y(e.d) + b * 1.3); c.fill(); } }
  if (sol && sol.tur === 'kule' && ic(sol.d)) daire(sol.x, sol.d, 2.6 + Math.sin(zaman * 9) * .5, '#c8321c');
  if (!soru.kapali && durakNo < AYAR.duraklar.length) { const d = AYAR.duraklar[durakNo] * AYAR.yol; if (ic(d)) { c.fillStyle = '#1f6feb'; c.fillRect(X(-W), Y(d) - b * .5, X(W) - X(-W), b); c.font = `900 ${b * 5}px sans-serif`; c.textAlign = 'center'; c.fillText('?', hG / 2, Y(d) - b * 1.4); } }
  if (ic(AYAR.yol)) { const g = (X(W) - X(-W)) / 8; for (let i = 0; i < 16; i++) { c.fillStyle = (i + (i >> 3)) % 2 ? '#fff' : '#222'; c.fillRect(X(-W) + (i % 8) * g, Y(AYAR.yol) - (i >> 3) * g, g, g); } }
  const ok = (m, r) => { const x = X(m.x), y = sinir(Y(m.d), r * b * 1.1, hY - r * b * .9); c.beginPath(); c.moveTo(x, y - r * b); c.lineTo(x + r * b * .8, y + r * b * .8); c.lineTo(x - r * b * .8, y + r * b * .8); c.closePath(); c.fillStyle = m.m.renk; c.strokeStyle = m.ben ? '#fff' : '#3b2418'; c.lineWidth = b * (m.ben ? .9 : .5); c.lineJoin = 'round'; c.stroke(); c.fill(); };
  [...rakip].sort((p, q) => Math.abs(q.d - ben.d) - Math.abs(p.d - ben.d)).forEach(m => ok(m, 1.7)); ok(ben, 2.6);
}
function ciz(dt) {
  const menu = durum === 'menu', sm = [ben, ...rakip];
  sm.forEach((m, i) => {
    const x = menu && !m.ben ? [-3.4, 3.4, -4.6, 4.6, 0][i - 1] : m.x, d = menu && !m.ben ? [5, 5, 10, 10, 13][i - 1] : m.d, { g, i: ic } = m.m;
    g.position.set(x, yuk(x, d) + 1.02 + Math.sin(zaman * 3 + m.faz) * .09 + Math.sin((m.sek || 0) * 6.283) * 1.1, -d); g.rotation.x = Math.atan2(yuk(x, d + 1.6) - yuk(x, d - 1.6), 3.2) + Math.sin((m.sek || 0) * 6.283) * .3;
    g.visible = menu || m.ben || m.d > ben.d - 3.2;   // arkada kalan motor kamerayı kapatmasın
    ic.rotation.set(m.carp ? Math.sin(zaman * 40) * .12 : Math.sin(zaman * 2.1 + m.faz) * .015, m.yat * .5, m.yat); m.m.alev = m.turbo ? 3.2 : durum === 'yaris' ? 1.35 : .55; m.m.m.userData.u.uGuc.value = m.turbo ? 1.8 : 1;
  });
  beyaz.visible = durum === 'geri' || (durum === 'yaris' && (ben.d < 95 || ben.carp > 0 || ben.koru > 0));      // yalnız başta ve çarpınca: yolu kapatmasın
  beyaz.position.set(ben.x, yuk(ben.x, ben.d) + 4 + Math.sin(zaman * 5) * .15, -ben.d); beyaz.rotation.y = zaman * 2;
  const s = sarsinti * 1.1, y0 = yuk(0, ben.d);
  if (menu) { const a = Math.sin(zaman * .32) * .85 + .15; K.position.set(Math.sin(a) * 7.6, y0 + 2.7, -ben.d + Math.cos(a) * 7.6); K.lookAt(0, y0 + 1.35, -ben.d - 2.2); }
  else {
    kamYan += (ben.x * .74 - kamYan) * Math.min(1, dt * 6); const h = y0 * .6 + yuk(0, ben.d - 9) * .4; kamY += (h - kamY) * Math.min(1, dt * 7);
    K.position.set(kamYan + s * .8 * Math.sin(zaman * 41), Math.max(kamY + 5.7, yuk(kamYan, ben.d - 10.5) + 3) + s * .8 * Math.sin(zaman * 53 + 1), -ben.d + 10.5); K.lookAt(kamYan * .85, yuk(0, ben.d + 13) + 2.6, -ben.d - 13);
  }
  const f = menu ? 58 : ben.turbo ? 82 : 70; if (Math.abs(K.fov - f) > .05) { K.fov += (f - K.fov) * Math.min(1, dt * 5); K.updateProjectionMatrix(); }
  if (motorSes) { motorSes.gain.value += ((durum === 'yaris' && !kapat.acik ? .05 : 0) - motorSes.gain.value) * Math.min(1, (dt || .016) * 8); motorOsc.frequency.value = 38 + ben.v * 1.5; }
  if (durum === 'yaris') { const no = sirala().indexOf(ben) + 1; if ($('#sira').textContent !== '' + no) $('#sira').textContent = no; sm.forEach(m => m.nokta.style.left = sinir(m.d / AYAR.yol, 0, 1) * 100 + '%'); }
  if (!menu) haritaCiz();
  alevGuncel(sm.map(m => m.m)); return goruntu(dt, ben.d, ben.x);
}

/* ---------- akış ---------- */
const goster = (...a) => { ['#menu', '#ust', '#geri', '#soru', '#son'].forEach(s => $(s).hidden = !a.includes(s)); kapat.goster(a.includes('#menu')); hrt.hidden = !a.includes('#ust'); };
function noktalar() { $('#yol').innerHTML = ''; [...rakip, ben].forEach(m => { const e = document.createElement('i'); e.style.background = m.m.renk; if (m.ben) e.className = 'ben'; $('#yol').append(e); m.nokta = e; }); }
function hazirla() { durum = 'menu'; kur(); noktalar(); }
async function basla() {
  if (durum === 'geri') return; sesAc(); sus(); kur(); noktalar(); kamYan = 0; durum = 'geri'; $('#sira').textContent = '6'; kamY = yuk(0, 0); goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'yaris'; fx.turbo();
}
function bitir() {
  durum = 'bitis'; const yer = bitenler.indexOf(ben) + 1; solucanBit(); const s = sirala();
  $('#kur').textContent = yer <= 3 ? yer + '.' : '🏁'; const yl = Math.round(soru.ilkte);
  $('#yildiz').hidden = soru.kapali; $('#yildiz').innerHTML = yildizlar(AYAR.duraklar.length, yl);
  $('#kursu').innerHTML = s.map((m, i) => `<div class="${m.ben ? 'ben' : ''}" style="height:${100 - i * 14}%;background:${m.m.renk};animation-delay:${.9 - i * .15}s;${/f1ece0|ffb81f/.test(m.m.renk) ? 'color:#3b2418' : ''}">${i + 1}</div>`).join('');
  fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(yl >= 4 || soru.kapali ? 'ovgu3' : 'ovgu5'); } }, 1300);
}
$('#basla').onclick = $('#yine').onclick = basla;
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Turuncu', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} hazirla(); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(); renkSec(i); });

/* parmak nereye giderse motor oraya gider */
const sahne = $('#sahne'); let basili = false;
let sonX = 0; const git = e => { const { c: r, ref, yatay } = alan(); if (yatay) { hedefX = sinir(hedefX + (e.clientX - sonX) / ref * 2 * W * 1.25, -W, W); sonX = e.clientX; } else hedefX = sinir(((e.clientX - r.left) / r.width - .5) * 2 * W * 1.25, -W, W); };      // yatayda parmaklar ekranın iki ucundadır: motor parmağın yerine değil hareketine uyar
sahne.addEventListener('pointerdown', e => { if (durum !== 'yaris' && durum !== 'geri') return; if (!basili) sonX = e.clientX; basili = true; git(e); });
addEventListener('pointermove', e => { if (basili && durum !== 'soru' && !kapat.acik) git(e); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => basili = false);
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });

function boyut() { const r = alan().c; if (!(r.width > 0)) return; grBoyut(r.width, r.height); haritaBoy(); }
let onceki = 0, cz;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t;
  if (document.hidden) return; if (durum !== 'geri') hizOlc(ms);
  const y = (tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0); if (y && durum === 'yaris' && !kapat.acik) hedefX = sinir(hedefX + y * 16 * dt, -W, W);
  if (!kapat.acik) adim(dt); cz = ciz(kapat.acik ? 0 : dt);
}
yukle($('#c'), o => $('#dolu').style.width = o * 100 + '%').then(() => {
  motorlar = RENK.map(motorYap); yakin = new Solucan(2.15, 44); uzak = new Solucan(3.3, 52);
  beyaz = new T.Mesh(new T.ConeGeometry(.34, .55, 4), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.6, 1.5) })); beyaz.geometry.rotateX(Math.PI); S.add(beyaz);   // çocuğun motorunu gösteren işaret
  { const k = kayaYap(1); kirikM = new T.InstancedMesh(k.geometry, k.material, KN); kirikM.frustumCulled = false; kirikM.count = 0; S.add(kirikM); }
  boyut(); addEventListener('resize', boyut); addEventListener('orientationchange', () => setTimeout(boyut, 350)); renkSec(secili); $('#yukle').hidden = true; goster('#menu'); sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { soru, kur: () => { kur(); noktalar(); }, surdur: () => { durum = 'yaris'; }, hepsi: () => ({ ben, rakip }), hizOlc, yuk, motorlar, kalite, AYARG, T, K, adim, ciz, bilgi: () => ({ durum, d: ben.d, x: ben.x, v: ben.v, hx: hedefX, turbo: ben.turbo, carp: ben.carp, sek: ben.sek, kirik: kirikler.length, Q: soru.Q, ilkte: soru.ilkte, sol, sira: sirala().indexOf(ben) + 1, kilit: soru.kilit, cizim: cz, kalite }), git: x => hedefX = x, engeller: () => engeller, soruSec, solucanCikar, yakin };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
