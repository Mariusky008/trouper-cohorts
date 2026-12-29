# Le live entre deux Mini-moi : l'essai

Demandé par le propriétaire le 28 décembre 2026 : « je ne suis pas sûr que ça marche très bien, que ça ne bugue pas et que la
bouche soit vraiment synchro ». C'est un ESSAI, pour répondre à ce doute : la page `/essai-live` n'est liée de nulle part,
n'est reliée à rien dans l'appli et n'enregistre rien. Aucune IA, 0 $.

## 1. Ce que fait la page

On choisit un Mini-moi (Kilian ou Élodie, Ange ou Démon), « Lancer le live » ouvre le micro et donne un lien
(`/essai-live?s=<code>`) à ouvrir sur l'autre téléphone. Deux personnes au plus. Le bouton du compteur montre les mesures, et
« Copier les mesures » les donne en texte.

## 2. Comment la bouche suit la voix

- **Elle est lue dans le son qu'on entend, sur le téléphone qui l'entend** (`src/lib/direct/live-bouche.ts`), jamais envoyée à
  part : si le réseau retarde la voix, la bouche est retardée avec elle. Elle attend aussi le haut-parleur (`outputLatency`).
- Force de la voix, premier et deuxième formants : 8 ouvertures × 3 formes (ronde, neutre, étirée). Chaque voix est comparée à
  elle-même (son micro, sa hauteur).
- Les 24 bouches sont tirées de la vraie bouche ouverte du Mini-moi, déformée vers chaque position
  (`outils/essai-live/bouches.py`) et posées à l'endroit où est sa tête sur chaque image de sa vidéo calme.
- La voix sort par une balise `<audio>`, pas par Web Audio : l'annulation d'écho du téléphone en dépend.
- Limite : ce n'est pas une lecture des lèvres. Un « m » ou un « p » très court peut ne pas fermer la bouche.

## 3. La liaison

WebRTC, de téléphone à téléphone (`src/app/essai-live/liaison.ts`). Le canal du direct (Supabase Realtime) sert à se trouver et à
se relier après une coupure. **Pas de relais** : certains réseaux refusent la liaison directe, la page le dit alors.

## 4. Mesuré (28 décembre 2026, deux pages Chrome sur une même machine)

- la bouche filmée arrive environ 30 ms après la même syllabe enregistrée, à 60 images par seconde ;
- réseau coupé 10 s : les deux pages le voient, et se relient en moins d'une seconde quand il revient ;
- l'autre qui part, qui revient avec un autre Mini-moi, un troisième refusé.

**Seul un vrai téléphone le dira** : iPhone, wifi contre 4G, l'écho sans écouteurs, des écouteurs Bluetooth, la chaleur et la
batterie. Écran verrouillé ou autre appli sur iPhone : le micro est suspendu, la page prévient l'autre et essaie de revenir.

## 5. Ce qu'il fallait avant d'en faire une fonction (fait ou réglé au § 6, sauf le relais)

- un relais (TURN), pour les réseaux qui refusent : Cloudflare donne 1 000 Go par mois, puis 0,05 $ le Go ;
- les 24 bouches de CHAQUE Mini-moi : il faut sa prise calme et une image bouche ouverte ;
- les protections, l'appli étant ouverte dès 15 ans (`album.md` § 6.2) : amis acceptés seulement au départ, jamais un inconnu avec
  un 15-17 ans, raccrocher, bloquer et signaler à portée de pouce ;
- des canaux privés : ici, le code du lien suffit pour entrer.

Refaire les images : `python3 outils/essai-live/agrandir.py <sr.onnx> <travail>`, puis
`python3 outils/essai-live/bouches.py <travail> public/essai-live`. Vérifier : `node scripts/verifier-live-bouche.mjs`.

## 6. Dans la messagerie (28 décembre 2026, demandé par le propriétaire : « met le directement dans la messagerie »)

Maquette : https://claude.ai/artifact/TMMXuGb1YU6SetR9Hqc5eN. Le bouton est validé (« parfait ») : petit rond de verre, quatre traits blancs,
**sans mot, sans couleur, sans animation**. Aussi « Se parler en live » dans le « + ».

- **Le parcours** : le bouton, « Tu y vas en qui ? », la proposition arrive dans la conversation (et une notification) ; « Accepter » ou
  « Pas maintenant » ; personne au bout de 75 s : « voulait te parler en live ». Puis les deux Mini-moi en grand, « Une question ? » (la même
  des deux côtés), couper le micro, changer de Mini-moi, raccrocher ; signaler et ne plus être amis dans « … ».
- **La bouche de n'importe quel Mini-moi, sans rien payer** (`mini-bouche.ts`) : le téléphone trouve une fois sa bouche, son menton et ses
  yeux sur l'image (MediaPipe, déjà servi), les garde, puis déforme l'image au rythme de la voix (WebGL). Ni vidéo, ni IA. Lunettes noires :
  il ne cligne pas. Pas de visage trouvé, ou pas de WebGL : il se balance, sans bouger la bouche.
- **Le serveur** (`mini-live-serveur.ts`) range seulement la proposition dans leur conversation. Le code de la rencontre n'est donné qu'à eux
  deux, tant que le live dure. Mêmes règles que les vocaux : amis des deux côtés, jamais un adulte avec un mineur, date de naissance connue.
- **Ce que l'autre téléphone envoie est vérifié** : son image doit être celle d'un Mini-moi de cet ami, dans notre stockage. Elle ne passe
  que par la liaison chiffrée entre eux deux, jamais par l'annonce.
- Le téléphone (micro, voix, coupures, écran allumé) : `essai-live/telephone.ts`, partagé avec l'essai. L'écran : `m/live.tsx`.
- **Pas de relais** : deux réseaux qui se refusent (souvent deux 4G) ne se rejoignent pas, et l'appli le dit (« Essayez tous les deux en
  wifi »). « Copier les mesures » est dans « … ».
- Vérifié par `scripts/navigateur/mini-live.mjs`, deux pages sur le même ordinateur. Pas vérifié : deux vrais téléphones, l'écho, la 4G.
