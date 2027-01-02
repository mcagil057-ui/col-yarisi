/* İki modun ortak parçaları: konuşma, efekt sesleri, soru ekranı */
import { ADLAR, SES, resim } from './sayma.js';
export const $ = s => document.querySelector(s);
export const rast = (a, b) => a + Math.random() * (b - a);
export const tam = (a, b) => Math.floor(rast(a, b + 1));
export const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
export const karistir = a => { for (let i = a.length - 1; i > 0; i--) { const j = tam(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* oyun alanı: c çizim alanı, ref parmak hareketinin ölçüsü (yatayda ekranın eni çok geniş kalır, boyuna bağlanır) */
export const alan = () => { const c = $('#c').getBoundingClientRect(), yatay = c.width > c.height; return { c, yatay, ref: yatay ? Math.min(c.height * 1.15, c.width * .6) : c.width }; };
export const bekle = ms => new Promise(r => setTimeout(r, ms));

/* ---------- konuşma (Osman) ---------- */
const SESLER = ['n1','n2','n3','n4','n5','n6','n7','n8','n9','n10','arti','eksi','kaceder','olsun','ovgu2','ovgu3','ovgu4','ovgu5','kactane', ...[...Array(10)].map((_, i) => 'hepsi' + (i + 1)), ...Object.values(SES).map(a => 'kac_' + a)];
export const sesEkle = l => SESLER.push(...l);
const kaynak = {}; export const sesVar = a => !!kaynak[a];
export const sesYukle = () => SESLER.forEach(async a => { try { const r = await fetch('ses/' + a + '.mp3'); if (!r.ok) throw 0; kaynak[a] = URL.createObjectURL(await r.blob()); } catch (e) {} });
const calar = new Audio(); let soz = 0, kes = null;
export function sus() { soz++; calar.pause(); kes && kes(); }
function cal(ad) {
  return new Promise(bit => {
    let t; const son = () => { clearTimeout(t); if (kes === son) kes = null; if (calar.onended === son) calar.onended = calar.onerror = null; bit(); };
    calar.onended = calar.onerror = kes = son;
    calar.src = kaynak[ad] || 'ses/' + ad + '.mp3';
    t = setTimeout(son, 5000);                 // ses takılırsa oyun durmasın
    calar.play().catch(() => { clearTimeout(t); t = setTimeout(son, calar.onended === son ? 600 : 0); });
  });
}
export async function de(...adlar) { sus(); const ben = soz; for (const a of adlar) { await cal(a); if (ben !== soz) return false; } return true; }

/* ---------- efekt sesleri ---------- */
export let ac, motorSes, motorOsc;
export function sesAc(alcak = 320) {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      motorOsc = ac.createOscillator(); motorOsc.type = 'sawtooth'; motorOsc.frequency.value = 60;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = alcak;
      motorSes = ac.createGain(); motorSes.gain.value = 0;
      motorOsc.connect(f).connect(motorSes).connect(ac.destination); motorOsc.start();
    }
    ac.resume();
  } catch (e) { ac = null; }
}
export function bip(f0, f1, s, tur = 'square', g = .06, gec = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), k = ac.createGain(), t = ac.currentTime + gec;
  o.type = tur; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + s);
  k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.001, t + s);
  o.connect(k).connect(ac.destination); o.start(t); o.stop(t + s);
}
export const fx = {
  parca: () => bip(420, 90, .16, 'square', .05),
  carp: () => bip(180, 50, .3, 'square', .09), turbo: () => bip(200, 900, .5, 'sawtooth', .05),
  gurle: () => bip(70, 32, 1.3, 'sawtooth', .16), dogru: () => [523, 659, 784, 1047].forEach((f, i) => bip(f, f, .18, 'triangle', .13, i * .08)),
  yanlis: () => bip(260, 170, .3, 'triangle', .13), dur: () => bip(700, 300, .25, 'triangle', .13),
};

/* ---------- soru ekranı: doğru cevap gelmeden kapanmaz ---------- */
export const soru = { kapali: false, tur: 'say',      // tur: 'say' kaç tane var, 'islem' toplama-çıkarma
  ilkte: 0, durakNo: 0, sayi: 2, enBuyuk: 10, acik: false, get Q() { return Q; }, get kilit() { return kilit; } };
let sorulan = [], tekrarSor = [], bitince = null, sonNes = '';
export const soruTekrar = q => { tekrarSor.push({ a: q.a, b: q.b, i: q.i, c: q.c, k: q.k, nes: q.nes }); };
export function soruSec() {
  const say = soru.tur === 'say', t = tekrarSor.findIndex(q => (q.i === 'say') === say); if (!kacinci && t >= 0 && Math.random() < .6) return tekrarSor.splice(t, 1)[0];                   // zorlandığı soru geri gelir
  const kolay = soru.ilkte < 1 && soru.durakNo <= 2 ? 5 : soru.enBuyuk; let q;
  if (say) { let c, nes; for (let i = 0; i < 30; i++) { c = tam(1, kolay); if (!sorulan.slice(-3).includes('say' + c)) break; } do nes = ADLAR[tam(0, ADLAR.length - 1)]; while (nes === sonNes); sonNes = nes; q = { a: c, b: 0, i: 'say', c, nes, k: 'say' + c }; sorulan.push(q.k); if (sorulan.length > 14) sorulan.shift(); return q; }
  for (let i = 0; i < 40; i++) {
    if (Math.random() < .55) { const c = tam(2, kolay), a = tam(1, c - 1); q = { a, b: c - a, i: '+', c }; }
    else { const a = tam(2, kolay), b = tam(1, a - 1); q = { a, b, i: '-', c: a - b }; }
    q.k = q.a + q.i + q.b; if (!sorulan.includes(q.k)) break;
  }
  sorulan.push(q.k); if (sorulan.length > 14) sorulan.shift(); return q;
}
let kacinci = 0, Q = null, kilit = false, no = 0;
const soruBitti = () => { $('#soru').hidden = true; Q = null; soru.acik = false; kapat.goster(false); bitince(); };
export function soruAc(bitti) { if (soru.kapali) return bitti(); bitince = bitti; kapat.goster(true); soru.acik = true; kacinci = 0; fx.dur(); $('#soru').hidden = false; soruGoster(); }
export const soruOku = q => q.i === 'say' ? de('kac_' + SES[q.nes]) : de('n' + q.a, q.i === '+' ? 'arti' : 'eksi', 'n' + q.b, 'kaceder'), oku = () => soruOku(Q);
export const islemYazi = q => q.i === 'say' ? `<p class="soz">Burada kaç <b>${q.nes}</b> var?</p>` : `<span class="a">${q.a}</span><span>${q.i === '+' ? '+' : '−'}</span><span class="b">${q.b}</span><span>=</span><span class="so">?</span>`;
export const noYaz = (e, v) => { const b = e.querySelector('b'); if (b) b.textContent = v; else e.textContent = v; e.dataset.no = v; };      // resmin köşesine ya da kutunun içine sayı
export const nesneResim = (q, et) => [...Array(q.c)].map((_, i) => `<${et} class="kt nes" style="--i:${i}" aria-label="${q.nes}">${resim(q.nes)}<b></b></${et}>`).join('');
function soruGoster() {
  Q = { ...soruSec(), yanlis: 0 }; kilit = false; const p = $('#soru>div'); p.style.animation = 'none'; p.offsetWidth; p.style.animation = '';
  $('#islem').innerHTML = islemYazi(Q);
  const g = (n, s, git = 0) => `<div class="grup ${n < 5 ? 'az' : ''}" style="--n:${n}">` + [...Array(n)].map((_, i) => i >= n - git ? '<span class="kt"></span>' : `<button class="kt ${s}" aria-label="Kutu"></button>`).join('') + '</div>';
  $('#nesne').innerHTML = Q.i === 'say' ? `<div class="sayla s${Q.c}">${nesneResim(Q, 'button')}</div>` : Q.i === '+' ? g(Q.a, 'a') + g(Q.b, 'b') : g(Q.a, 'a', Q.b);
  if (Q.i === '-') { const q = Q; document.querySelectorAll('#nesne span.kt').forEach((e, i) => setTimeout(() => { if (q === Q) e.classList.add('git'); }, 700 + i * 160)); }
  const s = new Set([Q.c]); for (const f of karistir([-1, 1, 2, -2, 3, -3, 4, 5])) if (s.size < 4 && Q.c + f >= 1 && Q.c + f <= soru.enBuyuk) s.add(Q.c + f);
  $('#cevap').innerHTML = [...s].sort((a, b) => a - b).map(x => `<button class="cev kutu" data-x="${x}">${x}</button>`).join('');
  no = 0; document.querySelectorAll('button.kt').forEach(b => b.onclick = () => { if (kilit || b.dataset.no) return; sayKutu(b); });
  document.querySelectorAll('.cev').forEach(b => b.onclick = () => cevapla(b)); oku();
}
function sayKutu(b) { noYaz(b, ++no); b.classList.add('say'); setTimeout(() => b.classList.remove('say'), 350); return de('n' + no); }
async function cevapla(b) {
  if (kilit || b.classList.contains('yan')) return; const q = Q; kilit = true;
  if (+b.dataset.x === q.c) {
    b.classList.add('dog'); const so = $('#islem .so'); if (so) { so.textContent = q.c; so.classList.add('tm'); } else $('#nesne').firstChild.classList.add('zip'); fx.dogru();
    if (!q.yanlis) soru.ilkte += 1 / soru.sayi; else { soru.ilkte += .35 / soru.sayi; soruTekrar(q); }
    await Promise.race([q.i === 'say' ? de('hepsi' + q.c) : de(q.yanlis > 1 ? 'ovgu5' : 'ovgu' + tam(2, 4)), bekle(2600)]); await bekle(150); await kapat.bekle(); if (!soru.acik || Q !== q) return;
    if (++kacinci < soru.sayi) soruGoster(); else soruBitti();
  } else {                                     // yanlışta ceza yok: kutuları birlikte say, sonra yeniden dene
    q.yanlis++; b.classList.add('yan', 'sal'); fx.yanlis(); await de('olsun'); await kapat.bekle();
    no = 0; const kt = [...document.querySelectorAll('button.kt')]; kt.forEach(k => noYaz(k, ''));
    for (const k of kt) { if (Q !== q) return; await kapat.bekle(); if (Q !== q) return; await sayKutu(k); await bekle(130); }
    if (Q !== q) return;
    kilit = false;
  }
}
$('#tekrar').onclick = () => { if (!kilit) oku(); };

export const yildizlar = (n, dolu) => [...Array(n)].map((_, i) => `<svg class="${i < dolu ? 'v' : ''}" viewBox="0 0 24 24"><path d="M12 1l3.300 7.200 7.700.900-5.700 5.300 1.500 7.800L12 18.300 5.200 22.200l1.500-7.800L1 9.100l7.700-.900z"/></svg>`).join('');
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { sus(); ac && ac.suspend(); } else { ac && ac.resume(); if (soru.acik && !kilit && !kapat.acik) oku(); } });

/* ---------- sağ üstteki işaret: toplama-çıkarma sorularını kapatır. İki kez sorar, seçim cihazda kalır; ana menüden tek dokunuşla geri açılır ---------- */
const ikon = a => `<svg viewBox="0 0 24 24"><path d="${a}" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`, CARPI = 'M5 5l14 14M19 5L5 19', TIK = 'M4 13l5.500 5.500L20 6';
$('#sahne').insertAdjacentHTML('beforeend', `<button id="kapa" class="kutu" hidden><b>1+2</b>${ikon(CARPI)}</button>
  <section id="emin" role="alertdialog" aria-labelledby="eminYazi" hidden><div><p id="eminYazi"></p><div id="eminDug"><button id="evet" class="kutu">${ikon(TIK)}<span>Evet</span></button><button id="hayir" class="kutu">${ikon(CARPI)}<span>Hayır</span></button></div></div></section>`);
export const kapat = {
  acik: false, goster(v) { $('#kapa').hidden = !v; $('#sahne').classList.toggle('isaretli', v); },
  async bekle() { while (kapat.acik) await bekle(80); },
};
function soruKapali(v, yaz = true) { soru.kapali = v; $('#kapa').classList.toggle('kapali', v); $('#kapa').setAttribute('aria-label', v ? 'Soruları aç' : 'Soruları kapat'); if (yaz) try { localStorage.setItem('col-yarisi-soru', v ? 'kapali' : 'acik'); } catch (e) {} if (yaz) turGoster(); }
{ let k = false; try { k = localStorage.getItem('col-yarisi-soru') === 'kapali'; } catch (e) {} soruKapali(k, false); }
/* ana menü: Sayılar mı, Toplama-Çıkarma mı? Hangisine basılırsa o açık kalır */
$('#renk').insertAdjacentHTML('beforebegin', `<div id="tur" role="radiogroup" aria-label="Soru türü"><button data-t="say" role="radio"><span class="rs">${resim('elma')}${resim('elma')}${resim('elma')}</span><em>Sayılar</em></button><button data-t="islem" role="radio"><span class="rs"><i class="a">2</i><i>+</i><i class="b">1</i></span><em>Toplama<br>Çıkarma</em></button></div>`);
const turGoster = () => document.querySelectorAll('#tur button').forEach(b => { const s = !soru.kapali && b.dataset.t === soru.tur; b.classList.toggle('sec', s); b.setAttribute('aria-checked', s); });
try { if (localStorage.getItem('col-yarisi-tur') === 'islem') soru.tur = 'islem'; } catch (e) {}
document.querySelectorAll('#tur button').forEach(b => b.onclick = () => { sesAc(); soru.tur = b.dataset.t; try { localStorage.setItem('col-yarisi-tur', soru.tur); } catch (e) {} soruKapali(false); bip(520, 780, .12, 'triangle', .1); de(soru.tur === 'say' ? 'kactane' : 'kaceder'); });
turGoster();
let kacKez = 0;
const sorEmin = n => { kacKez = n; $('#eminYazi').textContent = n === 1 ? 'Soruları kapatayım mı?' : 'Emin misin?'; $('#eminDug').classList.toggle('ters', n === 2); const p = $('#emin>div'); p.style.animation = 'none'; p.offsetWidth; p.style.animation = ''; fx.dur(); };
$('#kapa').onclick = () => { if (kapat.acik) return; sesAc(); if (soru.kapali) { soruKapali(false); fx.dogru(); return; } kapat.acik = true; sus(); $('#emin').hidden = false; sorEmin(1); };
$('#hayir').onclick = () => { $('#emin').hidden = true; kapat.acik = false; if (soru.acik && !kilit) oku(); };
$('#evet').onclick = () => {
  if (kacKez === 1) return sorEmin(2); $('#emin').hidden = true; sus(); soruKapali(true); kapat.acik = false;
  if (soru.acik) { kilit = false; soruBitti(); }                          // açık soru da kapanır, oyun sürer
};
