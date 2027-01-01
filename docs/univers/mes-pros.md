# « Mes pros » : le menu du jour dans Messages

Décidé avec le propriétaire le 27 décembre 2026. Maquettes validées :
[le comptoir](https://claude.ai/artifact/14Eo1eMcAahffdSEJ8gbPU) (« c'est top ») et
[Messages](https://claude.ai/artifact/QpPV9S9UYJydrCHqEBWw6U) (« ok », le nom « Mes pros » compris : un onglet qui parle de gens,
pas de bons plans).

## 1. L'idée

Le visuel est la vedette de la messagerie. Le pro pose son plat sur le comptoir, entre lui et son client ; le client lève la cloche.
La même scène des deux côtés (`src/app/m/table.tsx`) : ce que le pro prépare est exactement ce que le client reçoit.

Règles de la scène, apprises des versions refusées : les Mini-moi sont **assis au bord d'un vrai objet**, à la même taille, avec leur
ombre ; la photo du plat est **entière et en grand** ; très peu de mots. Le comptoir, la cloche et leurs ombres sont rendus en 3D une
fois pour toutes (`public/mini/table/`) : **aucune génération, 0 $ par envoi**.

## 2. Le pro (`serie/table.tsx`)

« Mon menu du jour », dans ＋ Créer et dans Ma série, pour les métiers où l'on mange (`onYMange`).

1. **Préparer** : la photo du plat (obligatoire), la photo du menu (si on veut), jusqu'à 4 plats avec leur prix (« 14,50 » devient
   « 14,50 € »), et pour quand : ce midi, ce soir, demain midi (ce qui est passé n'est plus proposé).
2. **À qui ?** : ses clients par leur visage, « Tous », et des groupes tirés des vraies visites : les habitués (venus deux fois), les
   nouveaux (moins de 30 jours), pas vus depuis 3 mois. Un groupe se touche, puis on décoche qui on veut.
3. **Qui vient** : les heures et les prénoms arrivent sur l'écran ouvert. « C'est complet » ferme les heures, « Rouvrir » les rend.

Deux menus par jour au plus, pour que les clients gardent les notifications.

## 3. Le client (`m/[jeton]/mes-pros.tsx`)

Messages a deux onglets, « Mes amis » et « Mes pros », seulement pour qui a déjà un pro. Une notification ouvre directement le menu
(`#pro-<id>`). Il touche la cloche, voit le plat, lit le menu en grand, choisit son heure, la change ou l'annule. Le menu disparaît
quand le service est fini.
- **Sur un ordinateur**, la liste et le menu restent à gauche du menu du jour ou des heures libres (30 décembre 2026), comme pour les vidéos.

## 4. Qui peut écrire à qui

- **Seulement ceux qui ont dit oui** : la case de l'avis (« J'accepte de recevoir les cadeaux et les messages de… », jamais cochée
  d'avance), ou l'interrupteur « Choisir qui peut m'écrire ». L'interrupteur l'emporte (`AvisClient.pros`), et « Ne plus rien
  recevoir » l'emporte sur tout.
- Un client **ne sait jamais qui d'autre** a reçu le menu ou vient. Le pro ne voit que des prénoms, et le nombre de cloches levées.
- Un pro ne reçoit rien d'un client qui n'a pas dit oui, ni son prénom.
- « Tout effacer » efface aussi ses réponses (`oublierPros`).

## 5. Où c'est rangé

`serie-pro/<site>/tables/` : `tables.json` (les menus), `<id>/plat.jpg`, `<id>/menu.jpg`, et une réponse par client dans
`<id>/r/<carnet>.json` (jamais deux écritures dans le même fichier). Rien n'est écrit chez le client. Les règles sont dans
`src/lib/direct/mes-pros.ts`, le serveur dans `mes-pros-serveur.ts`.

Une réponse refusée rend 410 ou 409, **jamais 404** : le petit ClikMe prend un 404 pour un carnet effacé.

## 6. Les limites

- Ne touche que les clients qui ont un Mini-moi ; notifiés s'ils ont accepté les notifications, sinon ils le voient en ouvrant.
- Pour un menu, le pro voit les réponses quand son écran est ouvert (pas de notification ; pour les heures libres, un e-mail : § 7).
- Les prix se tapent. Les lire sur la photo du menu demande une IA : chiffrer d'abord, et attendre l'accord du propriétaire.
- « C'est complet » se décide à la main : aucun nombre de places n'est compté.

## 7. Les métiers à rendez-vous : les heures libres

Le même comptoir, dans un cabinet, avec un **réveil** à la place de la cloche (`surRendezVous` : tous les métiers, sauf ceux où l'on
mange et ceux où l'on entre sans rendez-vous, comme un fleuriste ou une boutique).

- **Le pro** (`serie/heures.tsx`), « Mes heures libres » : un jour (sept devant lui), une à six heures d'un toucher, ou « Autre » pour
  14 h 15. Le réveil se règle sur l'heure touchée et sonne. Puis « À qui ? », comme pour le menu.
- **Le client** touche une heure, le réveil tourne, « Je prends 17 h ». Il peut dire « Je ne peux plus venir » : son heure est rendue.
- **Une heure, une personne** : `<id>/h/<heure>.json` ne se crée qu'une fois (sans écrasement), même si deux clients la prennent à la
  même seconde. Le second voit l'heure barrée.
- **Prise au téléphone** : le pro touche une heure libre, elle est barrée chez tous. Il ne peut pas retirer celle d'un client.
- **Le pro est prévenu par e-mail** quand on prend, change ou rend une heure, s'il a donné son adresse dans Compte.
- **Discrétion (métiers de santé)** : jamais dire par qui une heure est prise ; jamais un mot sur la raison ; et la notification ne dit ni
  le nom du pro ni son métier (« Des heures libres t'attendent, demain »), car elle se lit sur un écran verrouillé.

Essai : `scripts/navigateur/mini-mes-heures.mjs`.

## 8. La suite

**« Y aller avec un ami »** : le plat part dans la conversation, une table pour deux. Jamais pour un métier à rendez-vous.

Essai du menu : `scripts/navigateur/mini-mes-pros.mjs`.

## 9. Mon plat en story (1er janvier 2027)

Les clients d'un restaurant sont sur ses réseaux : son menu du jour devient une **story**. Maquette validée par le propriétaire :
https://claude.ai/artifact/CmukGequWKarhsJ4EqT4oA. « Le fait de laisser le choix parmi les trois est très sympa. »

**Décidé par lui : aucune réservation**, ni lien, ni heure à choisir dans la story. Notre rôle est une très belle présentation, faite
facilement et vite. On travaille le rendu, pas des fonctions.

- **Le pro** (`serie/table.tsx`, puis `serie/story.tsx`) : la photo de son plat, le nom, le prix, « Voir mes stories ». Trois stories de
  9 secondes avec le son : **La cloche**, **Gros plan**, **L'ardoise**. « Mettre en story » ouvre le partage du téléphone, « Enregistrer »
  garde la vidéo, « Envoyer à mes clients » mène à « À qui ? » (§ 2).
- **Aucune génération, aucun serveur** : tout est dessiné sur une toile (`serie/story-scene.ts`), 0 € la story, autant qu'il en veut.
- **La vidéo se filme pendant qu'il regarde**, la première fois : un téléphone n'ouvre le partage que juste après le toucher, le fichier
  doit déjà être là. Page cachée : on recommence. Téléphone trop lent (moins de 18 images par seconde) : on refait en 720 points.
- **Son vrai Mini-moi** : ses rushes sur fond vert, mesurés sur leur première image (chaque rush a son cadre) ; sinon son image.
- **Ce qui fait la beauté** : la photo sur toute la hauteur de la scène, sans couture ; la lumière jamais sur le devant du comptoir ; une
  vraie fumée simulée (`public/mini/story/vapeur.webp`) ; rien d'important sous les 200 points du haut et les 130 du bas (Instagram).
- **Le propriétaire de ClikMe** voit la carte en plus de « Mes heures libres », pour l'essayer et la montrer
  (`serie-pro-fondateur-serveur.ts`) : l'adresse de sa série est celle d'un admin, ou sa session d'admin est ouverte. Ses stories
  seulement, rien à envoyer à ses clients. Personne d'autre hors des métiers où l'on mange.
- On n'écrit jamais « fait maison » à sa place : ce mot est réglementé.

Essai : `scripts/navigateur/mini-plat-en-story.mjs`.
