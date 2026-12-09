// خدمة تخزين الواجهة (الشبكة أولاً، والتخزين احتياطي) — لا تُخزَّن استدعاءات الـAPI
const C = 'safqa-v1';
const SHELL = ['/', '/styles.css', '/core.js', '/customer.js', '/vendor.js', '/admin.js', '/safqa.js', '/boot.js', '/logo-light.png', '/logo-dark.png', '/ai.png', '/logo-full.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'صفقة', { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', dir: 'rtl', lang: 'ar', tag: 'n' + (d.id || ''), data: { url: d.url || '/notifications' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = '/#' + ((e.notification.data && e.notification.data.url) || '/notifications');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/marketplace-api/') || u.pathname.startsWith('/uploads/')) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('/'))));
});
