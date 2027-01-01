# Le troc entre pros (ClikMe Pro, onglet « Troc »)

Demandé par le propriétaire le 1er janvier 2027 : reprendre l'échange entre commerçants d'octobre 2026 dans ClikMe Pro.
Maquette validée le même jour : https://claude.ai/artifact/9fEyh4LfRXJeLxAgztaVot

## Ce que ça fait

Un restaurateur propose un repas à 30 €. Il glisse les offres des pros de sa ville, tombe sur une coupe à 38 €, la prend sans
sortir d'argent. Il doit alors 38 € **à ses voisins** : il les rend avec ses repas, à qui les veut, pas forcément au coiffeur.

Ce n'est donc pas un troc direct (il est rare que deux personnes se veuillent l'une l'autre le même jour), mais un compte commun.

## Les écrans (`src/app/autour-de-moi/assistante/serie/troc.tsx`)

1. **L'idée**, la première fois : son Mini-moi assis, « On troque ? ».
2. **Son offre** : une photo (obligatoire), ce qu'il propose, son prix normal, combien par mois. Le titre et le prix de départ
   viennent de son métier (`src/lib/echanges/troc.ts`). Une seule offre ; les règles se lisent avant de publier.
3. **L'attente** : le troc d'une ville s'ouvre à 12 pros (`ECHANGES_SEUIL_VILLE`). Les visages déjà là, et « Inviter sur WhatsApp ».
4. **Chez ses voisins** : une carte à la fois, le Mini-moi du voisin assis au bord de sa photo. Droite = je prends (on confirme),
   gauche = je passe. Les boutons et les flèches du clavier font pareil. « Encore 50 € » = ce qu'il peut encore prendre.
5. **C'est à toi !** : les deux Mini-moi, les deux photos qui se croisent.
6. **Mes trocs** : un seul chiffre (« À rendre à tes voisins »), ses codes à montrer, le code d'un voisin à taper, « Un souci ? »,
   ses factures.

La phrase d'un voisin sur sa carte est neutre et fixe (`motDuVoisin`) : on n'invente pas ce que dit un vrai pro.

## Les règles (celles d'octobre 2026, inchangées, `src/lib/echanges/echanges.ts`)

- 50 € d'avance, puis ce qu'on gagne en servant. La valeur n'est gagnée qu'au moment où le code est validé.
- Ce qu'on doit se rend avec son offre, jamais en euros. Tant qu'on doit : ni pause, ni refus.
- Un code vaut 30 jours ; passé ce délai, le montant revient.
- Une facture d'échange se prépare à chaque validation (France). Deux signalements de deux pros différents : l'offre est en pause.

Laissés de côté dans cet onglet, toujours dans le code : la moitié prix, les trois offres, l'accès de l'équipe. La pile ne
montre pas les offres à moitié prix.

## La technique

- La route est celle d'avant, `POST /api/site-internet/pro/echanges`. Ajouté : l'action `minis` (les Mini-moi détourés des pros
  qui ont une offre en ligne, 12 par demande, pour le responsable seulement).
- La page `/bon/<code>`, ouverte par le QR, reconnaît un pro de ClikMe Pro (`CLE_ACCES_COMPTOIR`, `pro: true`) et le renvoie ici.
- Les tables `human_echanges_*` viennent des migrations `20261017120000`, `20261019120000`, `20261020120000`, `20261021120000`,
  `20261022130000`, `20261023120000`, `20261024120000` et `20261025121000`. Sans elles, l'onglet dit « Le troc entre pros ouvre
  bientôt », et rien d'autre ne change.
- Essai : `scripts/navigateur/serie-pro-troc.mjs`.
