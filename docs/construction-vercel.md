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
- L'appli est grande : plus de 600 pages et routes.

## 3. Ce qui est fait

- **Chaque compilation a son ouvrier** (`experimental.webpackBuildWorker: true` dans `next.config.ts`). Le serveur,
  l'edge et le navigateur se compilent chacun dans un processus qui rend sa mémoire en finissant. Le plugin hors ligne
  reste tel quel.
- **La garde dans la CI** (section 5).

## 4. Les mesures

Le 29 novembre 2026, en local, une construction complète à froid (sans le cache de webpack), sur `main` après #361. On
mesure chaque seconde toute la descendance de `npm run build`.

| Réglage | Pic total | Plus gros processus | Durée | Résultat |
|---|---|---|---|---|
| Avant (un seul processus) | 9,3 Go | 6,6 Go | 4 min 54 | construit |
| `webpackMemoryOptimizations` | 9,9 Go | 6,9 Go | 4 min 39 | construit, sans gain |
| …et Node plafonné à 3 Go par processus | 8,3 Go | 5,3 Go | — | **plante** : mémoire de Node épuisée |
| **Un ouvrier par compilation** (retenu) | **5,8 Go** | 5,6 Go | 4 min 29 | construit |

Ce qui a changé, étape par étape, avec un ouvrier par compilation :
- la compilation du serveur monte à 5,8 Go, puis son ouvrier s'arrête et la mémoire retombe à 0,4 Go ;
- la compilation suivante monte à 3,6 Go, puis retombe à 0,3 Go ;
- la vérification des types monte à 4,3 Go, la fin de la construction à 2,8 Go.

Avant, le même processus gardait tout : 6,6 Go à la fin de la compilation, plus de 9 Go avec la vérification des types.

`webpackMemoryOptimizations` n'apporte rien ici. Plafonner Node (`--max-old-space-size`) fait planter la construction :
ni l'un ni l'autre n'est gardé.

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

## 6. Le stockage des fonctions : rester sous 10 Go

Le 14 décembre 2026, Vercel a prévenu : « You've used all of your included Function Storage » (10 Go en offre
gratuite). Au-dessus, il efface les vieux déploiements tout de suite et peut refuser les nouveaux.

- **Ce qu'il compte** : les fonctions de chaque déploiement qu'il garde. `main` reçoit 10 à 15 fusions par jour, et la
  rétention était de 30 jours : des centaines de déploiements gardés.
- **La rétention** : Marius l'a passée à 1 jour (équipe et projet, Settings › Build and Deployment › Deployment
  Retention Policy). Vercel garde quand même toujours les 3 derniers déploiements de production : on peut revenir en
  arrière.
- **Deux gaspillages, mesurés sur les traces de Next** (`.next/server/**/*.nft.json`) :
  - 32 fonctions emportaient tout `public/` (environ 100 Mo chacune), parce que du code serveur lisait
    `readFileSync(join(process.cwd(), "public", chemin))` avec un chemin calculé. Ce code passe maintenant par
    `lireFichierPublic` (`src/lib/fichier-public.ts`), que le traçage ne suit pas. **Ce qu'une route lit sur le disque
    doit être listé dans `outputFileTracingIncludes`** (`next.config.ts`), sinon le fichier manque en production
    seulement.
  - 178 fonctions emportaient sharp en double (glibc et musl, 17 Mo de trop). La version musl est exclue : Vercel
    tourne sur Amazon Linux (glibc).
- **Résultat** : additionnées route par route, les fonctions passent de 12,3 Go à 6,1 Go par déploiement ; la plus
  grosse de 142 Mo à 40 Mo.
- **La garde dans la CI** : `node scripts/verifier-traces.mjs`, après la construction. Il écrit le bilan dans le
  résumé (« 📦 Ce que les fonctions emportent ») et échoue si une fonction emporte plus de 30 Mo de `public/` ou sharp
  pour musl.

## Une page en ligne sans ses couleurs (2 janvier 2027)

`/essai-chasse` est partie en ligne avec du texte blanc sur beige : ses classes Tailwind manquaient dans la feuille de style. Le cache de webpack,
que Vercel garde d'un déploiement à l'autre, ne voit pas changer `globals.css` quand une page nouvelle apporte ses classes, et ressert
l'ancienne feuille. Reproduit en local : construire, ajouter la page, reconstruire avec le cache. `scripts/styles-toujours-frais.cjs`
refait cette feuille à chaque construction ; le reste du cache est gardé. Après une mise en ligne, `scripts/verifier-classes-en-ligne.mjs`
cherche les classes d'un dossier dans la vraie page.
