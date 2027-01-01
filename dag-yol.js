/* Yağmurlu Dağ: yol ve arazi hesabı. Çizim yok. Yol boyunca s (metre), yana u (sağ artı); dünyada ileri başlangıçta -z */
export const BOY = 4600, SON = 5300, BAS = -240, YG = 5.6, SINIR = 7.05, ADIM = 2;        // yarış, yolun sonu, yolun başı, asfalt yarı genişliği, bariyerin iç yüzü, örnek aralığı
const sin = Math.sin, yum = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export { yum };
const N = Math.round((SON - BAS) / ADIM) + 1, X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), A = new Float64Array(N), KV = new Float64Array(N), EG = new Float64Array(N), TA = new Float64Array(N);
{ const aci = s => { const k = yum(90, 330, s) * (1 - yum(BOY - 130, BOY + 60, s)); return k * (.72 * sin(s / 205 - .6) + .40 * sin(s / 108 + 1.3) + .17 * sin(s / 61 + .4)); };
  for (let i = 0; i < N; i++) { const s = BAS + i * ADIM; A[i] = aci(s); KV[i] = (aci(s + 1) - aci(s - 1)) / 2; Y[i] = 44 * sin(s / 640 - .3) + 6.5 * sin(s / 176 + 1) + s * .012; if (i) { const a = (A[i] + A[i - 1]) / 2; X[i] = X[i - 1] + sin(a) * ADIM; Z[i] = Z[i - 1] - Math.cos(a) * ADIM; } }
  for (let i = 0; i < N; i++) { EG[i] = (Y[Math.min(N - 1, i + 1)] - Y[Math.max(0, i - 1)]) / (2 * ADIM); let t = 0; for (let k = -12; k <= 12; k++) t += KV[Math.max(0, Math.min(N - 1, i + k))]; TA[i] = Math.max(-.075, Math.min(.075, t / 25 * 7)); } }      // viraj içe yatar
const ara = (d, s) => { const f = Math.max(0, Math.min(N - 1.001, (s - BAS) / ADIM)), i = Math.floor(f), k = f - i; return d[i] + (d[i + 1] - d[i]) * k; };
export const egri = s => ara(KV, s), yatik = s => ara(TA, s), egim = s => ara(EG, s), aci = s => ara(A, s);
/* yolun üstündeki nokta: o = { x, y, z, a (yön), } */
export function nokta(s, u, o = {}) { const a = ara(A, s); o.a = a; o.x = ara(X, s) + Math.cos(a) * u; o.z = ara(Z, s) + sin(a) * u; o.y = ara(Y, s) + yolY(s, u); return o; }
/* enine kesit: virajda yatık, düzde hafif kambur; asfaltın dışı az alçalır */
export const yolY = (s, u) => { const b = Math.abs(u); return -yatik(s) * Math.max(-9, Math.min(9, u)) - .0035 * Math.min(b, YG) ** 2 - .07 * Math.max(0, Math.min(3, b - YG)); };
/* dağ hangi yanda: +1 sağda kaya yamacı, -1 solda */
export const yan = s => Math.tanh(3.2 * sin(s / 430 + .9));

/* ---------- gürültü ---------- */
const P = new Uint8Array(512); { let t = 7; const r = () => (t = (t * 16807) % 2147483647) / 2147483647, q = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } for (let i = 0; i < 512; i++) P[i] = q[i & 255]; }
export function gur(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = (a, b) => P[P[(a & 255)] + (b & 255)] / 255; const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, y, n = 4) => { let t = 0, g = .5, w = 0; for (let i = 0; i < n; i++) { t += g * gur(x, y); w += g; g *= .5; const q = x * 1.62 - y * 1.18 + 7.3; y = x * 1.18 + y * 1.62 + 3.1; x = q; } return t / w; };

/* ---------- arazi: yakındaki yol parçalarının yamaçları uzaklığa göre harmanlanır ---------- */
const yamac = (e, a) => { if (e <= 0) return 0; const yk = 1.55 * Math.min(e, 11) + .62 * Math.max(0, e - 11), up = 190 * (1 - Math.exp(-yk / 190)), al = .25 * Math.min(e, 2) + 1.05 * Math.max(0, Math.min(e - 2, 26)) + .42 * Math.max(0, e - 28), dn = -95 * (1 - Math.exp(-al / 95)) + .55 * Math.max(0, e - 230), or = .32 * e; const k = a > 0 ? yum(.05, .9, a) : yum(.05, .9, -a); return a > 0 ? or + (up - or) * k : or + (dn - or) * k; };
/* dönen: { y, uz: yola uzaklık, s } */
export function arazi(x, z, o = {}) {
  let en = 1e18, es = 0; for (let q = 0; q < N; q += 8) { const dx = x - X[q], dz = z - Z[q], d2 = dx * dx + dz * dz; if (d2 < en) { en = d2; es = q; } }
  for (let q = Math.max(0, es - 7); q <= Math.min(N - 1, es + 7); q++) { const dx = x - X[q], dz = z - Z[q], d2 = dx * dx + dz * dz; if (d2 < en) { en = d2; es = q; } }
  const uz = Math.sqrt(en), R = uz * 2 + 50, ad = uz < 70 ? 5 : uz < 200 ? 10 : 20, pen = Math.ceil(R * .85); let w = 0, y = 0;
  for (let q = Math.max(0, es - pen), b = Math.min(N - 1, es + pen); q <= b; q += ad) {
    const dx = x - X[q], dz = z - Z[q], d = Math.sqrt(dx * dx + dz * dz); if (d >= R) continue; const g = 1 - d / R, k = g * g / (1e-4 + (d / (uz + 4)) ** 6), c = Math.cos(A[q]), n = sin(A[q]), u = dx * c + dz * n, bo = dx * n - dz * c, e = d - 8.3, yn = u / (Math.abs(u) + 1);
    w += k; y += k * (Y[q] + EG[q] * Math.max(-9, Math.min(9, bo)) - yatik(BAS + q * ADIM) * Math.max(-9, Math.min(9, u)) * (e < 12 ? 1 - Math.max(0, e) / 12 : 0) - .2 + yamac(e, yan(BAS + q * ADIM) * yn)); }
  const e = Math.max(0, uz - 9), g = Math.min(1, e / 70); o.uz = uz; o.s = BAS + es * ADIM;
  o.y = y / w + (fbm(x * .011 + 3, z * .011, 4) - .5) * 46 * g + (fbm(x * .05, z * .05, 3) - .5) * 9 * Math.min(1, e / 22) + yum(160, 420, e) * 120 * (1 - Math.abs(2 * fbm(x * .0026 + 9, z * .0026, 4) - 1)) ** 2; return o;
}
/* en yakın yol noktası (kamera ve denetim için) */
export function kutu() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < N; i++) { a = Math.min(a, X[i]); b = Math.max(b, X[i]); c = Math.min(c, Z[i]); d = Math.max(d, Z[i]); } return [a, b, c, d]; }
