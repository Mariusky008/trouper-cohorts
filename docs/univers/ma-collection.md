# 🏙️ Ma collection

Décidé par le propriétaire le 31 décembre 2026 (« parfait »), d'après la maquette
https://claude.ai/artifact/Yae2E9a2t2XGrv8q1NZ4Vo. Sa demande : « sur les différentes pages on a pas suffisamment accès à nos
mini moi pour montrer à nos utilisateurs ou en acheter ou en créer […] un endroit où on peut voir notre collection, la faire
grandir ».

## Ce qu'on voit

- **L'onglet Mini-moi s'ouvre sur un immeuble la nuit.** Une pièce par Mini-moi : allumée, il est à lui ; dans le noir, sa
  silhouette attend. Étages : Toi, Agrandir (ou « Tes trouvailles » : ceux qu'il a inventés ou pris), Les rôles, Pour rire, Le
  Super. Un étage plein s'allume en vert : « Au complet ! ». Celui qu'on voit partout est entouré de jaune.
- **« En inventer un » et « Tout le catalogue » sont deux pièces** : elles mènent à la création et à la pile qu'on fait glisser
  (`onglet-mini-moi.md`). Sans personne au catalogue, sa pièce n'est pas là.
- **De près** : toucher une pièce. Il est à lui : « Le montrer partout », « Créer une scène avec lui ». Sinon : son prix, l'essai
  d'un jour pour ceux « pour rire », ou les façons gratuites. Deux flèches vont au voisin.
- **Il vient d'arriver** : « Voir mes Mini-moi » ramène à l'immeuble, sa fenêtre s'allume, il tombe à sa place, « On est 5 ! ».
- **Le même bouton partout** (`BoutonCollection` : ses visages et un « + »), en haut à droite de Messages et de Moi ; dans une
  conversation, sur un téléphone, il passe sous le nom de l'ami, pour que ce nom reste lisible.
- **« Changer »** (dans une conversation, sur Moi, ou en touchant son Mini-moi sur le muret) ouvre « Qui s'assoit ? ». Dans une
  conversation, un Mini-moi qu'il n'a pas s'y assoit le temps de voir, sans que l'ami le voie et sans rien payer : « Non », ou « Le
  garder », puis « Retrouver Élodie ». Ailleurs, on le voit de près dans l'immeuble.
- **Sur Moi**, l'immeuble vu de loin.

## À savoir

- Rien ne change dans les prix, les crédits, ni les achats : tout passe par `facons`, `payer`, `cadenas` (`petit.tsx`).
- Un Mini-moi inventé, ou pris au catalogue, est une émoticône : il s'envoie, mais ne s'assoit pas et ne se montre pas partout.
- Tant qu'il n'est pas à lui, on montre le costume sans visage : aucune image n'est générée pour l'essai.
- Les mots de la pièce ne passent jamais sur ses pieds.
- L'écran « Qui joue ton rôle ? » est remplacé par « Qui s'assoit ? ».
- Code : `src/app/m/collection.tsx`, `src/app/m/crees.tsx` (`vueDuDepart`), essai `scripts/navigateur/mini-collection.mjs`.
