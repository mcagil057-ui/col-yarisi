/* Denizaltı Macerası: oyun kuralları. Görüntü deniz-goruntu.js, canlılar deniz-canli.js, dünya deniz-dunya.js içinde. */
import * as T from './three.module.min.js';
import * as W from './deniz-dunya.js';
import { S, K, R, U, AC, yukle, gemiYap, kabarcik, goruntu, boyut as grBoyut, hizOlc, kalite, akinti, OLC } from './deniz-goruntu.js';
import { canliKur, canliGuncel, incCiz, toplaCiz, deniz, denizKur, denizAdim, durum as canDurum, hazine, ahtYer, IR, JR, ic } from './deniz-canli.js';
import { $, rast, tam, sinir, karistir, bekle, sesYukle, sesEkle, sesVar, sus, de, sesAc, motorSes, motorOsc, bip, fx, soru, soruSec, soruTekrar, yildizlar, kapat, alan } from './ortak.js';
const { cx, taban, yer, yum, DURAK, BOY, XS, AH, yakinKat, derinlik } = W;

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  gorev: 2,                                    // her durakta ahtapot kaç kez inci ister
  enBuyuk: 10,                                 // en çok kaç inci istenir
  fazla: [2, 3],                               // istenenden kaç inci fazla bulunur
  hiz: 17, turbo: 25, nitro: 34,               // hızlar (m/sn); rotanın uzunluğu deniz-dunya.js içindeki BOY
  yanHiz: 14, dikHiz: 11, ivme: 170,            // yana ve yukarı en çok hız, ne kadar çabuk tepki verir
  nitroSure: 2.6, nitroDol: 7,
  gorevHiz: 9.5,                               // inci toplarken hız
};
const RENK = ['#ffb400', '#e0361c', '#1f78eb', '#21a559', '#a04bd2', '#f4efe2'], YA = 2.7, YU = 16.5;
let durum = 'menu', zaman = 0, d = 0, v = 0, x = 0, y = 7, vx = 0, vy = 0, hx = 0, hy = 7, bas = 0, bur = 0, yat = 0, turbo = 0, nit = 0, yakit = 1, yakitY = -1, sars = 0, altinSay = 0, durakNo = 0, secili = 0, gemi, menuD = 60, bitZ = 0, carpSes = 0, kac = null, perv = 0, altin = [], halka = [], go = null, kg = 0, kx = 0, ky = 7, temas = 0, zemin = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}
const V = (a, b, c) => new T.Vector3(a, b, c), q1 = new T.Quaternion(), e1 = new T.Euler(0, 0, 0, 'YXZ'), nn = V(), en = V(), egX = D => (cx(D + 2) - cx(D - 2)) / 4, egY = D => (taban(D + 2) - taban(D - 2)) / 4;
sesEkle([...[...Array(10)].map((_, i) => 'inci' + (i + 1)), 'cevapinci', 'hazine']);

/* ---------- gövde: çizilen yüzeyden noktalar. Kayaya, tabana, inciye değme bunlarla bulunur ---------- */
let yuz = [], don = [];
function yuzKur() { const H = new Map(); for (const [m, o] of [[gemi.govde, V()], [gemi.pervane, gemi.pervane.position]]) { const p = m.geometry.attributes.position, ix = m.geometry.index, al = i => V().fromBufferAttribute(p, ix ? ix.getX(i) : i).add(o).multiplyScalar(OLC); for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) { const [a, b, c] = [al(i), al(i + 1), al(i + 2)], k = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .35)); for (let u = 0; u <= k; u++) for (let w = 0; w <= k - u; w++) { const q = a.clone().multiplyScalar(1 - (u + w) / k).addScaledVector(b, u / k).addScaledVector(c, w / k); if (q.y > 2.18) continue; const h = [q.x, q.y, q.z].map(e => Math.round(e / .46)).join(), s = H.get(h); if (!s || q.lengthSq() > s.lengthSq()) H.set(h, q); } } }      // ince periskop ve anten esnektir, çarpışmaya girmez
  yuz = [...H.values()]; don = yuz.map(() => V()); }
let kacN = 0, kacT = -9; const YC = 5.2;      // gövdenin merkezden en uzak noktası
const salin = () => [Math.sin(zaman * 1.5) * .07, bur + Math.sin(zaman * 1.1) * .012, yat + Math.sin(zaman * 1.3) * .018];      // suda hafif salınım: çizim de çarpışma da aynı duruşu kullanır
function dondur() { const [, a, b] = salin(); e1.set(a, bas, b); q1.setFromEuler(e1); for (let i = 0; i < yuz.length; i++) don[i].copy(yuz[i]).applyQuaternion(q1); }
const merkez = o => o.set(cx(d) + x, taban(d) + y + Math.sin(zaman * 1.5) * .07, -d), mk = V();
/* önü kapanınca en yakın boş yolu bulur: çocuk takılıp kalmaz */
function bosYol() { kacN = zaman - kacT < 2 ? Math.min(kacN + 1, 6) : 0; kacT = zaman; const enAz = 1.6 + Math.min(kacN, 3) * 1.1; let eb = 1e9, o = null; for (let a = -9; a <= 9; a += 1.5) for (let b = 3; b <= 15.5; b += 1.25) { let c = Math.hypot(a - x, (b - y) * 1.1); if (c >= eb || c < enAz) continue; for (const e of [1, 4, 7, 10, 13]) if (!W.serbest(cx(d + e) + a, taban(d + e) + b, -d - e, 2.45)) { c += e < 9 ? 50 : 8; break; } if (c < eb) for (const f of [.5, .75]) if (!W.serbest(cx(d) + x + (a - x) * f, taban(d) + y + (b - y) * f, -d, 2)) { c += 6; break; }
    if (c < eb) { eb = c; o = { t: 3, d: d + 11, x: a, y: b }; } } return o; }
/* gövdeyi katı cisimlerin dışına iter; kaç metre itti ve hangi yöne */
function ayir() {
  let top = 0; for (let tur = 0; tur < 4; tur++) { merkez(mk); let eb = .004, kk = null; for (const k of yakinKat(mk.z, 9)) { if (derinlik(k, mk.x, mk.y, mk.z) < -YC) continue; for (const q of don) { const g = derinlik(k, mk.x + q.x, mk.y + q.y, mk.z + q.z, nn); if (g > eb) { eb = g; kk = k; en.copy(nn); } } }
    for (let i = 0; i < don.length; i += 2) { const q = don[i]; if (q.y > .3) continue; const X = mk.x + q.x, Z = mk.z + q.z, g = yer(X, Z) + .12 - mk.y - q.y; if (g > eb) { const a = yer(X - .5, Z) - yer(X + .5, Z), b = yer(X, Z - .5) - yer(X, Z + .5); en.set(a, 1, b).normalize(); if (g * en.y > eb) { eb = g * en.y; kk = { t: 'yer' }; } } }
    if (!kk) break; if (kk.t !== 'yer') temas = 1; else zemin = 1; x += en.x * eb + en.z * eb * egX(d); y += en.y * eb; d -= en.z * eb; top += eb;
    const wx = vx + egX(d) * v, wy = vy + egY(d) * v, vn = wx * en.x + wy * en.y - v * en.z; if (vn < 0) { vx -= vn * en.x; vy -= vn * en.y; v = Math.max(0, v + vn * en.z); if (kk.t !== 'yer') { if (-vn > 3 && carpSes <= 0) { carpSes = .5; fx.carp(); sars = Math.min(.5, -vn * .035); merkez(mk); for (let i = 0; i < 16; i++) kabarcik(mk.x - en.x * 1.3 + rast(-.6, .6), mk.y - en.y * 1.1 + rast(-.6, .6), mk.z - en.z * 2.6 + rast(-.6, .6), { vx: rast(-3, 3), vy: rast(0, 3), vz: rast(-3, 3) }); }
        if (durum === 'surus' && en.z > .35 && !kac) kac = bosYol(); } } }
  return top;
}

/* ---------- görev: ahtapot inci ister, çocuk incilere dokunur, sandığa götürür ---------- */
const HUC = []; for (const [i, r] of [4.3, 6.9, 9.5, 12.1].entries()) for (const u of [-9.3, -6.5, -3.7, -.9, 1.9, 4.7, 7.5]) if (!(u > 1 && i < 1) && !(u > 4 && i < 2)) HUC.push([u, r]);
let sozNo = 0; const PAY = { faz: '' };
const durakD = () => DURAK[durakNo];
function gorevBasla(kacinci = 0) {
  const Q = { ...soruSec(), yanlis: 0 }, n = Math.min(HUC.length, Q.c + tam(...AYAR.fazla)), l = karistir([...HUC]).sort((a, b) => (Math.hypot(a[0] - x, a[1] - y) < 3.6) - (Math.hypot(b[0] - x, b[1] - y) < 3.6)).slice(0, n);
  go = { kacinci, Q, faz: 'topla', top: 0, sira: [], z: 0, son: 0, bos: 0, inci: l.map(([u, h], i) => { const a = u + rast(-.35, .35), b = h + rast(-.3, .3); return { x: a, y: b, z: 0, x0: a, y0: b, vx: 0, vy: 0, vz: 0, r: 0, s: 1, hal: 'yuz', gec: i * .05, f: rast(0, 6) }; }) };
  kartAc(); gorevOku(); }
const gorevOku = () => { if (!go) return; const Q = go.Q; go.bos = 0; Q.i === 'say' ? de((sesVar('inci' + Q.c) ? 'inci' : 'n') + Q.c) : de('n' + Q.a, Q.i === '+' ? 'arti' : 'eksi', 'n' + Q.b, 'kaceder', ...(sesVar('cevapinci') ? ['cevapinci'] : [])); };
const INCI = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#ffe9ee" stroke="#8a5a6a" stroke-width="6"/><path d="M26 58a27 27 0 0027 22" fill="none" stroke="#f3b7cb" stroke-width="8" stroke-linecap="round"/><ellipse cx="38" cy="34" rx="12" ry="8" fill="#fff" transform="rotate(-35 38 34)"/></svg>';
function kartAc() { const Q = go.Q; $('#kart').hidden = false; $('#kart').classList.toggle('say', Q.i === 'say'); $('#islem').innerHTML = Q.i === 'say' ? `<p class="soz">Bana <b>${Q.c}</b> tane inci getir</p>` : `<span class="a">${Q.a}</span><span>${Q.i === '+' ? '+' : '−'}</span><span class="b">${Q.b}</span><span>=</span><span class="so">?</span>`; tepsi(); kapat.goster(true); fx.dur(); }
const kartKapat = () => { $('#kart').hidden = true; $('#ok').hidden = true; };
function tepsi() { const Q = go.Q, n = go.top, m = Math.max(n, Q.yanlis || Q.i === 'say' ? Q.c : 0); $('#nesne').style.setProperty('--n', Math.max(5, m)); $('#nesne').innerHTML = `<b id="kacInci">${n}</b><div id="tepsi">` + [...Array(m)].map((_, i) => i < n ? `<button class="kt nes" aria-label="İnciyi geri bırak">${INCI}</button>` : '<span class="kt nes bosI"></span>').join('') + '</div>'; document.querySelectorAll('#tepsi button').forEach(b => b.onclick = geriBirak); }
function geriBirak() { if (!go || go.faz !== 'topla' || kapat.acik || !go.top) return; const q = go.inci.filter(q => q.hal === 'al').pop(); if (!q) return; go.top--; tepsi(); sal(q); bip(620, 380, .14, 'triangle', .1); go.bos = 0; if (go.top) de('n' + go.top); else sus(); }
/* inci denizaltından çıkıp yerine yüzer */
function sal(q) { const s = Math.sign(Math.sin(-bas)) || 1; q.hal = 'yuz'; q.x = x - s * .2; q.y = y + 2.6; q.z = 0; q.vx = 0; q.vy = 4; q.vz = 0; q.r = .3; q.s = .6; q.gec = 0; q.sec = 0; }
function dokun(X, Y) {                         // X, Y: durağın düzleminde dokunulan yer
  if (!go || go.faz !== 'topla' || kapat.acik) return; go.bos = 0; let e = null, eb = 2.1; for (const q of go.inci) if (q.hal === 'yuz') { const l = Math.hypot(q.x - X, q.y - Y); if (l < eb) { eb = l; e = q; } }
  const sl = Math.hypot(Math.max(0, Math.abs(X - (AH.u + AH.sandik) / 2) - 2.6), Math.max(0, Y - 4.6)); if (e && !(sl <= 0 && eb > 1.2)) { if (!e.sec) { e.sec = 1; go.sira = go.sira.filter(s => s !== 'sandik' && !s.bos); go.sira.push(e); bip(700, 980, .1, 'triangle', .1); } return 'inci'; }
  if (sl < .8) { if (go.top || go.sira.some(s => s.sec)) { go.sira = go.sira.filter(s => s !== 'sandik' && !s.bos); go.sira.push('sandik'); bip(500, 760, .14, 'triangle', .11); return 'sandik'; } canDurum.ziplat = .5; gorevOku(); return 'sandik'; }
  if (!go.sira.some(s => s !== 'sandik' && !s.bos)) go.sira = [{ bos: 1, x: sinir(X, -9.5, AH.sandik - 4), y: sinir(Y, 3.3, 13) }]; return 'bos';
}
function gorevAdim(dt) {                       // kare başına: inciler, aşamalar
  go.z += dt; go.bos += dt; const Q = go.Q; for (const q of go.inci) { if (q.hal === 'yuz') { if ((q.gec -= dt) > 0) continue; q.r += (1 - q.r) * Math.min(1, dt * 5); q.s += (1 - q.s) * Math.min(1, dt * 5); } else if (q.hal === 'gel') { q.t += dt / .28; const k = Math.min(1, q.t); q.r = 1 - k; q.s = 1 - .75 * k; q.x = q.ax + (x - q.ax) * k; q.y = q.ay + (y + .6 - q.ay) * k; q.z = q.az * (1 - k); if (k >= 1) { q.hal = 'al'; q.s = 0; q.r = 0; } } }
  if (go.faz === 'ver') { go.t += dt; canDurum.kapak += (1 - canDurum.kapak) * Math.min(1, dt * 7); const l = go.ver, i = Math.floor((go.t - .45) / .78); if (i > go.son2 && i < l.length) { go.son2 = i; const q = l[i]; q.hal = 'uc'; q.t = 0; de('n' + (i + 1)); bip(600 + i * 40, 900 + i * 40, .1, 'triangle', .08); }
    for (const q of l) if (q.hal === 'uc') { q.t += dt / .62; const k = Math.min(1, q.t), a = x + 2.5, b = y - .1; q.s = .35 + .65 * Math.sin(Math.min(1, k * 1.4) * 1.57); q.r = 0; q.x = a + (AH.sandik - a) * k; q.y = b + (1.5 - b) * k + 2.6 * 4 * k * (1 - k) * .5; q.z = -.2 * k; if (k >= 1) { q.hal = 'kutu'; q.s = 0; for (let j = 0; j < 5; j++) kabarcik(cx(d) + AH.sandik + rast(-.5, .5), taban(d) + 1.7, -d, { vx: rast(-1, 1), vy: rast(1, 3) }); } }
    if (go.t > .45 + l.length * .78 + .75) { if (l.length === Q.c) { go.faz = 'kutla'; go.t = 0; fx.dogru(); de('hepsi' + Q.c); const so = $('#islem .so'); if (so) { so.textContent = Q.c; so.classList.add('tm'); } if (!Q.yanlis) soru.ilkte += 1 / soru.sayi; else { soru.ilkte += .35 / soru.sayi; soruTekrar(Q); } altinSay += 0; for (let j = 0; j < 30; j++) kabarcik(cx(d) + AH.sandik + rast(-1, 1), taban(d) + 1.6, -d + rast(-.5, .5), { k: 1, r: [[3, 2, .5], [2.6, 1, 1.8], [.8, 2, 2.6]][j % 3], vx: rast(-5, 5), vy: rast(3, 11), vz: rast(-2, 4), b: rast(.15, .35), s: rast(.8, 1.7), kal: -4 }); }
      else { Q.yanlis++; go.faz = 'yanlis'; go.t = 0; fx.yanlis(); de('olsun'); } } }
  else if (go.faz === 'kutla') { go.t += dt; canDurum.ziplat = Math.max(0, 1 - Math.max(0, go.t - 1.3) * 2); canDurum.kapak += ((go.t > 1.2 ? 0 : 1) - canDurum.kapak) * Math.min(1, dt * 6); if (go.t > 2.5) { if (go.kacinci + 1 < AYAR.gorev) gorevBasla(go.kacinci + 1); else gorevBit(); } }
  else if (go.faz === 'yanlis') { go.t += dt; if (go.t > .9 && !go.iade) { go.iade = 1; const l = go.ver, cok = l.length > Q.c;      // az getirdiyse inciler denizaltında kalır, çok getirdiyse hepsi yerine döner
        for (const q of l) { if (cok) { sal(q); q.x = AH.sandik; q.y = 3.2; q.vy = rast(4, 7); q.vx = rast(-5, -1); } else q.hal = 'al'; } if (cok) go.top = 0; tepsi(); if (cok) bip(300, 700, .35, 'triangle', .1); }
    canDurum.kapak += ((go.t > 1.1 ? 0 : 1) - canDurum.kapak) * Math.min(1, dt * 6); if (go.t > 2) { go.faz = 'topla'; go.iade = 0; go.sira = []; gorevOku(); } }
  else { canDurum.kapak += ((go.sira[0] === 'sandik' ? 1 : 0) - canDurum.kapak) * Math.min(1, dt * 4); if (go.bos > 15 && !go.sira.length) gorevOku(); }
  if (go && go.faz !== 'kutla') canDurum.ziplat = Math.max(0, canDurum.ziplat - dt);
}
function gorevBit() { go = null; canDurum.ziplat = canDurum.kapak = 0; kartKapat(); kapat.goster(false); sus(); durakNo++; soru.durakNo = durakNo + 1; durum = 'surus'; hx = Math.min(x, -1.5); hy = Math.max(y, 6); turbo = 2; fx.turbo(); }
/* inci ile gövde: seçilen inci değince alınır, ötekiler kenara itilir */
function inciFizik(h) {
  const X0 = x, Y0 = y; for (const q of go.inci) { if (q.hal !== 'yuz' || q.gec > 0) continue; const R = IR * Math.max(.3, q.r); q.vx += ((q.x0 - q.x) * 3.2 - q.vx * 2.6) * h; q.vy += ((q.y0 + Math.sin(zaman * 1.1 + q.f) * .16 - q.y) * 3.2 - q.vy * 2.6) * h; q.vz += (-q.z * 3.2 - q.vz * 2.6) * h; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h;
    let eb = 1e9, e = null; if (Math.hypot(q.x - X0, q.y - Y0) < YC + 1) for (const p of don) { const l = Math.hypot(q.x - X0 - p.x, q.y - Y0 - p.y, q.z - p.z); if (l < eb) { eb = l; e = p; } }
    const a = e ? q.x - X0 - e.x : 0, b = e ? q.y - Y0 - e.y : 0, c = e ? q.z - e.z : 0, icte = e && a * e.x + b * e.y * 1.5 + c * e.z < 0 && eb < 1.2; if (!e || (eb > R && !icte)) continue; if (q.sec && go.sira[0] === q && go.faz === 'topla') { q.hal = 'gel'; q.t = 0; q.ax = q.x; q.ay = q.y; q.az = q.z; go.sira.shift(); go.top++; tepsi(); de('n' + Math.min(10, go.top)); bip(660, 1100, .16, 'triangle', .11); go.bos = 0; continue; }
    let na = a, nb = b, nc = c; if (icte) { const s = -Math.sin(bas), cz = -Math.cos(bas), u = sinir((q.x - X0) * s + q.z * cz, -2.2, 2.2); na = q.x - X0 - s * u; nb = q.y - Y0; nc = q.z - cz * u; } if ((q.y > 12.3 && nb > 0) || (nb < 0 && q.y < yer(cx(d) + q.x, -d + q.z) - taban(d) + R + .12)) { nb = 0; nc = Math.sign(nc || 1) * Math.max(Math.abs(nc), .6); } const l = Math.hypot(na, nb, nc) || 1, it = Math.min(13 * h, icte ? R + eb : R - eb); na /= l; nb /= l; nc /= l; q.x += na * it; q.y += nb * it; q.z += nc * it; const vn = (q.vx - vx) * na + (q.vy - vy) * nb + q.vz * nc; if (vn < 0) { q.vx -= vn * na; q.vy -= vn * nb; q.vz -= vn * nc; } }
  const L = go.inci.filter(q => q.hal === 'yuz' && q.gec <= 0); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j], a = q.x - p.x, b = q.y - p.y, c = q.z - p.z, l = Math.hypot(a, b, c) || 1e-3, g = IR * (p.r + q.r) - l; if (g > 0) { const k = g / l / 2; p.x -= a * k; p.y -= b * k; p.z -= c * k; q.x += a * k; q.y += b * k; q.z += c * k; } }
  for (const q of L) { q.y = Math.max(q.y, yer(cx(d) + q.x, -d + q.z) - taban(d) + IR + .05); for (const k of yakinKat(-d, 3)) if (k.aht) { const g = derinlik(k, cx(d) + q.x, taban(d) + q.y, -d + q.z, nn) + IR * q.r; if (g > 0) { q.x += nn.x * g; q.y += nn.y * g; q.z += nn.z * g; } } q.x = sinir(q.x, -10.2, 8.8); q.y = Math.min(q.y, 13); q.z = sinir(q.z, -2.6, 2.6); }
}

/* ---------- oyun kurulumu ---------- */
function kur() {
  d = v = x = vx = vy = hx = bas = bur = yat = turbo = nit = sars = altinSay = durakNo = carpSes = kg = kx = temas = 0; y = hy = ky = 7; yakit = 1; kac = null; go = null; canDurum.kapak = canDurum.ziplat = 0; hazine.ac = 0; soru.ilkte = 0; soru.sayi = AYAR.gorev; soru.enBuyuk = AYAR.enBuyuk; soru.durakNo = 1; const t = W.toplananlar(rast); altin = t.altin; halka = t.halka; denizKur(rast); gemi.renk(RENK[secili]); kartKapat(); incCiz([]);
}

/* ---------- bir adım sürüş ---------- */
function surus(h) {
  const gor = durum === 'gorev', bit = durum === 'bitis', ds = soru.kapali ? 1e9 : durakD() ?? 1e9, kal = (bit ? BOY - 13 : ds) - d; let hv = gor ? 0 : nit ? AYAR.nitro : turbo ? AYAR.turbo : AYAR.hiz; if (!gor && (bit || kal < 75)) hv = Math.min(hv, kal <= 0 ? 0 : Math.max(.5, Math.sqrt(2 * 8.5 * Math.max(0, kal - .02))));
  v += sinir(hv - v, -(hv < v && (gor || kal < 75 || bit) ? 26 : 12) * h, (nit ? 34 : turbo ? 20 : 11) * h); const yakinD = !gor && !bit ? yum(34, 6, kal) : 0; let ax = hx, ay = hy; if (yakinD) { ax = hx + (-4.2 - hx) * yakinD; ay = hy + (7.6 - hy) * yakinD; hx = ax * yakinD + hx * (1 - yakinD); hy = ay * yakinD + hy * (1 - yakinD); } if (bit) { ax = -6.2; ay = 6.2; }
  let wx, wy, yon = null; if (gor) { const s = go.faz === 'topla' ? go.sira[0] : 'dur'; let tx = x, ty = y; if (s === 'sandik' || (s === 'dur' && go.faz === 'ver')) { tx = .35; ty = 3.55; yon = 1; } else if (s && s !== 'dur') { const dx = s.x - x, dy = s.y - y; if (s.bos) { tx = s.x; ty = s.y; if (Math.abs(dx) < .25 && Math.abs(dy) < .25) go.sira.shift(); } else { const dik = Math.abs(dx) < 1.1; tx = dik ? x : s.x; ty = s.y; if (dik) ty = s.y + Math.sign(dy) * .4; } }
    tx = sinir(tx, -9.8, AH.u); ty = sinir(ty, 3.2, 13.6); const a = tx - x, b = ty - y, l = Math.hypot(a, b), hz = Math.min(AYAR.gorevHiz, l * 3.4); wx = l > .01 ? a / l * hz : 0; wy = l > .01 ? b / l * hz : 0; if (Math.abs(wx) > 1.2 && Math.abs(a) > .9) yon = Math.sign(wx); if (yon && Math.abs(wx) > 2.2) wx *= Math.max(.12, Math.sin(-bas) * yon);      // önce burnunu çevirir, sonra gider
    if (s === 'sandik' && Math.abs(a) < .22 && Math.abs(b) < .22 && Math.sin(-bas) > .96) { go.sira = []; if (go.top) { go.faz = 'ver'; go.t = 0; go.son2 = -1; go.ver = go.inci.filter(q => q.hal === 'al'); } } }
  else { wx = sinir((ax - x) * 5.2, -AYAR.yanHiz, AYAR.yanHiz); wy = sinir((ay - y) * 5.2, -AYAR.dikHiz, AYAR.dikHiz); const oran = Math.max(v, 6) * .82; wx = sinir(wx, -oran, oran); if (kac) { kac.t -= h; hx = kac.x; hy = kac.y; const a = hx - x, b = hy - y, l = Math.hypot(a, b) || 1, q = Math.min(10, l * 6); wx = a / l * q; wy = b / l * q; if (v < 3) { kac.dur = (kac.dur || 0) + h; } if (kac.t <= 0 || d > kac.d) kac = null; else if (kac.dur > .45) kac = bosYol();      // kayanın yanından tam geçene kadar boş yolda kalır
  } }
  const iv = (gor ? 24 : AYAR.ivme) * h, f = Math.hypot(wx - vx, wy - vy), k = f > iv ? iv / f : 1; vx += (wx - vx) * k; vy += (wy - vy) * k; x += vx * h; y += vy * h; d += v * h; if (!gor && !bit && kal > 0 && d > ds) d = ds;
  /* burun gerçekten gidilen yöne bakar */
  const gx = vx + egX(d) * v, gy = vy + egY(d) * v; let hb = bas; if (gor) { if (yon) hb = -yon * Math.PI / 2; } else hb = -Math.atan2(gx, Math.max(v, 3)); { const fk = hb - bas, hi = gor ? 4.6 : 6.5; bas += sinir(fk * (1 - Math.exp(-h * (gor ? 9 : 16))), -hi * h, hi * h); } const ileri = Math.hypot(v, gor ? vx : gx); bur += (sinir(Math.atan2(gy, Math.max(ileri, 5)), -.55, .55) - bur) * (1 - Math.exp(-h * 9)); yat += (sinir(-vx * (gor ? .0 : .022), -.32, .32) - yat) * (1 - Math.exp(-h * 6));
  x = sinir(x, gor ? -10 : -XS - .6, gor ? AH.u : XS + .6); y = sinir(y, 1.5, YU + .5); dondur(); ayir();
  /* denizanası: yumuşak top; ikisi de itilir */
  merkez(mk); for (const j of deniz) { if (Math.abs(j.d - d) > YC + JR) continue; const X = cx(j.d) + j.x, Y = taban(j.d) + j.y, Z = -j.d; let eb = 0, e = null; for (const q of don) { const a = X - mk.x - q.x, b = Y - mk.y - q.y, c = Z - mk.z - q.z, l = Math.hypot(a, b, c); if (JR - l > eb) { eb = JR - l; e = nn.set(a / l, b / l, c / l).clone(); } } if (!e) continue; j.x += e.x * eb; j.y += e.y * eb; j.d -= e.z * eb; const vn = (vx - j.vx) * e.x + (vy - j.vy) * e.y - (v - j.vd) * e.z; if (vn > 0) { j.vx += e.x * vn * 1.15; j.vy += e.y * vn * 1.15; j.vd -= e.z * vn * 1.15; vx -= e.x * vn * .12; vy -= e.y * vn * .12; if (!j.carp) { bip(240, 520, .22, 'sine', .14); for (let i = 0; i < 8; i++) kabarcik(X, Y, Z, { vx: rast(-3, 3), vy: rast(-1, 3), vz: rast(-3, 3) }); } j.carp = .6; } }
}

function adim(dt) {
  temas = zemin = 0;
  if (window.DENE?.dur) return 0; zaman += dt; sars = Math.max(0, sars - dt); carpSes -= dt;
  if (durum === 'menu') { menuD = 60 + (menuD - 60 + dt * 5) % 300; perv += dt * 9; return dt; }
  if (durum === 'geri') return dt;
  turbo = Math.max(0, turbo - dt); nit = Math.max(0, nit - dt); if (!nit) yakit = Math.min(1, yakit + dt / AYAR.nitroDol); if (durum === 'gorev' && soru.kapali) gorevBit(); const d0 = d, n = Math.max(1, Math.ceil(dt * 90 - 1e-6)), h = dt / n; for (let i = 0; i < n; i++) { surus(h); if (durum === 'gorev') inciFizik(h); denizAdim(h, zaman); } if (durum === 'gorev') gorevAdim(dt);
  perv += dt * (3 + Math.max(v, Math.hypot(vx, vy)) * .95); merkez(mk); akinti(mk);
  if (durum === 'surus') {
    if (!soru.kapali && durakD() !== undefined && durakD() - d < .06 && v < 1.2) { d = durakD(); v = 0; durum = 'gorev'; kac = null; turbo = nit = 0; hx = x; hy = y; gorevBasla(); } else if (soru.kapali) { while (durakD() !== undefined && durakD() < d - 1) durakNo++; }
    for (const a of altin) { if (a.al || Math.abs(a.d - d) > 7) continue; const X = cx(a.d) + a.x - mk.x, Y = taban(a.d) + a.y - mk.y, Z = -a.d - mk.z; if (Math.hypot(X, Y, Z) < YC + 1.3 && don.some(q => Math.hypot(X - q.x, Y - q.y, Z - q.z) < 1.25)) { a.al = 1; altinSay++; bip(1050, 1560, .12, 'triangle', .09); const s = $('#sira'); s.textContent = altinSay; s.classList.remove('pat'); s.offsetWidth; s.classList.add('pat'); for (let i = 0; i < 7; i++) kabarcik(X + mk.x, Y + mk.y, Z + mk.z, { k: 1, r: [2.6, 1.7, .4], vx: rast(-4, 4), vy: rast(-2, 5), vz: rast(-3, 3) - v * .8, b: rast(.12, .3), s: rast(.4, .8), kal: 0 }); } }
    for (const q of halka) if (!q.al && d0 <= q.d && d >= q.d) { const l = Math.hypot(q.x - x, q.y - y); if (l < 4.3) { q.al = 1; turbo = Math.max(turbo, 1.8); yakit = Math.min(1, yakit + .5); [620, 830, 1240].forEach((f, i) => bip(f, f, .14, 'triangle', .1, i * .06)); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; kabarcik(mk.x + (q.x - x) + Math.cos(a) * 4.3, mk.y + (q.y - y) + Math.sin(a) * 4.3, -q.d, { vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, vz: -v * .7 }); } } else if (l > 4.3 && l < 6.6) q.kay = 1; }
    if (d >= BOY - 62) bitir(); }
  if (durum === 'bitis') { bitZ += dt; if (d > BOY - 24) hazine.ac = Math.min(1, hazine.ac + dt * .9); }
  if (v > 2 || Math.hypot(vx, vy) > 2) { const k = nit ? 46 : turbo ? 26 : 9; if (Math.random() < dt * k) { const p = V(rast(-.5, .5), rast(-.5, .5), 3.6).applyQuaternion(q1).add(mk); kabarcik(p.x, p.y, p.z, { vx: rast(-1, 1), vy: rast(-.5, .8), vz: rast(1, 3) - v * .15, b: rast(.06, nit ? .30 : .18) }); } if (nit && Math.random() < dt * 70) { const a = rast(0, 6.28), r = rast(4, 9); kabarcik(mk.x + Math.cos(a) * r, mk.y + Math.sin(a) * r * .7, mk.z - rast(8, 30), { vz: rast(4, 12), kal: 1, b: rast(.07, .2), s: 1.2 }); } }
  return dt;
}

/* ---------- yerine koyma ve kamera ---------- */
const kacV = V(), sertV = V(), hK = V(), hB = V(), bK = V();
function yerles(dt) {
  const menu = durum === 'menu', g = gemi.g; if (menu) { const D = menuD, Y = 12.5 + Math.sin(zaman * .5) * .5; g.position.set(cx(D), taban(D) + Y, -D); g.rotation.set(Math.sin(zaman * .5 + 1.5) * .05, -Math.atan(egX(D)), Math.sin(zaman * .7) * .05); } else { const [, a, b] = salin(); merkez(g.position); g.rotation.set(a, bas, b); }
  gemi.pervane.rotation.z = perv; g.updateMatrixWorld(); const gp = g.position, D = menu ? menuD : d; U.uFD.value.set(0, -.10, -1).applyQuaternion(g.quaternion); U.uFY.value.set(0, .5, -1.6).applyQuaternion(g.quaternion).add(gp); U.uFar.value = 1.0 + 2.6 * yum(1040, 1180, D) * yum(1500, 1400, D); gemi.isik.value = .9 + .5 * yum(1040, 1180, D);
  const gor = durum === 'gorev', oy = window.DENE?.kam; kg += ((gor ? 1 : 0) - kg) * (1 - Math.exp(-dt * 2.6)); if (gor && kg > .999) kg = 1; if (!gor && kg < .001) kg = 0; const s = sars * 1.1;
  if (menu) { const a = -.62 + Math.sin(zaman * .17) * .42, uz = K.aspect > 1 ? 13.5 : 19; K.position.set(gp.x + Math.sin(a) * uz, gp.y + 1.6 + Math.sin(zaman * .23) * 1.2, gp.z - Math.cos(a) * uz * .9 - 1); K.lookAt(gp.x, gp.y + (K.aspect > 1 ? .7 : -.4), gp.z); if (K.aspect > 1) { K.translateX(-7); K.translateY(-.6); } }
  else if (oy) { K.position.set(gp.x + oy[0], gp.y + oy[1], gp.z + oy[2]); K.lookAt(gp.x + (oy[3] || 0), gp.y + (oy[4] || 0), gp.z + (oy[5] || 0)); }
  else { const e = nit ? 17.4 : turbo ? 16.3 : 15, kt = 1 - Math.exp(-dt * 9); kgr += (e - kgr) * (1 - Math.exp(-dt * 3)); kx += (x * .9 - kx) * kt; ky += (y * .9 - ky) * kt; kx = sinir(kx, x * .9 - 2.4, x * .9 + 2.4); ky = sinir(ky, y * .9 - 2.2, y * .9 + 2.2); const ar = d - kgr; hK.set(cx(ar) * .8 + cx(d) * .2 + kx, taban(d) * .7 + taban(ar) * .3 + ky + 4.1, -ar); hB.set(cx(d + 30) * .55 + cx(d) * .45 + kx * .9, taban(d + 30) * .4 + taban(d) * .6 + ky + .9, -d - 30);
    for (const q of W.KEMER) { const u = Math.abs(ar + 2 - q), m = yum(26, 7, u); if (m > 0) { const a = (hK.x - cx(q)) / 17.5, ust = taban(ar) + Math.sqrt(Math.max(.1, 1 - a * a)) * 21 - 8.2; if (hK.y > ust) hK.y += (ust - hK.y) * m; } }      // taş kemerin altından geçerken kamera alçalır
    hK.y = Math.max(hK.y, yer(hK.x, hK.z) + 1.7); let it = 0; bK.set(0, 0, 0); for (const il of [0, 4, 8, 12]) for (const k of yakinKat(hK.z - il, 7)) { const q = derinlik(k, hK.x + cx(ar + il) - cx(ar), hK.y + taban(ar + il) - taban(ar), hK.z - il, nn) + 2.2 - il * .05; if (q > it) { it = q; bK.copy(nn); if (k.t === 'tas') bK.y = Math.abs(bK.y) + .8; bK.normalize().multiplyScalar(q * 1.1); } } bK.sub(kacV).multiplyScalar(1 - Math.exp(-dt * (it > kacV.length() ? 12 : 2.5))); kacV.add(bK.clampLength(0, .1 + 14 * dt)); hK.add(kacV);      // kameranın yoluna çıkan kaya ya da direk kamerayı yumuşakça yana, yukarı iter
    if (kg > 0) { const t = Math.tan(K.fov * Math.PI / 360) / K.zoom, uz = Math.max(9.7 / t, 11.6 / (t * K.aspect)), D2 = d, m = kg * kg * (3 - 2 * kg), my = taban(D2) + (K.aspect > 1 ? 8.35 : 8.3 + Math.max(0, uz * t - 11) * .22); hK.lerp(bK.set(cx(D2), my + 1.2, -D2 + uz), m); hB.lerp(bK.set(cx(D2), my, -D2 - 4), m); hK.y = Math.max(hK.y, yer(hK.x, hK.z) + 1.5); }
    if (durum === 'bitis') { const m = yum(.6, 3.4, bitZ), h = hazine.yer(), t = Math.tan(K.fov * Math.PI / 360) / K.zoom, uz = K.aspect > 1 ? 23 : 21; hK.lerp(bK.set(h.x + 1.5, h.y + 7.5, h.z + uz + 9), m); hB.lerp(bK.set(h.x - (K.aspect > 1 ? 1.5 : 1), h.y + 4.2, h.z), m); hK.y = Math.max(hK.y, yer(hK.x, hK.z) + 1.5); }
    bK.copy(hK); for (const k of yakinKat(hK.z, 3)) { const q = derinlik(k, hK.x, hK.y, hK.z, nn) + .7; if (q > 0) hK.addScaledVector(nn, q); } hK.sub(bK).sub(sertV).clampLength(0, .2 + 12 * dt); sertV.add(hK); hK.copy(bK).add(sertV);
    K.position.copy(hK); K.position.x += s * .5 * Math.sin(zaman * 43); K.position.y += s * .5 * Math.sin(zaman * 57 + 1); K.lookAt(hB); K.rotateZ(yat * .10 * (1 - kg)); }
  const f = menu ? 46 : nit ? 72 : turbo ? 64 : 58; if (Math.abs(K.fov - f) > .03) { K.fov += (f - K.fov) * Math.min(1, dt * 3.2); K.updateProjectionMatrix(); }
  let yd = null; for (const q of DURAK) if (q > D - 20 && q < D + 200 && !(soru.kapali && !menu && 0)) { yd = q; break; } canliGuncel(dt, D, gp, yd, zaman, gor ? 26 : durum === 'bitis' ? 48 : 0); toplaCiz(menu ? [] : altin, menu ? [] : halka, D, zaman);
  if (go) { incCiz(go.inci.filter(q => q.s > .01 && (q.hal !== 'yuz' || q.gec <= 0) && q.hal !== 'al' && q.hal !== 'kutu').map(q => ({ X: cx(d) + q.x, Y: taban(d) + q.y, Z: -d + q.z, r: q.r, s: q.s, sec: q.sec && q.hal === 'yuz', nab: go.bos > 3.5 && go.faz === 'topla' && !go.sira.length && (go.Q.i === 'say' ? go.top < go.Q.c : !go.top) ? .5 - .5 * Math.cos((go.bos - 3.5) * 5) : 0 }))); } else incCiz([]);
  const ok = $('#ok'), gO = !!go && go.faz === 'topla' && go.top > 0 && !go.sira.length && (go.Q.i === 'say' ? go.top >= go.Q.c && go.bos > 1.6 : go.bos > 7) && !kapat.acik; if (ok.hidden === gO) ok.hidden = !gO; if (gO) { K.updateMatrixWorld(); bK.set(cx(d) + AH.sandik, taban(d) + 3.2, -d).project(K); const c = alan().c, s = $('#sahne').getBoundingClientRect(); ok.style.left = c.left - s.left + (bK.x * .5 + .5) * c.width + 'px'; ok.style.top = c.top - s.top + (.5 - bK.y * .5) * c.height + 'px'; }
  if (motorSes) { const sv = Math.max(v, Math.hypot(vx, vy)); motorSes.gain.value += (((durum === 'surus' || durum === 'gorev') && !kapat.acik ? (nit ? .09 : .028 + sv * .0016) : 0) - motorSes.gain.value) * Math.min(1, (dt || .016) * 5); motorOsc.frequency.value = 34 + sv * 1.5; }
  const yy = nit ? nit / AYAR.nitroSure : yakit; if (Math.abs(yy - yakitY) > .015 || (yy === 1 && yakitY !== 1)) { yakitY = yy; $('#nitro').style.setProperty('--y', yy * 360 + 'deg'); } $('#nitro').classList.toggle('hazir', nitroOlur()); $('#nitro').classList.toggle('yaniyor', !!nit); const nh = durum !== 'surus'; if ($('#nitro').hidden !== nh) $('#nitro').hidden = nh;
  if (durum !== 'menu') { nokta.style.left = 4 + sinir(d / BOY, 0, 1) * 92 + '%'; nokta.parentNode.style.setProperty('--dolu', 4 + sinir(d / BOY, 0, 1) * 92 + '%'); }; return [dt, gp, { hiz: nit ? .8 : turbo ? .3 : 0 }];
}
let kgr = 15; const ciz = dt => goruntu(...yerles(dt));

/* ---------- akış ---------- */
const goster = (...a) => { ['#menu', '#ust', '#geri', '#son'].forEach(s => $(s).hidden = !a.includes(s)); if (!a.includes('#ust')) kartKapat(); kapat.goster(a.includes('#menu')); }; const nokta = document.createElement('i'); nokta.className = 'ben dz'; nokta.innerHTML = document.querySelector('#mod [aria-current] svg')?.outerHTML || ''; $('#yol').append(nokta);
async function basla() {
  if (durum === 'geri') return; sesAc(240); sus(); kur(); durum = 'geri'; $('#sira').textContent = 0; nokta.style.setProperty('--rn', RENK[secili]); nokta.style.left = 0; goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'surus'; v = 6; turbo = 1.4; fx.turbo();
}
function bitir() { durum = 'bitis'; bitZ = 0; nit = turbo = 0; kac = null; const yl = Math.round(soru.ilkte); $('#kur').textContent = altinSay; $('#yildiz').hidden = soru.kapali; $('#yildiz').innerHTML = yildizlar(DURAK.length, yl); setTimeout(() => { if (durum === 'bitis') { fx.dogru(); de(sesVar('hazine') ? 'hazine' : 'ovgu3'); } }, 3600); setTimeout(() => { if (durum === 'bitis') goster('#son'); }, 6400); }
$('#basla').onclick = $('#yine').onclick = basla;
const nitroOlur = () => durum === 'surus' && !kapat.acik && !nit && yakit >= 1 && !(durakD() !== undefined && !soru.kapali && durakD() - d < 70);
function nitroBas() { if (!nitroOlur()) return; nit = AYAR.nitroSure; turbo = Math.max(turbo, nit); yakit = 0; sars = .25; fx.turbo(); bip(80, 300, 1.1, 'sawtooth', .08); }
$('#nitro').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); nitroBas(); });
$('#tekrar').onclick = () => { if (go && go.faz === 'topla' && !kapat.acik) gorevOku(); };
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Sarı', 'Kırmızı', 'Mavi', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; nokta.style.setProperty('--rn', RENK[i]); [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} gemi.renk(RENK[i]); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(240); renkSec(i); });

/* yolda: denizaltı parmağın hareketini izler. Görevde: dokunulan inciye gider */
const sahne = $('#sahne'); let pr = null; const iz = new T.Raycaster(), ek = new T.Vector2();
function duzlem(px, py) { const c = alan().c; ek.set((px - c.left) / c.width * 2 - 1, 1 - (py - c.top) / c.height * 2); K.updateMatrixWorld(); iz.setFromCamera(ek, K); const o = iz.ray.origin, y = iz.ray.direction, t = (-d - o.z) / y.z; return [o.x + y.x * t - cx(d), o.y + y.y * t - taban(d)]; }
sahne.addEventListener('pointerdown', e => { if (kapat.acik || (pr && !e.isPrimary) || (e.target.closest && e.target.closest('button,#kart'))) return; if (durum === 'gorev') { dokun(...duzlem(e.clientX, e.clientY)); return; } if (durum !== 'surus' && durum !== 'geri') return; pr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const { c: r, ref, yatay } = alan(), a = (e.clientX - pr.x) / ref, b = (e.clientY - pr.y) / r.height / (yatay ? 1.3 : 1); pr.x = e.clientX; pr.y = e.clientY; if (durum !== 'surus' || kapat.acik || kac) return; hx = sinir(hx + a * 34, -XS, XS); hy = sinir(hy - b * 34, YA, YU); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (pr && e.pointerId === pr.id) pr = null; });
const tus = {}; addEventListener('keydown', e => { tus[e.key] = 1; if (e.key === ' ' && durum === 'surus') { e.preventDefault(); nitroBas(); } }); addEventListener('keyup', e => { tus[e.key] = 0; }); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && go && go.faz === 'topla' && !kapat.acik) gorevOku(); });
function boyut() { const r = alan().c; if (!(r.width > 0)) return; grBoyut(r.width, r.height); }
let onceki = 0, cz, kapOnce = false;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t; if (document.hidden) return; if (durum !== 'geri' && !window.DENE?.dur) hizOlc(ms);
  if (kapOnce && !kapat.acik && go && !soru.kapali && go.faz === 'topla') gorevOku(); kapOnce = kapat.acik;
  if (durum === 'surus' && !kapat.acik && !kac) { const a = (tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0), b = (tus.ArrowUp || tus.w ? 1 : 0) - (tus.ArrowDown || tus.s ? 1 : 0); hx = sinir(hx + a * 20 * dt, -XS, XS); hy = sinir(hy + b * 16 * dt, YA, YU); }
  cz = ciz(kapat.acik ? 0 : adim(dt));
}
yukle($('#c'), o => $('#dolu').style.width = o * 92 + '%').then(canliKur).then(async () => {
  gemi = gemiYap(RENK[secili]); yuzKur(); kur(); boyut(); addEventListener('resize', boyut); addEventListener('orientationchange', () => setTimeout(boyut, 350)); renkSec(secili); { const g = []; S.traverse(o => { if (!o.visible) { g.push(o); o.visible = true; } }); await Promise.race([R.compileAsync(S, K).catch(() => {}), bekle(9000)]); g.forEach(o => o.visible = false); ciz(0); } $('#yukle').hidden = true; goster('#menu'); sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { T, K, S, U, AC, W, kalite, hizOlc, AYAR, soru, kapat, adim, ciz, yerles, gemi, arac: gemi, kabarcik, nitroBas, dokun, kur, deniz, altin: () => altin, halka: () => halka, gorev: () => go, yuz: () => yuz, hazine, ic, canDurum, IR, JR, AH, YA, YU, XS, kat: () => W.katilar, git: (a, b) => { hx = sinir(a, -XS, XS); hy = sinir(b, YA, YU); },
    koy: (D, o = {}) => { d = D; v = o.v ?? AYAR.hiz; x = hx = kx = o.x ?? 0; y = hy = ky = o.y ?? 7; vx = vy = bas = bur = yat = 0; nit = o.nit ?? 0; turbo = o.turbo ?? 0; kac = null; go = null; kg = 0; kartKapat(); durum = 'surus'; durakNo = DURAK.filter(s => s <= D).length; $('#sira').textContent = altinSay; goster('#ust'); },
    bilgi: () => ({ durum, d, x, y, v, vx, vy, hx, hy, bas, bur, yat, nit, turbo, yakit, kac: !!kac, temas, zemin, altinSay, durakNo, BOY, kapat: kapat.acik, kapali: soru.kapali, ilkte: soru.ilkte, cizim: cz, kalite, kg, bitZ, gorev: go && { faz: go.faz, top: go.top, Q: go.Q, kacinci: go.kacinci, sira: go.sira.length, n: go.inci.length } }) };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
