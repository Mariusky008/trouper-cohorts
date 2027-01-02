import type { NextConfig } from "next";
import path from "node:path";
import withPWA from "@ducanh2912/next-pwa";

const config: NextConfig = {
  /* config options here */
  output: "standalone",
  // LA CONSTRUCTION TIENT DANS LES 8 GO DE VERCEL (offre gratuite) : `docs/construction-vercel.md`.
  // Le plugin hors ligne (plus bas), même désactivé, ajoute un réglage `webpack` ; Next renonçait alors à son
  // ouvrier de compilation et compilait le serveur, l'edge et le navigateur dans un seul processus, qui gardait tout :
  // 9,3 Go au plus, et deux déploiements cassés (#354, #360). Chaque compilation a maintenant son ouvrier, qui rend sa
  // mémoire en finissant : 5,8 Go au plus. La CI mesure chaque construction (`scripts/construire-mesure.sh`).
  experimental: {
    webpackBuildWorker: true,
  },
  // LES COULEURS D'UNE PAGE NOUVELLE PARTENT AVEC ELLE (voir `scripts/styles-toujours-frais.cjs`).
  webpack(reglage) {
    reglage.module.rules.push({ enforce: "pre", test: /[\\/]src[\\/]app[\\/]globals\.css$/, use: path.join(process.cwd(), "scripts/styles-toujours-frais.cjs") });
    return reglage;
  },
  // Force l'inclusion des templates HTML de la lettre dans le bundle serverless :
  // ils sont lus via readFileSync avec un chemin dynamique (couleur/N&B), que le
  // file-tracing de Next ne détecte pas automatiquement.
  // LES FONCTIONS N'EMPORTENT PAS CE QU'AUCUN CODE SERVEUR NE LIT.
  //
  // DEPUIS LE 14 DÉCEMBRE 2026, le code serveur lit `public/` par `lireFichierPublic` (`src/lib/fichier-public.ts`),
  // que le traçage ne suit pas : 32 fonctions emportaient encore tout `public/` (100 Mo chacune) et remplissaient
  // les 10 Go de « Functions Storage » de Vercel. CE QU'UNE ROUTE LIT SUR LE DISQUE DOIT DONC ÊTRE LISTÉ dans
  // `outputFileTracingIncludes`, plus bas. `scripts/verifier-traces.mjs` le vérifie dans la CI.
  //
  // Quelques bibliothèques lisent `public/` par un chemin calculé à l'exécution
  // (`readFileSync(join(process.cwd(), "public", chemin))` : la photo ClikMe,
  // les scènes du restaurant, l'essai de la vitrine). Le traçage de Next ne
  // peut pas deviner lequel : il emportait TOUT `public/` dans chaque fonction
  // qui les importe — environ 180 Mo chacune, pour des centaines de fonctions,
  // et les déploiements se sont mis à échouer à l'étape « Deploying outputs ».
  // Les vidéos, les modèles de détection du visage (lus par le navigateur), les
  // flyers, les pages HTML et PDF statiques ne sont jamais lus par le serveur :
  // ils restent servis tels quels, ils ne partent simplement plus dans les
  // fonctions. Ce que les routes lisent vraiment est listé plus bas, route par
  // route — une exclusion ici retirerait aussi ces fichiers-là : aucune ne
  // touche une image.
  outputFileTracingExcludes: {
    // `commercants/` : la page d'accueil des commerçants démarchés et ses fichiers (images, voix,
    // films), servis tels quels au navigateur, jamais lus par une route. `tours/` : les tours du
    // fantôme (115 Mo), recopiés à la compilation par `scripts/poser-tours.mjs`, pareil.
    "*": [
      "./public/**/*.{mp4,mov,webm}", "./public/mediapipe/**", "./public/flyers/**", "./public/**/*.{html,pdf}", "./public/commercants/**", "./public/accueil/**", "./public/investisseur/**", "./public/presentation/**", "./public/tours/**",
      // `lieux/` : les lieux d'OpenStreetMap de « 📍 Où es-tu ? » (les bons plans), lus par le téléphone seulement.
      "./public/lieux/**",
      // SHARP EN UN SEUL EXEMPLAIRE. Il s'installe pour deux familles de Linux (glibc et musl) et le traçage
      // emportait les deux : 17 Mo de trop dans 178 fonctions. Les fonctions de Vercel tournent sur Amazon Linux
      // (glibc) : la version musl (Alpine) n'y sert jamais.
      "./node_modules/@img/sharp-libvips-linuxmusl-*/**", "./node_modules/@img/sharp-linuxmusl-*/**",
    ],
  },
  outputFileTracingIncludes: {
    // L'IMAGE DE PARTAGE LIT SA POLICE ET LE FANTÔME SUR LE DISQUE (voir
    // `lib/og/clikme-og.tsx`). Fabriquée à la compilation d'ordinaire, elle doit
    // pouvoir l'être aussi à la demande sans retomber sur une police générique.
    // Next compare ces clés PAR INCLUSION : celle-ci couvre aussi l'image de
    // partage des pages commerçant (`site-internet/apercu/[slug]`), qui lit
    // les mêmes fichiers.
    "/opengraph-image": ["./public/clikme-fantome.png", "./public/mini/decors/*.{jpg,webp}", "./public/mini/costumes/*.webp", "./public/serie-pro/accueil/kilian-*-assis.webp", "./src/lib/og/polices/**"],
    // 🔗 LES APERÇUS DES LIENS (`lib/og/scene-partage.tsx`) : les décors, les costumes, l'Ange et le Démon de Kilian.
    "/api/mini/apercu": ["./public/mini/decors/*.{jpg,webp}", "./public/mini/costumes/*.webp", "./public/serie-pro/accueil/kilian-*-assis.webp", "./src/lib/og/polices/**"],
    "/admin/rejoindre/lettre/[slug]": ["./src/templates/**"],
    // Les DEUX lettres du parcours commerçant lisent leurs gabarits par un
    // chemin construit à l'exécution (type de diagnostic, recto/verso) : le
    // traçage de Next ne peut pas les deviner, et sans cette ligne le fichier
    // manque en production alors qu'il est là en local.
    "/admin/humain/site-internet/lettre/[slug]": ["./src/templates/**"],
    "/admin/humain/site-internet/lettres/[ville]": ["./src/templates/**"],
    // LE LOOK AVEC MON DRESSING habille la personne de démonstration du magasin
    // quand la cliente ne s'est pas photographiée : il la lit sur le disque.
    "/api/direct/dressing/look": ["./public/direct/accueil/moi-mode-sans.jpg", "./public/direct/essai/mode-homme-avant.jpg"],
    // LA PHOTO CLIKME LIT LE FANTOME DE REFERENCE SUR LE DISQUE (voir
    // `lib/site-internet/couverture.ts`). Les deux routes qui la fabriquent
    // doivent l'emporter, sinon le rendu tombe en production seulement.
    // …ET LE DOUBLE EN TENUE DE CHAQUE MÉTIER, pour le fantôme qui accueille.
    // …ET SES FANTÔMES EN SITUATION, références de pose (voir `lesPoses`).
    "/api/site-internet/couverture": [
      "./public/clikme-fantome.png",
      "./public/direct/double/**/accueil.webp",
      // …ET SES POSES EN PIED : c'est lui que la photo peint désormais.
      "./public/direct/double/pied/**/repos.webp",
      "./public/direct/double/pied/**/salut-1.webp",
      "./public/direct/fantomes/hote-*.png",
      "./public/direct/fantomes/client-*.png",
    ],
    "/api/site-internet/public-generate": [
      "./public/clikme-fantome.png",
      "./public/direct/double/**/accueil.webp",
      // …ET SES POSES EN PIED : c'est lui que la photo peint désormais.
      "./public/direct/double/pied/**/repos.webp",
      "./public/direct/double/pied/**/salut-1.webp",
      "./public/direct/fantomes/hote-*.png",
      "./public/direct/fantomes/client-*.png",
    ],
    // LA PHOTO SANS L'HÔTE se fait à sa route : elle n'a besoin que de la
    // photo ClikMe, lue sur le stockage — rien du disque.
    // L'ATELIER DES POSES PART DE LA POSE D'ACCUEIL DE CHAQUE TENUE.
    "/api/admin/direct/poses": ["./public/direct/double/**/accueil.webp"],
    // LES SCÈNES DE L'EXPÉRIENCE RESTAURANT LISENT SES MAQUETTES ET LE FANTÔME
    // ASSIS SUR LE DISQUE (voir `lib/site-internet/experience-scenes.ts`) — à
    // sa route, et à celle qui les relance après la visite de sa page.
    "/api/site-internet/pro/experience": [
      "./public/direct/table/restaurant/scene-magret.webp",
      "./public/direct/table/restaurant/chef-fantome.webp",
      "./public/direct/double/assis/*.webp",
    ],
    // LA SCÈNE DU CUISINIER D'UN RESTAURANT DE LA DÉMONSTRATION : sa photo
    // d'accueil, la maquette 3 et le fantôme qui salue, lus sur le disque.
    "/api/direct/scene-chef/[id]": [
      "./public/direct/table/accueil-*.jpg",
      "./public/direct/table/restaurant/chef-fantome.webp",
      "./public/direct/double/assis/salut.webp",
    ],
    "/api/site-internet/hote": [
      "./public/direct/table/restaurant/scene-magret.webp",
      "./public/direct/table/restaurant/chef-fantome.webp",
      "./public/direct/double/assis/*.webp",
      // …ET LES DEUX « AVANT » DE L'ESSAYAGE DE SA VITRINE (voir
      // `lib/site-internet/essai-vitrine.ts`) : sans eux, l'étape 2 de la
      // présentation d'une boutique de vêtements restait vide en production.
      "./public/direct/accueil/moi-mode-sans.jpg",
      "./public/direct/essai/mode-homme-avant.jpg",
    ],
    // L'ESSAYAGE DE SA VITRINE SE FAIT DÉSORMAIS À SA PROPRE ROUTE.
    "/api/site-internet/essai-vitrine": [
      "./public/direct/accueil/moi-mode-sans.jpg",
      "./public/direct/essai/mode-homme-avant.jpg",
      // …ET LE LOOK : son jean, et les deux hauts de l'exemple (voir
      // `completerLookVitrine`). Le réseau sert de repli, le disque d'abord.
      "./public/direct/dressing/demo-jean.webp",
      "./public/direct/mode-pull-ecru-rose.webp",
      "./public/direct/homme-pull-col-roule.jpeg",
    ],
  },
  // UN CODE QUI NE SE TYPE PAS NE PART PLUS EN LIGNE : Vercel refuse le déploiement
  // (il en passait 37 erreurs, dont trois vrais bugs — voir le commit qui l'a retiré).
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.simpleicons.org",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
    ],
  },
  // turbopack: { // Turbopack does not support webpack plugins yet (like next-pwa)
  //   root: __dirname,
  // },
  async headers() {
    // En-têtes de sécurité de base. On se limite volontairement à `frame-ancestors`
    // côté CSP (anti-clickjacking) pour ne PAS casser les scripts/handlers inline
    // du catalogue. Le catalogue est servi same-origin → SAMEORIGIN n'empêche pas
    // l'iframe interne. Élargir la CSP (script-src…) plus tard, après tests.
    return [
      {
        // TOUT LE SITE RESTE INCADRABLE, sauf la démonstration ci-dessous.
        // L'exception est écrite comme une exclusion de ce motif, et pas comme
        // une deuxième règle : Next AJOUTE les en-têtes de chaque règle qui
        // correspond, donc deux règles sur le même chemin poseraient DEUX
        // `X-Frame-Options`, et un navigateur qui en voit deux refuse le cadre.
        // L'exception ne servirait alors à rien, en silence.
        source: "/((?!autour-de-moi).*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
      {
        // ─── LA DÉMONSTRATION PEUT ÊTRE ENCADRÉE, ET ELLE SEULE ───
        //
        // POURQUOI ON DESSERRE ICI. Le deck investisseur doit montrer
        // l'application EN VRAI, manipulable pendant la présentation, et pas
        // une capture. Sans cette exception, le cadre reste blanc : c'est notre
        // propre en-tête qui le refuse, pas celui de l'hébergeur.
        //
        // POURQUOI ÇA NE COÛTE RIEN. `frame-ancestors 'self'` protège du
        // clickjacking — faire cliquer quelqu'un sur un bouton qu'il ne voit
        // pas. Cette page-ci n'a ni compte, ni paiement, ni action destructrice :
        // tout ce qu'un attaquant obtiendrait, c'est de faire balayer une carte.
        // Le tableau de bord, l'authentification et l'espace commerçant restent
        // couverts par la règle du dessus.
        //
        // X-FRAME-OPTIONS EST ABSENT ET C'EST VOULU : il ne sait pas dire « ces
        // origines-là » (`ALLOW-FROM` est mort et ignoré partout). Le laisser à
        // SAMEORIGIN annulerait `frame-ancestors` sur les navigateurs qui
        // lisent les deux. C'est la CSP qui décide, seule.
        //
        // CE QUI A ÉTÉ MESURÉ, ET QUI CORRIGE UNE ERREUR DE DIAGNOSTIC.
        // Les deux refus possibles n'affichent pas le même écran, et on les a
        // reproduits l'un et l'autre dans un navigateur :
        //   · la CIBLE refuse (X-Frame-Options, frame-ancestors) →
        //     « <hôte> refused to connect. »
        //   · la PAGE QUI AFFICHE refuse (sa propre CSP `frame-src`) →
        //     « Ce contenu est bloqué. Contactez le propriétaire du site. »
        // C'est la seconde phrase que montrait la présentation : le refus ne
        // venait pas d'ici. Aucun en-tête posé sur ce site n'aurait pu la
        // faire disparaître.
        //
        // CE QUI RESTE VRAI MALGRÉ TOUT. Le deck doit pouvoir encadrer cette
        // page depuis le site lui-même (`'self'`, le cas qui marche), et
        // depuis n'importe quelle page servie en HTTPS le jour où il est
        // hébergé ailleurs. `https:` évite d'avoir à deviner cette origine à
        // chaque présentation ; il interdit toujours l'encadrement depuis une
        // page en clair.
        source: "/autour-de-moi",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https:" },
        ],
      },
      // LA PAGE DES INVESTISSEURS NE S'OUVRE QUE PAR SON LIEN : ni la page, ni ses vidéos, ni les fiches dans Google.
      { source: "/investisseur/:chemin*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/presentation/:chemin*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async redirects() {
    // Anciens produits (réseau local, cohortes, dashboard/audit, club, privilège…) :
    // on redirige tout vers l'accueil pour aligner le domaine sur le concept actuel
    // (site + assistante pour commerçants).
    //
    // 301 ET NON PLUS 307, ET C'EST UN CORRECTIF DE RÉFÉRENCEMENT. La
    // redirection était temporaire « pour rester réversible ». Traduction pour
    // Google : « repasse plus tard, cette page va revenir ». Il gardait donc ces
    // adresses en attente indéfiniment, et Search Console les comptait
    // indéfiniment sous « Page avec redirection » — sept sur un domaine, quatre
    // sur l'autre. Un 301 lui dit que c'est fini : il les retire, et transfère
    // l'ancienneté au nouvel emplacement au lieu de la laisser dormir.
    //
    // CE QUE ÇA COÛTE, ET C'EST ASSUMÉ : un navigateur met un 301 en cache très
    // durablement. Ressusciter une de ces adresses demanderait de vider le cache
    // de chaque visiteur qui l'a connue — autant dire que c'est définitif. Ces
    // produits ne reviennent pas.
    const toHome = (source: string) => ({ source, destination: "/", permanent: true });
    const OLD = [
      "dashboard", "mon-reseau-local", "privilege", "cohorts-demo",
      "programme-commando", "quiz-statut-business", "marketplace", "entrepreneur",
      "alliance", "cm-dashboard", "radar-elite-preview", "side-project", "personnel",
    ];

    // `/popey-human` NE PEUT PAS être enterré en bloc : c'est là que vivent les
    // deux SEULES pages de connexion du site, dont celle de l'administration.
    // Tant qu'il était dans la liste ci-dessus, `/popey-human/admin-login`
    // partait en 307 vers l'accueil — plus aucun formulaire de connexion n'était
    // atteignable, et le bouton « Se déconnecter » de l'admin (qui renvoie vers
    // `/popey-human/login`) achevait d'enfermer dehors.
    const GARDE_HUMAN = ["login", "admin-login", "app"];
    const gardeHuman = GARDE_HUMAN.map((r) => `${r}$|${r}/`).join("|");
    const ancienHuman = [
      toHome("/popey-human"),
      // les sous-pages de l'ancien produit, SAUF authentification et espace membre
      toHome(`/popey-human/:path((?!${gardeHuman}).*)`),
    ];
    // L'ANCIEN DOMAINE REDIRIGE VERS LE NOUVEAU, en 301 (permanent).
    //
    // Tant que popey.academy sert les mêmes pages que clikme.fr, Google voit
    // deux sites identiques et n'en indexe qu'un — c'est l'ancien qui gagne,
    // parce qu'il a l'ancienneté. Une redirection permanente transfère cette
    // ancienneté au lieu de la mettre en concurrence.
    //
    // Le CHEMIN est conservé : un QR code déjà imprimé sur une lettre, un lien
    // dans un e-mail envoyé le mois dernier, un favori d'espace pro — tous
    // continuent d'arriver au bon endroit, sur le nouveau domaine.
    //
    // 301 et non 307 : c'est le seul code que Google traite comme un
    // déménagement définitif. En 307, il garderait les deux domaines en
    // concurrence indéfiniment.
    // CE QUI N'EST PAS REDIRIGÉ : l'administration, l'authentification et les
    // routes d'API.
    //
    // Les cookies de session sont cloisonnés par domaine (`.popey.academy` et
    // `.clikme.fr` sont deux mondes séparés). Rediriger une page authentifiée
    // fait donc arriver la personne SANS sa session, sur un écran qui lui dit
    // qu'elle n'a pas les droits — ce qui s'est produit.
    //
    // Ces routes n'ont par ailleurs aucune valeur de référencement : une
    // redirection permanente n'y gagne rien et coûte l'accès. Et un 301 sur une
    // route d'API transforme un POST en GET chez certains clients.
    const PRIVE = ["admin", "auth", "api", "popey-human", "p"];
    const exclusion = PRIVE.map((r) => `${r}$|${r}/`).join("|");

    // Le motif couvre aussi la racine (`path` y vaut la chaîne vide) : pas de
    // règle séparée, vérifié au motif compilé.
    const ancienDomaine = ["www.popey.academy", "popey.academy"].map((host) => ({
      source: `/:path((?!${exclusion}).*)`,
      has: [{ type: "host" as const, value: host }],
      destination: `https://www.clikme.fr/:path`,
      permanent: true,
    }));

    return [
      // L'ancien domaine EN PREMIER : la redirection doit s'appliquer avant
      // toute autre règle, sinon une ancienne page redirigerait vers l'accueil
      // de l'ancien domaine au lieu de partir sur le nouveau.
      ...ancienDomaine,
      // chaque ancien produit : la racine ET ses sous-pages
      ...OLD.flatMap((s) => [toHome(`/${s}`), toHome(`/${s}/:path*`)]),
      ...ancienHuman,
      // L'app cliente v3 (/m/<ville>) est retirée. Une icône restée sur un écran
      // d'accueil doit atterrir sur le catalogue actuel, pas sur une erreur.
      // (sauf un jeton de 32 signes : c'est un petit ClikMe, `src/app/m/[jeton]`)
      { source: "/m/:ville((?!paye$|credits$|cadeau$|retrouver$|retractation$|[A-Za-z0-9_-]{32}$)[^/]+)", destination: "/ville/:ville", permanent: false },
      // LES TOURS DU FANTÔME (public/tours/<métier>/, voir `scripts/poser-tours.mjs`) : l'adresse
      // courte mène à la page. Une REDIRECTION et pas une réécriture : la page appelle ses images et
      // ses voix par des chemins relatifs (« m1.jpg ») et ses icônes par `<use href="#…">`. Servie
      // à `/tours/restaurant`, « m1.jpg » partirait chercher `/tours/m1.jpg` ; une balise `<base>`
      // réparerait les fichiers mais casserait les icônes. À `/tours/restaurant/index.html`, tout
      // tombe juste. Temporaire (307) : l'adresse courte reste celle qu'on donne.
      { source: "/tours/:metier", destination: "/tours/:metier/index.html", permanent: false },
      toHome("/inscription/spheres"),
      toHome("/popey-human-test"),
      toHome("/popey-human-test-v2"),
      toHome("/popey-human-test-v3"),
      toHome("/popey-human-test-v4"),
      toHome("/popey-human-test-v6"),
      toHome("/popey-business-test"),
      toHome("/popey-business-v3"),
      // anciens alias déjà en place
      toHome("/emploi"),
      toHome("/connexion"),
      toHome("/login"),
    ];
  },
  async rewrites() {
    return [
      // LA PAGE D'ACCUEIL DES COMMERÇANTS DÉMARCHÉS — une page HTML faite d'un seul tenant (le fantôme
      // qui vole, le parcours du client, les voix), rangée avec ses fichiers dans `public/commercants/`.
      // Elle vit ICI, et pas seulement en aperçu, pour une raison : son formulaire crée la page du
      // commerçant avec le même générateur que l'accueil (`/api/site-internet/public-generate`), et ces
      // routes ne répondent qu'au site lui-même. L'adresse courte est celle qu'on donne au démarchage.
      { source: "/commercants", destination: "/commercants/index.html" },
      // L'ACCUEIL À DEUX PORTES (Mini-moi / commerçant), servi sur « / » par `src/proxy.ts` : docs/accueil.md.
      { source: "/accueil", destination: "/accueil/index.html" },
      // LA PAGE JOUÉE DES INVESTISSEURS (« 45 secondes pour vous convaincre ») : docs/page-investisseur.md.
      { source: "/investisseur", destination: "/investisseur/index.html" },
      // LA PRÉSENTATION JOUABLE DU PETIT CLIKME, EN TROIS LANGUES : docs/presentation.md. (« /an » : l'anglais, comme le dit le propriétaire)
      { source: "/presentation", destination: "/presentation/index.html" },
      { source: "/presentation/fr", destination: "/presentation/index.html" },
      { source: "/presentation/en", destination: "/presentation/en.html" },
      { source: "/presentation/an", destination: "/presentation/en.html" },
      { source: "/presentation/es", destination: "/presentation/es.html" },
    ];
  },
};

// export default config;

export default withPWA({
  dest: "public",
  register: false,
  // skipWaiting is now part of workboxOptions in newer versions or handled automatically
  disable: true,
  // Custom workbox options
  workboxOptions: {
    skipWaiting: true, // Moved here
    disableDevLogs: true,
    importScripts: ["/sw-push.js"], // Moved here as well for better compatibility
  },
})(config);
