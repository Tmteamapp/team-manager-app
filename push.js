// สะพานระหว่างแอป (Dart) กับ Web Push ของเบราว์เซอร์ ใช้ใน lib/services/push_backend_web.dart
(function () {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  // เปิดจากการแตะแจ้งเตือน: จำงานที่ต้องเปิด แล้วเอาออกจากที่อยู่เว็บ
  let open = '';
  const q = new URLSearchParams(location.search);
  if (q.has('open')) {
    open = q.get('open');
    q.delete('open');
    const s = q.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }

  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const reg = ok ? navigator.serviceWorker.register('push-sw.js').catch(() => null) : null;
  // รอจนตัวรับพร้อมใช้งาน (เปิดเว็บครั้งแรกต้องติดตั้งก่อน)
  const ready = async () => ((await reg) ? navigator.serviceWorker.ready : null);
  const sameKey = (sub, key) => {
    const k = sub.options && sub.options.applicationServerKey;
    if (!k) return true;
    const a = new Uint8Array(k), b = bytes(key);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  };

  window.tmPush = {
    // install = iPhone ที่ยังไม่ได้เพิ่มแอปไปหน้าจอโฮม
    state: () => (ios && !installed ? 'install' : !ok ? 'unsupported' : Notification.permission),
    // ต้องเรียกจากการแตะปุ่มโดยตรง (iPhone บังคับ) จึงขอสิทธิ์เป็นอย่างแรก
    ask: async () => (ok ? Notification.requestPermission() : 'denied'),
    subscribe: async (key) => {
      const r = await ready();
      if (!r) return '';
      let sub = await r.pushManager.getSubscription();
      if (sub && !sameKey(sub, key)) {
        await sub.unsubscribe();
        sub = null;
      }
      sub = sub || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
      return JSON.stringify(sub);
    },
    unsubscribe: async () => {
      const r = await ready();
      const sub = r && await r.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
      return '';
    },
    takeOpen: () => { const o = open; open = ''; return o; },
    listen: (onOpen, onPush) => {
      if (!ok) return;
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (!e.data) return;
        if (e.data.tm === 'open') onOpen(e.data.target || '');
        if (e.data.tm === 'push') onPush();
      });
    },
  };
})();
