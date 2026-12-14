# 📍 « Ma vidéo » qui comprend la scène

Décidé le 13 décembre 2026 par le propriétaire, après une étude (figurine vraiment 3D) puis un essai sur Élodie et Kilian
(https://claude.ai/artifact/68eu72h3pXQZzSizcy2rR1). Maquette : https://claude.ai/artifact/6An6ZQ2YoqwA9T6nShpHiN.

## L'idée

Dans « ＋ Créer › 🎥 Ma vidéo », on filme d'abord sans figurine. Le téléphone comprend ce qu'il voit (une rue où l'on
marche, un canapé, une table vue d'en haut) et pose la figurine **avec le rush qui va avec** : elle trottine devant,
recule en parlant, s'assoit, parle depuis la table. Pas de 3D pour l'instant : la scène choisit le rush (voie 2D).
La 3D (étude du 13 décembre) reste pour plus tard.

## Les décisions

- **(13 décembre 2026 au soir) À la main par défaut, l'IA en option** : on touche 🚶 Je marche, 🛋️ Siège ou ☕ Table
  (immédiat, gratuit), et on pose sa figurine au doigt. « 👀 Regarde pour moi » appelle l'analyse seulement si on le
  touche. Maquette : https://claude.ai/artifact/6An6ZQ2YoqwA9T6nShpHiN.

- **Le visage doit être parfait** : on ne génère jamais la figurine elle-même, on n'utilise que ses rushes.
- **Six rushes du lieu offerts à tous**, avec les douze de la mini-série (≈ 0,46 $ de plus par figurine, plus trois
  images de base). Ils sont dans `src/lib/direct/rushes-du-lieu.ts`.
- **(14 décembre 2026, décidé par le propriétaire) À la demande** : les six rushes du lieu et leurs trois images de base ne
  se tournent plus d'office. Ils partent à la première ouverture de « Ma vidéo » (`/api/direct/mes-rushes?lieu=1` pose
  `<h>/serie/lieu-demande.json`, puis la fabrique avance). Ceux qui ne s'en servent jamais ne coûtent rien.
- **Ce que l'essai a appris** : caméra fixe dans le rush (sinon effet de tapis roulant), figurine gardée à la même taille
  et pas réglé sur la vitesse du sol (plafond 1,3×) ; « recule » = marcher vers la caméra joué à l'envers ; s'asseoir sur
  un cube peint du vert du fond (« s'assoit » = « se lève » joué à l'envers) ; une table se filme d'en haut ; un objet
  du premier plan (table basse) repasse devant les pieds.
- **Durée : 60 s au plus.** Les actions s'enchaînent : un bouton touché à la seconde N démarre l'action là.
- **La rangée d'actions** a trois groupes : *Le lieu* (les six, grisés s'ils ne vont pas avec la caméra), *Tes
  réactions* (les douze), *Tes packs* (cadenas vers la boutique si le pack n'est pas acheté).
- **La voix** : la bulle se modifie, et l'on parle avec sa vraie voix ; le rush « parle » tourne tant que le micro
  entend la voix. **Pas de synchronisation des lèvres** (trop chère pour l'instant). Jamais de voix de synthèse.
- **L'analyse de la scène** : `gemini-2.5-flash` est fermé aux nouveaux comptes ; l'essai a utilisé
  `gemini-3.8-flash` (réflexion basse, 7 à 8 s, juste). `gemini-3.5-flash-lite` est rapide mais se trompe.
- Toute dépense de génération attend l'accord du propriétaire (nombre et coût annoncés avant).

## Les lots

| Lot | Contenu | État |
| --- | --- | --- |
| L1 | La fabrique tourne les six rushes du lieu avec les douze (bases cube, vue d'en haut, au loin) | fusionné (#542) |
| L2 | L'analyse de la scène (le lieu, la surface, où poser la figurine, trois répliques) | fusionné (#543) |
| L3 | « Ma vidéo » : le lieu choisi à la main, la rangée en trois groupes, les rushes du lieu joués, « 👀 Regarde pour moi » | fusionné (#544) |
| L4 | Ce qui passe devant ses pieds, peint au doigt (caméra immobile) | codé |

## L1 : la fabrique (`rushes-serveur.ts`, `/admin/humain/rushes`)

- Trois nouvelles images de base : `cube` (assise sur un cube vert, depuis `debout`), `haut` (vue en plongée, depuis
  `debout`), `loin` (la figurine `debout` réduite à 34 % de la hauteur, pieds à 55 %, sans génération).
- Les six rushes (`lieu-*`) se tournent après les douze, dans le même passage ; « ↺ Refaire » marche pour eux et pour
  les nouvelles bases (refaire une base refait ce qui en dépend).
- Rien ne se dépense sans l'administrateur : c'est lui qui lance la fabrique, figurine par figurine.

## L2 : l'analyse de la scène (`scene-filmee.ts`, `scene-filmee-serveur.ts`, `POST /api/direct/scene-filmee`)

- Le téléphone envoie **trois images JPEG** de la vidéo (jamais la vidéo). Rien n'est gardé, ni les images ni la réponse.
- Le modèle (`SCENE_FILMEE_MODEL`, sinon `gemini-3.8-flash` en réflexion basse, clé `GEMINI_API_KEY`) répond en JSON :
  ce qu'elle voit, la caméra (fixe ou qui avance), la surface, la zone libre, la lumière, trois répliques, des alertes.
- **Le rush ne vient jamais du modèle** (l'essai : une table vue d'en haut lui donnait « assis qui parle ») : il se déduit
  de la caméra et de la surface (`rushesPossibles`) ; les autres rushes du lieu sont grisés.
- Les répliques passent le filtre des mots, 12 mots au plus, sans « exemple » ni accord en genre (sinon retirées).
- **20 analyses par personne et par jour** (`ANALYSES_PAR_JOUR`) : au-delà, on pose sa figurine soi-même. C'est la seule
  dépense de ce lot, et seulement quand quelqu'un s'en sert (lot L3).
- Alertes : visages reconnaissables, enfant filmé, alcool, lieu sensible : une phrase de conseil, rien n'est bloqué.

## L3 : dans la caméra de « ＋ Créer » (`essai-video/studio.tsx`)

- La caméra reste celle d'aujourd'hui : on filme en direct, sa figurine posée au doigt (un doigt la déplace, deux la
  pincent), sa vraie voix, 60 s au plus. Un plan touché pendant qu'on filme démarre à cette seconde-là.
- Au-dessus de la rangée : 🚶 Je marche · 🛋️ Siège · ☕ Table · 👀 Regarde pour moi. Le lieu touché met le premier rush
  du lieu qui va avec ; les autres rushes du lieu sont grisés (`rushesPossibles`).
- La rangée a trois groupes (`GROUPES_PLANS`) : *Le lieu*, *Tes réactions* (les douze), *Tes packs* (les packs pas
  achetés portent un 🔒 et mènent à la boutique ; « Sans filtre » n'y est pas). `/api/direct/mes-rushes` rend aussi les
  six rushes du lieu et `packs` (ses packs achetés).
- Les rushes du lieu se jouent comme dans l'essai : à l'envers en calant la vidéo image après image (le téléphone ne lit
  pas à rebours) ; à taille constante en mesurant, à chaque image, la boîte de ce qui reste après le détourage ; « s'assoit »
  joué une fois, puis « parle sur le siège » en boucle. Quand sa voix parle : assise, elle parle sur le siège ; sur une
  table, elle parle vue d'en haut ; en marchant, elle continue de marcher.
- Le montage « Avec mes rushes » ne montre pas les rushes du lieu.
- Pas fait : le pas réglé sur la vitesse du sol (l'essai l'avait fait à la main), à mesurer sur iPhone d'abord.

## L4 : ce qui passe devant ses pieds (`studio.tsx`, bouton ✋)

- Sans modèle de profondeur (fal.ai, MoGe-2 : une dépense par vidéo, et rien ne tourne assez vite sur un téléphone) : on
  peint au doigt ce qui doit rester devant elle (le bord d'une table, un accoudoir). À chaque image, ces pixels-là de la
  caméra repassent par-dessus sa figurine. C'est ce que l'essai avait fait à la main pour la table basse.
- Seulement caméra immobile : grisé avec « 🚶 Je marche ». « Effacer » remet tout ; « C'est bon » revient au réglage de
  la figurine au doigt. Le masque se voit en rose transparent pendant qu'on peint, jamais dans la vidéo.
- Plus tard, si le propriétaire le veut : la profondeur calculée (une dépense par vidéo, à chiffrer).
