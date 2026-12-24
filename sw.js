// Recibe los avisos aunque la página esté cerrada. No guarda copias de la página.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || "La Escuadra", {body: d.b || "", data: d.u || "/", icon: "/icono.svg", badge: "/icono.svg"}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const u = new URL(e.notification.data || "/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(l => { const c = l[0]; if (c) { c.postMessage({ve: new URL(u).hash.slice(1)}); return c.focus(); } return self.clients.openWindow(u); }));
});
