# La construction sur Vercel : rester sous 8 Go

## 1. Ce qui s'est passé

Vercel, en offre gratuite, construit l'appli sur une machine de 8 Go de mémoire.

- Le 28 novembre 2026 (#354) et le 29 novembre (#360), deux déploiements de production ont échoué en pleine
  construction : « Deployment has failed ».
- Il ne s'agissait ni d'une erreur de code, ni de la taille des fonctions (la plus grosse fait 132 Mo, pour une limite
  de 250 Mo ; voir `next.config.ts`).
- Le déploiement suivant est passé à chaque fois, avec presque le même code : #355 six minutes après #354, #361 après
  #360. Chacun a emporté en ligne ce qui avait échoué avant lui.
- Il ne faut pas relancer un vieux déploiement raté depuis Vercel (« Redeploy ») : il remettrait en ligne un état plus
  ancien de `main`.

## 2. La cause

Mesurée en local, une construction complète montait à **9,3 Go** au plus. Tout compte : Next, ses ouvriers, la
vérification des types.

- **Une seule compilation pour tout.** Le plugin hors ligne (`@ducanh2912/next-pwa`) est désactivé (`disable: true`),
  mais il ajoute quand même un réglage `webpack` à la configuration. Dans ce cas, Next renonce à son ouvrier de
  compilation : il compile le serveur, l'edge et le navigateur à la suite, dans le même processus. Il garde tout en
  mémoire jusqu'au bout.
- **Node garde ses déchets.** Sans plafond, Node laisse grossir sa mémoire tant que la machine en a, et ne nettoie que
  tard.
- L'appli est grande : plus de 600 pages et routes.

## 3. Ce qui est fait

(voir la section 4 pour les chiffres)

## 4. Les mesures

## 5. La garde dans la CI

`scripts/construire-mesure.sh` construit l'appli comme `npm run build`, mesure chaque demi-seconde la mémoire de toute la
construction, et écrit le pic dans le résumé de la CI : « 🏗️ Mémoire de la construction : … ». Au-dessus de la limite
(`CONSTRUCTION_LIMITE_GO`), l'étape échoue. Une hausse se voit ainsi avant que Vercel ne casse.

Pour mesurer en local :

```
node scripts/faux-supabase.mjs &
bash scripts/construire-mesure.sh
```

Si la limite saute :
- regarder ce qui a grossi : une grosse bibliothèque importée côté serveur, beaucoup de nouvelles pages ;
- une bibliothèque lourde utilisée seulement côté serveur peut sortir de la compilation (`serverExternalPackages` dans
  `next.config.ts`) ;
- ne pas monter la limite au-delà de 7 Go : au-dessus, Vercel casse.
