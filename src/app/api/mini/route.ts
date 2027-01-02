/**
 * 🎭 LE PETIT CLIKME (`mini-clikme-serveur.ts`), sans compte : le jeton de son lien suffit.
 * POST {jeton, action} : `etat` ; `role` {role} ; `figurant` {oui} ;
 * `scene` {idee, place, textes, role, image} (elle devient un souvenir) ; `retirer-souvenir` {id} ; `effacer` ;
 * (MC3) `places` (trois places prêtes) ; `place-envoyee` {place} ; `comptoir` {comptoir} ; `ouvrir` {role} (un cadenas gagné).
 * (🎬 § 21) `film` {ami, idee, haute} ; (🪙 § 22) `acheter-credits` {ami, credits, accord, renonce} rend la page de paiement ; `code-credits` {ami, code}.
 * (📅 § 22 bis) `s-abonner` {ami, formule, accord, renonce} et `changer-carte` rendent une page de Stripe ; `mon-abonnement`, `arreter-abonnement` {arrete}.
 * (🎁 § 25) `offrir` {id} : son Mini-moi, à un ami sans compte, pour 12 crédits, ou {gratuit} avec la place qu'un des 50 premiers donne à un ami. (🪙 § 22 ter) `mes-credits` ; `prendre` {role, tous} : payé avec ses crédits.
 * (MC4) `acheter` {role, renonce, accord} rend la page de paiement du trio ; `utiliser-code` {role, code} : offert (`mini-codes-serveur.ts`).
 * (MC5) `preter` {role, oui} ; `demander` {ami, role} ; `fil` {ami} ; `mot` {ami, texte} ; `envoyer-scene` {ami, image} ; `surprise` {place, textes, role, amis, image} ;
 * `voir-surprise` et `retirer-surprise` {surprise} ; `quitter-ami` {ami}.
 * (MC6) `repondre-pro` {demande, oui}. (MC7) `ouvrir-mouvement` {mouvement}, `suivre-mouvements`.
 * (AL1, `docs/univers/album.md`) `essayer-album` ; `coller` {id?, question?, texte, public} ; `pas-envie` {question} ; `jeter` {id}.
 * `donner-vie` (celui qui joue se filme, assis), `suivre-vies`.
 * (🥇 `docs/accueil.md`) `place-offerte` : sa place dans les 50 premiers ; `commencer` la prend aussi, avec `offre` (`mini-premiers-serveur.ts`).
 * (AL2) `code` {email} ; `poser-email` {email, code} (rend `autre`, le lien d'un autre Mini-moi, si cet e-mail en garde déjà un) ;
 * `profil` {prenom, ville, tel}.
 * (💌 § 12, `mini-lettres-serveur.ts`) `dire-age` {naissance} ; `lettre` {phrase, role, image} ; `reponse` {id, quoi} ; `mot-lettre` {id, texte}.
 * Sans petit ClikMe : `voir-lettre`, `repondre-lettre` {texte, prenom, naissance, appareil, confirme}, `effacer-reponse` {cle}, `suite-lettre` {cle}, `continuer-lettre` {cle, texte}, `proposer-amis` {cle}, `signaler-lettre` (toutes : {lettre}).
 * (🔳 § 38, `mini-qr-serveur.ts`) `qr` rend l’adresse de son QR code ; `qr-demander` {qr, confirme} : il l’a scanné, et a un Mini-moi ; `qr-repondre` {id, oui}. Sans petit ClikMe : `qr-ouvrir` {qr} rend `lettre`, leur conversation.
 * (📎 § 17, `mini-pieces-serveur.ts`) `piece` {piece}, `ou-deposer` {type} (une vidéo, avant de l'envoyer), `retirer-piece` {message} : à un ami
 * {ami}, à un ami sans compte {id}, ou par lui {lettre, cle} ; `signaler-ami` {ami}.
 * (😆 § 18, `mini-gestes-serveur.ts`) `reagir` {ami, geste, role, sur?} (🌟 `sur` : le message, pour un pouvoir du Super Mini-moi) ; `gestes-ici` {ami, oui} ; `essayer-gestes` (le propriétaire).
 * (🎙️ `mini-live-serveur.ts`) `live` {ami, faire, message?, secondes?} : `faire` est `proposer`, `accepter`, `refuser`, `annuler` ou `finir`.
 * (🌙 `mini-trois-serveur.ts`) `trois` {faire} : `essayer` (le propriétaire), `garder`, `rendre` ; `chercher` {ratee?} ; `partir` {rencontre?, personne?} ; `repondre` {rencontre, oui} ; `signaler` {rencontre, raison}.
 * (🔖 § 26, `mini-garde-serveur.ts`) `garde` ; `garder` {texte, de?} ou {piece} ; `garde-depot` {type} ; `nommer-garde` {chose, nom} ; `effacer-garde` {chose} :
 * toutes rendent `garde`, son coin.
 * (📺 § 30, `mini-videos-serveur.ts`) `videos` (les vidéos du jour) ; `youtubeurs` (ceux qu’on propose), `trouver-youtubeur` {lien}, `mes-youtubeurs` {ids} (les siens, trois au plus) ; `video-refusee` {video} (YouTube ne la lit pas ici) ; `passions` {passions} : toutes deux rendent `duJour` ; `piece` et `lettre` portent un moment, ou (🌅 § 31) la surprise du matin.
 * (🍽️ `mes-pros-serveur.ts`) `pros` ; `pro-vu` {table} (il lève la cloche) ; `pro-heure` {table, heure} (« » : il ne vient plus) ; `pro-ecrire` {cle, oui} : toutes rendent `mesPros`.
 * (🤡 `mini-rire-serveur.ts`) `essayer-rire` {role} : un Mini-moi pour rire, un jour, une seule fois.
 * (🐣 `mini-naissance-serveur.ts`) `naitre` {selfie} : son premier Mini-moi, payé sans avis ; les deux autres du trio suivent.
 * Sans petit ClikMe : `voir-code` {code} (sert-il encore ? il n'est pas pris) ; `commencer` {role, prenom, ville, code?} (il s'ouvre, encore vide, au moment de payer, ou avec un code gratuit) ; `retrouver-code` {email} ; `retrouver` {email, code} ; `voir-place` {place} ; `reserver` {place, selfie, prenom, ville, tel?, offres?} ; `voir-comptoir` {comptoir}.
 */
import { NextResponse, after } from "next/server";
import { abonnerMini, apres, couperMini, estRevenu } from "@/lib/direct/mini-notif-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { estRoleRire, miniAllumee, type Carnet } from "@/lib/direct/mini-clikme";
import { delaiDuSuper, entrainerSuper } from "@/lib/direct/mini-super-serveur";
import { essayerRire } from "@/lib/direct/mini-rire-serveur";
import { carnetDuLien, carnetPublic, choisirRole, direFigurant, effacerCarnet, garderScene, retirerSouvenir } from "@/lib/direct/mini-clikme-serveur";
import { changerMonde, demanderFilm, demanderRole, deposerChezAmi, ecrireMot, envoyerPiece, envoyerScene, envoyerSurprise, filPublic, gestesIci, partagerFilm, preter, quitterAmi, reagir, retirerPiece, retirerSurprise, voirSurprise } from "@/lib/direct/mini-amis-serveur";
import { repondreFigurant } from "@/lib/direct/mini-figurant-serveur";
import { ouvrirMouvement, suivreMouvements } from "@/lib/direct/mini-mouvement-serveur";
import { aboPublic, arreterAbo, changerDeCarte } from "@/lib/direct/mini-abo-serveur";
import { acheterCredits, sAbonner } from "@/lib/direct/mini-credits-achat-serveur";
import { creditsDe } from "@/lib/direct/mini-film-serveur";
import { prendreEnCredits } from "@/lib/direct/mini-boutique-serveur";
import { acheterMini, rattraperAchats } from "@/lib/direct/mini-achat-serveur";
import { auComptoir, comptoirPublic, fabriquerRoles, ouvrirRole, placeEnvoyee, placePublique, preparerPlaces, reserverPlace } from "@/lib/direct/mini-places-serveur";
import { coller, essayerAlbum, jeter, pasEnvie } from "@/lib/direct/mini-album-serveur";
import { attentionDansLaLettre, attentionParLAmi, vivreDansLaLettre, offrirSonMiniMoi, rattraperCadeaux, cielDansLaLettre, gesteDansLaLettre, cielParLAmi, deciderReponse, direAge, effacerReponse, envoyerLettre, abonnerLAmi, continuerLettre, deposerDansLaLettre, deposerParLAmi, ecrireDansLaLettre, lettrePublique, pieceDansLaLettre, proposerAmis, repondreLettre, retirerDeLaLettre, retirerParLAmi, signalerAmi, signalerLettre, suiteLettre } from "@/lib/direct/mini-lettres-serveur";
import { changerProfil, codePourRetrouver, demanderCode, poserEmail, retrouver } from "@/lib/direct/mini-compte-serveur";
import { naitre, ouvrirSansAvis } from "@/lib/direct/mini-naissance-serveur";
import { envoyerAttention, vivreAttention } from "@/lib/direct/mini-attentions-serveur";
import { faireLive } from "@/lib/direct/mini-live-serveur";
import { chercher, essayerTrois, garderPlace, repondreTrois, seLever, signalerTrois } from "@/lib/direct/mini-trois-serveur";
import { MONDE_OUVERT } from "@/lib/direct/mini-monde";
import { codeBon, utiliserCode, utiliserCodeCredits } from "@/lib/direct/mini-codes-serveur";
import { placeOfferte, prendrePlaceOfferte } from "@/lib/direct/mini-premiers-serveur";
import { donnerVie, suivreVies } from "@/lib/direct/mini-vivant-serveur";
import { essayerGestes, filmerGeste, reactionFilmee } from "@/lib/direct/mini-gestes-serveur";
import { deposerDansLeCoin, effacerGarde, garder, gardePublique, nommerGarde } from "@/lib/direct/mini-garde-serveur";
import { choisirYoutubeurs, trouverYoutubeur, youtubeursConnus } from "@/lib/direct/mini-youtubeurs-serveur";
import { choisirPassions, signalerVideo, videosPubliques } from "@/lib/direct/mini-videos-serveur";
import { demanderParQr, monQr, ouvrirParQr, repondreQr } from "@/lib/direct/mini-qr-serveur";
import { choisirPro, prosPublics, repondreTable } from "@/lib/direct/mes-pros-serveur";
import { photoDe } from "@/lib/direct/serie-pro-serveur";

export const dynamic = "force-dynamic";
/** Un Mini-moi qui se fait : trente secondes à une minute. */
export const maxDuration = 300;

const s = (v: unknown) => String(v ?? "").trim();
const adresse = (r: Request) => r.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || r.headers.get("x-real-ip") || "inconnue";
const non = (error: string, status = 400) => NextResponse.json({ error }, { status });
/** 🤡 Il vient d'arriver (ou de revenir) : son numéro se filme, une seule fois, s'il ne l'est pas déjà. */
const numero = (supabase: ReturnType<typeof createAdminClient>, c: Carnet, role: unknown) => {
  if (estRoleRire(role)) after(() => filmerGeste(supabase, c, role, "numero").catch((e) => console.warn("[mini] numéro", e instanceof Error ? e.message : String(e))));
};

export async function POST(request: Request) {
  if (!miniAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  try {
    const jeton = s(p?.jeton);
    let c = await carnetDuLien(supabase, jeton);
    const action = s(p?.action) || "etat";
    if (action === "voir-place") {
      const place = await placePublique(supabase, p?.place);
      return place ? NextResponse.json({ ok: true, place }) : non("Cette place n’existe plus.", 404);
    }
    if (action === "voir-code") {
      const ip = adresse(request);
      const bon = await codeBon(supabase, p?.code, ip);
      return "erreur" in bon ? non(bon.erreur, bon.statut) : NextResponse.json({ ok: true });
    }
    if (action === "super-delai") return NextResponse.json({ ok: true, jours: await delaiDuSuper(supabase) });
    if (action === "commencer") {
      const ip = adresse(request);
      // (🎁 un mauvais code n'ouvre rien)
      const bon = p?.code ? await codeBon(supabase, p.code, ip) : null;
      if (bon && "erreur" in bon) return non(bon.erreur, bon.statut);
      // (🥇 plus de place offerte : rien ne s'ouvre, il verra le prix)
      const plein = !bon && p?.offre === true ? await placeOfferte(supabase, ip) : null;
      if (plein) return non(plein.erreur, plein.statut);
      const r = await ouvrirSansAvis(supabase, { role: p?.role, prenom: p?.prenom, ville: p?.ville, ip });
      if ("erreur" in r) return non(r.erreur, r.statut);
      if (bon) {
        const offert = await utiliserCode(supabase, r.carnet, { code: bon.code, role: r.carnet.role, ip });
        if ("erreur" in offert) return non(offert.erreur, offert.statut);
      } else if (p?.offre === true) {
        const place = await prendrePlaceOfferte(supabase, r.carnet, ip);
        if ("erreur" in place) return non(place.erreur, place.statut);
      }
      return NextResponse.json({ ok: true, mini: r.jeton });
    }
    if (action === "qr-ouvrir") {
      const r = await ouvrirParQr(supabase, p?.qr);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, lettre: r.jeton });
    }
    if (action === "voir-lettre") {
      const lettre = await lettrePublique(supabase, p?.lettre);
      return lettre ? NextResponse.json({ ok: true, lettre }) : non("Ce lien n’est plus là.", 404);
    }
    if (action === "repondre-lettre") {
      const r = await repondreLettre(supabase, p?.lettre, { texte: p?.texte, prenom: p?.prenom, naissance: p?.naissance, appareil: p?.appareil, mini: jeton, confirme: p?.confirme === true, ip: adresse(request) });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, ...r });
    }
    if (action === "effacer-reponse") {
      await effacerReponse(supabase, p?.lettre, p?.cle);
      return NextResponse.json({ ok: true });
    }
    if (action === "suite-lettre") {
      const suite = await suiteLettre(supabase, p?.lettre, p?.cle);
      return suite ? NextResponse.json({ ok: true, suite }) : non("Cette conversation n’est plus là.", 410);
    }
    if (action === "continuer-lettre") {
      const r = await continuerLettre(supabase, p?.lettre, p?.cle, { texte: p?.texte });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, suite: r.suite });
    }
    if (p?.lettre && (action === "piece" || action === "retirer-piece")) {
      const r = action === "piece" ? await continuerLettre(supabase, p.lettre, p.cle, { piece: p.piece }) : await retirerParLAmi(supabase, p.lettre, p.cle, p.message);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, suite: r.suite });
    }
    if (p?.lettre && action === "ciel") {
      const r = await cielParLAmi(supabase, p.lettre, p.cle, p.monde);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, suite: r.suite });
    }
    if (p?.lettre && (action === "attention" || action === "vivre-attention")) {
      const r = await attentionParLAmi(supabase, p.lettre, p.cle, action === "attention" ? { envoi: p.envoi } : { message: p.message, oui: p.oui });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, suite: r.suite });
    }
    if (p?.lettre && action === "ou-deposer") {
      const r = await deposerParLAmi(supabase, p.lettre, p.cle, p.type);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, depot: r.depot });
    }
    if (p?.lettre && action === "notif") {
      const r = await abonnerLAmi(supabase, p.lettre, p.cle, p.abonnement);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true });
    }
    if (action === "proposer-amis") {
      const r = await proposerAmis(supabase, p?.lettre, p?.cle, jeton);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true });
    }
    if (action === "signaler-lettre") {
      await signalerLettre(supabase, p?.lettre, adresse(request));
      return NextResponse.json({ ok: true });
    }
    if (action === "retrouver-code") {
      // (🤫 la réponse part avant la recherche : ni ses mots ni sa vitesse ne disent si cet e-mail est connu)
      after(() => codePourRetrouver(supabase, p?.email).catch((e) => console.warn("[mini] retrouver", e instanceof Error ? e.message : String(e))));
      return NextResponse.json({ ok: true });
    }
    if (action === "retrouver") {
      const r = await retrouver(supabase, p?.email, p?.code);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, mini: r.jeton });
    }
    if (action === "voir-comptoir") {
      const comptoir = await comptoirPublic(supabase, p?.comptoir);
      return comptoir ? NextResponse.json({ ok: true, comptoir }) : non("Ce QR n’est plus valable.", 404);
    }
    if (action === "reserver") {
      const selfie = p?.selfie ? photoDe(p.selfie) : null;
      if (p?.selfie && !selfie) return non("Photo manquante ou trop lourde.");
      const ip = adresse(request);
      const r = await reserverPlace(supabase, p?.place, { sien: c, selfie, prenom: p?.prenom, ville: p?.ville, tel: p?.tel, offres: p?.offres === true, ip });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, mini: r.jeton ?? jeton, amis: r.amis === true });
    }
    if (!c) return non("Ce lien n’est plus valable.", 404);
    // (📮 il est là : l'e-mail de secours pourra repartir, plus tard)
    if (c.email && ["etat", "fil", "reponse"].includes(action)) {
      const { id } = c;
      apres(() => estRevenu(supabase, id));
    }
    if (action === "notif") {
      const r = await abonnerMini(supabase, c.id, p?.abonnement, p?.muet !== true);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true });
    }
    if (action === "notif-couper") {
      await couperMini(supabase, c.id, p?.endpoint);
      return NextResponse.json({ ok: true });
    }
    if (action === "role") {
      const r = await choisirRole(supabase, c, p?.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
      numero(supabase, c, c.role);
    } else if (action === "figurant") {
      if (typeof p?.oui !== "boolean") return non("Oui ou non ?");
      c = await direFigurant(supabase, c, p.oui);
    } else if (action === "scene") {
      const r = await garderScene(supabase, c, { idee: p?.idee, place: p?.place, textes: p?.textes, role: p?.role, image: p?.image });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, souvenir: r.id, carnet: await carnetPublic(supabase, r.carnet) });
    } else if (action === "retirer-souvenir") {
      c = await retirerSouvenir(supabase, c, p?.id);
    } else if (action === "places") {
      const r = await preparerPlaces(supabase, c);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "place-envoyee") {
      await placeEnvoyee(supabase, c, p?.place);
    } else if (action === "ouvrir") {
      const r = await ouvrirRole(supabase, c, p?.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
      numero(supabase, c, p?.role);
    } else if (action === "essayer-rire") {
      const r = await essayerRire(supabase, c, p?.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
      numero(supabase, c, p?.role);
    } else if (action === "naitre") {
      const r = await naitre(supabase, await rattraperAchats(supabase, c), p?.selfie ? photoDe(p.selfie) : null);
      if ("erreur" in r) return non(r.erreur, r.statut);
      const ne = r.carnet;
      c = ne;
      // (👼😈 son Ange et son Démon se font pendant qu'il découvre le premier, même s'il ferme la page ; ratés, ils l'attendent)
      if (r.suite.length) after(() => fabriquerRoles(supabase, ne, r.suite, { par: "achat", jouer: false }).catch((e) => console.warn("[mini] trio", e instanceof Error ? e.message : String(e))));
    } else if (action === "ouvrir-mouvement") {
      const r = await ouvrirMouvement(supabase, c, p?.mouvement);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "suivre-mouvements") {
      c = await suivreMouvements(supabase, c);
    } else if (action === "acheter") {
      const r = await acheterMini(supabase, c, { role: p?.role, renonce: p?.renonce === true, accord: p?.accord, origine: new URL(request.url).origin });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, url: r.url });
    } else if (action === "mes-credits") {
      return NextResponse.json({ ok: true, credits: await creditsDe(supabase, c) });
    } else if (action === "prendre") {
      const r = await prendreEnCredits(supabase, c, { role: p?.role, tous: p?.tous === true });
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "utiliser-code") {
      const ip = adresse(request);
      const r = await utiliserCode(supabase, c, { code: p?.code, role: p?.role, ip });
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "place-offerte") {
      const r = await prendrePlaceOfferte(supabase, c, adresse(request));
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "preter") {
      const r = await preter(supabase, c, p?.role, p?.oui === true);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "demander") {
      const r = await demanderRole(supabase, c, p?.ami, p?.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "mot") {
      const r = await ecrireMot(supabase, c, p?.ami, p?.texte);
      if ("erreur" in r) return non(r.erreur, r.statut);
      after(() => r.films().then((l) => Promise.all(l.map((x) => filmerGeste(supabase, x.carnet, x.role, x.rush)))).catch((e) => console.warn("[mini] geste du mot", e instanceof Error ? e.message : String(e))));
      return NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "fil") {
      const r = await filPublic(supabase, c, p?.ami);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "reagir" && p?.id) {
      const moi = c;
      const r = await gesteDansLaLettre(supabase, moi, p.id, { geste: p?.geste, role: p?.role });
      if ("erreur" in r) return non(r.erreur, r.statut);
      after(() => filmerGeste(supabase, moi, r.film.role, r.film.rush).catch((e) => console.warn("[mini] geste", e instanceof Error ? e.message : String(e))));
    } else if (action === "reagir") {
      const moi = c;
      const r = await reagir(supabase, moi, p?.ami, { geste: p?.geste, role: p?.role, sur: p?.sur });
      if ("erreur" in r) return non(r.erreur, r.statut);
      // (la première fois, ce geste se filme pendant que sa réaction est déjà partie)
      after(() => Promise.all(r.films.map((x) => filmerGeste(supabase, x.carnet, x.role, x.rush, x.avec).catch((e) => console.warn("[mini] geste", e instanceof Error ? e.message : String(e))))));
      return NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "ciel" && p?.id) {
      const r = await cielDansLaLettre(supabase, c, p.id, p.monde, p.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "ciel") {
      const r = await changerMonde(supabase, c, p?.ami, p?.monde, p?.role);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (p?.id && (action === "attention" || action === "vivre-attention")) {
      const r = action === "attention" ? await attentionDansLaLettre(supabase, c, p.id, p.envoi) : await vivreDansLaLettre(supabase, c, p.id, p.message, p.oui);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "attention") {
      const r = await envoyerAttention(supabase, c, p?.ami, p?.envoi);
      if ("erreur" in r) return non(r.erreur, r.statut);
      // (🚶 leur marche se filme une seule fois, pendant que l'invitation est déjà partie)
      after(() => Promise.all(r.films.map((x) => filmerGeste(supabase, x.carnet, x.role, "marche").catch((e) => console.warn("[mini] marche", e instanceof Error ? e.message : String(e))))));
      return NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "live") {
      const r = await faireLive(supabase, c, p?.ami, { faire: p?.faire, message: p?.message, secondes: p?.secondes });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "trois" && (p?.faire === "essayer" || p?.faire === "garder" || p?.faire === "rendre")) {
      if (p.faire === "essayer") c = await essayerTrois(supabase, c);
      else {
        const r = await garderPlace(supabase, c, p.faire === "garder");
        if ("erreur" in r) return non(r.erreur, r.statut);
      }
    } else if (action === "trois") {
      if (p?.faire === "partir") await seLever(supabase, c, p.rencontre, p.personne === true);
      const r = p?.faire === "chercher" ? await chercher(supabase, c, p.ratee) : p?.faire === "repondre" ? await repondreTrois(supabase, c, p.rencontre, p.oui === true) : p?.faire === "signaler" ? await signalerTrois(supabase, c, p.rencontre, p.raison) : { ok: true as const };
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ...r, ok: true });
    } else if (action === "vivre-attention") {
      const r = await vivreAttention(supabase, c, p?.ami, p?.message, p?.oui);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "offrir") {
      // (une page ouverte avant le 28 décembre 2026 annonce encore 2,99 € : on ne lui prend pas ses crédits)
      if (p?.accord !== undefined) return non("Les prix ont changé. Recharge la page, puis réessaie.");
      const r = await offrirSonMiniMoi(supabase, c, p?.id, p?.gratuit === true);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "film") {
      // (une page ouverte avant le 28 décembre 2026 demande encore des secondes, à l'ancien prix)
      if (p?.secondes !== undefined) return NextResponse.json({ error: "Les films ont changé. Recharge la page, puis réessaie." }, { status: 400 });
      const r = await demanderFilm(supabase, c, p?.ami, { idee: p?.idee, haute: p?.haute === true, ...(p?.scene ? { scene: p.scene as { messages: unknown; style: unknown } } : {}), origine: new URL(request.url).origin });
      if ("erreur" in r) return non(r.erreur, r.statut);
      after(() => r.tourner().catch((e) => console.warn("[mini] film", e instanceof Error ? e.message : String(e))));
      return NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "partager-film") {
      const r = await partagerFilm(supabase, c, p?.ami, p?.film, p?.oui !== false);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "acheter-credits") {
      const r = await acheterCredits(supabase, c, { ami: p?.ami, pour: p?.pour, credits: p?.credits, accord: p?.accord, renonce: p?.renonce === true, origine: new URL(request.url).origin });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, url: r.url });
    } else if (action === "s-abonner") {
      const r = await sAbonner(supabase, c, { ami: p?.ami, pour: p?.pour, formule: p?.formule, accord: p?.accord, renonce: p?.renonce === true, origine: new URL(request.url).origin });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, url: r.url });
    } else if (action === "mon-abonnement") {
      return NextResponse.json({ ok: true, abo: await aboPublic(supabase, c) });
    } else if (action === "arreter-abonnement") {
      const r = await arreterAbo(supabase, c, p?.arrete !== false);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, abo: r.abo });
    } else if (action === "changer-carte") {
      const r = await changerDeCarte(supabase, c, `${new URL(request.url).origin}/m/${jeton}#abonnement`);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, url: r.url });
    } else if (action === "code-credits") {
      // (tant que les films ne sont pas ouverts pour lui, son code ne se perd pas)
      if (!MONDE_OUVERT) return non("Pas encore ouvert.", 409);
      const r = await utiliserCodeCredits(supabase, c, { code: p?.code, ip: adresse(request) });
      if ("erreur" in r) return non(r.erreur, r.statut);
      if (!p?.ami) return NextResponse.json({ ok: true, credits: await creditsDe(supabase, c) });
      const f = await filPublic(supabase, c, p.ami);
      return "erreur" in f ? non(f.erreur, f.statut) : NextResponse.json({ ok: true, fil: f.fil });
    } else if (action === "gestes-ici") {
      const r = await gestesIci(supabase, c, p?.ami, p?.oui === true);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "essayer-gestes") {
      c = await essayerGestes(supabase, c);
    } else if (action === "ou-deposer") {
      const r = p?.ami ? await deposerChezAmi(supabase, c, p.ami, p.type) : await deposerDansLaLettre(supabase, c, p?.id, p?.type);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, depot: r.depot });
    } else if (p?.ami && (action === "piece" || action === "retirer-piece")) {
      const r = action === "piece" ? await envoyerPiece(supabase, c, p.ami, p.piece) : await retirerPiece(supabase, c, p.ami, p.message);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    } else if (action === "piece" || action === "retirer-piece") {
      const r = action === "piece" ? await pieceDansLaLettre(supabase, c, p?.id, p?.piece) : await retirerDeLaLettre(supabase, c, p?.id, p?.message);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "garde-depot") {
      const r = await deposerDansLeCoin(supabase, c, p?.type);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, depot: r.depot });
    } else if (action === "garde" || action === "garder" || action === "nommer-garde" || action === "effacer-garde") {
      const r = action === "garder" ? await garder(supabase, c, { texte: p?.texte, de: p?.de, piece: p?.piece }) : action === "nommer-garde" ? await nommerGarde(supabase, c, p?.chose, p?.nom) : action === "effacer-garde" ? await effacerGarde(supabase, c, p?.chose) : await gardePublique(supabase, c);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, garde: r.garde });
    } else if (action === "pros" || action === "pro-vu" || action === "pro-heure" || action === "pro-ecrire") {
      const r = action === "pro-vu" ? await repondreTable(supabase, c, p?.table) : action === "pro-heure" ? await repondreTable(supabase, c, p?.table, s(p?.heure)) : action === "pro-ecrire" ? await choisirPro(supabase, c, p?.cle, p?.oui === true) : null;
      // (refusé ou non : une heure vient peut-être de partir, il la voit barrée)
      const mesPros = await prosPublics(supabase, c);
      return r && "erreur" in r ? NextResponse.json({ error: r.erreur, mesPros }, { status: r.statut }) : NextResponse.json({ ok: true, mesPros });
    } else if (action === "videos") {
      return NextResponse.json({ ok: true, duJour: await videosPubliques(supabase, c) });
    } else if (action === "youtubeurs") {
      return NextResponse.json({ ok: true, connus: await youtubeursConnus(supabase) });
    } else if (action === "trouver-youtubeur") {
      const r = await trouverYoutubeur(supabase, c, p?.lien);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, chaine: r.chaine });
    } else if (action === "mes-youtubeurs") {
      const r = await choisirYoutubeurs(supabase, c, p?.ids);
      return r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, duJour: await videosPubliques(supabase, c) });
    } else if (action === "video-refusee") {
      await signalerVideo(supabase, c, p?.video);
      return NextResponse.json({ ok: true });
    } else if (action === "passions") {
      const r = await choisirPassions(supabase, c, p?.passions);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, duJour: r.videos });
    } else if (action === "reaction-filmee") {
      const r = await reactionFilmee(supabase, c, { role: p?.role, reaction: p?.reaction });
      if (!r) return non("Pas encore ouvert.", 409);
      const { filmer } = r;
      if (filmer) after(() => filmer().catch((e) => console.warn("[mini] réaction", e instanceof Error ? e.message : String(e))));
      return NextResponse.json({ ok: true, clip: r.clip, attend: r.attend });
    } else if (action === "signaler-ami") {
      c = await signalerAmi(supabase, c, p?.ami);
    } else if (action === "surprise") {
      const r = await envoyerSurprise(supabase, c, { place: p?.place, textes: p?.textes, role: p?.role, amis: p?.amis, image: p?.image });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, surprise: r.jeton });
    } else if (action === "envoyer-scene") {
      const r = await envoyerScene(supabase, c, p?.ami, p?.image);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "voir-surprise") {
      const r = await voirSurprise(supabase, c, p?.surprise);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, vue: r.surprise, carnet: await carnetPublic(supabase, r.carnet) });
    } else if (action === "retirer-surprise") {
      const r = await retirerSurprise(supabase, c, p?.surprise);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "quitter-ami") {
      c = await quitterAmi(supabase, c, p?.ami);
    } else if (action === "repondre-pro") {
      const r = await repondreFigurant(supabase, c, p?.demande, p?.oui === true);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "donner-vie") {
      c = await donnerVie(supabase, c);
    } else if (action === "suivre-vies") {
      c = await suivreVies(supabase, c);
    } else if (action === "essayer-album") {
      c = await essayerAlbum(supabase, c);
    } else if (action === "coller" || action === "pas-envie" || action === "jeter") {
      const r = action === "coller" ? await coller(supabase, c, { id: p?.id, question: p?.question, texte: p?.texte, public: p?.public }) : action === "jeter" ? await jeter(supabase, c, p?.id) : await pasEnvie(supabase, c, p?.question);
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, histoire: r.id, carnet: await carnetPublic(supabase, c) });
    } else if (action === "dire-age") {
      const r = await direAge(supabase, c, p?.naissance);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "qr") {
      const r = monQr(c);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, qr: r.qr });
    } else if (action === "qr-demander") {
      const r = await demanderParQr(supabase, c, p?.qr, p?.confirme === true);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, etat: r.etat, ami: r.ami, ne: Object.keys(c.roles).length > 0 });
    } else if (action === "qr-repondre") {
      const r = await repondreQr(supabase, c, p?.id, p?.oui === true);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "lettre") {
      const r = await envoyerLettre(supabase, c, { phrase: p?.phrase, role: p?.role, image: p?.image, fond: p?.fond, moment: p?.moment, matin: p?.matin });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, lettre: r.jeton });
    } else if (action === "reponse") {
      const r = await deciderReponse(supabase, c, p?.id, p?.quoi);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet ?? c;
    } else if (action === "mot-lettre") {
      const r = await ecrireDansLaLettre(supabase, c, p?.id, p?.texte);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "code") {
      const r = await demanderCode(supabase, p?.email);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true });
    } else if (action === "poser-email") {
      const r = await poserEmail(supabase, c, p?.email, p?.code);
      if ("erreur" in r) return non(r.erreur, r.statut);
      if ("autre" in r) return NextResponse.json({ ok: true, autre: r.autre });
      c = r.carnet;
    } else if (action === "profil") {
      const r = await changerProfil(supabase, c, { prenom: p?.prenom, ville: p?.ville, tel: p?.tel });
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "comptoir") {
      const r = await auComptoir(supabase, c, p?.comptoir);
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, entree: r.entree, gagne: r.gagne === true, carnet: await carnetPublic(supabase, r.carnet) });
    } else if (action === "effacer") {
      await effacerCarnet(supabase, c, jeton);
      return NextResponse.json({ ok: true, efface: true });
    } else if (action === "etat") {
      c = await rattraperAchats(supabase, c);
      await rattraperCadeaux(supabase, c);
    } else return non("Action inconnue.");
    const carnet = await carnetPublic(supabase, c);
    // (🌟 il a encore des choses à apprendre : ça avance pendant que sa réponse est déjà partie)
    const { id, roles } = c;
    if (carnet.pouvoirs?.entraine && (action === "etat" || action === "ouvrir")) after(() => entrainerSuper(supabase, { id, roles }).catch((e) => console.warn("[mini] super", e instanceof Error ? e.message : String(e))));
    return NextResponse.json({ ok: true, carnet });
  } catch (e) {
    console.warn("[mini]", e instanceof Error ? e.message : String(e));
    return non("Ça n’a pas marché. Réessaie.", 500);
  }
}
