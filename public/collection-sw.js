// 🔔 LE SERVICE WORKER DE CLIKME (`/collection`) — le lot 3, 7 novembre 2026.
//
// SON SEUL TRAVAIL : AFFICHER LE MÈME DU JOUR (vers 11 h 30) et le « C'est réglé ! » qui le précède, envoyés par
// `lib/direct/appli-collection-serveur.ts`, puis ouvrir l'appli dessus quand on touche la notification.
//
// À LA RACINE DU SITE, MAIS SA PORTÉE EST `/collection` : un fichier rangé dans `/collection/` ne pourrait pas couvrir la
// page `/collection` elle-même (sans barre finale), et il ne pourrait donc pas la ramener au mème du jour quand on touche
// la notification. Les autres appareils du site ont les leurs (`/sw.js` pour l'Espace Pro, `/autour-de-moi/sw.js`).
//
// IL NE MET RIEN EN CACHE : une appli qu'on modifie plusieurs fois par jour ne doit jamais servir la version d'hier.
// (l'audit UX du 28 novembre 2026, lot 5b) Il intercepte une seule chose : l'ouverture d'une page de l'appli. Elle part
// au réseau comme avant ; si le réseau ne répond pas (hors ligne), il montre « Pas de connexion », écrite ici même,
// avec « Réessayer » — au lieu de la page d'erreur du navigateur.
//
// TOUJOURS UNE NOTIFICATION, même quand l'appli est ouverte : sur iPhone, un message reçu sans notification affichée
// peut coûter l'abonnement.
self.addEventListener("install", () => self.skipWaiting());

const PAGE_HORS_LIGNE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Pas de connexion · ClikMe</title>
<style>body{margin:0;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px 20px;box-sizing:border-box;text-align:center;color:#FFF4E6;font-family:Poppins,system-ui,sans-serif;background:radial-gradient(90% 60% at 50% 0%,#2C0C25,#12040E 70%)}
.l{margin:0 0 16px;font-weight:900;font-size:22px}.l b{color:#FF2E9A}h1{margin:0;font-size:24px;font-weight:900}p{margin:0;max-width:320px;color:#E9D6DF;font-size:15px;line-height:1.5}
button{min-height:50px;margin-top:10px;padding:0 26px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px}</style></head>
<body data-hors-ligne><p class="l">Clik<b>Me</b></p><p style="font-size:52px;margin:0">📡</p><h1>Pas de connexion</h1>
<p>ClikMe a besoin d’Internet pour te montrer tes proches et tes salons. Vérifie ton Wi-Fi ou tes données mobiles.</p>
<button type="button" onclick="location.reload()">Réessayer</button></body></html>`;

// ⏳ L'OUVERTURE SANS ÉCRAN BLANC (10 décembre 2026, le propriétaire : « à la première connexion, un écran blanc qui dure
// longtemps avant d'arriver sur l'application ; sur Facebook ou YouTube, je n'ai pas cet écran blanc pendant 5 ou 6
// secondes »). Mesuré ce jour-là : quand le serveur dort, sa première réponse met 4 s à partir (6,7 s en tout) ; tant qu'elle
// n'est pas là, le téléphone n'a RIEN à peindre, d'où le blanc (l'écran d'ouverture de `ouverture.tsx` arrive AVEC elle).
//
// Alors, pour l'ouverture de l'appli (`/collection`, en GET) : ce fichier demande la page au serveur TOUT DE SUITE, et
// répond aussitôt, sans attendre, par COQUILLE — le fond de l'appli, « ClikMe » et ses trois points, les mêmes que
// `ouverture.tsx` — qui se peint en un instant. La coquille recharge aussitôt la même adresse (`reload`,
// pas `replace` : avec un `#…`, ce ne serait qu'un saut dans la page) : cette seconde demande reçoit
// la réponse déjà en route (aucun aller-retour de plus), et la coquille reste à l'écran jusqu'à ce que l'appli la remplace.
// Rien n'est mis en cache : la page vient toujours du serveur, la version du jour.
const COQUILLE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#12060F"><title>ClikMe</title>
<style>html,body{margin:0;height:100%;background:#12060F}body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#FFF4E6;font-family:Poppins,system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(100% 38% at 50% 0%,rgba(255,46,154,.22),transparent 72%),linear-gradient(180deg,#1E0C18,#12060F 40%)}
b{font-size:34px;font-weight:900;letter-spacing:-.02em;animation:s 1.6s ease-in-out infinite}b i{font-style:normal;color:#FF2E9A}
span{display:flex;gap:8px}span i{width:9px;height:9px;border-radius:50%;background:#FF2E9A;opacity:.35;animation:p 1s ease-in-out infinite}span i:nth-child(2){animation-delay:.15s}span i:nth-child(3){animation-delay:.3s}
@keyframes p{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:1;transform:scale(1.35)}}@keyframes s{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}</style></head>
<body data-coquille aria-busy="true"><b>Clik<i>Me</i></b><span aria-hidden="true"><i></i><i></i><i></i></span>
<script>(function(){var k="clikme-coquille",t=Date.now(),a=0;try{a=+sessionStorage.getItem(k)||0;sessionStorage.setItem(k,String(t))}catch(e){}
function go(){if(t-a<8000){var x=new URL(location.href);x.searchParams.set("direct","1");location.replace(x.href)}else location.reload()}
requestAnimationFrame(function(){setTimeout(go,0)})})()</script></body></html>`;

/** Les pages déjà demandées au serveur pendant que la coquille se peint (adresse → réponse en route). */
const enRoute = new Map();
/** (la coquille vient d'être servie pour cette adresse : la demande suivante va au serveur, jamais une seconde coquille) */
const coquilleServie = new Map();

const horsLigne = () => new Response(PAGE_HORS_LIGNE, { headers: { "content-type": "text/html; charset=utf-8" } });

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.mode !== "navigate") return;
  const url = new URL(req.url);
  // (`?direct=1` : la coquille vient déjà de se montrer sans que la page arrive — ce fichier a pu être endormi entre les
  // deux — : cette fois, on va droit au serveur, jamais une boucle)
  const ouverture = req.method === "GET" && url.origin === self.location.origin && url.pathname === "/collection" && !url.searchParams.has("direct");
  if (!ouverture) {
    event.respondWith(fetch(req).catch(horsLigne));
    return;
  }
  const cle = url.origin + url.pathname + url.search;
  const attendue = enRoute.get(cle);
  if (attendue) {
    enRoute.delete(cle);
    event.respondWith(attendue.catch(() => fetch(req)).catch(horsLigne));
    return;
  }
  const servie = coquilleServie.get(cle);
  if (servie && Date.now() - servie < 20000) {
    coquilleServie.delete(cle);
    event.respondWith(fetch(req).catch(horsLigne));
    return;
  }
  const reponse = fetch(req);
  enRoute.set(cle, reponse);
  coquilleServie.set(cle, Date.now());
  // (le fichier reste éveillé tant que la page est en route ; elle est oubliée après 30 s si personne ne l'a prise)
  event.waitUntil(
    reponse
      .catch(() => undefined)
      .then(() => new Promise((ok) => setTimeout(ok, 30000)))
      .then(() => {
        if (enRoute.get(cle) === reponse) enRoute.delete(cle);
      }),
  );
  event.respondWith(new Response(COQUILLE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(d.title || "ClikMe", {
      body: d.body || "",
      icon: "/direct/icone-autour-512.png",
      ...(d.tag ? { tag: d.tag, renotify: true } : {}),
      data: { url: d.url || "/collection" },
    }),
  );
});

// L'APPUI OUVRE L'APPLI SUR LE MÈME DU JOUR : la fenêtre déjà ouverte si elle existe (elle va à `#jour`), sinon une nouvelle.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const cible = new URL((event.notification.data && event.notification.data.url) || "/collection", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (liste) => {
      const ouverte = liste.find((c) => new URL(c.url).pathname.startsWith("/collection"));
      if (!ouverte) return self.clients.openWindow(cible);
      const c = (await ouverte.focus().catch(() => null)) || ouverte;
      try {
        await c.navigate(cible);
      } catch {
        /* une page que ce fichier ne contrôle pas encore : elle est au premier plan, c'est déjà ça */
      }
      return undefined;
    }),
  );
});
