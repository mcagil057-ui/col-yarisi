/* Canavar Kamyon: devrilen kutu ve varillerin fiziği. Çizim yok; yerler (x, y, d), ileri = +d, üç boyutlu dünyada z = -d */
import { Quaternion, Vector3 } from './three.module.min.js';
const rast = (a, b) => a + Math.random() * (b - a), sinir = (x, a, b) => Math.max(a, Math.min(b, x)), Q = new Quaternion(), E = new Vector3();
export const GOV = { B: 2.3, on: 2.9, ar: -2.9, alt: 0, ust: 3.2 };      // kamyonun çarpışma kutusu (tekerler dahil)
const K = .65, VR = .54, VB = .8, BAR = 10.78, G = 20;                      // kutu yarı kenarı; varil yarıçapı ve yarı boyu; bariyerin iç yüzü
const eksen = o => { const { x, y, z, w } = o.q; return [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), -2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), -2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))]]; };      // yerel eksenler (x, y, d) olarak
const nok = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function destek(o, n) { const e = o.e; if (o.tur === 'varil') { const k = nok(e[1], n); return VB * Math.abs(k) + VR * Math.sqrt(Math.max(0, 1 - k * k)); } return K * (Math.abs(nok(e[0], n)) + Math.abs(nok(e[1], n)) + Math.abs(nok(e[2], n))); }      // cismin n yönündeki yarı genişliği
export function nesne(tur, x, y, d, yon = 0) { const o = { tur, x, y, d, vx: 0, vy: 0, vd: 0, w: [0, 0, 0], q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yon), hz: 0, uyu: 1, dis: 0, tk: 0, ust: 0, ses: 0, R: tur === 'kutu' ? K : VR }; o.e = eksen(o); return o; }
const uyan = (o, l) => { o.hz = 1; o.uyu = 0; o.ds = 0; for (const e of l) if (e !== o && e.uyu && Math.abs(e.d - o.d) < 2.2 && Math.abs(e.x - o.x) < 2.2 && Math.abs(e.y - o.y) < 2) uyan(e, l); };
const YU = [0, 1, 0], XU = [1, 0, 0], DU = [0, 0, 1];
const firlat = (o, hy, T, vur) => { o.dis = 1; o.vy = 9.5; o.vx = Math.sign(o.x) * 4.5; o.y = Math.max(o.y, 1.6 + hy); o.vd = T.v * .6; vur(o, 6); };
/* iki nesne: en az iç içe geçtikleri eksende ayrılır */
function ayir(a, b) {
  const r = [b.x - a.x, b.y - a.y, b.d - a.d], u = Math.hypot(...r); if (u > 2.3 || u < 1e-6) return 0; let en = 1e9, n = null;
  const dene = m => { const k = Math.hypot(...m); if (k < 1e-4) return true; m = m.map(v => v / k); const s = nok(r, m), p = destek(a, m) + destek(b, m) - Math.abs(s); if (p <= 0) return false; if (p < en) { en = p; n = s < 0 ? m.map(v => -v) : m; } return true; };
  for (const o of [a, b]) { if (o.tur === 'kutu') { for (const m of o.e) if (!dene(m)) return 0; } else { const k = nok(r, o.e[1]); if (!dene(o.e[1]) || !dene(r.map((v, i) => v - k * o.e[1][i]))) return 0; } } if (!dene(r)) return 0; return [en, n];
}
/* T: kamyon { x, y, d, v, vx, vy, sap, hava } · araclar: ezilen araçlar · zem(x, d): rampa ve tümsek yüksekliği · vur(o, hız): ses ve toz için */
export function nesneAdim(l, h, T, araclar, zem, vur) {
  const c = Math.cos(T.sap), s = Math.sin(T.sap);
  for (const o of l) { o.ses -= h; o.tk -= h; o.ust -= h; if (o.uyu) continue;
    { const q = Math.hypot(o.vx, o.vy, o.vd); if (q > 45) { o.vx *= 45 / q; o.vy *= 45 / q; o.vd *= 45 / q; } }      // üst üste çarpmalar hızı biriktirmesin
    o.vy -= G * h; o.x += o.vx * h; o.y += o.vy * h; o.d += o.vd * h; const wb = Math.hypot(...o.w); if (wb > 14) o.w = o.w.map(v => v * 14 / wb); if (wb > .001) { const a = Math.min(wb, 14); o.q.premultiply(Q.setFromAxisAngle(E.set(o.w[0], o.w[1], -o.w[2]).normalize(), a * h)).normalize(); o.e = eksen(o); }
    /* yer */
    const g = zem(o.x, o.d), al = destek(o, YU); if (o.y < g + al + (o.vy < 1.2 ? .05 : 0)) { const derin = g + al - o.y, hv = Math.hypot(o.vx, o.vd); if (derin > .9 && hv > 0) { o.x -= o.vx * h; o.d -= o.vd * h; o.vx *= -.4; o.vd *= -.3; } else {
      if (derin > 0) o.y = g + al; if (o.vy < 0 && derin > 0) { const vr = -o.vy; o.vy = vr > 1.6 ? vr * .36 : 0; if (vr > 3) { o.vx *= .86; o.vd *= .86; } } if (g > .02) { o.vx -= (zem(o.x + .2, o.d) - zem(o.x - .2, o.d)) / .4 * G * .6 * h; o.vd -= (zem(o.x, o.d + .2) - zem(o.x, o.d - .2)) / .4 * G * .6 * h; }
      const ay = o.e[1], yatik = o.tur === 'varil' && Math.abs(ay[1]) < .75; if (yatik) { const k = Math.hypot(ay[0], ay[2]) || 1, ax = ay[0] / k, ad = ay[2] / k, boy = o.vx * ax + o.vd * ad, yu = o.vx * ad - o.vd * ax, f = Math.max(0, 1 - h * (.55 + 1.3 / Math.max(.05, Math.abs(yu)))), f2 = Math.max(0, 1 - h * 9 / Math.max(.05, Math.abs(boy))); const b2 = boy * f2, y2 = yu * f; o.vx = b2 * ax + y2 * ad; o.vd = b2 * ad - y2 * ax; }
      else { const f = Math.max(0, 1 - h * 9.5 / Math.max(.05, hv)); o.vx *= f; o.vd *= f; }
      /* yuvarlanma ve en yakın duran yüze oturma */
      const kv = yatik ? 1 : sinir((hv - 2) / 3, 0, 1), R = yatik ? VR : al; let hed = [o.vd / R * -kv, 0, o.vx / R * kv]; if (yatik) { const k = nok(hed, ay); hed = ay.map(v => v * k); hed[1] = 0; }
      let u = null, yn = 1; if (yatik) { const k = Math.hypot(ay[0], ay[2]) || 1; u = [ay, [ay[0] / k, 0, ay[2] / k]]; } else { const e = o.tur === 'varil' ? [ay] : o.e; let m = e[0]; for (const q of e) if (Math.abs(q[1]) > Math.abs(m[1])) m = q; yn = m[1] < 0 ? -1 : 1; u = [m, [0, yn, 0]]; }
      /* (x,y,d) solak: çapraz çarpımın işareti ters */
      const [p, q] = u, cr = [-(p[1] * q[2] - p[2] * q[1]), -(p[2] * q[0] - p[0] * q[2]), -(p[0] * q[1] - p[1] * q[0])], gu = yatik ? 60 : 60 * (1 - kv), so = Math.exp(-h * (yatik ? 9 : 5 + 5 * (1 - kv))); for (let i = 0; i < 3; i++) { o.w[i] = hed[i] + (o.w[i] - hed[i]) * so + cr[i] * gu * h; } if (!yatik) { const f = Math.exp(-h * 1.6); o.vx *= f; o.vd *= f; }
      if (Math.hypot(o.vx, o.vd) < .12 && Math.abs(o.vy) < .05 && Math.hypot(...cr) < .02 && Math.hypot(...o.w) < .25 && o.tk < 0 && g < .02) { o.uyu = 1; o.vx = o.vd = o.vy = 0; o.w = [0, 0, 0]; } } }
    const ol = o.sy ||= [0, 0, 0]; if (Math.hypot(o.x - ol[0], o.y - ol[1], o.d - ol[2]) > .06 || o.tk > 0) { o.sy = [o.x, o.y, o.d]; o.ds = 0; } else if ((o.ds += h) > .7) { o.uyu = 1; o.vx = o.vy = o.vd = 0; o.w = [0, 0, 0]; }      // yerinden oynamayan uyur
    /* bariyer */
    const bx = destek(o, XU); if (!o.dis) { if (Math.abs(o.x) + bx > BAR) { o.x = Math.sign(o.x) * (BAR - bx); if (o.vx * o.x > 0) o.vx *= -.45; } } else { const i = Math.sign(o.x), m = Math.abs(o.x); if (m > 13.4) { o.x = i * 13.4; o.vx *= -.3; } else if (m < 11.9 && o.y - al < 1.25) { o.y = 1.25 + al; o.vy = Math.max(o.vy, 0); o.vx = i * 4; } }      // bariyerin üstünden aşmış
    /* araçlar: katı kutu */
    for (const k of araclar) { if (Math.abs(k.d - o.d) > 3 || o.dis) continue; const Y = k.Y * (1 - .64 * k.ez), px = k.B + bx - Math.abs(o.x - k.x), pd = k.E + destek(o, DU) - Math.abs(o.d - k.d), py = Y + al - o.y; if (px <= 0 || pd <= 0 || py <= 0) continue; o.ust = .1;
      if (o.tk > 0 || py < Math.min(px, pd) + .1) { o.y += Math.min(py, 30 * h); if (o.vy < 0) o.vy *= -.3; if (o.tk > 0) o.vy = Math.max(o.vy, 5); else { o.vx *= 1 - 3 * h; o.vd *= 1 - 3 * h; o.w = o.w.map(v => v * (1 - 4 * h)); } } else if (px < pd) { const i = Math.sign(o.x - k.x) || 1; o.x += i * px; if (o.vx * i < 0) o.vx *= -.35; } else { const i = Math.sign(o.d - k.d) || 1; o.d += i * pd; if (o.vd * i < 0) o.vd *= -.3; } }
  }
  /* nesneler birbirine */
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if ((a.uyu && b.uyu) || Math.abs(a.d - b.d) > 2.3 || Math.abs(a.x - b.x) > 2.3) continue; const r = ayir(a, b); if (!r || r[0] < .004) continue; const [p, n] = r, vn = (b.vx - a.vx) * n[0] + (b.vy - a.vy) * n[1] + (b.vd - a.vd) * n[2]; if (a.uyu) uyan(a, l); if (b.uyu) uyan(b, l); const pa = a.tk > 0 && b.tk <= 0 ? 0 : b.tk > 0 && a.tk <= 0 ? 1 : .5; a.x -= n[0] * p * pa; a.y -= n[1] * p * pa; a.d -= n[2] * p * pa; b.x += n[0] * p * (1 - pa); b.y += n[1] * p * (1 - pa); b.d += n[2] * p * (1 - pa);
    if (vn < 0) { const J = -vn * (vn < -1.5 ? .65 : .5); a.vx -= n[0] * J; a.vy -= n[1] * J; a.vd -= n[2] * J; b.vx += n[0] * J; b.vy += n[1] * J; b.vd += n[2] * J; if (vn < -3) for (const o of [a, b]) for (let m = 0; m < 3; m++) o.w[m] += rast(-2, 2); } }
  for (const o of l) if (!o.uyu) { const yr = zem(o.x, o.d) + destek(o, YU), bx = destek(o, XU); if (o.y < yr) o.y = yr; if (!o.dis && Math.abs(o.x) + bx > BAR) o.x = Math.sign(o.x) * (BAR - bx); }
  /* kamyon en son: hiçbir nesne içinde kalamaz */
  const ile = [-s, 0, c], yan = [c, 0, s];
  for (const o of l) { if (o.dis || Math.abs(o.d - T.d) > 5.5 || Math.abs(o.x - T.x) > 5.5) continue; const dx = o.x - T.x, dd = o.d - T.d, tx = dx * c + dd * s, tz = -dx * s + dd * c, hx = destek(o, yan), hd = destek(o, ile), hy = destek(o, YU);
    const ky = T.yan || 0, ko = T.one || 0, px = GOV.B + (T.en || 0) + Math.max(0, ky * Math.sign(tx)) + hx - Math.abs(tx), on = GOV.on + Math.max(0, ko) + hd - tz, ar = tz - GOV.ar + Math.max(0, -ko) + hd, pu = T.y + GOV.ust + .65 * sinir(1.9 - Math.abs(tz + .3) / (.55 + hd / 2), 0, 1) + (ko * sinir(tz, -2.9, 2.9) + ky * sinir(tx, -1.3, 1.3)) / 1.7 + hy - o.y, pa = o.y + hy - (T.hava ? T.y + .2 : T.alt); if (px <= 0 || on <= 0 || ar <= 0 || pu <= 0 || pa <= 0) continue;
    const ilk = !o.hz; uyan(o, l); o.tk = .12; const i = Math.sign(tx) || (Math.random() < .5 ? 1 : -1), yerde = o.ust > 0 || o.y - hy < zem(o.x, o.d) + .12 + pa; let ty = Math.min(px, on, ar, pu, yerde ? 1e9 : pa);
    if (ty === px && Math.abs(o.x + (i * px) * c) + destek(o, XU) > BAR) { firlat(o, hy, T, vur); continue; }      // bariyerle kamyon arasında sıkışan, bariyerin üstünden dışarı sıçrar
    const vt = T.v * c, kv = o.vd * c - o.vx * s; let vr = 0;
    if (ty === on) { const e = on + .01; o.x += ile[0] * e; o.d += ile[2] * e; vr = T.v - kv; if (vr > 0) { const y = T.v + vr * .28, f = y - kv; o.vx += ile[0] * f; o.vd += ile[2] * f; if (vr > 4) { const g = Math.min(1, vr / 20); o.vx += (tx / GOV.B * 6 + i * 1.5 + rast(-2.5, 2.5)) * g; o.vy = Math.max(o.vy, rast(3, 7.5) * g); for (let m = 0; m < 3; m++) o.w[m] += rast(-7, 7) * g; } } o.vx += i * 16 * h; }      // önde sürüklenen yana kaçar
    else if (ty === ar) { const e = ar + .01; o.x -= ile[0] * e; o.d -= ile[2] * e; if (kv > T.v) o.vd = T.v * .8; }
    else if (ty === px) { const e = px + .01, yv = T.vx; o.x += i * yan[0] * e; o.d += i * yan[2] * e; vr = (yv - o.vx) * i; if (vr > 0) o.vx = yv + i * vr * .3; o.vx = i * Math.max(o.vx * i, 1.5); if (vr > 4) o.vy = Math.max(o.vy, rast(1, 4)); }
    else if (ty === pu) { o.y += pu; if (o.vy < T.vy) { vr = T.vy - o.vy; o.vy = T.vy + vr * .3; } o.vd += (T.v - o.vd) * Math.min(1, 2 * h); o.vx += (tx < 0 ? -1 : 1) * 5 * h; }
    else { o.y -= pa; o.vy = Math.min(o.vy, T.vy - 1); vr = 3; }
    const yr = zem(o.x, o.d) + destek(o, YU); if (o.y < yr) o.y = yr; { const bx = destek(o, XU); if (Math.abs(o.x) + bx > BAR + .03) firlat(o, hy, T, vur); }
    if (ilk || (vr > 5 && o.ses <= 0)) { o.ses = .25; vur(o, vr, ilk); } }
}
