/* Yağmurlu Dağ: görüntü. Oyun kuralları dag.js, yol ve arazi dag-yol.js içinde */
import * as T from './three.module.min.js';
import * as Y from './dag-yol.js';
export const S = new T.Scene(), K = new T.PerspectiveCamera(60, 9 / 16, .25, 2200);
export let R; const V = (x, y, z) => new T.Vector3(x, y, z), sinir = (x, a, b) => Math.max(a, Math.min(b, x));
export const kalite = { olcek: 1 };

/* ---------- yol: boyuna şerit ---------- */
function serit(us, yuk, s0 = Y.BAS, s1 = Y.SON, ad = 2) {
  const n = Math.round((s1 - s0) / ad), m = us.length, P = new Float32Array((n + 1) * m * 3), U = new Float32Array((n + 1) * m * 2), I = [], o = {};
  for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) { const s = s0 + i * ad, u = us[k], q = i * m + k; Y.nokta(s, u, o); P[q * 3] = o.x; P[q * 3 + 1] = yuk ? yuk(s, u, o) : o.y; P[q * 3 + 2] = o.z; U[q * 2] = u; U[q * 2 + 1] = s; if (i < n && k < m - 1) I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function araziYap() {
  const H = 8, [a, b, c, d] = Y.kutu(), p = 480, w = Math.ceil((b - a + 2 * p) / H), h = Math.ceil((d - c + 2 * p) / H), P = new Float32Array((w + 1) * (h + 1) * 3), I = [], q = {};
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = a - p + i * H, z = c - p + j * H, n = j * (w + 1) + i; Y.arazi(x, z, q); P[n * 3] = x; P[n * 3 + 1] = q.y - (q.uz < 24 ? 3 : 0); P[n * 3 + 2] = z; if (i < w && j < h) I.push(n, n + w + 1, n + 1, n + 1, n + w + 1, n + w + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); S.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x46543a })));
}
export function arabaYap(renk) {
  const g = new T.Group(), m = new T.MeshLambertMaterial({ color: renk }), k = new T.MeshLambertMaterial({ color: 0x16181c }), b = (x, y, z, a, e, c, q) => { const o = new T.Mesh(new T.BoxGeometry(a, e, c), q); o.position.set(x, y, z); g.add(o); return o; }; g.rotation.order = 'YXZ';
  b(0, .55, 0, 1.86, .55, 4.4, m); b(0, 1.05, .25, 1.5, .5, 2.1, k); for (const s of [-1, 1]) b(s * .7, .65, 2.22, .35, .14, .05, new T.MeshBasicMaterial({ color: 0xff2010 }));
  const t = []; for (const z of [-1.35, 1.35]) for (const s of [-1, 1]) { const o = new T.Mesh(new T.CylinderGeometry(.33, .33, .24, 18).rotateZ(Math.PI / 2), k), y = new T.Group(); y.position.set(s * .8, .33, z); y.rotation.order = 'YXZ'; y.add(o); g.add(y); t.push(y); } S.add(g); return { g, t, renk: c => m.color.set(c), fren() {} };
}
export function boyut(w, h) { const pr = Math.min(devicePixelRatio || 1, 2) * kalite.olcek; R.setPixelRatio(pr); R.setSize(w, h, false); K.aspect = w / h; K.updateProjectionMatrix(); }
export async function yukle(tuval, ilerle) {
  R = new T.WebGLRenderer({ canvas: tuval, antialias: true }); S.background = new T.Color(0x9aa5ae); S.fog = new T.Fog(0x9aa5ae, 60, 650); S.add(new T.HemisphereLight(0xdde6f0, 0x3a3a30, 2.6));
  const us = [-5.6, -2.8, 0, 2.8, 5.6]; S.add(new T.Mesh(serit(us), new T.MeshLambertMaterial({ color: 0x2c2e31 }))); const q = {}, ken = [5.6, 7, 8.3, 9.5, 11, 13, 16, 20, 26, 32], yk = (s, u, o) => { const a = Math.abs(u); return a < 8 ? o.y - .04 : Y.arazi(o.x, o.z, q).y; }; const km = new T.MeshLambertMaterial({ color: 0x5b5a48 });
  S.add(new T.Mesh(serit(ken, yk), km), new T.Mesh(serit(ken.map(a => -a).reverse(), yk), km)); const bm = new T.MeshLambertMaterial({ color: 0xb9bdc0, side: T.DoubleSide }); for (const i of [-1, 1]) S.add(new T.Mesh(serit([i * 7.2, i * 7.2001], (s, u, o) => o.y + (Math.abs(u) > 7.20005 ? .8 : .45)), bm)); araziYap(); ilerle(1);
}
export function goruntu() { R.render(S, K); }
export function hizOlc() {}
