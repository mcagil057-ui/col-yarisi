/* Canavar Kamyon: oyun kuralları. Görüntü kamyon-goruntu.js içinde. İleri = -z, d = yol boyunca metre. */
import * as T from './three.module.min.js';
import { nesne, nesneAdim } from './kamyon-nesne.js';
import { S, K, SERIT, RB, RY, TB, rampaYuk, tumYuk, yum, yukle, kamyonYap, rampaYap, tumsekYap, bitisYap, aracCiz, esyaCiz, cubukCiz, parca, toz, konfeti, havai, goruntu, boyut as grBoyut, hizOlc, kalite } from './kamyon-goruntu.js';
import { $, rast, tam, sinir, karistir, bekle, sesYukle, sus, de, sesAc, motorSes, motorOsc, bip, fx, soru, soruSec, soruTekrar, soruOku as okuQ, islemYazi, nesneResim, noYaz, yildizlar, kapat, alan } from './ortak.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  atlayis: 7,                                  // kaç büyük atlayış (doğru cevap) ile gösteri biter
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 23, buyuk: 30, kucuk: 15,               // normal hız; doğru ve yanlış rampadan çıkış hızı
  ara: 165, araYanlis: 95,                     // inişten sonraki rampaya kadar metre
  yercekimi: 12.5,
  nitro: 34, nitroSure: 2.4, nitroDol: 7,      // nitro hızı, kaç saniye sürer, kaç saniyede dolar
};
const RENK = ['#e0401c', '#1f6feb', '#ffb81f', '#1f9d55', '#9a45cc', '#f1ece0'], XS = 8.2, DUR = 12, G0 = AYAR.yercekimi, IZ = 1.6, DIN = 1.75, MER = 2.05;
const V = (a, b, c) => new T.Vector3(a, b, c);
let durum = 'menu', zaman = 0, d = 0, v = 0, x = 0, hx = 0, dogru = 0, ezilen = 0, taklaS = 0, secili = 0, kam, cosk = .2, sars = 0, bitD = 0, bitG = null, bitZ = 0, havaiZ = 0, menuA = 0, nit = 0, yakit = 1, yakitY = -1;
let y = 0, vy = 0, yun = 0, wy = 0, yat = 0, wr = 0, sap = 0, don = 0, hava = null, vurus = 0, hizX = 0;      // gövde: yükseklik, öne-arkaya ve yana yatış; hava = uçuş bilgisi
const tek = [0, 1, 2, 3].map(i => ({ x: i % 2 ? IZ : -IZ, z: i < 2 ? DIN : -DIN, c: 0, h: 0 }));
let araclar = [], esya = [], yildiz = [], tumsek = [], rampa = null, eski = null;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}

/* ---------- parkur ---------- */
const arac = (tur, x0, dd, ry = 0) => araclar.push({ tur, x: x0, d: dd, ry: ry + rast(-.06, .06) + (Math.random() < .5 ? Math.PI : 0), r: tam(0, 7), ez: 0, hedef: 0, B: tur === 'araba' ? 2.18 : 4.6, E: tur === 'araba' ? .95 : 1.28, Y: tur === 'araba' ? 1.48 : 2.95 });
const sira3 = dd => SERIT.forEach(s => arac('araba', s + rast(-.15, .15), dd + rast(-.3, .3)));
function bosluk(d1) { for (let i = 0; i < 9; i++) { const q = d1 + 7 + i * 5.4; if (i === 3 || i === 6) { arac('otobus', 0, q); arac('araba', -7.8, q); arac('araba', 7.8, q); } else sira3(q); } }
function doldur(a, b) {                        // inişten sonraki serbest bölüm: arabalar, tümsekler, kutular, yıldızlar
  let q = a, i = tam(0, 3); while (q < b) { const k = i++ % 4, s = SERIT[tam(0, 2)];
    if (k === 0) { const u = karistir([...SERIT]); arac('araba', u[0], q); arac('araba', u[1], q); arac('araba', u[0], q + 5.5); yildiz.push({ x: u[2], y: 2.2, d: q + 2 }); q += 24; }
    else if (k === 1) { const h = rast(1.1, 1.5); tumsek.push({ x: s, d: q + TB / 2, w: 3.3, h, g: tumsekYap(s, q + TB / 2, 3.3, h) }); for (let j = 0; j < 3; j++) yildiz.push({ x: s, y: 3.3 + (j === 1 ? .9 : .2), d: q + 7 + j * 4 }); q += 27; }
    else if (k === 2) { for (let r = 0; r < 3; r++) for (let j = 0; j < 3 - r; j++) esya.push(nesne('kutu', s + (j - (2 - r) / 2) * 1.4, .65 + r * 1.3, q, rast(-.03, .03))); q += 20; }
    else { for (let j = 0; j < 4; j++) esya.push(nesne('varil', s + (j % 2 ? 1 : -1) * .75, .8, q + (j >> 1) * 1.6)); arac('araba', s > 0 ? s - 5 : s + 5, q + 3); q += 22; } }
}
function rampaKoy(d0, tekrar) {
  const g = rampaYap(d0); rampa = { g, d: d0, Q: null, l: null, kapali: [], sec: -1, soruldu: false };
  if (!soru.kapali) { const Q = tekrar ? tekrar.Q : { ...soruSec(), yanlis: 0 }; let l = tekrar && tekrar.l; if (!l) { const s = new Set([Q.c]); for (const f of karistir([-1, 1, 2, -2, 3, -3])) if (s.size < 3 && Q.c + f >= 1 && Q.c + f <= AYAR.enBuyuk) s.add(Q.c + f); l = karistir([...s]); } rampa.Q = Q; rampa.l = l; rampa.kapali = tekrar ? [...tekrar.kapali] : []; }
  g.goster(rampa.l); rampa.kapali.forEach(i => g.sondur(i)); bosluk(d0 + RB);
}
function temizle() { for (const r of [rampa, eski]) r && r.g.sil(); rampa = eski = null; for (const t of tumsek) { S.remove(t.g); t.g.geometry.dispose(); } if (bitG) { S.remove(bitG); bitG = null; } araclar = []; esya = []; yildiz = []; tumsek = []; }
function kur() {
  temizle(); d = v = x = hx = y = vy = yun = wy = yat = wr = sap = don = dogru = ezilen = taklaS = sars = bitD = bitZ = vurus = nit = 0; yakit = 1; hava = null; cosk = .3; soru.ilkte = 0; soru.sayi = 1; soru.enBuyuk = AYAR.enBuyuk; soru.durakNo = 1; kam.renk(RENK[secili]); kartKapat(); doldur(34, 118); rampaKoy(178);
}

/* ---------- yer yüksekliği: rampa, tümsek ve (ezildikçe alçalan) araçlar ---------- */
function zemY(a, b) {                          // yalnız rampa ve tümsek
  let h = 0; for (const r of [rampa, eski]) if (r && b > r.d && b < r.d + RB) for (const s of SERIT) if (Math.abs(a - s) < 2.5) h = Math.max(h, rampaYuk((b - r.d) / RB));
  for (const t of tumsek) { const u = (b - t.d) / TB + .5; if (u > 0 && u < 1 && Math.abs(a - t.x) < t.w) h = Math.max(h, tumYuk(u, t.h) * yum(t.w, t.w - 1.6, Math.abs(a - t.x))); }
  return h;
}
function yerY(a, b) {
  let h = zemY(a, b); for (const o of araclar) { const e = Math.abs(b - o.d), f = Math.abs(a - o.x); if (e < o.E + 1.3 && f < o.B + .15) { const H = o.Y * (.58 - .22 * o.ez), q = sinir((e - o.E) / 1.3, 0, 1), p = sinir((f - o.B) / .15, 0, 1); h = Math.max(h, (H - 1 + Math.sqrt(1 - q * q)) * (1 - p)); } } return h;      // 1 m yarıçaplı teker kenardan tırmanır
}
const TG = .6, TD = [[.5, .134], [-.5, .134], [.85, .473], [-.85, .473]];      // teker enine 1,2 m, boyuna 1 m yarıçaplı daire: altındaki en yüksek yere basar
const ayak = t => { const c = Math.cos(sap), q = Math.sin(sap); let h = 0; for (const g of [-TG, 0, TG]) { const a = x + (t.x + g) * c - t.z * q, b = d + (t.x + g) * q + t.z * c; h = Math.max(h, yerY(a, b)); for (const [e, k] of TD) h = Math.max(h, zemY(a - e * q, b + e * c) - k); } return h; };      // tekerin dönmüş kamyondaki gerçek yeri
function ezMi(dt) {
  for (const o of araclar) { if (o.d < d - 9 || o.d > d + 9) continue;
    for (const t of tek) { const c = Math.cos(sap), s = Math.sin(sap), X = t.x + 1.5 * Math.sin(yat), Z = t.z + 1.5 * Math.sin(yun), b = d + X * s + Z * c, a = x + X * c - Z * s, e = Math.max(0, Math.abs(b - o.d) - .7 * Math.abs(s)), u = sinir(e - o.E, 0, 1), alt = y + t.c + Math.sin(yun) * t.z + Math.sin(yat) * t.x - .7 * Math.abs(Math.sin(yat)) + 1 - Math.sqrt(1 - u * u); if (e < o.E + .98 && Math.abs(a - o.x) < o.B + .7 * c + Math.abs(s) && alt < o.Y * (1 - .64 * o.ez)) { if (!o.hedef) { o.hedef = .01; vur(o); } o.hedef = Math.min(1, Math.max(o.hedef, (1 - (alt - .03) / o.Y) / .64, t.z < 0 && e < o.E ? 1 : .55)); } }      // tavan, tekerin altına kadar çöker
    if (!o.hedef && !hava && Math.abs(d - o.d) < 2 && Math.abs(x - o.x) < o.B + 1.2) { o.hedef = 1; vur(o); }
    if (o.ez < o.hedef) o.ez = Math.min(o.hedef, o.ez + dt * (20 + Math.abs(vy))); }
}
function vur(o) {
  ezilen++; $('#sira').textContent = ezilen; const s = $('#sira'); s.classList.remove('pat'); s.offsetWidth; s.classList.add('pat'); cosk = Math.min(1, cosk + .22); sars = Math.max(sars, o.tur === 'otobus' ? .5 : .28);
  const ot = o.tur === 'otobus'; bip(rast(140, 190), 38, ot ? .5 : .3, 'square', .09); bip(rast(1800, 2600), 300, .14, 'sawtooth', .025); bip(rast(700, 900), 90, .2, 'square', .03, .05);
  for (let i = 0; i < (ot ? 34 : 18); i++) parca(o.x + rast(-o.B, o.B), rast(.6, o.Y), -o.d + rast(-1, 1), { k: 1, vx: rast(-6, 6), vy: rast(3, 10), vz: rast(-6, 3) - v * .35, b: rast(.05, .15), bu: 1, s: rast(.6, 1.3), r: i % 3 ? [.55, .75, .85] : [.3, .3, .32], g: 20, su: .4, al: 1, dv: rast(-12, 12) });
  for (let i = 0; i < 9; i++) parca(o.x + rast(-o.B, o.B), .8, -o.d, { k: 2, vx: rast(-7, 7), vy: rast(3, 9), vz: rast(-8, 2) - v * .3, b: rast(.10, .2), bu: .3, s: rast(.25, .6), r: [7, 3.6, .9], g: 18, su: .5, al: 1 }); toz(o.x, .2, -o.d, 7, 1.6, 3, -v * .2);
}

/* ---------- soru kartı: kamyon rampaların önünde bekler, sayı rampasına dokununca atlar ---------- */
let sozNo = 0;
const kartKapat = () => { $('#kart').hidden = true; sozNo++; };
async function sor(r) {
  r.soruldu = true; r.sorT = performance.now(); const Q = r.Q, no = ++sozNo; fx.dur(); $('#kart').hidden = false; kapat.goster(true);
  $('#islem').innerHTML = islemYazi(Q); $('#kart').classList.toggle('say', Q.i === 'say');
  const n = Q.i === '-' ? Q.a : Q.c; $('#nesne').innerHTML = Q.i === 'say' ? nesneResim(Q, 'i') : [...Array(n)].map((_, i) => `<i class="kt ${Q.i === '+' ? i < Q.a ? 'a' : 'b' : i < Q.c ? 'a' : 'a git'}"></i>`).join(''); $('#nesne').style.setProperty('--n', Q.i === 'say' ? Math.max(4, n > 5 ? 5 : n) : Math.max(7, n));
  if (await okuQ(Q) && no === sozNo && Q.yanlis) { await bekle(300); await say(no); }               // yanlıştan sonra kutuları birlikte say
}
async function say(no) { const k = [...document.querySelectorAll('#nesne .kt:not(.git)')]; k.forEach(e => noYaz(e, '')); for (let i = 0; i < k.length; i++) { while (kapat.acik) await bekle(80); if (no !== sozNo) return; noYaz(k[i], i + 1); k[i].classList.add('say'); setTimeout(() => k[i].classList.remove('say'), 350); if (!await de('n' + (i + 1))) return; await bekle(110); } }
$('#tekrar').onclick = () => { if (rampa?.Q && rampa.sec < 0) { sozNo++; okuQ(rampa.Q); } };
$('#nesne').onclick = () => { if (rampa?.Q && rampa.sec < 0 && !kapat.acik) say(++sozNo); };
function sec(i) {
  const r = rampa; if (!r || !r.Q || !r.soruldu || r.sec >= 0 || r.kapali.includes(i) || kapat.acik) return; r.sec = i; r.iyi = r.l[i] === r.Q.c; kapat.goster(false); sozNo++; hx = SERIT[i];
  if (r.iyi) { const so = $('#islem .so'); if (so) { so.textContent = r.Q.c; so.classList.add('tm'); } else $('#nesne').classList.add('zip'); setTimeout(() => $('#nesne').classList.remove('zip'), 1000); r.g.yak(i); [0, 1, 2].forEach(k => k !== i && r.g.sondur(k)); fx.dogru(); if (!r.Q.yanlis) soru.ilkte++; else { soru.ilkte += .35; soruTekrar(r.Q); } de(r.Q.i === 'say' ? 'hepsi' + r.Q.c : r.Q.yanlis > 1 ? 'ovgu5' : 'ovgu' + tam(2, 4)); cosk = 1; }
  else { r.Q.yanlis++; r.kapali.push(i); r.g.sondur(i); fx.yanlis(); de('olsun'); }
  fx.turbo(); setTimeout(() => { if (rampa !== r || r.sec >= 0) $('#kart').hidden = true; }, 1100); for (let k = 0; k < 10; k++) toz(x + (k % 2 ? IZ : -IZ), .2, -d + DIN, 2, 1.3, 3, 9);
}
const serit = a => [0, 1, 2].reduce((m, i) => Math.abs(SERIT[i] - a) < Math.abs(SERIT[m] - a) ? i : m, 0);
const seritEkran = px => { const q = [0, 1, 2].map(i => V(SERIT[i], 1.6, -(rampa.d + RB * .3)).project(K).x * .5 + .5); return [0, 1, 2].reduce((m, i) => Math.abs(q[i] - px) < Math.abs(q[m] - px) ? i : m, 0); };      // ölçü rampanın yakın yüzü: orta şerit parmak için geniş kalır, uzaktaki tabelaya basmak da aynı rampayı seçer

/* ---------- atlayış ---------- */
function ucur(r) {
  const iyi = r.Q ? r.iyi : true, egim = 1.65 * RY / RB; if (r.Q) v = iyi ? AYAR.buyuk : AYAR.kucuk; else v = AYAR.buyuk; vy = egim * v; const sure = (vy + Math.sqrt(vy * vy + 2 * G0 * (y - .46))) / G0, yol = v * sure;
  hava = { t: 0, sure, iyi, yun0: yun, tak: iyi ? 1 : 0, yan: 0, yanT: 0, el: 0 }; if (iyi) { cosk = 1; fx.gurle(); taklaS++; dogru++; konfeti(SERIT[0] - 3, 7, -d - 6, 24); konfeti(SERIT[2] + 3, 7, -d - 6, 24); for (let i = 1; i < 6; i++) { const t = sure * (.1 + i * .14); yildiz.push({ x, y: y + vy * t - G0 * t * t / 2 + 1.8, d: d + v * t }); } } else bip(160, 420, .5, 'sawtooth', .05);
  soru.durakNo = dogru + 1; if (eski) eski.g.sil(); eski = r; rampa = null; const in0 = d + yol;
  if (iyi) for (let i = 0; i < 4; i++) sira3(in0 + 1 + i * 5.4);      // büyük atlayış en az küçüğü kadar araç ezer
  if (dogru >= AYAR.atlayis) { bitD = in0 + 95; bitG = bitisYap(bitD); doldur(in0 + 34, bitD - 18); } else { const n = in0 + (iyi ? AYAR.ara : AYAR.araYanlis); doldur(in0 + 34, n - 48); rampaKoy(n, r.Q && !iyi ? r : null); }
}
function yanTakla() { if (!hava || hava.yan || hava.sure - hava.t < 1.05) return; hava.yan = x > 0 ? 1 : -1; hava.yanT = 0; taklaS++; cosk = 1; bip(300, 900, .35, 'triangle', .12); }
function indi() {
  const g = Math.abs(vy); hava = null; yun = Math.atan2(Math.sin(yun), Math.cos(yun)); yat = Math.atan2(Math.sin(yat), Math.cos(yat)); wy = -.9; wr = 0; sars = Math.max(sars, sinir(g * .035, .2, .8)); vurus = 1; bip(95, 26, .7, 'square', .15); bip(60, 24, 1, 'sawtooth', .12); cosk = Math.min(1, cosk + .5);
  for (const t of tek) toz(x + t.x * 1.25, .2, -d - t.z + 1, 6, 2.2, 5, v * .15); ezMi(1 / 60);
}

/* ---------- bir adım (sabit 1/120 sn) ---------- */
function fizik(h) {
  const q = rampa, soruVar = q && q.Q && !soru.kapali, dOnce = d; let orta = 1;      // orta: soruda beklerken kamyon ortaya gelir, yoksa kenarda ekranın dışında kalıyordu
  let hv = nit ? AYAR.nitro : AYAR.hiz; if (durum === 'bitis') hv = 0;
  if (q && !hava) { const kal = q.d - DUR - d; if (soruVar && q.sec < 0) { hv = Math.min(hv, kal > .15 ? Math.sqrt(2 * 13 * Math.max(0, kal)) + .25 : 0); if (kal <= .15) v = 0; if (v > hv) v = hv; orta = 1 - yum(26, 9, kal); } else if (kal < 24) hv = soruVar && !q.iyi ? AYAR.kucuk : AYAR.buyuk + 2; if (kal < 14 && (!soruVar || q.sec >= 0)) { if (q.yol === undefined || kal > 8) q.yol = soruVar ? q.sec : serit(hx); hx = SERIT[q.yol]; } }      // rampaya yaklaşınca şerit kilitlenir
  const iv = durum === 'bitis' ? 11 : hv > 27 ? 23 : 13; if (nit) { nit = Math.max(0, nit - h); } else yakit = Math.min(1, yakit + h / AYAR.nitroDol); if (!hava) v += sinir(hv - v, -iv * h * 1.4, iv * h); d += v * h;
  const ex = x, oran = soruVar && q.sec >= 0 ? .8 : .62, sh = hava || v < .1 ? 0 : -Math.atan(sinir((hx * orta - x) * 10 / Math.max(v, 4), -oran, oran)), duv = Math.max(.04, (8.46 - 2 * Math.sin(Math.max(0, yat * Math.sign(x))) - Math.abs(dum) * .9 - Math.abs(x)) / 2.7); sap += (sh - sap) * (1 - Math.exp(-h * (hava ? 11 : 24 * sinir(v / 6, .2, 1)))); dum += (sinir((sh - sap) * 1.3, -.3, .3) - dum) * (1 - Math.exp(-h * 14)); if (!hava) sap = sinir(sap, -duv, duv);      /* duvar dibinde kıçı savrulmasın */      // önce burun döner, kamyon burnunun baktığı yere gider: yan yan kaymaz
  if (!hava) { const yk = 2 * Math.sin(Math.max(0, yat * Math.sign(x))), s = 10.76 - yk - 2.3 * Math.cos(sap) - 2.75 * Math.abs(Math.sin(sap)) - Math.abs(dum) * .9, m = Math.min(XS, Math.max(s, Math.abs(x) - 6 * h)); x = sinir(x - Math.tan(sap) * v * h, -m, m); } const vx = (x - ex) / h; hizX = vx;      // dönük kamyonun teker ucu da bariyere girmez
  don -= (hava ? 20 : v) * h;
  if (hava) {
    hava.t += h; y += vy * h; vy -= G0 * h; const u = sinir(hava.t / hava.sure, 0, 1), k = yum(.10, .86, u);
    yun = hava.iyi ? hava.yun0 * (1 - yum(0, .25, u)) + k * Math.PI * 2 * hava.tak + .0 : hava.yun0 * (1 - 1.3 * u); if (hava.yan) { hava.yanT = Math.min(1, hava.yanT + h / .95); yat = hava.yan * yum(0, 1, hava.yanT) * Math.PI * 2; }
    for (const t of tek) { t.c += (-.46 - t.c) * Math.min(1, h * 7); if (hava.t < .3) t.c = sinir(Math.max(t.c, ayak(t) - y - Math.sin(yun) * t.z), -.46, .95); } if (vy < 0) ezMi(h); const yr = vy < 0 && u > .55 ? Math.max(...tek.map(t => ayak(t))) + .46 : 0; if (y <= yr) { y = yr; indi(); } return;      // sarkan teker yere değdiği an
  }
  const rr = q && d + DIN > q.d ? q : null;      // hızlıyken tepeyi bir adımda geçse de mutlaka fırlar
  for (const t of tek) { t.h = ayak(t); }
  if (rr) {                                    // rampada gövde yüzeye yapışır, tepede fırlar
    const on = d + DIN > rr.d + RB ? rampaYuk(1) + .13 + (d + DIN - rr.d - RB) * .546 : tek[0].h, ar = tek[2].h, hy = (on + ar) / 2, hp = Math.atan2(on - ar, 2 * DIN), k = 1 - Math.exp(-h * (26 + 110 * yum(rr.d - 1, rr.d + 3, d))); y += (hy - .2 - y) * k; yun += (hp - yun) * k; yat *= 1 - k; vy = wy = wr = 0; for (const t of tek) t.c = .2;
    if (d >= rr.d + RB - .25) ucur(rr); return;
  }
  let F = 0, My = 0, Mr = 0, it = 0; for (const t of tek) { const p = y + Math.sin(yun) * t.z + Math.sin(yat) * t.x, c = t.h - p; if (c > 0) { const hz = vy + wy * t.z + wr * t.x, f = Math.max(0, 14 * c - 1.7 * hz); F += f; My += f * t.z; Mr += f * t.x; if (c > .6) it = Math.max(it, c - .6); } t.c = sinir(c, -.46, .95); }
  let pay = 18 * h; if (it) { const a = Math.min(pay * .7, it * .35); y += a; pay -= a; if (vy < 0) vy *= -.24; else vy = Math.max(vy, Math.min(4.2, it * 9)); } vy += (F - G0) * h; wy += (My / 2.3 - yun * 5) * h; wr += (Mr / 1.7 - yat * 7 + sinir(vx, -14, 14) * 1.3) * h; wy *= 1 - h * .8; wr *= 1 - h * 1.5; y += vy * h; yun = sinir(yun + wy * h, -.5, .55); yat = sinir(yat + wr * h, -.32, .32); if (y < -.55) { y = -.55; vy = Math.max(0, vy); }
  const ac = tek.map(t => ayak(t) - (y + Math.sin(yun) * t.z + Math.sin(yat) * t.x)), dip = Math.min(pay, Math.max(0, ...ac.map(c => c - .95))); y += dip; tek.forEach((t, i) => { t.c = sinir(ac[i] - dip, -.46, .95); });      // teker zeminin altına inemez, gövde kalkar
  ezMi(h);
}
function nesneler(h) {
  nesneAdim(esya, h, { x, y, d, v, vx: hizX, vy, sap, hava: !!hava, en: Math.abs(dum) * .9, yan: 1.7 * Math.sin(yat), one: 1.7 * Math.sin(yun), alt: Math.min(...tek.map(t => y + t.c + Math.sin(yun) * t.z + Math.sin(yat) * t.x)) }, araclar, zemY, (o, hiz, ilk) => { const g = sinir(hiz / 20, .15, 1); if (ilk) cosk = Math.min(1, cosk + .05); bip(rast(200, 320), 70, .16, 'square', .05 * g); toz(o.x, o.y, -o.d, ilk ? 4 : 2, .7, 3, -v * .5); });
  for (const o of yildiz) if (!o.al && Math.abs(o.d - d) < 2.6 && Math.abs(o.x - x) < 2.6 && Math.abs(o.y - y - 1.9) < 2.8) { o.al = 1; cosk = Math.min(1, cosk + .1); [880, 1175, 1568].forEach((f, i) => bip(f, f, .12, 'triangle', .09, i * .05)); for (let i = 0; i < 14; i++) parca(o.x, o.y, -o.d, { k: 2, vx: rast(-6, 6), vy: rast(-3, 8), vz: rast(-6, 6) - v * .8, b: .28, bu: .3, s: rast(.3, .7), r: [7, 4.4, .9], g: 8, al: 1 }); }
}
/* egzozdan alev: nitroda ve büyük atlayışın başında */
const egz = V(0, 0, 0); function alevAt(n) { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { egz.set(s * .80, 3.95 - MER, 1.28).applyQuaternion(q0); parca(x + egz.x, y + MER + egz.y, -d + egz.z, { k: 2, vx: rast(-.6, .6), vy: rast(3, 6), vz: -v + rast(5, 9), b: rast(.28, .5), bu: .25, s: rast(.14, .28), r: Math.random() < .3 ? [1.2, 2.2, 7] : [8, 3.2, .7], al: 1, su: .4 }); } }
const nitroOlur = () => durum === 'surus' && !kapat.acik && !hava && !nit && yakit >= 1 && !(rampa && rampa.d - d < 62);
function nitroBas() { if (!nitroOlur()) return; nit = AYAR.nitroSure; yakit = 0; sars = .45; cosk = Math.min(1, cosk + .3); fx.turbo(); bip(90, 420, 1.1, 'sawtooth', .10); }
let kapatOnce = false, kbek = 0, dum = 0;      // dum: ön tekerlerin dümen açısı
function adim(dt) {
  if (window.DENE?.dur) return 0; zaman += dt; sars = Math.max(0, sars - dt * 1.6); cosk += (.22 - cosk) * Math.min(1, dt * .45); if (durum === 'menu') { menuA += dt; return dt; } if (durum === 'geri') return dt;
  const yavas = hava && hava.iyi ? 1 - .42 * yum(.18, .34, hava.t / hava.sure) * (1 - yum(.66, .82, hava.t / hava.sure)) : 1; dt *= yavas; { const n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { fizik(h); nesneler(h); } }      // kareyi eşit böler: artan zamanı sonraki kareye bırakmak titretiyordu
  const q = rampa; if (q && q.Q) { if (soru.kapali) { q.Q = null; q.g.goster(null); kartKapat(); kapat.goster(false); } else if (!q.soruldu && q.d - d < 82 && !hava && durum === 'surus') sor(q); }
  if (!hava && v > 4 && Math.random() < dt * v * .9) { const t = tek[2 + tam(0, 1)]; if (t.c > -.1) toz(x + t.x, t.h + .1, -d + DIN + .6, 1, .8, 2.4, 3); }
  if (nit || (hava && hava.iyi && hava.t < .5) || (q && q.sec >= 0 && q.iyi && !hava)) alevAt(Math.random() < dt * 90 ? 2 : 1);
  if (q && q.sec < 0 && v < 1 && q.soruldu && Math.random() < dt * 9) parca(x + (Math.random() < .5 ? .8 : -.8), 3.6 + y, -d + 1.2, { vy: 2.4, vz: 1.5, b: .25, bu: 3, s: .9, r: [.16, .16, .18], al: .4 });
  if (eski) { eski.kal = Math.min(26, (eski.kal || 0) + dt * (14 + (eski.kal || 0) * 4)); eski.g.kaldir(eski.kal); }
  if (eski && d > eski.d + 90) { eski.g.sil(); eski = null; } araclar = araclar.filter(o => o.d > d - 45); esya = esya.filter(o => o.d > d - 40); yildiz = yildiz.filter(o => !o.al && o.d > d - 12); tumsek = tumsek.filter(t => { if (t.d > d - 40) return true; S.remove(t.g); t.g.geometry.dispose(); return false; });
  if (durum === 'surus' && bitD && d > bitD) bitir(); if (durum === 'bitis') { bitZ += dt; cosk = 1; havaiZ -= dt; if (havaiZ < 0) { havaiZ = rast(.35, .8); havai(rast(-12, 12), rast(17, 27), -d - rast(38, 62)); bip(rast(90, 130), 30, .6, 'square', .05); } }
  return dt;
}


/* ---------- mini harita: önündeki 130 m ile arkandaki 30 m ---------- */
const hrt = $('#harita'), hc = hrt.getContext('2d'); let hG = 0, hY = 0;
function haritaBoy() { const r = $('#sahne').getBoundingClientRect(), p = Math.min(devicePixelRatio || 1, 2); hG = hrt.width = Math.round(r.width * .22 * p); hY = hrt.height = Math.round(r.width * .36 * p); }
function haritaCiz() {
  const c = hc, b = hG / 22, M = hG * .82 / 21, X = a => hG / 2 + a * M, O = hY / 160, Y = e => hY - (e - d + 30) * O, ic = e => e > d - 36 && e < d + 136, kt = (a, e, w, u, f) => { c.fillStyle = f; c.fillRect(X(a - w), Y(e + u), 2 * w * M, Math.max(b * .8, 2 * u * O)); };
  c.fillStyle = '#2a2230'; c.fillRect(0, 0, hG, hY); c.fillStyle = '#a8713f'; c.fillRect(X(-10.5), 0, 21 * M, hY);
  for (const t of tumsek) if (ic(t.d)) kt(t.x, t.d, t.w, 3, '#8a5529'); for (const r of [eski, rampa]) if (r && (ic(r.d) || ic(r.d + RB))) { SERIT.forEach((s, i) => kt(s, r.d + RB / 2, 2.2, RB / 2, r.kapali.includes(i) ? '#3a3036' : ['#e5342b', '#f2b31b', '#1f74e8'][i])); if (r === rampa && r.Q) { c.fillStyle = '#fff'; c.font = `900 ${b * 6}px sans-serif`; c.textAlign = 'center'; c.fillText('?', hG / 2, Y(r.d + 1)); } }
  for (const o of araclar) if (ic(o.d)) kt(o.x, o.d, o.B, o.E, o.hedef ? '#5d4436' : o.tur === 'otobus' ? '#ffe08a' : '#fff4e0'); for (const o of esya) if (!o.hz && ic(o.d)) kt(o.x, o.d, .8, 1, o.tur === 'kutu' ? '#5a3413' : '#e2571c');
  c.fillStyle = '#ffd23f'; for (const o of yildiz) if (!o.al && ic(o.d)) { c.beginPath(); c.arc(X(o.x), Y(o.d), b * 1.05, 0, 7); c.fill(); }
  if (bitD && ic(bitD)) for (let i = 0; i < 16; i++) { c.fillStyle = (i + (i >> 3)) % 2 ? '#fff' : '#222'; c.fillRect(X(-10.5) + (i % 8) * 21 / 8 * M, Y(bitD) - (i >> 3) * b * 1.6, 21 / 8 * M, b * 1.6); }
  const px = X(x), py = Y(d); c.beginPath(); c.moveTo(px, py - 2.8 * b); c.lineTo(px + 2.1 * b, py + 2.1 * b); c.lineTo(px - 2.1 * b, py + 2.1 * b); c.closePath(); c.fillStyle = RENK[secili]; c.strokeStyle = '#fff'; c.lineWidth = b * .9; c.lineJoin = 'round'; c.stroke(); c.fill();
}
/* amortisörler: gövdedeki bağlantı noktası -> aks ucu; teker indikçe uzar */
function suspCiz(p) {
  const s1 = [], s2 = [], s3 = [], l = []; tek.forEach((t, i) => { const s = Math.sign(t.x), z0 = -t.z, ay = 1.12 + t.c * (.86 / IZ) + tek[i ^ 1].c * (1 - .86 / IZ) * .5; for (const q of [-1, 1]) { const A = [s * .80, 2.46, z0 + q * .28], B = [s * .88, ay, z0 + q * .37], O = A.map((a, k) => a + (B[k] - a) * Math.min(.9, .74 / Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]))); s1.push([A, O, .105]); s2.push([O, B, .052]); s3.push([[B[0], B[1] - .05, B[2]], [B[0], B[1] + .12, B[2]], .11]); }
    l.push([[s * .50, 1.34, z0 * .22], [s * .62, 1.0 + t.c * .6, z0 * .93], .055], [[s * .30, 1.95, z0 * .25], [s * .22, 1.30 + t.c * .4, z0 * .97], .045]); }); for (const e of [0, 2]) l.push([[0, 1.45, tek[e].z > 0 ? -.3 : .3], [0, 1.02 + (tek[e].c + tek[e + 1].c) / 2, -tek[e].z * .9], .07]); cubukCiz([...s1, ...s2, ...s3, ...l], q0, p);
}
/* ---------- çizim ---------- */
const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), XE = V(1, 0, 0), YE = V(0, 1, 0), ZE = V(0, 0, 1), kp = V(0, 6, 14), kb = V(0, 2, -8); let kyan = 0, kf = 60, kIlk = 1;
function ciz(dt) {
  const menu = durum === 'menu'; EU.set(yun, sap, yat); q0.setFromEuler(EU); const g = kam.g; g.quaternion.copy(q0); g.position.set(0, -MER, 0).applyQuaternion(q0).add(V(x, y + MER, -d));
  tek.forEach((t, i) => { const e = kam.t[i]; e.position.set(t.x, 1 + t.c, -t.z).applyQuaternion(q0).add(g.position); e.quaternion.copy(q0); if (i < 2) e.quaternion.multiply(q1.setFromAxisAngle(YE, dum)); e.quaternion.multiply(q2.setFromAxisAngle(XE, don)); });
  kam.e.forEach((e, i) => { const a = tek[i * 2], b = tek[i * 2 + 1]; e.position.set(0, 1 + (a.c + b.c) / 2, -a.z).applyQuaternion(q0).add(g.position); e.quaternion.copy(q0).multiply(q1.setFromAxisAngle(ZE, Math.atan2(b.c - a.c, 2 * IZ))); });
  suspCiz(g.position); aracCiz(araclar, d); esyaCiz(esya, yildiz, d, zaman);
  if (!menu && !hrt.hidden) haritaCiz(); { const yy = nit ? nit / AYAR.nitroSure : yakit, n = $('#nitro'); if (Math.abs(yy - yakitY) > .015 || (yy === 1 && yakitY !== 1)) { yakitY = yy; n.style.setProperty('--y', yy * 360 + 'deg'); } n.classList.toggle('hazir', nitroOlur()); n.classList.toggle('yaniyor', !!nit); hrt.hidden = durum === 'menu' || durum === 'bitis' || !$('#kart').hidden; }
  const s = sars * sars * .55, oy = window.DENE?.kam;
  if (menu) { const a = .75 + Math.sin(menuA * .22) * .55; K.position.set(Math.sin(a) * 12.4, 3.4 + Math.sin(menuA * .3) * .6, -d - Math.cos(a) * 12.4); K.lookAt(0, 2.1, -d); K.fov = 52; K.updateProjectionMatrix(); kIlk = 1; }
  else if (oy) { K.position.set(x + oy[0], oy[1], -d + oy[2]); K.lookAt(x + (oy[3] || 0), y + (oy[4] || 1.8), -d + (oy[5] || 0)); }
  else {
    kbek += ((rampa && rampa.Q && rampa.soruldu && rampa.sec < 0 ? yum(40, 16, rampa.d - d) : 0) - kbek) * Math.min(1, dt * 7); const bek = kbek, hb = hava && hava.iyi ? yum(.02, .22, hava.t / hava.sure) * (1 - yum(.72, .95, hava.t / hava.sure)) : 0, bt = durum === 'bitis' ? yum(.4, 2, bitZ) : 0; kyan += (hb - kyan) * Math.min(1, dt * 4);
    const yo = x > 1 ? -1 : 1, p = V(x * (.72 - .5 * bek) + kyan * 9 * yo + bt * 7, Math.max(0, y) * .78 + 6.5 - bek * 1.6 - kyan * 1.2 - bt * 2.2, 13.2 + kyan * 4.5 - bek * 1.5), b = V(x * (.8 - .6 * bek), y * .9 + 2.1 + bek * (K.aspect > 1 ? 6.4 : 8.2) + kyan * .6 + bt * 4, -(9 - kyan * 8.5 + bek * 12 - bt * 6));
    const kt = kIlk ? 1 : 1 - Math.exp(-dt * 8); kIlk = 0; kp.lerp(p, kt); kb.lerp(b, kt); const ky = kp.y;
    K.position.set(sinir(kp.x, -10.2, 10.2) + s * .8 * Math.sin(zaman * 39), ky + s * .9 * Math.sin(zaman * 51 + 1), -d + kp.z); K.lookAt(kb.x, kb.y, -d + kb.z); const f = bek > .5 ? (K.aspect > 1 ? 39 : 54) :      // yatayda rampalar küçük kalmasın
      nit ? 76 : hava && hava.iyi ? 66 : v > 26 ? 68 : 60; kf += (f - kf) * Math.min(1, dt * 3.5); if (Math.abs(K.fov - kf) > .03) { K.fov = kf; K.updateProjectionMatrix(); }
  }
  if (motorSes) { const bek = rampa && rampa.soruldu && rampa.sec < 0 && v < 1, gaz = bek ? .5 + .5 * Math.max(0, Math.sin(zaman * 3.2)) : 0; motorSes.gain.value += (((durum === 'surus' || (durum === 'bitis' && v > 1)) && !kapat.acik ? bek ? .035 : hava ? .10 : .075 : 0) - motorSes.gain.value) * Math.min(1, (dt || .016) * 6); motorOsc.frequency.value = 34 + (bek ? gaz * 26 : v * 1.9 + (hava ? 22 : 0)) + Math.sin(zaman * 31) * 2.5; }
  if (!menu) nokta.style.left = sinir((dogru + (bitD && !hava ? 0 : 0)) / AYAR.atlayis, 0, 1) * 100 + '%';
  return goruntu(dt, d, x, cosk);
}

/* ---------- akış ---------- */
const goster = (...a) => { ['#menu', '#ust', '#geri', '#son'].forEach(s => $(s).hidden = !a.includes(s)); if (!a.includes('#ust')) $('#kart').hidden = true; $('#nitro').hidden = a.length !== 1 || a[0] !== '#ust'; hrt.hidden = !a.includes('#ust'); kapat.goster(a.includes('#menu')); }; const nokta = document.createElement('i'); nokta.className = 'ben'; $('#yol').append(nokta);
async function basla() {
  if (durum === 'geri') return; sesAc(260); sus(); kur(); durum = 'geri'; kIlk = 1; $('#sira').textContent = 0; nokta.style.background = RENK[secili]; goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'surus'; fx.turbo();
}
function bitir() { durum = 'bitis'; nit = 0; $('#nitro').hidden = true; bitZ = 0; hx = 0; konfeti(-7, 9, -d - 4, 60); konfeti(7, 9, -d - 4, 60); const yl = Math.round(soru.ilkte); $('#kur').textContent = ezilen; $('#yildiz').hidden = soru.kapali; $('#yildiz').innerHTML = yildizlar(AYAR.atlayis, yl); fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(yl >= 5 || soru.kapali ? 'ovgu3' : 'ovgu5'); } }, 3200); }
$('#basla').onclick = $('#yine').onclick = basla;
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Turuncu', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} kam.renk(RENK[i]); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(260); renkSec(i); });

$('#nitro').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); nitroBas(); });
/* kamyon parmağın hareketini izler. Dokunup bırakmak: soruda o sayının rampasını seçer, havada yana takla attırır. */
const sahne = $('#sahne'); let pr = null; const duruyor = () => rampa && rampa.Q && rampa.soruldu && rampa.sec < 0 && v < 1;
sahne.addEventListener('pointerdown', e => { if ((durum !== 'surus' && durum !== 'geri') || kapat.acik || (pr && !e.isPrimary) || e.target.closest('button,#kart')) return; pr = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, yol: 0, t: performance.now(), dur: duruyor() }; });
addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const r = alan().ref, a = (e.clientX - pr.x) / r; pr.x = e.clientX; pr.yol = Math.max(pr.yol, Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) / r); if (durum !== 'surus' || kapat.acik || hava || (rampa && rampa.sec >= 0)) return; hx = sinir(hx + a * 24, -XS, XS); });
addEventListener('pointerup', e => { if (!pr || e.pointerId !== pr.id) return; const p = pr; pr = null; if (durum !== 'surus' || kapat.acik) return; const r = alan().c, tik = p.yol < .05 && performance.now() - p.t < 700;
  if (hava) { if (p.yol < .05) yanTakla(); } else if (rampa && rampa.Q && rampa.soruldu && rampa.sec < 0) { if (p.dur || (tik && performance.now() - rampa.sorT > 1500)) sec(seritEkran((e.clientX - r.left) / r.width)); }      // duruyorsa her basış seçer; giderken direksiyon dokunuşu cevap sayılmaz
  });
addEventListener('pointercancel', e => { if (pr && e.pointerId === pr.id) pr = null; });
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; if (durum !== 'surus' || kapat.acik) return; if (e.key === ' ') { e.preventDefault(); if (hava) yanTakla(); else if (duruyor()) sec(serit(hx)); else nitroBas(); } if (['1', '2', '3'].includes(e.key) && duruyor()) sec(e.key - 1); }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && durum === 'surus' && rampa?.Q && rampa.soruldu && rampa.sec < 0 && !kapat.acik) okuQ(rampa.Q); });
function boyut() { const r = alan().c; if (!(r.width > 0)) return; grBoyut(r.width, r.height); haritaBoy(); }
let onceki = 0, cz;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t; if (document.hidden) return; if (durum !== 'geri' && !window.DENE?.dur) hizOlc(ms);
  if (kapatOnce && !kapat.acik && durum === 'surus' && !soru.kapali && rampa?.Q && rampa.soruldu && rampa.sec < 0) okuQ(rampa.Q); kapatOnce = kapat.acik;
  if (durum === 'surus' && !kapat.acik && !hava && !(rampa && rampa.sec >= 0)) hx = sinir(hx + ((tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0)) * 16 * dt, -XS, XS);
  cz = ciz(kapat.acik ? 0 : adim(dt));
}
function menuKur() { temizle(); d = 60; x = y = 0; arac('araba', -5.6, 62, 1.2); arac('araba', -4.4, 52.5, .3); araclar.forEach(o => o.ez = o.hedef = 1); arac('otobus', -8.6, 53, Math.PI / 2); arac('araba', 3.4, 50, .2); }
yukle($('#c'), o => $('#dolu').style.width = o * 100 + '%').then(() => {
  kam = kamyonYap(RENK[secili]); menuKur(); boyut(); addEventListener('resize', boyut); addEventListener('orientationchange', () => setTimeout(boyut, 350)); renkSec(secili); $('#yukle').hidden = true; goster('#menu'); sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { T, K, S, kalite, AYAR, soru, kapat, adim, ciz, sec, nitroBas, yerY, kamyon: kam, yanTakla, kur, konfeti, havai, git: a => { hx = sinir(a, -XS, XS); }, koy: (D, o = {}) => { d = D; v = o.v ?? AYAR.hiz; x = hx = o.x ?? 0; }, baslat: () => { kur(); durum = 'surus'; kIlk = 1; goster('#ust'); }, araclar: () => araclar, esya: () => esya, zemY, yildiz: () => yildiz, tumsek: () => tumsek, tek, seritEkran,
    bilgi: () => ({ durum, d, x, y, v, vy, yun, yat, sap, hx, nit, yakit, dogru, ezilen, takla: taklaS, hava: hava && { ...hava }, bitD, cosk, cizim: cz, kalite, ilkte: soru.ilkte, kapali: soru.kapali, rampa: rampa && { d: rampa.d, l: rampa.l, Q: rampa.Q, sec: rampa.sec, soruldu: rampa.soruldu, kapali: rampa.kapali } }) };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
