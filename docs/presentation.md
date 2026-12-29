# La présentation jouable du petit ClikMe (investisseurs)

Demandée par le propriétaire le 28 décembre 2026 : le lien d'un artifact n'était « pas beau du tout » dans WhatsApp, et il a des
investisseurs qui parlent anglais ou espagnol.

- **Adresses** : `clikme.fr/presentation/fr`, `/en` (et `/an`), `/es` ; `/presentation` seul ouvre le français. Pages
  statiques, `public/presentation/`, réglées dans `next.config.ts`. Hors de Google (`noindex`), sans lien ailleurs.
- **Le français est la source** : `index.html`, `jeu.js`, `vivre.js` (et `fenetres.js`, `dessins.js`, `style.css`, communs).
- **L'anglais et l'espagnol sont fabriqués** : `en.html`, `jeu.en.js`… ne se modifient jamais à la main. On change le français,
  puis sa ligne dans `outils/presentation/textes.txt` (français | anglais | espagnol), puis
  `node outils/presentation/traduire.mjs`. Une phrase oubliée arrête le script, et la CI vérifie que tout est à jour.
- **Les mots** : « Mini-moi » reste « Mini-moi » dans les trois langues ; anglais britannique ; espagnol d'Espagne, « usted » pour
  l'investisseur, « tú » entre Kilian et Élodie. €5,000 en anglais, 5.000 € en espagnol.
- **L'aperçu dans WhatsApp** : `apercu.jpg`, `apercu-en.jpg`, `apercu-es.jpg` (1200 × 630, moins de 300 Ko), photographiées à partir de
  `outils/presentation/apercu/*.html`. WhatsApp garde longtemps une image : pour en changer, changer aussi son nom.
- **« Prendre ma place »** ouvre `/m` avec un code gratuit (`SA_PLACE`, dans `jeu.js`). L'appli derrière est en français.
- **La fin (29 décembre 2026, données par le propriétaire)** : à l'écran il s'appelle Jean-Philippe Roth ; sept entreprises dans la tech ; un
  prêt sur 2 ans à 4 % ou 2 % de la société, pour 5 000 € ; 10 000 € de plus au 3e mois. La levée de 300 000 € vient du business plan.
- **L'étape 12** joue le vrai jeu du Super Mini-moi : `super.js` est tiré de `src/app/m/super-jeu.ts` par
  `outils/presentation/super/moteur.mjs`, avec des planches d'images détourées (`planches.py`). Ne pas le modifier à la main.
- **L'essai** : `scripts/navigateur/presentation.mjs`.
