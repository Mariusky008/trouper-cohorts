# 🎬 La mini-série de ta bande

## 1. D'où ça vient

Le 10 décembre 2026, le propriétaire trouve que les humeurs deviennent banales. Il veut « inventer une histoire, même
fausse, une excuse pour se voir avec les autres au travers d'un récit », à la manière des micro-séries IA (vidéo
verticale, cliffhangers). La journée d'essais, avec lui :

- maquettes v1 et v2 dessinées (figurines SVG) : jugées « peu modernes » face aux micro-séries, et trop pareilles pour tous ;
- un vrai final en vidéo IA avec les vraies figurines (grosse tête, petit corps, dans un fauteuil) : « les figurines en
  action sont top », mais 2 à 3 € par bande et par semaine, « 100 fois trop cher » ;
- d'où l'idée retenue : **une bibliothèque de rushes muets par figurine, tournés une seule fois, puis des épisodes montés
  sur le téléphone, sans rien générer, avec les vraies voix de la bande.**

Maquette validée (v3.1, 10 décembre 2026, 13 h 16 : « ok ça marche pour moi ») :
https://claude.ai/artifact/FQ5Cp136CmVnhWh6XtQyxH. Les essais vidéo (rushes, épisodes muets, dialogue en champ /
contre-champ) sont dans les fichiers du projet, dossier `mini-serie/`.

## 2. Ce qui est décidé

1. **La figurine prend vie à l'inscription** : une vidéo de bonjour de 4 s en 720p, en boucle sans couture
   (`<FIRST_FRAME>@Image1 <LAST_FRAME>@Image1`). Elle sert sur le profil, la fiche, Ma maison.
2. **Le bonjour se dit avec sa propre voix.** La phrase est écrite en grand dans un cadre « À dire avec ta voix », avec le
   ton et la durée ; 3 phrases au choix (« Salut ! Bienvenue chez moi. », « Hey ! Entre, fais comme chez toi. »,
   « Coucou, c'est moi ! Installe-toi. ») ou la sienne. Les mots s'allument pendant l'enregistrement ; on peut réécouter
   et refaire. Ensuite la phrase passe en sous-titre sous la vidéo. Pas de bulle de BD.
3. **12 rushes muets de 3 s en 360p par figurine**, tournés une fois :
   - de face : hurler, rire, choqué, pleurer de rire, se cacher, faire le malin ;
   - orientés : parler tourné de ¾ vers la gauche, de ¾ vers la droite (accuser du doigt), se lever et partir de dos ;
   - debout (à partir d'une image de base debout, faite une fois) : marcher vers la caméra et s'arrêter, parler debout de
     ¾, partir de dos.
4. **Les têtes de réaction et les 6 poses restent faites en image**, comme aujourd'hui. Essai du 10 décembre : une tête
   tirée d'un rush 360p (≈ 150 px) est floue à la taille des salons ; en 720p elle irait, mais coûterait plus cher que
   les têtes actuelles.
5. **Les répliques sont dites avec la vraie voix de chacun**, enregistrée dans l'appli (la réplique du jour, 3 s, même
   cadre « À dire avec ta voix », avec la scène et le ton). Elles sont posées en doublage sur les rushes muets. **Pas de
   clonage de voix, pas de voix de synthèse.** Une réplique non enregistrée passe en sous-titre seul.
6. **Le montage se fait sur le téléphone** : les plans de chacun coupés au rythme des répliques, en champ / contre-champ
   (l'un tourné vers la droite, l'autre vers la gauche), et en écran partagé (deux rushes côte à côte, au besoin l'un en
   miroir, une barre rose au milieu). Aucune vidéo n'est générée chaque semaine.
7. **La saison est tirée de la vraie semaine de la bande** (« Qui a raison ? », scènes du jour…), pour que deux bandes
   n'aient jamais la même histoire. L'IA n'écrit que du texte : la saison le lundi, les répliques du jour.
8. **La voix off de Pablito** : une bibliothèque de phrases passe-partout (« Vingt minutes plus tôt », « Et puis… »,
   « À suivre… ») enregistrées une fois par le propriétaire (voix ElevenLabs de Pablito, exception du 4 décembre 2026).

## 3. Les coûts (mesurés le 10 décembre 2026)

| Par personne, une seule fois | Coût |
| --- | --- |
| La figurine | ≈ 0,12 $ (estimé) |
| 9 têtes de réaction + 6 poses | ≈ 0,60 à 0,95 $ (estimé) |
| L'image de base debout | ≈ 0,09 $ (≈ 1 450 jetons d'image à 60 $ le million) |
| Le bonjour, 4 s en 720p | 0,29 $ (mesuré) |
| 12 rushes, 3 s en 360p | 0,92 $ (mesuré, ≈ 0,076 $ le rush) |
| **Total** | **≈ 2 à 2,35 $** |

Étalé : 4 rushes à l'inscription, les 8 autres au 7e jour pour ceux qui restent (≈ 0,61 $). Chaque semaine : 0 $ de
vidéo, quelques centimes de texte.

Moteurs : vidéo `gemini-omni-1.2-flash` par l'API Interactions (Veo est fermé dans l'API Gemini), voir
`src/lib/direct/pieces-vivantes-serveur.ts` (`commanderUneVideoGoogle`, `suivreChezGoogle`, aujourd'hui en 720p) ;
image `gemini-3.1-flash-image`. Prix de la vidéo : 12 $ le million de jetons de sortie (3 s en 360p = 5 793 jetons ;
4 s en 720p = 23 168 jetons). La clé `GEMINI_VIDEO_API_KEY` est celle de la production : ses crédits prépayés se sont
épuisés deux fois pendant les essais (erreur 402) ; à surveiller.

Attention au calcul sur Vercel (offre gratuite, `vercel-compte-bloque`) : pas de tâche planifiée qui relit Google en
boucle ; la vidéo est suivie quand le téléphone revient la demander.

## 4. Les questions encore ouvertes (mes réponses par défaut)

- **Qui joue** : la bande seulement ; s'il manque des rôles, les potes IA de la bande les tiennent. *(par défaut)*
- **Une réplique oubliée** : sous-titre seul, l'épisode sort quand même. *(par défaut)*
- **L'heure de l'épisode** : dimanche 20 h, heure de Paris, calculée à la lecture. *(par défaut)*
- **Les 15-17 ans** : répliques choisies parmi celles proposées, pas de texte libre. *(par défaut)*

## 5. Les lots

| Lot | Contenu |
| --- | --- |
| MS1 | La fabrique des rushes : image de base debout, 12 consignes, commande Omni en 360p (et 720p pour le bonjour), suivi à la lecture, rangement `<h>/serie/rushes/<n>.mp4`, page d'admin pour les voir. |
| MS2 | Le bonjour vivant : la boucle sur le profil, le cadre « À dire avec ta voix », karaoké, réécouter / refaire, sous-titre. |
| MS3 | Lundi, la saison : l'intrigue tirée de la semaine de la bande, le casting, les répliques de la semaine (texte IA). |
| MS4 | La réplique du jour : enregistrement 3 s avec le cadre, qui l'a déjà fait dans la bande. |
| MS5 | Dimanche, l'épisode : le lecteur qui enchaîne rushes, voix, sous-titres, champ / contre-champ, écran partagé ; partager. |
| MS6 | La voix off de Pablito : la bibliothèque de phrases (fichiers fournis par le propriétaire). |

Règle des premiers pas (`premiers-pas.md`) : le bonjour vivant dès l'inscription ; la mini-série s'ouvre avec une bande
d'au moins 3 personnes.
