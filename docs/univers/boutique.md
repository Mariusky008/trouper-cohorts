# La boutique de ta figurine

Décidée le 11 décembre 2026 avec le propriétaire. Maquette validée (« Oui, avec tes recommandations », 11 décembre,
14 h 38) : https://claude.ai/artifact/4JwfE6EgXWwVhxpxRG2Bts

## 1. Ce qui est décidé

- **Les 12 rushes de base restent offerts** (la fabrique, `rushes-serveur.ts`). Sans eux, la scène du jour et les
  passages perdent leur intérêt. On paie ce qui vient en plus.
- **Des packs à thème de 12 rushes, 10 € à vie**, un seul prix pour tous, sans pièces ni jetons : Soirée, Sport, Amour,
  Malade, Fan, et « Sans filtre » (doigt d'honneur, bourré…) réservé aux 18 ans et plus.
- **« Sans filtre » n'existe pas pour les 15-17 ans**, et ses rushes ne sont jamais montrés aux inconnus de « 🌍 Tout le
  monde ». Chaque rush osé est d'abord tourné sur la figurine de test (Google peut refuser, Hailuo en secours).
- **Le sur mesure, offre premium** (le propriétaire : « ces demandes spéciales peuvent être facturées beaucoup plus ») :
  une tenue (Père Noël, marié…) ou une expression écrite par le client. 29 € pour commencer (le prix est à lui), payé
  d'avance, relu par le propriétaire avant le tournage (pas de marque, pas de personne connue, pas d'uniforme officiel,
  rien de déplacé), remboursé si refusé. C'est une nouvelle image de base habillée, puis 12 rushes avec elle.
- **Le paiement passe par Stripe sur le web** (Stripe Checkout), jamais par l'achat intégré d'Apple.
- **Juste après le paiement**, les 12 rushes se tournent tout seuls (la fabrique lancée côté serveur, pas seulement page
  admin ouverte), un par un sous ses yeux ; la cloche 🛎️ prévient ; un rush raté est retourné sans rien payer de plus.
- **La vitrine** : le « 🔥 drop de la semaine » en grand, les packs qui bougent (un rush de chaque pack, détouré sur la
  couleur du pack), la carte or « ✨ Sur mesure », le rush offert du mois.
- **Ce que voient les autres** : « Ce rush vient du pack Soirée » sous le passage d'un ami, avec un lien vers la
  boutique.
- **Les demandes d'expressions** : chacun peut proposer ; les plus demandées deviennent le pack suivant.
- Les aperçus de la vitrine sont de vrais rushes tournés chez Hailuo pour la figurine du propriétaire (Jean Philippe), en attendant celles de Kilian et Elodie refaites au niveau (le 11 décembre, les leurs « ressemblent à des marionnettes »)
  (`public/collection/boutique/`).

Le compte : sur 10 €, il reste ≈ 7 € (TVA 20 % 1,67 € ; Stripe ≈ 1,5 % + 0,25 € ; Google ≈ 0,92 $ les 12 rushes).

## 1 bis. Le pack « 💬 Ça se dit » (13 décembre 2026)

Idée du propriétaire : des expressions qui plaisent aux jeunes, dites par la figurine, dans un pack à 10 €. Maquette validée
le 13 décembre (« parfait ») : https://claude.ai/artifact/Hae4vnkvyTSfYZ4QwuDcqn

- **Les 12** : Y a pas de souci, Okkkkk, Chiche !, C'est une dinguerie, Askip, Grave !, Trop pas, Wesh !, Je meurs,
  C'est chaud, La flemme, Je valide (`PACKS`, `cle: "ca-se-dit"`). Aucune n'est accordée en genre (« Je meurs », jamais
  « Je suis mort »). Rien d'osé : ouvert dès 15 ans.
- **De réserve pour le pack suivant** : Sérieux ?, Pas ouf, En vrai…, Bah ouais, Trop stylé, On se capte ?, Laisse
  tomber, C'est cramé, Tranquille, Big up, Ça passe crème, Malaise ; à trier avec les « 💬 Expressions demandées » (B5a).
- **Comment elle le dit** : le rush reste muet ; la figurine fait le geste et ses lèvres articulent les mots (`dit()` dans
  `boutique.ts`). Le mot est écrit en grosses lettres de BD par le téléphone (rien de plus à générer). En option, sa vraie
  voix, enregistrée une fois par expression. Jamais de voix de synthèse.
- **Dans Découvrir** : quand on réagit à une vidéo, sa figurine lâche l'expression qui va avec (😂 « Je meurs », 😱
  « C'est une dinguerie », 🙄 « Okkkkk ») ; une fois par jour, celle d'un ami qui a le pack, avec « 💬 Ça se dit · voir ».
  Sans le pack, on ne voit que celles des autres : rien n'est tourné pour soi avant l'achat.
- La page d'accueil de la pub Instagram montre déjà les expressions (son propre chantier).
- **Son aperçu** : en attendant un rush tourné pour lui (une dépense, à décider par le propriétaire), celui du pack Fan,
  « C'est une dinguerie » écrit dessus (`motApercu`).

## 1 ter. Le pack « 🎭 Drama » et les douze devenus huit (14 décembre 2026)

Décidé par le propriétaire le 14 décembre 2026 (« Oui », puis le pack « 🎭 Drama » choisi sur la carte) : quatre des douze
rushes de base ne servaient que comme boutons de ＋ Créer et comme second choix de la scène du jour (hurle, pleure de rire,
part de dos, se lève et part). Ils ne sont plus tournés pour une nouvelle figurine (`RUSHES_SORTIS_DE_LA_BASE`,
`rushes-serveur.ts`) ; une figurine qui les a déjà les garde. Ils forment le pack « 🎭 Drama » (12 rushes, 10 €) avec huit
nouveaux : s'évanouit, lève les yeux au ciel, se tape le front, boude, tombe à genoux, fait les cent pas, claque des doigts,
salue comme au théâtre. Économie : ≈ 0,30 $ par nouvel inscrit.

Le pack n'est pas encore en vitrine (`sansApercu`) : son aperçu (`public/collection/boutique/p-drama.mp4`, un rush de la
figurine du propriétaire) reste à tourner, avec son accord (≈ 0,08 $).

## 2. Les lots

| Lot | Ce qu'il fait | État |
| --- | --- | --- |
| B1 | La vitrine `/collection/boutique` (catalogue `lib/direct/boutique.ts`, aperçus détourés, fiche d'un pack), le paiement Stripe Checkout (`/api/direct/boutique`), l'achat noté à son retour (`<h>/boutique/<pack>.json`, vérifié auprès de Stripe) ; le bouton « 🛍️ La boutique » de Ma figurine, montré seulement quand la vente est ouverte (`BOUTIQUE_VENTE=1`) | livré (#521) |
| B2 | La fabrique tourne les rushes des packs achetés (`RUSHES_DES_PACKS`, rangés `<h>/serie/<pack>-<rush>/`, après ses douze), poussée depuis l'appli : la fiche d'un pack acheté redemande toutes les 15 s, et chaque lecture fait avancer la fabrique d'un cran (20 s au moins entre deux, `<h>/boutique/_passage.json`) ; l'écran « Ça tourne ! » | livré (#522) |
| B2b | La cloche 🛎️ quand le pack est prêt, et la fabrique qui avance sans page ouverte (un réveil léger, à peser avec la limite de calcul de Vercel) | à faire |
| B3 | (et, retour du 11 décembre 17 h : les aperçus en 720 de large, la figurine entière dans un cadre 9:16 posé sur la couleur du pack — avant, recadrée et agrandie, elle était floue et faisait « poupée ») Les rushes des packs tournés dans ＋ Créer (le montage « Avec mes rushes » et la caméra : `PLANS_DES_PACKS` après les douze, rendus par `/api/direct/mes-rushes`) ; la tuile « ＋ Plus de rushes » du montage vers la boutique (vente ouverte) | livré (#523) |
| B3b | Les rushes des packs dans la scène du jour et les passages ; « Ce rush vient du pack… » sous un passage | à faire |
| B4 | Le sur mesure : son vœu (140 signes) payé 29 € par Stripe, noté `<h>/boutique/sm/<sm-…>.json` et indexé `_boutique/demandes/` ; relu dans Admin → 🎬 (« ✨ Sur mesure à relire » : Accepter, ou Refuser = remboursement Stripe) ; accepté, la fabrique fait son image de base habillée (`<h>/serie/<sm-…>.png`) puis ses 11 rushes debout avec elle ; « Tes demandes » dans la boutique | livré (#524) |
| B4b | Les rushes du sur mesure dans ＋ Créer | à faire |
| B5a | 💬 Les demandes d'expressions : un champ en bas de la vitrine (60 signes, trois par jour, `<h>/boutique/idees/` et `_boutique/idees/`) ; dans Admin → 🎬, « 💬 Expressions demandées », regroupées et les plus demandées d'abord (choisi le 11 décembre : aucun coût) | livré (#525) |
| B6 | 🪟 En pop-up et en un toucher (12 décembre, marius : « pour trouver la boutique il faut être très fort », « un système de pop-up plutôt que des pages extérieures ») : la vitrine s'ouvre par-dessus l'écran (`boutique/popup.tsx`, `ouvrirLaBoutique()`, `?boutique=<pack | sur-mesure | vide>`, Stripe revient sur `/collection?boutique=…`, l'ancienne adresse y renvoie) ; raccourcis 🛍️ en haut de l'appli, ligne dans « Moi », rond « Boutique » de l'onglet Figurines, « ✨ Ma figurine », « ＋ Plus de rushes » du montage — tous seulement quand la vente est ouverte | en cours |
| E1 | 💬 Le pack « Ça se dit » : ses 12 rushes (geste + lèvres qui articulent, `dit()`), l'expression en lettres de BD sur son aperçu (vitrine, fiche, `MotBD`), et mise d'office dans la bulle quand on choisit le plan dans « Avec mes rushes » (`PLANS_DES_PACKS.mot`) | en cours |
| E2 | 🎙️ Sa vraie voix pour chaque expression (cadre « À dire avec ta voix », une fois), jouée avec le rush partout | à faire |
| E3 | Les expressions dans Découvrir (sa réaction, et celle d'un ami une fois par jour) et dans les réactions sous les publications | à faire |
| B5 | « Sans filtre » (déclarer ses 18 ans, rushes cachés aux inconnus), le rush offert du mois, le drop de la semaine | à faire |

## 3. Pour ouvrir la vente

- `STRIPE_SECRET_KEY` (déjà là pour le programme commando) ; Apple Pay s'active dans le tableau de bord Stripe.
- `BOUTIQUE_VENTE=1` dans Vercel, une fois B2 fusionné (avant, un achat ne donnerait rien).
- Passer Google au Niveau 2 (Niveau 1 ≈ 50 vidéos par jour, soit 4 packs).
