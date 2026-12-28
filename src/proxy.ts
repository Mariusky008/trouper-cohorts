import { type NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { estNotreHote } from "@/lib/site-url";
import { COOKIE_ANCIENNE } from "@/lib/cookies-appli";
import { porteCollection } from "@/lib/porte-collection";
import { HOTE_PRO, cheminSurHotePro } from "@/lib/hote-pro";
import { minisPourTous } from "@/lib/direct/mini-crees";

/** Adresse publique → page statique de `public/accueil/legal/`. Les anciennes adresses (`/legal/terms`, `/legal/privacy`,
 *  `/collection/confidentialite`) mènent aux nouvelles pages. */
const PAGES_LEGALES: Record<string, string> = {
  "/legal": "mentions", "/legal/mentions": "mentions", "/legal/cgu": "cgu", "/legal/terms": "cgu", "/legal/cgv": "cgv",
  "/legal/confidentialite": "confidentialite", "/legal/privacy": "confidentialite", "/collection/confidentialite": "confidentialite",
  "/contact": "contact", "/legal/pro-cgv": "pro-cgv", "/legal/pro-cgu": "pro-cgu",
};

export default async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const host = request.headers.get("host") || "";
  const vitrineHost = String(host || "").split(":")[0].toLowerCase();
  const isVitrineHost = vitrineHost === "vitrine.popey.academy";
  const isPopeyLinkHost = /(^|\.)popey\.link$/i.test(host);

  // SÉCURITÉ — AUCUN EN-TÊTE D'IDENTITÉ VENU DU CLIENT N'EST DIGNE DE CONFIANCE.
  // Seul ce middleware a le droit de poser `x-popey-auth-user-id`, à partir de
  // la vraie session. On efface donc d'entrée, AVANT toute sortie anticipée,
  // les deux formes qu'un client pourrait forger :
  //   · `x-popey-auth-user-id` ;
  //   · `x-middleware-request-x-popey-auth-user-id`, la forme préfixée que
  //     Next.js n'inscrit pas dans sa liste d'en-têtes internes et laisse donc
  //     passer — et que le serveur relit comme repli (voir
  //     `getServerUserIdWithProxyFallback`).
  // Le faire ICI, et non plus bas, ferme deux trous : une requête marquée
  // « préchargement » ou une requête de fichier statique ressortait jusque-là
  // par `NextResponse.next()` SANS nettoyage, donc avec l'en-tête forgé intact.
  // Résultat : quelqu'un connaissant l'identifiant d'un administrateur pouvait
  // se faire passer pour lui sur les pages /admin et les routes /api/admin.
  const entrantes = new Headers(request.headers);
  entrantes.delete("x-popey-auth-user-id");
  entrantes.delete("x-middleware-request-x-popey-auth-user-id");
  // (l'audit UX du 28/11, lot 5b) le chemin demandé, pour la page 404 : celle de l'appli ClikMe sous `/collection` et
  // `/univers`, celle des commerçants ailleurs (`app/not-found.tsx`). Posé ici, jamais repris du client ; il ne choisit
  // qu'un décor.
  entrantes.set("x-clikme-chemin", pathname.slice(0, 200));
  const sansIdentite = () => NextResponse.next({ request: { headers: entrantes } });

  const isStaticAssetRequest = /\.[a-z0-9]+$/i.test(pathname);
  if (isStaticAssetRequest && !isVitrineHost && !isPopeyLinkHost) {
    return sansIdentite();
  }

  // 🚦 (3 décembre 2026 : Vercel a mis le site en pause pour trop de calcul) L'appli ClikMe ne se sert pas de la session
  // Supabase des commerçants : son habitant vient de son propre cookie (`habitantCourant`). Ses routes, appelées toutes
  // les quelques secondes par chaque téléphone, ne paient donc plus `updateSession` (un aller-retour à Supabase Auth et
  // la lecture du jeton, à chaque appel). Elles gardent le nettoyage des en-têtes d'identité, fait plus haut.
  // (🎭 le petit ClikMe, `/m/<jeton>` et `/api/mini`, n'a pas de session du tout : son lien suffit)
  const estClikMe = /^\/(api\/direct|api\/mini|collection|univers|m)(\/|$)/.test(pathname);
  if (estClikMe && !isVitrineHost && !isPopeyLinkHost) {
    // 🚪 (23 décembre 2026, `src/lib/porte-collection.ts`) l'ancienne appli est mise de côté : `/collection` mène à la nouvelle
    // pour qui ne la connaît pas encore.
    const porte = porteCollection({
      chemin: pathname,
      requete: request.nextUrl.search,
      cookie: (nom) => Boolean(request.cookies.get(nom)?.value),
      vientDe: request.headers.get("referer"),
      hote: host,
      ouverte: process.env.CLIKME_COLLECTION_OUVERTE === "1",
    });
    if (porte === "nouvelle") return NextResponse.redirect(new URL("/m", request.url), { status: 307, headers: { "cache-control": "no-store" } });
    if (porte === "ancienne" && request.headers.get("next-router-prefetch") !== "1") return garderAncienne(sansIdentite());
    return sansIdentite();
  }

  // 🚪 l'adresse de l'ancienne appli : ce téléphone la garde, puis elle s'ouvre chez elle (ses notifications et son
  // installation tiennent à `/collection`)
  if (pathname === "/ancien" && !isVitrineHost && !isPopeyLinkHost) return garderAncienne(NextResponse.redirect(new URL("/collection", request.url), { status: 307, headers: { "cache-control": "no-store" } }));

  const isHumanMemberArea = pathname.startsWith("/popey-human/app");
  const isHumanAdminArea = pathname.startsWith("/admin/humain");
  const isHumanLogin = pathname.startsWith("/popey-human/login");
  const isHumanAdminLogin = pathname.startsWith("/popey-human/admin-login");
  const isProtectedAuthRoute = isHumanMemberArea || isHumanAdminArea || isHumanLogin || isHumanAdminLogin;
  const isPrefetchRequest =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetchRequest && !isProtectedAuthRoute) {
    return sansIdentite();
  }

  let response: NextResponse;
  let user: { id: string } | null = null;
  try {
    const updatedSession = await updateSession(request);
    response = updatedSession.response;
    user = updatedSession.user ? { id: updatedSession.user.id } : null;
  } catch (error) {
    console.error("[proxy] unexpected updateSession crash", error);
    response = NextResponse.next();
  }
  // `entrantes` a déjà perdu les deux formes forgées plus haut : on repart de
  // là et on n'y pose l'identité QUE si une vraie session existe.
  const downstreamHeaders = entrantes;
  if (user?.id) {
    downstreamHeaders.set("x-popey-auth-user-id", user.id);
  }
  response = copyResponseCookies(
    NextResponse.next({
      request: {
        headers: downstreamHeaders,
      },
    }),
    response,
  );
  const scoutPortalMatch = pathname.match(/^\/popey-human\/eclaireur\/([^/?#]+)/);
  const canRewritePopeyLinkPath =
    pathname !== "/" &&
    !pathname.startsWith("/popey-link") &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next") &&
    !/\.[a-z0-9]+$/i.test(pathname);

  if (isPopeyLinkHost && canRewritePopeyLinkPath) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/popey-link${pathname}`;
    return copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
  }

  const canRewriteVitrinePath =
    !pathname.startsWith("/vitrine") &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next") &&
    !/\.[a-z0-9]+$/i.test(pathname);

  if (isVitrineHost && canRewriteVitrinePath) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = pathname === "/" ? "/vitrine" : `/vitrine${pathname}`;
    return copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
  }

  // 🎬 L'ADRESSE DES COMMERÇANTS DE CLIKME PRO (20 décembre 2026) : pro.clikme.fr sert sa page d'arrivée (`/commerce`, 21 déc.) à sa racine, et
  // pro.clikme.fr/<code> ouvre le lien privé du pro, comme clikme.fr/p/<code>. Le code est le jeton de 12 caractères de
  // `pro_token` ; un segment tout en minuscules et tirets est une page de l'appli (« inscription », « direct-ville »…) et
  // passe tel quel. Tout le reste de l'appli répond sur ce domaine comme sur clikme.fr.
  if (vitrineHost === HOTE_PRO) {
    const proUrl = cheminSurHotePro(pathname);
    if (proUrl) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = proUrl;
      return copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
    }
  }

  // DOMAINE PERSO d'un commerçant (ex. salon-elodie.fr) : tout host inconnu de
  // Popey, sur la RACINE uniquement, est servi par le résolveur de domaine (qui
  // retrouve le site publié via l'en-tête Host). Périmètre volontairement étroit
  // (racine seule) pour ne rien changer aux autres chemins/hôtes.
  const isKnownPopeyHost =
    !vitrineHost ||
    estNotreHote(vitrineHost) ||
    vitrineHost.endsWith(".vercel.app") ||
    /(^|\.)popey\.link$/i.test(vitrineHost) ||
    vitrineHost === "localhost" ||
    vitrineHost === "127.0.0.1";
  if (!isKnownPopeyHost && pathname === "/") {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/site-internet/domain";
    return copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
  }

  // L'ACCUEIL À DEUX PORTES (21 décembre 2026, docs/accueil.md) : « Créer mon Mini-moi » (/m) et « Je suis
  // commerçant » (pro.clikme.fr). Une page statique, `public/accueil/`. Placé APRÈS les domaines perso, qui gardent
  // leur racine. L'accueil d'avant, la page des commerçants démarchés, reste intact à clikme.fr/commercants : remettre
  // "/commercants/index.html" ici le rend à la racine.
  if (pathname === "/") {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/accueil/index.html";
    const accueil = copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
    // (« Invente un Mini-moi » ne se montre que si l'onglet Mini-moi est ouvert à tous : la page, statique, le lit dans ce témoin)
    if (minisPourTous()) accueil.cookies.set("clikme_minis", "1", { path: "/", maxAge: 60, sameSite: "lax" });
    return accueil;
  }

  // LES PAGES LÉGALES DE CLIKME (26 décembre 2026, docs/accueil.md) : des pages statiques, `public/accueil/legal/`, au nom de
  // Popey Coffee Shop SAS. Elles remplacent les anciennes (Popey Academy) aux mêmes adresses, sans les effacer.
  const pageLegale = PAGES_LEGALES[pathname.replace(/\/+$/, "") || "/"];
  if (pageLegale) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/accueil/legal/${pageLegale}.html`;
    return copyResponseCookies(NextResponse.rewrite(rewriteUrl, { request: { headers: downstreamHeaders } }), response);
  }

  const forceAuthScreen = request.nextUrl.searchParams.get("force") === "1";

  if (!user && (isHumanMemberArea || isHumanAdminArea)) {
    const loginPath = isHumanAdminArea ? "/popey-human/admin-login" : "/popey-human/login";
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set("next", pathname);
    return copyResponseCookies(NextResponse.redirect(loginUrl), response);
  }

  if (user && (isHumanLogin || isHumanAdminLogin) && !forceAuthScreen) {
    const requestedNext = request.nextUrl.searchParams.get("next");
    const nextPath = isHumanAdminLogin
      ? requestedNext && requestedNext.startsWith("/admin/")
        ? requestedNext
        : "/admin/humain"
      : requestedNext &&
          requestedNext.startsWith("/popey-human/") &&
          !requestedNext.startsWith("/popey-human/login") &&
          !requestedNext.startsWith("/popey-human/admin-login")
        ? requestedNext
        : "/popey-human/entrepreneur-smart-scan-test";
    const appUrl = new URL(nextPath, request.url);
    return copyResponseCookies(NextResponse.redirect(appUrl), response);
  }

  if (scoutPortalMatch?.[1]) {
    response.cookies.set("popey_human_scout_last_access", decodeURIComponent(scoutPortalMatch[1]), {
      path: "/popey-human/eclaireur",
      httpOnly: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 90,
    });
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

/** 🚪 Ce téléphone ouvre l'ancienne appli à `/collection` (`src/lib/porte-collection.ts`). */
function garderAncienne(reponse: NextResponse) {
  reponse.cookies.set(COOKIE_ANCIENNE, "1", { path: "/", maxAge: 365 * 86_400, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  return reponse;
}

function copyResponseCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  return target;
}
