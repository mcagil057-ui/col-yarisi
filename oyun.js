import * as T from './three.module.min.js';
import { S, K, yukle, yuk, motorYap, kayaYap, okYap, kapiYap, alevGuncel, Solucan, toz, tozGuncel, goruntu, boyut as grBoyut, hizOlc, kalite, AYARG } from './grafik.js';

/* ---------- ayarlar: oyunu buradan değiştir ---------- */
const AYAR = {
  yol: 3000,                                   // yarışın uzunluğu
  duraklar: [.12, .3, .48, .66, .84],      // yarışın neresinde soru çıkar (0-1)
  soruSayisi: 2,                               // her durakta kaç soru sorulur
  enBuyuk: 10,                                 // sayılar ve sonuçlar en fazla kaç
  hiz: 34, turbo: 54,
};
const W = 6;                                   // yolun yarı genişliği
const RENK = ['#e0401c', '#1f6feb', '#ffb81f', '#1f9d55', '#9a45cc', '#f1ece0'];

const $ = s => document.querySelector(s);
const rast = (a, b) => a + Math.random() * (b - a);
const tam = (a, b) => Math.floor(rast(a, b + 1));
const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = tam(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bekle = ms => new Promise(r => setTimeout(r, ms));

/* ---------- konuşma (Osman) ---------- */
const SESLER = ['n1','n2','n3','n4','n5','n6','n7','n8','n9','n10','arti','eksi','kaceder','olsun','ovgu2','ovgu3','ovgu4','ovgu5'];
const kaynak = {};
const sesYukle = () => SESLER.forEach(async a => { try { const r = await fetch('ses/' + a + '.mp3'); if (!r.ok) throw 0; kaynak[a] = URL.createObjectURL(await r.blob()); } catch (e) {} });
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
    const x = [-3.7, 3.7][tam(0, 1)], d = ben.d + 118, q = Math.sign(x);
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
  if (!sol) return; sol.t += dt; yakin.guncel(sol.t * sol.hiz, zaman);
  if (!guru && sol.t > .45) { guru = 1; fx.gurle(); sarsinti = .5; }
  if (yakin.bitti() || sol.d + 50 < ben.d) solucanBit();
}
function solucanBit() { sol = null; guru = 0; yakin && yakin.gizle(); }

/* ---------- yarış ---------- */
let durum = 'menu', zaman = 0, sarsinti = 0, durakNo = 0, sonrakiSol = 0, ilkte = 0, hedefX = 0, secili = 0, bitenler = [], kamYan = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}
let ben, rakip, engeller = []; const pist = new T.Group(); S.add(pist);

function kur() {
  pist.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.geometry.dispose(); }); pist.clear(); engeller = []; solucanBit(); solSay = 0; durakNo = 0; ilkte = 0; hedefX = 0; bitenler = []; sonrakiSol = 130;
  const kalan = karistir(RENK.map((_, i) => i).filter(i => i !== secili));
  const kur1 = (no, x, d, o) => ({ m: motorlar[no], no, x, d, v: 0, hx: x, yat: 0, carp: 0, turbo: 0, faz: rast(0, 9), bitti: 0, ...o });
  ben = kur1(secili, 0, 0, { ben: true });
  rakip = kalan.map((no, i) => kur1(no, [-4.4, 4.4, -2.4, 2.4, 0][i], [2, 2, 7, 7, 10][i], { ofs: [-9, 0, 8, 16, 24][i] }));
  for (let d = 90; d < AYAR.yol - 60; d += rast(28, 42)) {
    const s = karistir([-4, 0, 4]);
    if (Math.random() < .42) { const g = okYap(s[0], d); pist.add(g); engeller.push({ tur: 'turbo', x: s[0], d, g }); }
    else for (let k = 0; k < (Math.random() < .3 ? 2 : 1); k++) { const g = kayaYap([1, 2, 1][tam(0, 2)], rast(1.05, 1.3)); g.rotation.y = rast(0, 6.3); g.position.set(s[k], yuk(s[k], d) - .3, -d); pist.add(g); engeller.push({ tur: 'kaya', x: s[k], d, g }); }
  }
  pist.add(kapiYap(AYAR.yol, W));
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
    if (sol && sol.tur === 'kule' && sol.d > m.d && sol.d - m.d < 45 && Math.abs(sol.x - m.hx) < 4.6) m.hx = sol.x > 0 ? -3 : 3;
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
      if (e.tur === 'turbo') { ben.turbo = 1.3; fx.turbo(); } else { ben.carp = .8; ben.turbo = 0; sarsinti = .35; fx.carp(); e.g.visible = false; toz(e.x, yuk(e.x, e.d) + .8, -e.d, 34, 1.3, 9, [.42, .22, .13], .6); }
    }
  }
  if (sol && !sol.vur && yakin.carpar(ben.x, yuk(ben.x, ben.d) + 1, -ben.d, .7)) { sol.vur = 1; ben.carp = 1; ben.turbo = 0; sarsinti = .6; fx.carp(); toz(ben.x, yuk(ben.x, ben.d) + 1, -ben.d - 1, 20, 1.2, 6); hedefX = sol.x > 0 ? -3.5 : 3.5; }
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
    [ben, ...rakip].forEach(m => { if (m.m.g.visible && Math.random() < dt * (m.turbo ? 34 : 17)) toz(m.x + rast(-1, 1), yuk(m.x, m.d) + .1, -m.d + 2.2, 1, .8, 2.2); });
    if (durum === 'yaris') {
      if (!sol && ben.d > sonrakiSol && ben.d < AYAR.yol - 190) { solucanCikar(); sonrakiSol = ben.d + rast(200, 270); }
      if (durakNo < AYAR.duraklar.length && ben.d > AYAR.duraklar[durakNo] * AYAR.yol) { durakNo++; soruAc(); }
      else if (ben.bitti) bitir();
    }
    if (durum === 'bitis' && Math.random() < dt * 14) { const r = new T.Color(RENK[tam(0, 5)]); toz(rast(-6, 6), yuk(0, ben.d + 9) + 11, -ben.d - rast(4, 14), 6, 1.6, 5, [r.r * 1.3, r.g * 1.3, r.b * 1.3], 1); }
  }
  if (durum !== 'soru') solucanGuncel(dt);
  sarsinti = Math.max(0, sarsinti - dt); if (durum !== 'soru') tozGuncel(dt);
}
let kamY = 0;
function ciz(dt) {
  const menu = durum === 'menu', sm = [ben, ...rakip];
  sm.forEach((m, i) => {
    const x = menu && !m.ben ? [-3.4, 3.4, -4.6, 4.6, 0][i - 1] : m.x, d = menu && !m.ben ? [5, 5, 10, 10, 13][i - 1] : m.d, { g, i: ic } = m.m;
    g.position.set(x, yuk(x, d) + 1.02 + Math.sin(zaman * 3 + m.faz) * .09, -d); g.rotation.x = Math.atan2(yuk(x, d + 1.6) - yuk(x, d - 1.6), 3.2);
    g.visible = menu || m.ben || m.d > ben.d - 3.2;   // arkada kalan motor kamerayı kapatmasın
    ic.rotation.set(m.carp ? Math.sin(zaman * 40) * .12 : Math.sin(zaman * 2.1 + m.faz) * .015, m.yat * -.5, m.yat); m.m.alev = m.turbo ? 3.2 : durum === 'yaris' ? 1.35 : .55; m.m.m.userData.u.uGuc.value = m.turbo ? 1.8 : 1;
  });
  beyaz.visible = durum === 'yaris' || durum === 'geri'; beyaz.position.set(ben.x, yuk(ben.x, ben.d) + 4 + Math.sin(zaman * 5) * .15, -ben.d); beyaz.rotation.y = zaman * 2;
  const s = sarsinti * 1.1, y0 = yuk(0, ben.d);
  if (menu) { const a = Math.sin(zaman * .32) * .85 + .15; K.position.set(Math.sin(a) * 7.6, y0 + 2.7, -ben.d + Math.cos(a) * 7.6); K.lookAt(0, y0 + 1.35, -ben.d - 2.2); }
  else {
    kamYan += (ben.x * .55 - kamYan) * Math.min(1, dt * 6); const h = y0 * .6 + yuk(0, ben.d - 9) * .4; kamY += (h - kamY) * Math.min(1, dt * 7);
    K.position.set(kamYan + rast(-s, s), Math.max(kamY + 5.7, yuk(kamYan, ben.d - 10.5) + 3) + rast(-s, s), -ben.d + 10.5); K.lookAt(kamYan * .85, yuk(0, ben.d + 13) + 2.6, -ben.d - 13);
  }
  const f = menu ? 58 : ben.turbo ? 82 : 70; if (Math.abs(K.fov - f) > .05) { K.fov += (f - K.fov) * Math.min(1, dt * 5); K.updateProjectionMatrix(); }
  if (motorSes) { motorSes.gain.value += ((durum === 'yaris' ? .05 : 0) - motorSes.gain.value) * Math.min(1, dt * 8); motorOsc.frequency.value = 38 + ben.v * 1.5; }
  if (durum === 'yaris') { const no = sirala().indexOf(ben) + 1; if ($('#sira').textContent !== '' + no) $('#sira').textContent = no; sm.forEach(m => m.nokta.style.left = sinir(m.d / AYAR.yol, 0, 1) * 100 + '%'); }
  alevGuncel(sm.map(m => m.m)); return goruntu(dt, ben.d, ben.x);
}

/* ---------- soru ekranı: doğru cevap gelmeden kapanmaz ---------- */
let sorulan = [], tekrarSor = [];
function soruSec() {
  if (!kacinci && tekrarSor.length && Math.random() < .6) return tekrarSor.shift();                   // zorlandığı soru geri gelir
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
  if (durum === 'geri') return; sesAc(); sus(); kur(); noktalar(); kamYan = 0; durum = 'geri'; $('#sira').textContent = '6'; kamY = yuk(0, 0); goster('#ust', '#geri');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust'); durum = 'yaris'; fx.turbo();
}
function bitir() {
  durum = 'bitis'; const yer = bitenler.indexOf(ben) + 1; solucanBit(); const s = sirala();
  $('#kur').textContent = yer + '.'; const yl = Math.round(ilkte);
  $('#yildiz').innerHTML = AYAR.duraklar.map((_, i) => `<svg class="${i < yl ? 'v' : ''}" viewBox="0 0 24 24"><path d="M12 1l3.300 7.200 7.700.900-5.700 5.300 1.500 7.800L12 18.300 5.200 22.200l1.500-7.800L1 9.100l7.700-.900z"/></svg>`).join('');
  $('#kursu').innerHTML = s.map((m, i) => `<div class="${m.ben ? 'ben' : ''}" style="height:${100 - i * 14}%;background:${m.m.renk};animation-delay:${.9 - i * .15}s;${/f1ece0|ffb81f/.test(m.m.renk) ? 'color:#3b2418' : ''}">${i + 1}</div>`).join('');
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

function boyut() { const r = sahne.getBoundingClientRect(); grBoyut(r.width, r.height); }
let onceki = 0, cz;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - onceki, dt = Math.min(.05, ms / 1000 || .016); onceki = t;
  if (document.hidden) return; if (durum !== 'geri') hizOlc(ms);
  const y = (tus.ArrowRight || tus.d ? 1 : 0) - (tus.ArrowLeft || tus.a ? 1 : 0); if (y && durum === 'yaris') hedefX = sinir(hedefX + y * 16 * dt, -W, W);
  adim(dt); cz = ciz(dt);
}
yukle($('#c'), o => $('#dolu').style.width = o * 100 + '%').then(() => {
  motorlar = RENK.map(motorYap); yakin = new Solucan(2.15, 44); uzak = new Solucan(3.3, 52);
  beyaz = new T.Mesh(new T.ConeGeometry(.34, .55, 4), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.6, 1.5) })); beyaz.geometry.rotateX(Math.PI); S.add(beyaz);   // çocuğun motorunu gösteren işaret
  boyut(); addEventListener('resize', boyut); renkSec(secili); $('#yukle').hidden = true; $('#menu').hidden = false; sesYukle(); requestAnimationFrame(dongu);
  if (location.search.includes('dene')) window.DENE = { hizOlc, yuk, motorlar, kalite, AYARG, T, K, adim, ciz, bilgi: () => ({ durum, d: ben.d, x: ben.x, v: ben.v, Q, ilkte, sol, sira: sirala().indexOf(ben) + 1, kilit, cizim: cz, kalite }), git: x => hedefX = x, engeller: () => engeller, soruSec, solucanCikar, yakin };
}).catch(e => { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
