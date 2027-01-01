// Çevrimdışı önbellek
const ONBELLEK = 'col-yarisi-2eb0156bcd';
const DOSYALAR = ["./", "./index.html", "./oyun.js", "./grafik.js", "./jet.html", "./jet.js", "./jet-dunya.js", "./jet-goruntu.js", "./kamyon.html", "./kamyon.js", "./kamyon-goruntu.js", "./kamyon-nesne.js", "./ortak.js", "./stil.css", "./GLTFLoader.js", "./BufferGeometryUtils.js", "./three.module.min.js", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./doku/bulut.webp", "./doku/catlak.webp", "./doku/deri.webp", "./doku/kaya.webp", "./doku/ruzgar.webp", "./doku/toz.webp", "./model/arac.glb", "./model/cevre.glb", "./model/jet.glb", "./model/kamyon.glb", "./model/motor.glb", "./model/solucan.glb", "./ses/arti.mp3", "./ses/eksi.mp3", "./ses/kaceder.mp3", "./ses/n1.mp3", "./ses/n10.mp3", "./ses/n2.mp3", "./ses/n3.mp3", "./ses/n4.mp3", "./ses/n5.mp3", "./ses/n6.mp3", "./ses/n7.mp3", "./ses/n8.mp3", "./ses/n9.mp3", "./ses/olsun.mp3", "./ses/ovgu2.mp3", "./ses/ovgu3.mp3", "./ses/ovgu4.mp3", "./ses/ovgu5.mp3"];
self.addEventListener('install', e => e.waitUntil(caches.open(ONBELLEK).then(c => c.addAll(DOSYALAR.map(d => new Request(d, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('col-yarisi-') && x !== ONBELLEK).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(ONBELLEK).then(async c => (await c.match(e.request, {ignoreSearch: true})) || fetch(e.request).catch(() => c.match('./index.html'))));
});
