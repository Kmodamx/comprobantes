// Guarda la pantalla para que la app abra rápido y recibe lo que se comparte desde otras apps.
// Los datos nunca se guardan aquí: siempre se piden al script.
const CAJA = 'pantalla-5', ENTRADA = 'compartidos';
const BASE = ['./', 'manifest.webmanifest', 'icono-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(l => Promise.all(l.filter(k => k !== CAJA && k !== ENTRADA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), aqui = new URL('./', self.location).pathname;
  if (u.origin !== location.origin || !u.pathname.startsWith(aqui)) return;
  if (e.request.method === 'POST' && u.pathname === aqui + 'compartir') return e.respondWith(recibir(e.request));
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;
  // Abre al instante con la pantalla guardada, sin esperar al internet; la nueva se baja aparte y sale en la siguiente apertura
  const nueva = fetch(aqui, { cache: 'no-cache' }).then(async r => { if (r.ok) await (await caches.open(CAJA)).put('./', r.clone()); return r; });
  e.waitUntil(nueva.catch(() => {}));
  e.respondWith(caches.match('./', { cacheName: CAJA }).then(g => g || nueva));
});
// ───── Avisos ─────
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.t || 'Comprobantes', { body: m.b || 'Abre la app para ver los detalles.', icon: 'icono-192.png', badge: 'insignia-96.png', tag: m.g || 'aviso', renotify: true, data: { u: m.u || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = (e.notification.data || {}).u || '';
  if (u.startsWith('https://script.google.com/')) return e.waitUntil(self.clients.openWindow(u));
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const a = l.find(c => new URL(c.url).pathname === new URL('./', self.location).pathname);
    return a ? a.focus() : self.clients.openWindow('./');
  }));
});
async function recibir(req) {
  try {
    const l = (await req.formData()).getAll('archivos').filter(f => f && f.size);
    await caches.delete(ENTRADA);
    const c = await caches.open(ENTRADA);
    await Promise.all(l.slice(0, 12).map((f, i) => c.put('./compartido/' + i, new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nombre': encodeURIComponent(f.name || 'comprobante') } }))));
  } catch (e) {}
  return Response.redirect('./?compartido=1', 303);
}
