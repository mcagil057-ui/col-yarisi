/* Yağmurlu Dağ: oyun kuralları. Görüntü dag-goruntu.js, yol dag-yol.js */
import * as T from './three.module.min.js';
import * as Y from './dag-yol.js';
import { $, rast, tam, sinir, bekle, sesYukle, sus, de, sesAc, ac, motorSes, motorOsc, bip, fx } from './ortak.js';
import * as G from './dag-goruntu.js';
const { K, S } = G;
const AYAR = {
  hiz: 43, fren: 21, ivme: 9,           // m/sn: en yüksek hız; m/sn²: fren ve gaz
  yanHiz: 11,                            // direksiyon sonuna kadar çevrilince yana hız
  savur: .06,                            // virajda dışa itilme (0: hiç yok, 1: gerçekteki kadar)
  tur: 2.3,                              // direksiyon iki yana en çok kaç radyan döner
};
const RENK = ['#c8171e', '#1557d6', '#f0a80c', '#118a4a', '#5a2fb0', '#e9ecef'], RAKIP = 5, EN = 2.10, UZUN = 4.76, DUVAR = 7.2, X = DUVAR - EN / 2;      // arabanın ekranda görünen ölçüsü; DUVAR: bariyerin yüzü
let durum = 'menu', zaman = 0, secili = 0, ben, rakip = [], hep = [], bitenler = [], dir = 0, dirHedef = 0, freni = 0, sarsinti = 0, menuA = 0, bitZ = 0;
try { secili = sinir(+localStorage.getItem('col-yarisi-renk') || 0, 0, 5); } catch (e) {}

/* ---------- yarış ---------- */
function kur() {
  const sira = [0, 1, 2, 3, 4, 5]; hep.forEach((m, i) => { const k = m.ben ? 3 : sira.splice(sira[0] === 3 ? 1 : 0, 1)[0]; Object.assign(m, { d: -k * 7.5, x: k % 2 ? 2.4 : -2.4, v: 0, vx: 0, it: 0, yaw: 0, yat: 0, yatV: 0, bur: 0, burV: 0, don: 0, teker: 0, carp: 0, eng: 0, kay: 0, bitti: 0, hx: k % 2 ? 2.4 : -2.4, karar: 0, tempo: 0, frenl: 0, ek: {}, px: 0 }); if (sira[0] === 3) sira.shift(); });
  rakip.forEach((r, i) => r.tempo = [-.5, -1.0, -1.6, -2.3, -3.1][i] + rast(-.4, .4)); bitenler = []; zaman = 0; dir = dirHedef = 0; freni = 0; bitZ = 0;
}
const siraNo = m => 1 + hep.filter(o => o !== m && (o.bitti ? !m.bitti || o.bitti < m.bitti : !m.bitti && o.d > m.d)).length;

function surus(m, h) {
  const gaz = durum === 'yaris' || durum === 'bitis', k = Y.egri(m.d), lim = Math.sqrt(19 / Math.max(.0016, Math.abs(k))); let hv = 0, hvx; m.carp = Math.max(0, m.carp - h);
  if (m.ben) { const fr = freni && durum === 'yaris'; m.frenl = fr ? 1 : 0; hv = fr ? 0 : AYAR.hiz; hvx = durum === 'bitis' ? sinir(-m.x * .8, -4, 4) : dir * Math.min(AYAR.yanHiz, Math.max(6, m.v) * .32); }
  else {
    if (zaman > m.karar) { m.karar = zaman + rast(1.2, 3); m.ist = sinir(k * 380 + rast(-3.4, 3.4), -4.4, 4.4); } m.hx = m.ist ?? m.hx; hv = AYAR.hiz + m.tempo + Math.sin(zaman * .3 + m.no * 2) * .9 - Math.max(0, Math.abs(k) * 1000 - 5) * .22; if (m.d - ben.d > 45) hv -= sinir((m.d - ben.d - 45) * .14, 0, ben.v < 15 ? 22 : 15);      // çok önde giden bekler
    m.frenl = 0; for (const o of hep) if (o !== m && o.d > m.d && o.d - m.d < 9 + Math.max(0, m.v - o.v) * 1.3 && Math.abs(o.x - m.hx) < EN + .5) { const l = [1, -1].filter(s => Math.abs(o.x + s * 2.9) < X - .3).sort((a, b) => Math.abs(o.x + a * 2.9 - m.x) - Math.abs(o.x + b * 2.9 - m.x)), s = m.gec === o && zaman < m.gecZ && l.includes(m.gecY) ? m.gecY : l[0]; if (s) { if (m.gec !== o || zaman >= m.gecZ || s !== m.gecY) { m.gec = o; m.gecY = s; m.gecZ = zaman + 2.5; } m.hx = o.x + s * 2.9; }      // geçeceği yanı seçince vazgeçmez, öndeki kıvrılsa da arkasında kalmaz
      if (Math.abs(o.x - m.x) < EN + .15 && o.d - m.d < UZUN + 3.5) { hv = Math.min(hv, Math.max(0, o.v - .8)); m.frenl = m.v > o.v + 2 ? 1 : 0; } }
    for (const o of hep) if (o !== m && Math.abs(o.d - m.d) < UZUN + 1.5 && Math.abs(o.x - m.x) > 1) { const y = Math.sign(o.x - m.x); if ((m.hx - (o.x - y * (EN + .35))) * y > 0) m.hx = o.x - y * (EN + .35); }      // yanındaki arabanın üstüne kırmaz
    m.hx = sinir(m.hx, -X + .25, X - .25); hvx = sinir((m.hx - m.x) * 1.6, -5.5, 5.5) * sinir(m.v / 14, durum === 'yaris' ? .45 : 0, 1);      // önünde duran araba varsa yana açılıp geçer
  }
  if (durum === 'bitis' || m.bitti) { hv = m.d > Y.BOY + 330 ? 0 : 24; if (m.ben) m.frenl = m.v > 25 ? 1 : 0; } if (!gaz) hv = 0;
  const ov = m.v, ky = Math.min(m.kay, 32 * h); m.kay -= ky; m.v -= ky; m.v += sinir((hv - m.v) * 2.2, -(m.frenl || m.bitti ? AYAR.fren : 7), AYAR.ivme * (1.25 - .85 * sinir(m.v / AYAR.hiz, 0, 1))) * h; if (m.v < .02 && hv === 0) m.v = 0;
  if (m.eng && zaman > m.engZ) m.eng = 0; const enY = Math.min(.32, AYAR.yanHiz / Math.max(1, m.v)); let hy = m.v > .3 ? Math.asin(sinir(hvx / Math.max(6, m.v), -enY, enY)) : 0; if (hy * (m.eng || 0) > 0) hy = 0;
  const dh = Math.min(m.v * .22, (m.ben ? 46 : 15) / Math.max(5, m.v)), oy = m.yaw; m.yaw += sinir((hy - m.yaw) * (m.ben ? 12 : 5), -dh, dh) * h;      // direksiyon burnu çevirir; dönüş hızı araba hızına bağlı, yerinde dönmez
  m.vx = Math.sin(m.yaw) * m.v - k * m.v * m.v * (m.ben ? AYAR.savur : 0); m.it *= Math.exp(-h * 4); m.x += (m.vx + m.it) * h; m.d += m.v * Math.cos(m.yaw) * h;
  const e = yer(m); if (Math.abs(m.x) > e) { const y = Math.sign(m.x), c = (m.vx + m.it) * y; m.x = y * e; if (c > 2.2 && !(m.eng === y)) { bariyer(m, c); m.it = -y * Math.min(1.6, c * .15); } else if (m.it * y > 0) m.it = 0; if (c > 0) engel(m, y); if (hvx * y > .7) { m.surt = .12; m.v -= Math.max(0, m.v - 24) * Math.min(1.1, .45 + hvx * y * .12) * h; } } m.surt = Math.max(0, (m.surt || 0) - h);      // bariyere sürttükçe yavaşlar
  /* gövde: yay ve amortisör gibi yatar, frende burnu iner */
  const av = (m.v - ov) / h, dy = (m.yaw - oy) / h, ay = dy * m.v * .5 + k * m.v * m.v; m.yatV += ((sinir(ay * .0035, -.07, .07) - m.yat) * 130 - m.yatV * 13) * h; m.yat += m.yatV * h; m.burV += ((sinir(av * -.0026, -.035, .045) - m.bur) * 120 - m.burV * 12) * h; m.bur += m.burV * h;
  m.don = (m.don + Math.min(m.v * 2.6, 17) * h) % 6.28318531; const ta = sinir(dy * 2.7 / Math.max(6, m.v), -.3, .3) + (m.ben ? dir * .3 * (1 - .6 * m.v / AYAR.hiz) : 0) + k * 2.7; m.teker += (ta - m.teker) * (1 - Math.exp(-h * 14));
}
function bariyer(m, c) { m.kay = m.v * sinir(c * .012, .03, .16); if (Math.abs(m.d - ben.d) < 60) { m.kiv = Math.min(1, c / 8); } if (m.ben) { sarsinti = sinir(c * .06, .15, .7); bip(rast(120, 190), 45, .28, 'square', .07); bip(rast(1500, 2300), 500, .16, 'sawtooth', .03); } }
/* arabanın dünyadaki yeri ve baktığı yön: çarpışma ekranda görünen dönük gövdeyle hesaplanır */
function kutula(m) { Y.nokta(m.d, m.x, m.q ||= {}); const a = m.q.a + m.yaw; m.ic = Math.cos(a); m.is = Math.sin(a); }
const tm = { p: 0, l: 0, d: 0 };      // değme: derinlik, a'dan b'ye yön (yana, ileri)
function degme(a, b) {
  const dx = b.q.x - a.q.x, dz = b.q.z - a.q.z; let en = 1e9, nx = 0, nz = 0;
  for (let i = 0; i < 4; i++) { const m = i < 2 ? a : b, ex = i % 2 ? m.is : m.ic, ez = i % 2 ? -m.ic : m.is, u = dx * ex + dz * ez, p = (Math.abs(a.ic * ex + a.is * ez) + Math.abs(b.ic * ex + b.is * ez)) * EN / 2 + (Math.abs(a.is * ex - a.ic * ez) + Math.abs(b.is * ex - b.ic * ez)) * UZUN / 2 - Math.abs(u); if (p <= 0) return false; if (p < en) { en = p; const y = u < 0 ? -1 : 1; nx = ex * y; nz = ez * y; } }
  const o = (a.q.a + b.q.a) / 2, c = Math.cos(o), n = Math.sin(o); tm.p = en; tm.l = nx * c + nz * n; tm.d = nx * n - nz * c; return true;
}
/* dönük arabanın köşesi bariyere değmeden gidebileceği en uzak yan */
const yer = m => DUVAR - EN / 2 * Math.cos(m.yaw) - UZUN / 2 * Math.abs(Math.sin(m.yaw));
/* m, y yönünde gidemez mi: yol kenarına dayanmış ya da kenara dayanmış bir başkasına yaslanmış */
const dolu = (m, y, k = 0) => m.x * y >= yer(m) - .02 || (k < 4 && hep.some(o => o !== m && !o.ben && (o.x - m.x) * y > 0 && Math.abs(o.x - m.x) < EN + .25 && Math.abs(o.d - m.d) < UZUN - .3 && dolu(o, y, k + 1)));
/* arabalar katıdır: iç içe geçen çift aynı adımda ayrılır; çocuğun yolunu yalnız bariyere dayanmış araba keser */
function carpisma() {
  hep.forEach(kutula);
  for (let tur = 0; tur < 16; tur++) { let var_ = 0; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
    const a = hep[i], b = hep[j]; if (Math.abs(a.d - b.d) > UZUN + 1 || !degme(a, b)) continue; var_ = 1; const { p, l, d } = tm, yan = Math.abs(l) > Math.abs(d), y = Math.sign(l) || 1;
    const sikis = a.ben && yan && dolu(b, y), pa = a.ben ? (sikis ? 1 : tur > 10 ? .5 : 0) : .5, hiz = (a.v - b.v) * d + (a.vx + a.it - b.vx - b.it) * l;
    a.x -= l * p * pa; a.d -= d * p * pa; b.x += l * p * (1 - pa); b.d += d * p * (1 - pa);
    if (sikis) engel(a, y); else if (hiz > 0) { const wa = !a.ben ? 1 : yan || d < 0 ? 0 : .28, g = hiz * 1.05 / (wa + 1); a.v = Math.max(0, a.v - g * wa * d); b.v = Math.max(0, b.v + g * d); if (wa && !a.ben) a.it -= g * l; b.it += g * l; }
    if (zaman - (a.ek[b.no] ?? -9) > .3 && hiz > 1.5) vurus(a, b, hiz); a.ek[b.no] = zaman;
    for (const m of [a, b]) { const e = yer(m); if (Math.abs(m.x) > e) m.x = Math.sign(m.x) * e; kutula(m); } }
    if (!var_) break; }
}
/* bir yana dayanan araba o yana dönmeyi bırakır, burnu düzelir */
function engel(m, y) { m.eng = y; m.engZ = zaman + .06; }
function vurus(a, b, h) { if (!a.ben && !b.ben) return; sarsinti = Math.max(sarsinti, sinir(h * .05, .12, .5)); bip(rast(90, 130), 40, .22, 'square', .07); }

function adim(dt) {
  if (window.DENE?.dur) return; zaman += dt; sarsinti = Math.max(0, sarsinti - dt * 1.3); if (durum === 'menu') { menuA += dt; return; }
  const n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { dir += (dirHedef - dir) * (1 - Math.exp(-h * 22)); hep.forEach(m => surus(m, h)); carpisma(); }
  for (const m of [...hep].sort((a, b) => b.d - a.d)) if (!m.bitti && m.d >= Y.BOY) { bitenler.push(m); m.bitti = bitenler.length; } if (durum === 'yaris' && ben.bitti) bitir(); if (durum === 'bitis') bitZ += dt;
}

/* ---------- çizim ---------- */
const kon = {}, kam = {}, bakis = {}, kp = new T.Vector3(), kb = new T.Vector3(); let kYaw = 0, kFov = 60, kx = 0, ilk = 1;
function yerles() {
  for (const m of hep) { Y.nokta(m.d, m.x, kon); const g = m.m.g, a1 = Y.nokta(m.d + 1.35, m.x, kam).y, a2 = Y.nokta(m.d - 1.35, m.x, kam).y; g.position.set(kon.x, (a1 + a2) / 2, kon.z); g.rotation.set(Math.atan2(a1 - a2, 2.7), -kon.a - m.yaw, -Y.yatik(m.d)); m.m.t.forEach((t, i) => t.rotation.set(-m.don, i < 2 ? -m.teker : 0, 0)); m.m.govde && m.m.govde.rotation.set(m.bur, 0, m.yat); m.m.fren(m.frenl); }
}
function ciz(dt) {
  yerles(); const s = sarsinti * sarsinti * .3;
  if (durum === 'menu') { Y.nokta(ben.d, ben.x, kon); const a = .62 + Math.sin(menuA * .2) * .5; K.position.set(kon.x + Math.sin(a) * 6.4, kon.y + 1.35 + Math.sin(menuA * .27) * .25, kon.z + Math.cos(a) * 6.4); K.lookAt(kon.x, kon.y + .75, kon.z); fovla(46); ilk = 1; }
  else {
    const f = ilk ? 1 : 1 - Math.exp(-dt * 7), b = durum === 'bitis' ? Y.yum(.3, 2.4, bitZ) : 0; kx += (ben.x - kx) * (ilk ? 1 : 1 - Math.exp(-dt * 9)); kYaw += (ben.yaw * .35 - kYaw) * f; ilk = 0; const uz = 6.1 + ben.v * .012 + b * 1.5 + (K.aspect > 1 ? .5 + 1.9 * (1 - sinir(ben.v / AYAR.hiz, 0, 1)) : 0);      // yatay ekranda kalkışta araba alttan kesilmesin
    Y.nokta(ben.d - uz, kx * .96 - kYaw * 3.5 + b * 2.6, kam); Y.nokta(ben.d + 13, kx * .9 + kYaw * 5, bakis); const y0 = ben.m.g.position.y; kp.set(kam.x, Math.max(kam.y + 1.1, y0 * .55 + kam.y * .45 + 2.15 - b * .7), kam.z); K.position.copy(kp).add(kb.set(Math.sin(zaman * 47) * s, Math.sin(zaman * 59 + 1) * s, 0)); K.lookAt(bakis.x, bakis.y * .6 + y0 * .4 + 1.0, bakis.z); K.rotateZ(-Y.yatik(ben.d) * .4 - dir * .012 * ben.v / AYAR.hiz); fovla(55 + 11 * ben.v / AYAR.hiz);
  }
  G.goruntu(dt, { hep, ben, durum, zaman, dir }); hud();
}
/* dar ekranda yanlar kırpılmasın diye bakış açısı yatayda sabitlenir */
function fovla(f) { const y = Math.tan(f * Math.PI / 360) * .74; K.fov = Math.min(100, Math.max(f * .62, Math.atan(y / K.aspect) * 360 / Math.PI)); K.updateProjectionMatrix(); }
let sonHiz = -1, sonSira = -1;
function hud() { const v = Math.round(ben.v * 3.6), n = siraNo(ben); if (v !== sonHiz) { sonHiz = v; $('#hiz b').textContent = v; } if (n !== sonSira) { sonSira = n; $('#sira').textContent = n; } hep.forEach((m, i) => noktalar[i].style.left = sinir(m.d / Y.BOY, 0, 1) * 100 + '%'); $('#dir svg').style.transform = `rotate(${dir * AYAR.tur}rad)`;
  if (yagS) { const sur = durum === 'yaris' || durum === 'bitis'; yagS.gain.value += ((durum === 'menu' ? .018 : .030) - yagS.gain.value) * .05; lasS.gain.value += ((sur ? .10 * (ben.v / AYAR.hiz) ** 1.5 : 0) - lasS.gain.value) * .1; lasF.frequency.value = 450 + ben.v * 16 + Math.abs(ben.vx) * 40; }
  if (motorSes) { const o = (ben.v / 11.5) % 1 * .55 + .45; motorSes.gain.value += (((durum === 'yaris' || durum === 'bitis') ? .05 : 0) - motorSes.gain.value) * .1; motorOsc.frequency.value = ben.v > 42 ? 118 : 48 + o * 78; } }

/* ---------- yağmur ve ıslak lastik sesi: süzülmüş gürültü ---------- */
let yagS, lasS, lasF; function yagmurSes() { if (!ac || yagS) return; try { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let a = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * .6 + w * .4; d[i] = a * (.8 + (Math.random() < .002 ? 1.6 : 0)); } for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000);
    const kur = (tur, f, q) => { const k = ac.createBufferSource(), s = ac.createBiquadFilter(), g = ac.createGain(); k.buffer = b; k.loop = true; k.loopStart = 2000 / ac.sampleRate; s.type = tur; s.frequency.value = f; s.Q.value = q; g.gain.value = 0; k.connect(s).connect(g).connect(ac.destination); k.start(0, Math.random()); return [g, s]; }; [yagS] = kur('highpass', 1400, .3); [lasS, lasF] = kur('bandpass', 700, .5); } catch (e) { yagS = null; } }

/* ---------- direksiyon: parmak çarkın çevresinde döner; göreli, sıçramaz ---------- */
const cark = $('#dir'); let pr = null; const aciAl = e => { const r = cark.getBoundingClientRect(); return [Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), Math.hypot(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) / r.width]; };
cark.addEventListener('pointerdown', e => { e.preventDefault(); if (pr) return; const [a, u] = aciAl(e); pr = { id: e.pointerId, a, u, x: e.clientX, t: dirHedef * AYAR.tur }; try { cark.setPointerCapture(e.pointerId); } catch (h) {} });
addEventListener('pointermove', e => { if (!pr || e.pointerId !== pr.id) return; const [a, u] = aciAl(e); let da = Math.atan2(Math.sin(a - pr.a), Math.cos(a - pr.a)); const w = cark.getBoundingClientRect().width, duz = (e.clientX - pr.x) / w * 2.6, c = Y.yum(.1, .24, Math.min(u, pr.u)); pr.t = sinir(pr.t + da * c + duz * (1 - c), -AYAR.tur, AYAR.tur); pr.a = a; pr.u = u; pr.x = e.clientX; dirHedef = pr.t / AYAR.tur; });      // ortasına basılırsa sağa sola kaydırma da çevirir
const birak = e => { if (pr && e.pointerId === pr.id) { pr = null; dirHedef = 0; } if (e.pointerId === frP) { frP = null; freni = 0; $('#fren').classList.remove('bas'); } }; let frP = null;
addEventListener('pointerup', birak); addEventListener('pointercancel', birak); $('#fren').addEventListener('pointerdown', e => { e.preventDefault(); frP = e.pointerId; freni = 1; $('#fren').classList.add('bas'); });
const hepsiBirak = () => { pr = null; frP = null; dirHedef = 0; freni = 0; $('#fren').classList.remove('bas'); }; cark.addEventListener('lostpointercapture', birak); addEventListener('pagehide', hepsiBirak); addEventListener('blur', hepsiBirak);      // parmak kaldırma olayı hiç gelmezse takılı kalmasın
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

/* ---------- akış ---------- */
const goster = (...a) => ['#menu', '#ust', '#geri', '#son', '#surus'].forEach(s => $(s).hidden = !a.includes(s));
async function basla() {
  if (durum === 'geri') return; sesAc(420); yagmurSes(); sus(); G.kaliteDene(); kur(); durum = 'geri'; ilk = 1; goster('#ust', '#geri', '#surus');
  for (const n of [3, 2, 1]) { const g = $('#geri'); g.textContent = n; g.classList.remove('pat'); g.offsetWidth; g.classList.add('pat'); await Promise.all([Promise.race([de('n' + n), bekle(1300)]), bekle(850)]); }
  goster('#ust', '#surus'); durum = 'yaris'; fx.turbo();
}
function bitir() { durum = 'bitis'; bitZ = 0; pr = null; dirHedef = 0; freni = 0; const n = ben.bitti; $('#surus').hidden = true; $('#kur').textContent = n + '.'; fx.dogru(); setTimeout(() => { if (durum === 'bitis') { goster('#son'); de(n < 3 ? 'ovgu3' : 'ovgu5'); } }, 2600); }
$('#basla').onclick = $('#yine').onclick = basla;
$('#renk').innerHTML = RENK.map((r, i) => `<button class="kutu" style="background:${r}" aria-label="${['Kırmızı', 'Mavi', 'Sarı', 'Yeşil', 'Mor', 'Beyaz'][i]}"></button>`).join('');
const renkSec = i => { secili = i; [...$('#renk').children].forEach((b, k) => { b.classList.toggle('sec', k === i); b.setAttribute('aria-pressed', k === i); }); try { localStorage.setItem('col-yarisi-renk', i); } catch (e) {} const r = RENK.filter((_, k) => k !== i); hep.forEach((m, k) => { const c = m.ben ? RENK[i] : r[k - 1]; m.m.renk(c); noktalar[k].style.background = c; }); };
[...$('#renk').children].forEach((b, i) => b.onclick = () => { sesAc(420); yagmurSes(); renkSec(i); });
const noktalar = [...Array(6)].map((_, i) => { const e = document.createElement('i'); if (!i) e.className = 'ben'; $('#yol').append(e); return e; });
$('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); }); $('#c').addEventListener('webglcontextrestored', () => location.reload());      // telefon ekran kartını geri alırsa sayfa kendini yeniler
const boyutla = () => { const r = $('#c').getBoundingClientRect(); if (r.width > 0 && r.height > 0) G.boyut(r.width, r.height); };
let once = 0; function dongu(t) { requestAnimationFrame(dongu); const g = t - once; once = t; if (window.DENE?.el || document.hidden) return; const dt = Math.min(.05, g / 1000 || .016); G.hizOlc(g); adim(dt); ciz(dt); }
document.addEventListener('visibilitychange', () => { once = performance.now(); if (document.hidden) hepsiBirak(); if (ac) document.hidden ? ac.suspend() : ac.resume(); });
(async () => {
  try { await G.yukle($('#c'), p => $('#dolu').style.width = p * 100 + '%'); } catch (e) { console.error(e); $('#yukle').hidden = true; $('#hata').hidden = false; return; }
  hep = [...Array(6)].map((_, i) => ({ no: i, ben: !i, m: G.arabaYap(RENK[i]) })); ben = hep[0]; rakip = hep.slice(1); kur(); renkSec(secili); boyutla(); addEventListener('resize', boyutla); addEventListener('orientationchange', () => setTimeout(boyutla, 350)); sesYukle();
  if (location.search.includes('dene')) window.DENE = { T, K, S, G, Y, AYAR, adim, ciz, kur, hep: () => hep, bilgi: () => ({ durum, d: ben.d, x: ben.x, v: ben.v, sira: siraNo(ben), dir, zaman, sarsinti, freni }), koy: (d, v, x = 0) => { ben.d = d; ben.v = v; ben.x = x; ilk = 1; }, durumYap: d => { durum = d; goster(...(d === 'yaris' ? ['#ust', '#surus'] : ['#menu'])); }, dir: a => dirHedef = a };
  $('#yukle').hidden = true; goster('#menu'); once = performance.now(); requestAnimationFrame(dongu); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
