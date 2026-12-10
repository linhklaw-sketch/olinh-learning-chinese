/* Sổ lớp – cho phép mở app khi không có mạng.
   Mỗi lần cập nhật bài mới, đổi số phiên bản dưới đây (v1 → v2…) rồi tải lên lại. */
const VERSION = "so-lop-v1";
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Trang chính: có mạng thì lấy bản mới, mất mạng thì dùng bản đã lưu
  // Trang chính: mở ngay bản đã lưu cho nhanh, đồng thời tải bản mới ở nền cho lần mở sau
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    const update = fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put("index.html", cp)); } return r; });
    e.respondWith(caches.match("index.html").then(hit => hit || update).catch(() => update));
    e.waitUntil(update.catch(() => {}));
    return;
  }
  // Font chữ và các file khác: dùng bản đã lưu, chưa có thì tải về rồi lưu lại
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  })));
});
