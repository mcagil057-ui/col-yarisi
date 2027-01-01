/* Canavar Kamyon: oyun kuralları. Görüntü kamyon-goruntu.js içinde. İleri = -z, d = yol boyunca metre. */
import * as T from './three.module.min.js';
import { S, K, SERIT, RB, RY, TB, rampaYuk, tumYuk, yum, yukle, kamyonYap, rampaYap, tumsekYap, bitisYap, aracCiz, esyaCiz, parca, toz, konfeti, havai, goruntu, boyut as grBoyut, hizOlc, kalite } from './kamyon-goruntu.js';
import { $, rast, tam, sinir, karistir, bekle, sesYukle, sus, de, sesAc, motorSes, motorOsc, bip, fx, soru, soruSec, yildizlar, kapat } from './ortak.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  atlayis: 7,                                  // kaç büyük atlayış (doğru cevap) ile gösteri biter
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 23, buyuk: 30, kucuk: 15,               // normal hız; doğru ve yanlış rampadan çıkış hızı
  ara: 165, araYanlis: 95,                     // inişten sonraki rampaya kadar metre
  yercekimi: 14,
};
const RENK = ['#e0401c', '#1f6feb', '#ffb81f', '#1f9d55', '#9a45cc', '#f1ece0'], XS = 8.4, DUR = 12, G0 = AYAR.yercekimi, IZ = 1.45, DIN = 1.75, MER = 1.8;
const V = (a, b, c) => new T.Vector3(a, b, c);
let durum = 'menu', zaman = 0, d = 0, v = 0, x = 0, hx = 0, dogru = 0, ezilen = 0, taklaS = 0, secili = 0, kam, cosk = .2, sars = 0, bitD = 0, bitG = null, bitZ = 0, havaiZ = 0, menuA = 0;
let y = 0, vy = 0, yun = 0, wy = 0, yat = 0, wr = 0, sap = 0, don = 0, hava = null, vurus = 0;      // gövde: yükseklik, öne-arkaya ve yana yatış; hava = uçuş bilgisi
const tek = [0, 1, 2, 3].map(i => ({ x: i % 2 ? IZ : -IZ, z: i < 2 ? DIN : -DIN, c: 0, h: 0 }));
let araclar = [], esya = [], yildiz = [], tumsek = [], rampa = null, eski = null;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}

/* ---------- parkur ---------- */
const arac = (tur, x0, dd, ry = 0) => araclar.push({ tur, x: x0, d: dd, ry: ry + rast(-.06, .06) + (Math.random() < .5 ? Math.PI : 0), r: tam(0, 7), ez: 0, hedef: 0, B: tur === 'araba' ? 2.18 : 4.6, E: tur === 'araba' ? .95 : 1.28, Y: tur === 'araba' ? 1.48 : 2.95 });
const sira3 = dd => SERIT.forEach(s => arac('araba', s + rast(-.15, .15), dd + rast(-.3, .3)));
function bosluk(d1) { for (let i = 0; i < 9; i++) { const q = d1 + 7 + i * 5.4; if (i === 3 || i === 6) { arac('otobus', 0, q); arac('araba', -7, q); arac('araba', 7, q); } else sira3(q); } }
function doldur(a, b) {                        // inişten sonraki serbest bölüm: arabalar, tümsekler, kutular, yıldızlar
  let q = a, i = tam(0, 3); while (q < b) { const k = i++ % 4, s = SERIT[tam(0, 2)];
    if (k === 0) { const u = karistir([...SERIT]); arac('araba', u[0], q); arac('araba', u[1], q); arac('araba', u[0], q + 5.5); yildiz.push({ x: u[2], y: 2.2, d: q + 2 }); q += 24; }
    else if (k === 1) { const h = rast(1.1, 1.5); tumsek.push({ x: s, d: q + TB / 2, w: 3.3, h, g: tumsekYap(s, q + TB / 2, 3.3, h) }); for (let j = 0; j < 3; j++) yildiz.push({ x: s, y: 3.3 + (j === 1 ? .9 : .2), d: q + 7 + j * 4 }); q += 27; }
    else if (k === 2) { for (let r = 0; r < 3; r++) for (let j = 0; j < 3 - r; j++) esya.push({ tur: 'kutu', x: s + (j - (2 - r) / 2) * 1.4, y: .65 + r * 1.3, d: q, a: 0, b: rast(-.1, .1), c: 0, R: .65 }); q += 20; }
    else { for (let j = 0; j < 4; j++) esya.push({ tur: 'varil', x: s + (j % 2 ? 1 : -1) * .75, y: .8, d: q + (j >> 1) * 1.6, a: 0, b: 0, c: 0, R: .6 }); arac('araba', s > 0 ? s - 5 : s + 5, q + 3); q += 22; } }
}
function rampaKoy(d0, tekrar) {
  const g = rampaYap(d0); rampa = { g, d: d0, Q: null, l: null, kapali: [], sec: -1, soruldu: false };
  if (!soru.kapali) { const Q = tekrar ? tekrar.Q : { ...soruSec(), yanlis: 0 }; let l = tekrar && tekrar.l; if (!l) { const s = new Set([Q.c]); for (const f of karistir([-1, 1, 2, -2, 3, -3])) if (s.size < 3 && Q.c + f >= 1 && Q.c + f <= AYAR.enBuyuk) s.add(Q.c + f); l = karistir([...s]); } rampa.Q = Q; rampa.l = l; rampa.kapali = tekrar ? [...tekrar.kapali] : []; }
  g.goster(rampa.l); rampa.kapali.forEach(i => g.sondur(i)); bosluk(d0 + RB);
}
function temizle() { for (const r of [rampa, eski]) r && r.g.sil(); rampa = eski = null; for (const t of tumsek) { S.remove(t.g); t.g.geometry.dispose(); } if (bitG) { S.remove(bitG); bitG = null; } araclar = []; esya = []; yildiz = []; tumsek = []; }
function kur() {
  temizle(); d = v = x = hx = y = vy = yun = wy = yat = wr = sap = don = dogru = ezilen = taklaS = sars = bitD = bitZ = vurus = 0; hava = null; cosk = .3; soru.ilkte = 0; soru.sayi = 1; soru.enBuyuk = AYAR.enBuyuk; soru.durakNo = 1; kam.renk(RENK[secili]); kartKapat(); doldur(34, 118); rampaKoy(178);
}

/* ---------- yer yüksekliği: rampa, tümsek ve (ezildikçe alçalan) araçlar ---------- */
function yerY(a, b) {
  let h = 0; for (const r of [rampa, eski]) if (r && b > r.d && b < r.d + RB) for (const s of SERIT) if (Math.abs(a - s) < 2.5) h = Math.max(h, rampaYuk((b - r.d) / RB));
  for (const t of tumsek) { const u = (b - t.d) / TB + .5; if (u > 0 && u < 1 && Math.abs(a - t.x) < t.w) h = Math.max(h, tumYuk(u, t.h) * yum(t.w, t.w - 1.6, Math.abs(a - t.x))); }
  for (const o of araclar) { const e = Math.abs(b - o.d), f = Math.abs(a - o.x); if (e < o.E + .8 && f < o.B + .3) h = Math.max(h, o.Y * (1 - .64 * o.ez) * yum(o.E + .8, o.E - .25, e)); } return h;
}
function ezMi(dt) {
  for (const o of araclar) { if (o.d < d - 9 || o.d > d + 9) continue;
    for (const t of tek) { const b = d + t.z, a = x + t.x; if (Math.abs(b - o.d) < o.E + .5 && Math.abs(a - o.x) < o.B + .4 && y + .2 < o.Y * (1 - .64 * o.ez) + .5) { if (!o.hedef) { o.hedef = 1; vur(o); } } }
    if (!o.hedef && !hava && Math.abs(d - o.d) < 2 && Math.abs(x - o.x) < o.B + 1.2) { o.hedef = 1; vur(o); }
    if (o.hedef && o.ez < 1) o.ez = Math.min(1, o.ez + dt * (11 + Math.abs(vy))); }
}
function vur(o) {
  ezilen++; $('#sira').textContent = ezilen; const s = $('#sira'); s.classList.remove('pat'); s.offsetWidth; s.classList.add('pat'); cosk = Math.min(1, cosk + .22); sars = Math.max(sars, o.tur === 'otobus' ? .5 : .28);
  const ot = o.tur === 'otobus'; bip(rast(140, 190), 38, ot ? .5 : .3, 'square', .09); bip(rast(1800, 2600), 300, .14, 'sawtooth', .025); bip(rast(700, 900), 90, .2, 'square', .03, .05);
  for (let i = 0; i < (ot ? 34 : 18); i++) parca(o.x + rast(-o.B, o.B), rast(.6, o.Y), -o.d + rast(-1, 1), { k: 1, vx: rast(-6, 6), vy: rast(3, 10), vz: rast(-6, 3) - v * .35, b: rast(.05, .15), bu: 1, s: rast(.6, 1.3), r: i % 3 ? [.55, .75, .85] : [.3, .3, .32], g: 20, su: .4, al: 1, dv: rast(-12, 12) });
  for (let i = 0; i < 9; i++) parca(o.x + rast(-o.B, o.B), .8, -o.d, { k: 2, vx: rast(-7, 7), vy: rast(3, 9), vz: rast(-8, 2) - v * .3, b: rast(.10, .2), bu: .3, s: rast(.25, .6), r: [7, 3.6, .9], g: 18, su: .5, al: 1 }); toz(o.x, .2, -o.d, 7, 1.6, 3, -v * .2);
}

/* ---------- soru kartı: kamyon rampaların önünde bekler, sayı rampasına dokununca atlar ---------- */
let sozNo = 0;
const okuQ = Q => de('n' + Q.a, Q.i === '+' ? 'arti' : 'eksi', 'n' + Q.b, 'kaceder');
const kartKapat = () => { $('#kart').hidden = true; sozNo++; };
async function sor(r) {
  r.soruldu = true; const Q = r.Q, no = ++sozNo; fx.dur(); $('#kart').hidden = false; kapat.goster(true);
  $('#islem').innerHTML = `<span class="a">${Q.a}</span><span>${Q.i === '+' ? '+' : '−'}</span><span class="b">${Q.b}</span><span>=</span><span class="so">?</span>`;
  const n = Q.i === '+' ? Q.c : Q.a; $('#nesne').innerHTML = [...Array(n)].map((_, i) => `<i class="kt ${Q.i === '+' ? i < Q.a ? 'a' : 'b' : i < Q.c ? 'a' : 'a git'}"></i>`).join(''); $('#nesne').style.setProperty('--n', Math.max(7, n));
  if (await okuQ(Q) && no === sozNo && Q.yanlis) { await bekle(300); await say(no); }               // yanlıştan sonra kutuları birlikte say
}
async function say(no) { const k = [...document.querySelectorAll('#nesne .kt:not(.git)')]; k.forEach(e => e.textContent = ''); for (let i = 0; i < k.length; i++) { while (kapat.acik) await bekle(80); if (no !== sozNo) return; k[i].textContent = i + 1; k[i].classList.add('say'); setTimeout(() => k[i].classList.remove('say'), 350); if (!await de('n' + (i + 1))) return; await bekle(110); } }
$('#tekrar').onclick = () => { if (rampa?.Q && rampa.sec < 0) { sozNo++; okuQ(rampa.Q); } };
$('#nesne').onclick = () => { if (rampa?.Q && rampa.sec < 0 && !kapat.acik) say(++sozNo); };
function sec(i) {
  const r = rampa; if (!r || !r.Q || !r.soruldu || r.sec >= 0 || r.kapali.includes(i) || kapat.acik) return; r.sec = i; r.iyi = r.l[i] === r.Q.c; kapat.goster(false); sozNo++; hx = SERIT[i];
  if (r.iyi) { const so = $('#islem .so'); so.textContent = r.Q.c; so.classList.add('tm'); r.g.yak(i); [0, 1, 2].forEach(k => k !== i && r.g.sondur(k)); fx.dogru(); if (!r.Q.yanlis) soru.ilkte++; else soru.ilkte += .35; de(r.Q.yanlis > 1 ? 'ovgu5' : 'ovgu' + tam(2, 4)); cosk = 1; }
  else { r.Q.yanlis++; r.kapali.push(i); r.g.sondur(i); fx.yanlis(); de('olsun'); }
  fx.turbo(); setTimeout(() => { if (rampa !== r || r.sec >= 0) $('#kart').hidden = true; }, 1100); for (let k = 0; k < 10; k++) toz(x + (k % 2 ? IZ : -IZ), .2, -d + DIN, 2, 1.3, 3, 9);
}
const serit = a => [0, 1, 2].reduce((m, i) => Math.abs(SERIT[i] - a) < Math.abs(SERIT[m] - a) ? i : m, 0);
const seritEkran = px => { const q = [0, 1, 2].map(i => V(SERIT[i], 13.4, -(rampa.d + RB + 2.2)).project(K).x * .5 + .5); return [0, 1, 2].reduce((m, i) => Math.abs(q[i] - px) < Math.abs(q[m] - px) ? i : m, 0); };

/* ---------- atlayış ---------- */
function ucur(r) {
  const iyi = r.Q ? r.iyi : true, egim = 1.65 * RY / RB; if (r.Q) v = iyi ? AYAR.buyuk : AYAR.kucuk; else v = AYAR.buyuk; vy = egim * v; y = RY; const sure = (vy + Math.sqrt(vy * vy + 2 * G0 * y)) / G0, yol = v * sure;
  hava = { t: 0, sure, iyi, yun0: yun, tak: iyi ? 1 : 0, yan: 0, yanT: 0, el: 0 }; if (iyi) { cosk = 1; fx.gurle(); taklaS++; dogru++; konfeti(SERIT[0] - 3, 7, -d - 6, 24); konfeti(SERIT[2] + 3, 7, -d - 6, 24); for (let i = 1; i < 6; i++) { const t = sure * (.1 + i * .14); yildiz.push({ x, y: y + vy * t - G0 * t * t / 2 + 1.8, d: d + v * t }); } } else bip(160, 420, .5, 'sawtooth', .05);
  soru.durakNo = dogru + 1; if (eski) eski.g.sil(); eski = r; rampa = null; const in0 = d + yol;
  if (iyi) sira3(in0 + 1);
  if (dogru >= AYAR.atlayis) { bitD = in0 + 95; bitG = bitisYap(bitD); doldur(in0 + 26, bitD - 18); } else { const n = in0 + (iyi ? AYAR.ara : AYAR.araYanlis); doldur(in0 + 26, n - 48); rampaKoy(n, r.Q && !iyi ? r : null); }
}
function yanTakla() { if (!hava || hava.yan || hava.sure - hava.t < 1.05) return; hava.yan = x > 0 ? 1 : -1; hava.yanT = 0; taklaS++; cosk = 1; bip(300, 900, .35, 'triangle', .12); }
function indi() {
  const g = Math.abs(vy); hava = null; yun = .04; yat = 0; wy = -1.2; wr = 0; sars = Math.max(sars, sinir(g * .035, .2, .8)); vurus = 1; bip(95, 26, .7, 'square', .15); bip(60, 24, 1, 'sawtooth', .12); cosk = Math.min(1, cosk + .5);
  for (const t of tek) toz(x + t.x, .2, -d - t.z, 12, 2.4, 6, -v * .4); ezMi(1 / 60);
}

/* ---------- bir adım (sabit 1/120 sn) ---------- */
function fizik(h) {
  const q = rampa, soruVar = q && q.Q && !soru.kapali, dOnce = d;
  let hv = AYAR.hiz; if (durum === 'bitis') hv = 0;
  if (q && !hava) { const kal = q.d - DUR - d; if (soruVar && q.sec < 0) { hv = Math.min(hv, kal > .15 ? Math.sqrt(2 * 13 * Math.max(0, kal)) + .25 : 0); if (kal <= .15) v = 0; if (v > hv) v = hv; } else if (kal < 24) hv = soruVar && !q.iyi ? AYAR.kucuk : AYAR.buyuk + 2; if (kal < 14 && (!soruVar || q.sec >= 0)) hx = SERIT[soruVar ? q.sec : serit(hx)]; }
  const iv = durum === 'bitis' ? 11 : hv > 27 ? 23 : 13; if (!hava) v += sinir(hv - v, -iv * h * 1.4, iv * h); d += v * h;
  const ex = x; if (!hava) x += (hx - x) * (1 - Math.exp(-h * 7)) * sinir(v / 9, 0, 1); const vx = (x - ex) / h; sap += (sinir(Math.atan2(-vx, Math.max(8, v)), -.5, .5) - sap) * Math.min(1, h * 11); don -= (hava ? 20 : v) * h;
  if (hava) {
    hava.t += h; y += vy * h; vy -= G0 * h; const u = sinir(hava.t / hava.sure, 0, 1), k = yum(.10, .86, u);
    yun = hava.iyi ? hava.yun0 * (1 - yum(0, .25, u)) + k * Math.PI * 2 * hava.tak + .0 : hava.yun0 * (1 - 1.3 * u); if (hava.yan) { hava.yanT = Math.min(1, hava.yanT + h / .95); yat = hava.yan * yum(0, 1, hava.yanT) * Math.PI * 2; }
    for (const t of tek) t.c += (-.35 - t.c) * Math.min(1, h * 10); if (y <= 0 || (u > .6 && vy < 0 && y <= Math.max(...tek.map(t => yerY(x + t.x, d + t.z))) * .7)) { y = Math.max(0, y); indi(); } return;
  }
  const rr = q && d + DIN > q.d && d < q.d + RB ? q : null;
  for (const t of tek) { t.h = yerY(x + t.x, d + t.z); }
  if (rr) {                                    // rampada gövde yüzeye yapışır, tepede fırlar
    const on = d + DIN > rr.d + RB ? rampaYuk(1) + (d + DIN - rr.d - RB) * .546 : tek[0].h, ar = tek[2].h, hy = (on + ar) / 2, hp = Math.atan2(on - ar, 2 * DIN), k = 1 - Math.exp(-h * 26); y += (hy - .2 - y) * k; yun += (hp - yun) * k; yat *= 1 - k; vy = wy = wr = 0; for (const t of tek) t.c = .2;
    if (d >= rr.d + RB - .4) ucur(rr); return;
  }
  let F = 0, My = 0, Mr = 0, it = 0; for (const t of tek) { const p = y + Math.sin(yun) * t.z + Math.sin(yat) * t.x, c = t.h - p; if (c > 0) { const hz = vy + wy * t.z + wr * t.x, f = Math.max(0, 14 * c - 1.7 * hz); F += f; My += f * t.z; Mr += f * t.x; if (c > .6) it = Math.max(it, c - .6); } t.c = sinir(c, -.35, .6); }
  if (it) { y += it * .5; if (vy < 0) vy *= -.24; else vy = Math.max(vy, Math.min(4.2, it * 9)); } vy += (F - G0) * h; wy += (My / 2.3 - yun * 5) * h; wr += (Mr / 1.7 - yat * 7 + sinir(vx, -14, 14) * 1.3) * h; wy *= 1 - h * .8; wr *= 1 - h * 1.5; y += vy * h; yun = sinir(yun + wy * h, -.5, .55); yat = sinir(yat + wr * h, -.32, .32); if (y < -.55) { y = -.55; vy = Math.max(0, vy); }
  ezMi(h);
}
function nesneler(h) {
  const on = d + 2.9, ar = d - 2.9; for (const o of esya) { if (!o.hz) { if (o.d < on + .5 && o.d > ar && Math.abs(o.x - x) < 2.2 + o.R * .6 && o.y > y - .7 && o.y < y + 3.4) { o.hz = 1; o.vx = (o.x - x) * 3 + rast(-3, 3); o.vy = rast(5, 11); o.vd = v * rast(1.05, 1.5); o.wa = rast(-9, 9); o.wc = rast(-9, 9); cosk = Math.min(1, cosk + .05); bip(rast(200, 320), 70, .16, 'square', .05); toz(o.x, o.y, -o.d, 4, .7, 3, -v * .5); for (const e of esya) if (!e.hz && e !== o && Math.abs(e.d - o.d) < 2.2 && Math.abs(e.x - o.x) < 2 && e.y >= o.y) { e.hz = 1; e.vx = rast(-4, 4); e.vy = rast(3, 8); e.vd = v * rast(.8, 1.2); e.wa = rast(-7, 7); e.wc = rast(-7, 7); } } continue; }
    if (o.uyu) continue; o.vy -= 20 * h; o.x += o.vx * h; o.y += o.vy * h; o.d += o.vd * h; o.a += o.wa * h; o.c += o.wc * h; if (o.y < o.R) { o.y = o.R; const g = Math.abs(o.vy); o.vy = g > 2 ? g * .42 : 0; const s = Math.exp(-h * (g > 2 ? 40 : 4)); o.vx *= s; o.vd *= s; o.wa *= s; o.wc *= s; if (!o.vy && Math.abs(o.vd) < .2) o.uyu = 1; } if (Math.abs(o.x) > 10.3) { o.x = Math.sign(o.x) * 10.3; o.vx *= -.5; } }
  for (const o of yildiz) if (!o.al && Math.abs(o.d - d) < 2.6 && Math.abs(o.x - x) < 2.6 && Math.abs(o.y - y - 1.9) < 2.8) { o.al = 1; cosk = Math.min(1, cosk + .1); [880, 1175, 1568].forEach((f, i) => bip(f, f, .12, 'triangle', .09, i * .05)); for (let i = 0; i < 14; i++) parca(o.x, o.y, -o.d, { k: 2, vx: rast(-6, 6), vy: rast(-3, 8), vz: rast(-6, 6) - v * .8, b: .28, bu: .3, s: rast(.3, .7), r: [7, 4.4, .9], g: 8, al: 1 }); }
}
let birik = 0, kapatOnce = false;
function adim(dt) {
  if (window.DENE?.dur) return 0; zaman += dt; sars = Math.max(0, sars - dt * 1.6); cosk += (.22 - cosk) * Math.min(1, dt * .45); if (durum === 'menu') { menuA += dt; return dt; } if (durum === 'geri') return dt;
  const yavas = hava && hava.iyi ? 1 - .42 * yum(.18, .34, hava.t / hava.sure) * (1 - yum(.66, .82, hava.t / hava.sure)) : 1; dt *= yavas; birik += dt; while (birik >= 1 / 120) { birik -= 1 / 120; fizik(1 / 120); nesneler(1 / 120); }
  const q = rampa; if (q && q.Q) { if (soru.kapali) { q.Q = null; q.g.goster(null); kartKapat(); kapat.goster(false); } else if (!q.soruldu && q.d - d < 82 && !hava && durum === 'surus') sor(q); }
  if (!hava && v > 4 && Math.random() < dt * v * .9) { const t = tek[2 + tam(0, 1)]; if (t.c > -.1) toz(x + t.x, t.h + .1, -d + DIN + .6, 1, .8, 2.4, 3); }
  if (q && q.sec < 0 && v < 1 && q.soruldu && Math.random() < dt * 9) parca(x + (Math.random() < .5 ? .8 : -.8), 3.6 + y, -d + 1.2, { vy: 2.4, vz: 1.5, b: .25, bu: 3, s: .9, r: [.16, .16, .18], al: .4 });
  if (eski && d > eski.d + 90) { eski.g.sil(); eski = null; } araclar = araclar.filter(o => o.d > d - 45); esya = esya.filter(o => o.d > d - 40); yildiz = yildiz.filter(o => !o.al && o.d > d - 12); tumsek = tumsek.filter(t => { if (t.d > d - 40) return true; S.remove(t.g); t.g.geometry.dispose(); return false; });
  if (durum === 'surus' && bitD && d > bitD) bitir(); if (durum === 'bitis') { bitZ += dt; cosk = 1; havaiZ -= dt; if (havaiZ < 0) { havaiZ = rast(.35, .8); havai(rast(-12, 12), rast(17, 27), -d - rast(38, 62)); bip(rast(90, 130), 30, .6, 'square', .05); } }
  return dt;
}

/* ---------- çizim ---------- */
const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), EU = new T.Euler(0, 0, 0, 'YXZ'), XE = V(1, 0, 0), YE = V(0, 1, 0), ZE = V(0, 0, 1), kp = V(0, 6, 14), kb = V(0, 2, -8); let kyan = 0, kf = 60, kIlk = 1;
function ciz(dt) {
  const menu = durum === 'menu'; EU.set(yun, sap, yat); q0.setFromEuler(EU); const g = kam.g; g.quaternion.copy(q0); g.position.set(0, -MER, 0).applyQuaternion(q0).add(V(x, y + MER, -d));
  tek.forEach((t, i) => { const e = kam.t[i]; e.position.set(t.x, 1 + t.c, -t.z).applyQuaternion(q0).add(g.position); e.quaternion.copy(q0); if (i < 2) e.quaternion.multiply(q1.setFromAxisAngle(YE, sap * 1.1)); e.quaternion.multiply(q2.setFromAxisAngle(XE, don)); });
  kam.e.forEach((e, i) => { const a = tek[i * 2], b = tek[i * 2 + 1]; e.position.set(0, 1 + (a.c + b.c) / 2, -a.z).applyQuaternion(q0).add(g.position); e.quaternion.copy(q0).multiply(q1.setFromAxisAngle(ZE, Math.atan2(b.c - a.c, 2 * IZ))); });
  aracCiz(araclar, d); esyaCiz(esya, yildiz, d, zaman);
  const s = sars * sars * .55, oy = window.DENE?.kam;
  if (menu) { const a = .75 + Math.sin(menuA * .22) * .55; K.position.set(Math.sin(a) * 11.5, 3.4 + Math.sin(menuA * .3) * .6, -d - Math.cos(a) * 11.5); K.lookAt(0, 1.9, -d); K.fov = 52; K.updateProjectionMatrix(); kIlk = 1; }
  else if (oy) { K.position.set(x + oy[0], oy[1], -d + oy[2]); K.lookAt(x + (oy[3] || 0), y + (oy[4] || 1.8), -d + (oy[5] || 0)); }
  else {
    const bek = rampa && rampa.Q && rampa.soruldu && rampa.sec < 0 ? yum(40, 16, rampa.d - d) : 0, hb = hava && hava.iyi ? yum(.02, .22, hava.t / hava.sure) * (1 - yum(.72, .95, hava.t / hava.sure)) : 0, bt = durum === 'bitis' ? yum(.4, 2, bitZ) : 0; kyan += (hb - kyan) * Math.min(1, dt * 4);
    const yo = x > 1 ? -1 : 1, p = V(x * (.72 - .5 * bek) + kyan * 9 * yo + bt * 7, Math.max(0, y) * .78 + 6.1 - bek * 1.6 - kyan * 1.2 - bt * 2.2, 13.2 + kyan * 4.5 - bek * 1.5), b = V(x * (.8 - .6 * bek), y * .9 + 2.1 + bek * 8.2 + kyan * .6 + bt * 4, -(9 - kyan * 8.5 + bek * 12 - bt * 6));
    const kt = kIlk ? 1 : 1 - Math.exp(-dt * 8); kIlk = 0; kp.lerp(p, kt); kb.lerp(b, kt); let ky = kp.y; for (const r of [rampa, eski]) if (r) { const uz = Math.abs(d - kp.z - (r.d + RB + 2.6)); if (ky > 9.2 && uz < 12) ky = Math.min(ky, 9.2 + Math.max(0, uz - 2.2) * 1.3); }
    K.position.set(sinir(kp.x, -10.2, 10.2) + rast(-s, s), ky + rast(-s, s), -d + kp.z); K.lookAt(kb.x, kb.y, -d + kb.z); const f = bek > .5 ? 54 : hava && hava.iyi ? 66 : v > 26 ? 68 : 60; kf += (f - kf) * Math.min(1, dt * 3.5); if (Math.abs(K.fov - kf) > .03) { K.fov = kf; K.updateProjectionMatrix(); }
  }
  if (motorSes) { const bek = rampa && rampa.soruldu && rampa.sec < 0 && v < 1, gaz = bek ? .5 + .5 * Math.max(0, Math.sin(zaman * 3.2)) : 0; motorSes.gain.value += (((durum === 'surus' || (durum === 'bitis' && v > 1)) && !kapat.acik ? bek ? .035 : hava ? .10 : .075 : 0) - motorSes.gain.value) * Math.min(1, (dt || .016) * 6); motorOsc.frequency.value = 34 + (bek ? gaz * 26 : v * 1.9 + (hava ? 22 : 0)) + Math.sin(zaman * 31) * 2.5; }
  if (!menu) nokta.style.left = sinir((dogru + (bitD && !hava ? 0 : 0)) / AYAR.atlayis, 0, 1) * 100 + '%';
  return goruntu(dt, d, x, cosk);
}

/* ---------- akış ---------- */
const goster = (...a) => { ['#menu', '#ust', '#geri', '#son'].forEach(s => $(s).hidden = !a.includes(s)); if (!a.includes('#ust')) $('#kart').hidden = true; kapat.goster(a.includes('#menu')); }; const nokta = document.createElement('i'); nokta.className = 'ben'; $('#yol').append(nokta);
async function basla() {
  if (durum === 'geri') return; sesAc(260); sus(); kur(); durum = 'geri'; kIlk = 1; $('#sira').textContent = 0; nokta.style.background = RENK[secili]; goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'surus'; fx.turbo();
}
function bitir() { durum = 'bitis'; bitZ = 0; hx = 0; konfeti(-7, 9, -d - 4, 60); konfeti(7, 9, -d - 4, 60); const yl = Math.round(soru.ilkte); $('#kur').textContent = ezilen; $('#yildiz').hidden = soru.kapali; $('#yildiz').innerHTML = yildizlar(AYAR.atlayis, yl); fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(yl >= 5 || soru.kapali ? 'ovgu3' : 'ovgu5'); } }, 3200); }
$('#basla').onclick = $('#yine').onclick = basla;
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Turuncu', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} kam.renk(RENK[i]); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(260); renkSec(i); });

/* kamyon parmağın hareketini izler. Dokunup bırakmak: soruda o sayının rampasını seçer, havada yana takla attırır. */
const sahne = $('#sahne'); let pr = null; const duruyor = () => rampa && rampa.Q && rampa.soruldu && rampa.sec < 0 && v < 1;
sahne.addEventListener('pointerdown', e => { if ((durum !== 'surus' && durum !== 'geri') || kapat.acik || (pr && !e.isPrimary) || e.target.closest('button,#kart')) return; pr = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, yol: 0, t: performance.now(), dur: duruyor() }; });
addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const r = sahne.getBoundingClientRect(), a = (e.clientX - pr.x) / r.width; pr.x = e.clientX; pr.yol = Math.max(pr.yol, Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) / r.width); if (durum !== 'surus' || kapat.acik || hava || (rampa && rampa.sec >= 0)) return; hx = sinir(hx + a * 24, -XS, XS); });
addEventListener('pointerup', e => { if (!pr || e.pointerId !== pr.id) return; const p = pr; pr = null; if (durum !== 'surus' || kapat.acik) return; const r = sahne.getBoundingClientRect(), tik = p.yol < .05 && performance.now() - p.t < 700;
  if (hava) { if (p.yol < .05) yanTakla(); } else if (rampa && rampa.Q && rampa.soruldu && rampa.sec < 0) { if (tik) sec(seritEkran((e.clientX - r.left) / r.width)); else if (p.dur && p.yol > .09) sec(seritEkran((e.clientX - r.left) / r.width)); } });
addEventListener('pointercancel', e => { if (pr && e.pointerId === pr.id) pr = null; });
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; if (durum !== 'surus' || kapat.acik) return; if (e.key === ' ') { e.preventDefault(); if (hava) yanTakla(); else if (duruyor()) sec(serit(hx)); } if (['1', '2', '3'].includes(e.key) && duruyor()) sec(e.key - 1); }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && durum === 'surus' && rampa?.Q && rampa.soruldu && rampa.sec < 0 && !kapat.acik) okuQ(rampa.Q); });
function boyut() { const r = sahne.getBoundingClientRect(); grBoyut(r.width, r.height); }
let onceki = 0, cz;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t; if (document.hidden) return; if (durum !== 'geri' && !window.DENE?.dur) hizOlc(ms);
  if (kapatOnce && !kapat.acik && durum === 'surus' && !soru.kapali && rampa?.Q && rampa.soruldu && rampa.sec < 0) okuQ(rampa.Q); kapatOnce = kapat.acik;
  if (durum === 'surus' && !kapat.acik && !hava && !(rampa && rampa.sec >= 0)) hx = sinir(hx + ((tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0)) * 16 * dt, -XS, XS);
  cz = ciz(kapat.acik ? 0 : adim(dt));
}
function menuKur() { temizle(); d = 60; x = y = 0; arac('araba', -5.6, 62, 1.2); arac('araba', -4.4, 52.5, .3); araclar.forEach(o => o.ez = o.hedef = 1); arac('otobus', -8.6, 53, Math.PI / 2); arac('araba', 3.4, 50, .2); }
yukle($('#c'), o => $('#dolu').style.width = o * 100 + '%').then(() => {
  kam = kamyonYap(RENK[secili]); menuKur(); boyut(); addEventListener('resize', boyut); renkSec(secili); $('#yukle').hidden = true; goster('#menu'); sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { T, K, S, kalite, AYAR, soru, kapat, adim, ciz, sec, yanTakla, kur, konfeti, havai, git: a => { hx = sinir(a, -XS, XS); }, koy: (D, o = {}) => { d = D; v = o.v ?? AYAR.hiz; x = hx = o.x ?? 0; }, baslat: () => { kur(); durum = 'surus'; kIlk = 1; goster('#ust'); }, araclar: () => araclar, yildiz: () => yildiz, tumsek: () => tumsek, tek, seritEkran,
    bilgi: () => ({ durum, d, x, y, v, vy, yun, yat, hx, dogru, ezilen, takla: taklaS, hava: hava && { ...hava }, bitD, cosk, cizim: cz, kalite, ilkte: soru.ilkte, kapali: soru.kapali, rampa: rampa && { d: rampa.d, l: rampa.l, Q: rampa.Q, sec: rampa.sec, soruldu: rampa.soruldu, kapali: rampa.kapali } }) };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
