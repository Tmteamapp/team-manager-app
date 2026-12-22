// รับแจ้งเตือนเบื้องหลังของเวอร์ชันเว็บ (iPhone / คอม) ไม่แคชไฟล์แอป
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (_) {}
  // iPhone บังคับให้แสดงทุกครั้งที่ได้รับ
  e.waitUntil((async () => {
    await self.registration.showNotification(m.title || 'TM', {
      body: m.body || '',
      tag: m.tag || undefined,
      renotify: !!m.tag,
      icon: 'icons/Icon-192.png',
      badge: 'icons/Icon-192.png',
      data: { c: m.c || '', t: m.t || '' },
    });
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of list) w.postMessage({ tm: 'push' });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const target = (d.c || '') + '|' + (d.t || '');
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = list.find((x) => x.url.startsWith(self.registration.scope));
    if (w) {
      w.postMessage({ tm: 'open', target });
      return w.focus();
    }
    return self.clients.openWindow(self.registration.scope + '?open=' + encodeURIComponent(target));
  })());
});
