// 🔔 LE SERVICE WORKER DU PETIT CLIKME (`/m/…`, `docs/univers/album.md` § 19) : il affiche « Élodie t'a écrit », envoyé par
// `lib/direct/mini-notif-serveur.ts`, et ouvre la bonne conversation quand on touche la notification. Rien d'autre : ni cache,
// ni pages interceptées.
//
// À LA RACINE DU SITE, MAIS SA PORTÉE EST `/m/`. Celui de l'ancienne appli reste à part (`/collection-sw.js`).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const fenetres = () => self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => l.filter((c) => new URL(c.url).pathname.startsWith("/m/")));

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    /* (illisible : une notification quand même, sur iPhone s'en passer peut coûter l'abonnement) */
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(d.title || "ClikMe", {
        body: d.body || "",
        icon: "/direct/icone-autour-512.png",
        ...(d.tag ? { tag: d.tag, renotify: true } : {}),
        data: { url: d.url || "/m#messages" },
      }),
      // (l'appli est ouverte : la conversation se met à jour tout de suite)
      fenetres().then((l) => l.forEach((c) => c.postMessage({ mini: "nouveau" }))),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const cible = new URL((event.notification.data && event.notification.data.url) || "/m#messages", self.location.origin);
  event.waitUntil(
    fenetres().then(async (l) => {
      // (`/m#…` : son petit ClikMe, dont l'adresse secrète n'est que sur son téléphone ; sinon, la page d'une lettre)
      const sienne = cible.pathname === "/m" ? /^\/m\/[\w-]{32}\/?$/ : null;
      const ouverte = l.find((c) => (sienne ? sienne.test(new URL(c.url).pathname) : new URL(c.url).pathname === cible.pathname));
      if (!ouverte) return void (await self.clients.openWindow(cible.href));
      await ouverte.focus().catch(() => undefined);
      ouverte.postMessage({ mini: "ouvrir", ou: cible.hash });
    }),
  );
});
