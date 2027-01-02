/* G-LINE admin service worker — makes the admin installable and receives push */
const CACHE = 'gline-admin-v2';
const SHELL = ['/admin.html', '/admin.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* the admin talks to the API constantly: never serve that from a cache */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then(r => r || caches.match('/admin.html')))
  );
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'G-LINE — إشعار جديد';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    data: { url: data.url || '/admin.html', order: data.order || null },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  /* a new order carries its code, so the tap lands on that order's details */
  const target = data.order ? `/admin.html?order=${encodeURIComponent(data.order)}` : (data.url || '/admin.html');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const base = target.split('?')[0];
      for (const c of list) {
        if (c.url.includes(base)) {
          /* tell the open tab which order to show, then focus it */
          try { c.postMessage({ type: 'open-order', order: data.order || null }); } catch (e) {}
          if (data.order && c.navigate) { c.navigate(target).catch(() => {}); }
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
