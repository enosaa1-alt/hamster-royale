/* 햄스터 로얄 — 오프라인 도우미 (서비스 워커)
   - 게임 파일은 항상 인터넷에서 최신 버전을 먼저 받고, 인터넷이 없으면 저장해 둔 걸로 실행해요.
   - 글꼴/PeerJS 같은 외부 파일은 한 번 받으면 저장해 두고 써요. */
const CACHE = 'hamster-royale-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // 게임 페이지: 최신 버전 먼저 → 실패하면 저장본
    const key = req.mode === 'navigate' ? './index.html' : url.pathname;
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
        return res;
      }).catch(() => caches.match(key).then(m => m || caches.match('./index.html')))
    );
  } else if (/(^|\.)fonts\.(googleapis|gstatic)\.com$|^unpkg\.com$/.test(url.hostname)) {
    // 글꼴 · PeerJS: 저장본 먼저
    e.respondWith(
      caches.match(req).then(m => m || fetch(req).then(res => {
        const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
      }))
    );
  }
  // 그 밖의 요청(온라인 연결 서버, 중계 서버)은 건드리지 않아요
});
