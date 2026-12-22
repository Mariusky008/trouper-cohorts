# La page des investisseurs

Demandée par le propriétaire le 22 décembre 2026 : les quatre épisodes de « 45 secondes pour le convaincre », une question
d'investisseur et un geste après chacun, puis une invitation à lui écrire. Maquette validée avec lui :
https://claude.ai/artifact/WXJ2F2NeUhzzap4xsDY4qp (sources dans les fichiers du projet, `page-investisseur/v2/`).

- **Adresse** : `clikme.fr/investisseur`. Page statique, `public/investisseur/`. Hors de Google (`noindex`), sans lien ailleurs.
- **Un lien par personne** : `clikme.fr/investisseur?i=CODE`. Sa fiche est `public/investisseur/invites/CODE/fiche.json` :
  `{ "nom": "Prénom", "suivi": true, "ep1": true, "ep4": true }`, avec `ep1.mp4` et `ep4.mp4` à côté quand ils sont
  personnalisés. La fiche est lisible par qui a le code : un prénom seulement, et un code qu'on ne devine pas
  (« marc-7k2q », pas « marc »).
- **Sans code** : la page commune ; `?pour=Marc` met seulement le prénom.
- **Remplacer un épisode** : `v/epN.mp4`, vertical 720p, environ 1,5 Mbit/s, `-movflags +faststart`.
- **Le selfie** de l'épisode 3 reste dans le téléphone de l'investisseur.

## Être prévenu quand quelqu'un l'ouvre

- Seulement si la fiche porte `"suivi": true`, quand le propriétaire a prévenu la personne (il les connaît : pas de question à
  l'accueil). « Arrêter et effacer », en bas de la page, supprime tout.
- Un e-mail au premier passage du jour, et un au premier contact du jour (`SITE_NOTIFY_EMAIL`, sinon `ADMIN_NOTIFICATION_EMAIL`,
  par Resend). La liste : `/admin/humain/investisseurs`.
- Gardé : le prénom, les étapes atteintes et leur heure, dans le seau privé (`investisseurs/`). Ni adresse IP, ni appareil.
  Effacé après trois mois sans visite (tâche du soir `direct-cloture`).
- Le lien `?i=essai` sert à essayer l'alerte.
