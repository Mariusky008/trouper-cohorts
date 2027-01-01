/**
 * 🎬 CLIKME PRO — « MA SÉRIE », contre le jeton pro (lot P1 : l'inscription et la troupe ; `docs/univers/clikme-pro.md`
 * § 12). Le serveur : `lib/direct/serie-pro-serveur.ts`.
 *
 * Gestes (POST {slug, token, action, …}) :
 *   · `etat` : sa série (ou rien : l'inscription commence) ;
 *   · `commencer` {nom, metier} : le patron, son Ange, son Démon et le client fidèle ;
 *   · `reglages` {ton?, nom?, metier?} ;
 *   · `fiche` {id, nom?, metier?, caracteres?, jauges?, voix?} ;
 *   · `ajouter` {role, nom, metier, reel} (5 compris) ; (P6) `acheter` {role, nom, metier, reel} : au-delà, 9,90 € une fois
 *     (Stripe Checkout, retour sur `/serie-pro/paye`) ; `retirer` {id} ;
 *   · `selfie` {id, selfie, accord} : son Mini-moi (une image ≈ 0,067 $, trente secondes à une minute) ;
 *   · `lien` {id} : le lien d'un employé (son selfie, son caractère, son accord, sans compte) ;
 *   · `avancer` : un passage de la fabrique ; `refaire` {id} ;
 *   · `lancer` : « Entrer dans ma série » ;
 *   · 🔑 `email` {email?} : l'adresse où renvoyer son lien privé s'il le perd (sans `email` : la lire ; « » : l'effacer).
 * La semaine (lot P2, `serie-pro-semaine-serveur.ts`) :
 *   · `semaine` : celle en cours ; `photo` {photo} : la photo de la semaine ;
 *   · `ecrire` {n?} : les quatre épisodes (ou celui-là, « ↻ Refaire ») ; `voix` {n} : les voix d'un épisode ;
 *   · `depot` {n, type} : où déposer l'épisode monté par le téléphone ; `valider-episode` {n, fichier} (il entre dans la
 *     mémoire) ;
 *   · (P3) `spectacle` : tourner l'épisode spectacle (le 1, un par semaine) ; `spectacle-suivre` : où en est le tournage ;
 *     (🎟️ le refaire prend un des 2 Refaire gratuits du mois, sinon un crédit ; `acheter-credits` : 5 crédits, 4,90 €) ;
 *   · (P4) `lien-episode` {n} : son lien public ; `partage` {n, ou} : noter où il l'a partagé ; `reglages` {rappel} : l'heure
 *     du rappel pour publier (ou null : éteint).
 * ⭐🏘️ Les invités de l'épisode spectacle (`serie-pro-invites-serveur.ts`) :
 *   · `invite-client` {prenom, role} : le lien du client guest ; `voisins` : les commerces de sa ville sur ClikMe ;
 *     `invite-voisin` {voisin, sujet} ; `invite-annuler` {id} ;
 *   · (le voisin, dans SA série) `demandes` ; `demande-repondre` {id, oui} ; `demande-relire` {id, lignes} ;
 *     `demande-retirer` {id}.
 * Les annonces (lot P5, `serie-pro-annonce-serveur.ts`) :
 *   · `annonces` : les siennes et ce qu'il reste ce mois-ci ; `annonce-nouvelle` {texte, qui, ou, voix, photo?} (⚡ express :
 *     + {express: true, etiquette, lignes}, au bord, répliques déjà écrites, épinglée jusqu'à minuit) ;
 *   · `annonce-proposer` {id} (✨ trois dialogues) ; `annonce-texte` {id, k | lignes} ; `annonce-voix` {id} ;
 *   · `annonce-depot` {id, quoi: voix|video, type, i?} ; `annonce-ma-voix` {id, i, fichier} ;
 *   · `annonce-scene` {id} (dans la scène ; animée) ; `annonce-suivre` {id} ; `annonce-valider` {id, fichier} ;
 *   · `annonce-lien`, `annonce-partage` {ou}, `annonce-epingler` {oui}, `annonce-effacer` {id}.
 * ⭐ L'option avis (`serie-pro-avis-serveur.ts`) :
 *   · `code` {code} : un code gratuit du propriétaire (un mois, un pack avis, des crédits, un personnage) ;
 *   · `avis` : l'option, l'invitation, ses avis, son parrainage ; `avis-acheter` : un pack de 30 clients, 9,90 € (Stripe) ;
 *   · `avis-invitation` {qui, scenario, photo?} ; `avis-proposer` ; `avis-texte` {k | lignes} ; `avis-voix` ;
 *     `avis-depot` {type} ; `avis-garder` {fichier} ;
 *   · `avis-message` {clients, cadeau, promo} ; `avis-message-depot` {id, type} ; `avis-message-garder` {id, fichier}.
 * 🍽️ Le menu sous la cloche (`mes-pros-serveur.ts`) : `tables` (son Mini-moi, ses clients qui ont dit oui, ses menus ouverts) ;
 *   `tables-suivre` (qui vient) ; `table-envoyer` {plat, menu?, plats, quand, clients} ; `table-complet` {id, oui} ;
 *   ⏰ `table-heure` {id, heure, oui} (métiers à rendez-vous : il ferme une heure, ou la rouvre).
 */
import { NextResponse } from "next/server";
import { annulerInvite, demandesPubliques, inviterClient, inviterVoisin, lienGuest, prevenirLesVoisins, relireVoisin, repondreVoisin, retirerVoisin, voisinsDeLaVille } from "@/lib/direct/serie-pro-invites-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { ecrireEmailPro, emailPro, lireEmailPro } from "@/lib/direct/serie-pro-lien-serveur";
import {
  ROLES_AJOUTABLES,
  TONS,
  VOIX,
  comprisRestants,
  jaugesValides,
  nouveauPersonnage,
  plafondVulgarite,
  presents,
  serieProAllumee,
  texteCourt,
  MODELES,
  PRIX_ABONNEMENT_HT_CENTIMES,
  abonnementAllume,
  enEuros,
  enPause,
  type Role,
  type Serie,
  type Ton,
} from "@/lib/direct/serie-pro";
import {
  avancerLaTroupe,
  changerPerso,
  commencerSerie,
  creerInvitation,
  ecrireSerie,
  effacerPersonnage,
  fabriquerDepuisSelfie,
  lireSerie,
  nouvelId,
  oublierInvitation,
  photoDe,
  refairePersonnage,
  seriePublique,
} from "@/lib/direct/serie-pro-serveur";
import {
  deposerPhoto,
  depotEpisode,
  direLEpisode,
  ecrireLHistoire,
  lienEpisode,
  lireLaSemaine,
  noterPartage,
  semainePublique,
  suivreSpectacle,
  tournerSpectacle,
  validerEpisode,
} from "@/lib/direct/serie-pro-semaine-serveur";
import { utiliserCodePro } from "@/lib/direct/serie-pro-codes-serveur";
import { abonner, acheterCredits, acheterOptionAvis, acheterPersonnage, gererAbonnement, relireAbonnement } from "@/lib/direct/serie-pro-paiement-serveur";
import {
  avisPublic,
  choisirTexteInvitation,
  crediterParrain,
  depotInvitation,
  depotMessage,
  direInvitation,
  garderInvitation,
  garderMessage,
  invitationPublique,
  lesAvis,
  lireInvitationAvis,
  lireMessage,
  messagePourLePro,
  miniMoiRestants,
  nouveauMessage,
  nouvelleInvitation,
  optionActive,
  proposerInvitation,
} from "@/lib/direct/serie-pro-avis-serveur";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { chercherFigurants, demanderFigurant } from "@/lib/direct/mini-figurant-serveur";
import { direComplet, envoyerTable, fermerHeure, mesTables, tablesDuPro } from "@/lib/direct/mes-pros-serveur";
import { onYMange } from "@/lib/direct/mes-pros";
import { estLeProprietaire } from "@/lib/direct/serie-pro-fondateur-serveur";
import { placesDuPro } from "@/lib/direct/mini-places-serveur";
import { MINI_MOI_PAR_PACK, MINI_MOI_OFFERTS_PARRAINAGE, PRIX_OPTION_AVIS_CENTIMES } from "@/lib/direct/serie-pro-avis";
import {
  annoncePublique,
  choisirTexte,
  depotDansAnnonce,
  direAnnonce,
  effacerAnnonce,
  epinglerAnnonce,
  fabriquerScene,
  garderMaVoix,
  lesAnnonces,
  lienAnnonce,
  lireAnnonce,
  nouvelleAnnonce,
  partageAnnonce,
  proposerAnnonce,
  quotasAnnonces,
  suivreAnnonce,
  validerAnnonce,
} from "@/lib/direct/serie-pro-annonce-serveur";

export const dynamic = "force-dynamic";
/** Une image prend de trente secondes à deux minutes. */
export const maxDuration = 300;

const s = (v: unknown) => String(v ?? "").trim();
const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Ses caractères : 3 au plus, courts. */
/**
 * 📅 En pause (l'essai fini, pas abonné : `etatAbonnement`), ce qui fabrique quelque chose de neuf est refusé ; ce qui
 * montre, monte, partage ou efface ce qu'il a déjà reste ouvert.
 */
const FABRIQUENT = new Set([
  "acheter", "acheter-credits", "ajouter", "selfie", "avancer", "refaire",
  "photo", "ecrire", "spectacle", "voix", "invite-client", "invite-voisin",
  "avis-acheter", "avis-invitation", "avis-proposer", "avis-texte", "avis-voix", "avis-message",
  "annonce-nouvelle", "annonce-proposer", "annonce-texte", "annonce-voix", "annonce-scene",
  "table-envoyer",
]);
const PAUSE = `Ta série est en pause : abonne-toi dans ⚙️ Compte pour la relancer (${enEuros(PRIX_ABONNEMENT_HT_CENTIMES)} HT par mois).`;

const caracteresDe = (v: unknown): string[] | null =>
  Array.isArray(v)
    ? v
        .map((x) => texteCourt(x, 28))
        .filter(Boolean)
        .slice(0, 3)
    : null;

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = s(p?.slug);
  const token = s(p?.token);
  const action = s(p?.action) || "etat";
  if (!slug || !token) return non("slug/token requis");

  const supabase = createAdminClient();
  const { data } = await supabase.from("human_vitrine_sites").select("id, pro_token").eq("slug", slug).eq("channel", "letter").maybeSingle();
  const site = (data as Record<string, unknown> | null) ?? null;
  if (!site || !site.pro_token || s(site.pro_token) !== token) return non("Accès refusé.", 403);
  const siteId = s(site.id);
  const rendre = async (serie: Serie | null, plus: Record<string, unknown> = {}) => {
    if (!serie) return NextResponse.json({ ok: true, serie: null, ...plus });
    // (🍽️ le propriétaire de ClikMe essaie la carte des restaurants, quel que soit son métier)
    const [publique, menuAussi] = await Promise.all([seriePublique(supabase, siteId, serie), !onYMange(serie.commerce.metier) && estLeProprietaire(supabase, siteId)]);
    return NextResponse.json({ ok: true, serie: { ...publique, ...(menuAussi ? { menuAussi } : {}) }, ...plus });
  };

  try {
    let serie = await lireSerie(supabase, siteId);
    if (serie && abonnementAllume()) serie = await relireAbonnement(supabase, siteId, serie, action === "abonnement");
    if (action === "etat" || action === "abonnement") return rendre(serie);
    if (action === "email") {
      if (p && "email" in p) {
        const email = emailPro(p.email);
        if (s(p.email) && !email) return non("Cette adresse ne semble pas complète.");
        await ecrireEmailPro(supabase, siteId, email);
      }
      return NextResponse.json({ ok: true, email: await lireEmailPro(supabase, siteId) });
    }
    if (serie && FABRIQUENT.has(action) && enPause(serie)) return non(PAUSE, 402);
    // 🎁 (§ 12.14) un code du propriétaire ; même en pause : un mois offert la relance
    if (serie && action === "code") {
      const r = await utiliserCodePro(supabase, siteId, serie, p?.code);
      if ("erreur" in r) return non(r.erreur, r.statut);
      return rendre(r.serie, { offre: r.offre });
    }
    if (serie && action === "abonner") {
      if (!abonnementAllume()) return non("Pas encore ouvert.", 404);
      const r = await abonner(supabase, siteId, serie, { origine: new URL(request.url).origin });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, url: r.url, commande: r.commande });
    }
    if (serie && action === "abonnement-gerer") {
      const r = await gererAbonnement(serie, { retour: s(p?.retour).startsWith(new URL(request.url).origin) ? s(p?.retour) : new URL(request.url).origin });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, url: r.url });
    }

    if (action === "commencer") {
      const nom = texteCourt(p?.nom, 60);
      const metier = texteCourt(p?.metier, 40);
      if (!nom || !metier) return non("Le nom du commerce et son métier.");
      if (serie) {
        serie = { ...serie, commerce: { nom, metier } };
        await ecrireSerie(supabase, siteId, serie);
        return rendre(serie);
      }
      return rendre(await commencerSerie(supabase, siteId, { nom, metier }));
    }
    if (!serie) return non("Commence ta série d’abord.");

    if (action === "reglages") {
      const ton = TONS.some((t) => t.cle === p?.ton) ? (p?.ton as Ton) : serie.ton;
      const nom = texteCourt(p?.nom, 60) || serie.commerce.nom;
      const metier = texteCourt(p?.metier, 40) || serie.commerce.metier;
      // (un ton plus sage baisse la vulgarité de chacun sous son plafond)
      const plafond = plafondVulgarite(ton);
      // (P4) le rappel pour publier : une heure de 6 h à 22 h, ou null (éteint)
      const h = Number(p?.rappel);
      const rappel = p?.rappel === undefined ? serie.rappel : p.rappel === null ? null : Number.isInteger(h) && h >= 6 && h <= 22 ? { heure: h } : serie.rappel;
      serie = { ...serie, ton, rappel, commerce: { nom, metier }, personnages: serie.personnages.map((x) => ({ ...x, jauges: { ...x.jauges, vulgarite: Math.min(x.jauges.vulgarite, plafond) } })) };
      await ecrireSerie(supabase, siteId, serie);
      return rendre(serie);
    }

    const id = s(p?.id);
    const perso = id ? serie.personnages.find((x) => x.id === id && !x.accord?.retire) : undefined;

    if (action === "fiche") {
      if (!perso) return non("Quel personnage ?");
      const caracteres = caracteresDe(p?.caracteres);
      const voix = VOIX.some((v) => v.cle === p?.voix) ? s(p?.voix) : perso.voix;
      const ton = serie.ton;
      serie = changerPerso(serie, perso.id, (x) => ({
        ...x,
        nom: texteCourt(p?.nom) || x.nom,
        metier: texteCourt(p?.metier) || x.metier,
        ...(caracteres ? { caracteres } : {}),
        jauges: p?.jauges ? jaugesValides(p.jauges, x.jauges, ton) : x.jauges,
        voix,
      }));
      await ecrireSerie(supabase, siteId, serie);
      return rendre(serie);
    }

    if (action === "ajouter") {
      const role = ROLES_AJOUTABLES.includes(p?.role as Role) ? (p?.role as Role) : null;
      if (!role) return non("Quel rôle ?");
      const nom = texteCourt(p?.nom);
      if (!nom) return non("Son prénom.");
      if (comprisRestants(serie) <= 0) return non(`Tes ${presents(serie).length} personnages compris sont pris. Un personnage de plus : 9,90 € une fois.`, 402);
      const nouveau = nouveauPersonnage({ id: nouvelId(), role, nom, metier: texteCourt(p?.metier) || MODELES[role].libelle, reel: p?.reel !== false, compris: true, ton: serie.ton });
      serie = { ...serie, personnages: [...serie.personnages, nouveau] };
      await ecrireSerie(supabase, siteId, serie);
      return rendre(serie, { id: nouveau.id });
    }

    // 💳 (P6) un personnage de plus : la page de paiement (9,90 € une fois) ; il entre dans la troupe au retour
    if (action === "acheter-credits") {
      const r = await acheterCredits(supabase, siteId, serie, { origine: new URL(request.url).origin });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, url: r.url, commande: r.commande });
    }
    if (action === "acheter") {
      const r = await acheterPersonnage(supabase, siteId, serie, { role: p?.role, nom: p?.nom, metier: p?.metier, reel: p?.reel, origine: new URL(request.url).origin });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, url: r.url, commande: r.commande });
    }

    if (action === "retirer") {
      if (!perso) return non("Quel personnage ?");
      if (!ROLES_AJOUTABLES.includes(perso.role)) return non("Le patron, l’Ange et le Démon restent dans la série.");
      await effacerPersonnage(supabase, siteId, perso.id);
      if (perso.invitation) await oublierInvitation(supabase, perso.invitation);
      serie = { ...serie, personnages: serie.personnages.filter((x) => x.id !== perso.id) };
      await ecrireSerie(supabase, siteId, serie);
      return rendre(serie);
    }

    if (action === "selfie") {
      if (!perso) return non("Quel personnage ?");
      if (p?.accord !== true) return non("Il faut l’accord de la personne pour que son visage joue dans la série.");
      const selfie = photoDe(p?.selfie);
      if (!selfie) return non("Selfie manquant ou trop lourd (3 Mo au plus).");
      const f = await fabriquerDepuisSelfie(supabase, siteId, serie, perso.id, selfie, { par: "pro" });
      if ("erreur" in f) return NextResponse.json({ error: f.erreur, serie: f.serie ? await seriePublique(supabase, siteId, f.serie) : undefined }, { status: f.statut });
      // (la suite part tout de suite : l'Ange, le Démon, les rushes)
      return rendre((await avancerLaTroupe(supabase, siteId, f.serie, { force: true }).catch(() => ({ serie: f.serie }))).serie);
    }

    if (action === "lien") {
      if (!perso || !perso.reel || perso.role === "patron") return non("Quel employé ?");
      const r = await creerInvitation(supabase, siteId, serie, perso.id);
      return rendre(r.serie, { lien: `/serie-pro/${r.jeton}` });
    }

    if (action === "avancer") return rendre((await avancerLaTroupe(supabase, siteId, serie)).serie);

    if (action === "refaire") {
      if (!perso) return non("Quel personnage ?");
      return rendre(await refairePersonnage(supabase, siteId, serie, perso.id));
    }

    if (action === "lancer") {
      const coeur = serie.personnages.filter((x) => x.role === "patron" || x.role === "ange" || x.role === "demon");
      if (!coeur.every((x) => x.fabrication === "pret")) return non("Ton Mini-moi, ton Ange et ton Démon ne sont pas encore prêts.");
      serie = { ...serie, lancee: serie.lancee ?? new Date().toISOString() };
      // 🤝 venu par le lien d'un autre commerce : son parrain reçoit ses personnages offerts (une fois)
      serie = await crediterParrain(supabase, siteId, serie, MINI_MOI_OFFERTS_PARRAINAGE).catch(() => serie as Serie);
      await ecrireSerie(supabase, siteId, serie);
      return rendre(serie);
    }

    // ─── la semaine (lot P2) ───
    // ─── 🏘️ les demandes de cross-over reçues (le voisin) ───
    if (action.startsWith("demande")) {
      if (!serie.lancee) return non("Entre d’abord dans ta série.");
      const id = s(p?.id);
      if (action === "demandes") return rendre(serie, { demandes: await demandesPubliques(supabase, serie) });
      if (action === "demande-repondre") {
        const r = await repondreVoisin(supabase, siteId, serie, id, p?.oui === true);
        if ("erreur" in r) return non(r.erreur);
        return rendre(r.serie, { demandes: await demandesPubliques(supabase, r.serie) });
      }
      if (action === "demande-relire") {
        const r = await relireVoisin(supabase, serie, id, p?.lignes);
        if ("erreur" in r) return non(r.erreur);
        return rendre(serie, { demandes: await demandesPubliques(supabase, serie) });
      }
      if (action === "demande-retirer") {
        const r = await retirerVoisin(supabase, siteId, serie, id);
        if ("erreur" in r) return non(r.erreur);
        return rendre(r.serie, { demandes: await demandesPubliques(supabase, r.serie) });
      }
      return non("Action inconnue.");
    }

    if (["semaine", "photo", "ecrire", "voix", "depot", "valider-episode", "spectacle", "spectacle-suivre", "lien-episode", "partage", "voisins", "invite-client", "invite-voisin", "invite-annuler", "figurants", "figurant-demander"].includes(action)) {
      if (!serie.lancee) return non("Entre d’abord dans ta série.");
      const avecSemaine = async (sem: Awaited<ReturnType<typeof lireLaSemaine>>, plus: Record<string, unknown> = {}) => rendre(serie, { semaine: sem ? await semainePublique(supabase, siteId, sem) : null, ...plus });
      let sem = await lireLaSemaine(supabase, siteId);
      if (action === "semaine") return avecSemaine(sem);
      if (action === "photo") {
        const photo = photoDe(p?.photo);
        if (!photo) return non("Photo manquante ou trop lourde (3 Mo au plus).");
        const r = await deposerPhoto(supabase, siteId, photo);
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine);
      }
      if (!sem) return non("Prends d’abord la photo de la semaine.");
      // ⭐🏘️ les invités de l'épisode spectacle
      if (action === "voisins") return rendre(serie, { voisins: await voisinsDeLaVille(supabase, siteId) });
      if (action === "invite-client") {
        const r = await inviterClient(supabase, siteId, sem, { prenom: p?.prenom, role: p?.role });
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine, { lien: lienGuest(r.jeton) });
      }
      // 🎬 un figurant parmi les Mini-moi de ses clients, ou de sa ville
      if (action === "figurants" && miniAllumee()) return rendre(serie, await chercherFigurants(supabase, siteId, p?.ou));
      if (action === "figurant-demander" && miniAllumee()) {
        const r = await demanderFigurant(supabase, siteId, serie, sem, { figurant: p?.figurant, phrase: p?.phrase });
        if ("erreur" in r) return non(r.erreur, r.statut);
        return avecSemaine(r.semaine);
      }
      if (action === "invite-voisin") {
        const r = await inviterVoisin(supabase, siteId, serie, sem, { slug: p?.voisin, sujet: p?.sujet });
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine);
      }
      if (action === "invite-annuler") {
        const r = await annulerInvite(supabase, siteId, sem, s(p?.id));
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine);
      }
      const n = Number(p?.n);
      if (action === "ecrire") {
        const r = await ecrireLHistoire(supabase, siteId, serie, sem, n >= 1 && n <= 4 ? n : undefined);
        if ("erreur" in r) return non(r.erreur, r.statut);
        serie = r.serie;
        return avecSemaine(r.semaine);
      }
      if (action === "spectacle") {
        const r = await tournerSpectacle(supabase, siteId, serie, sem);
        if ("erreur" in r) return non(r.erreur, r.statut);
        serie = r.serie;
        return avecSemaine(r.semaine);
      }
      if (action === "spectacle-suivre") return avecSemaine(await suivreSpectacle(supabase, siteId, sem));
      if (!(n >= 1 && n <= 4)) return non("Quel épisode ?");
      if (action === "voix") {
        const r = await direLEpisode(supabase, siteId, serie, sem, n);
        if ("erreur" in r) return non(r.erreur, r.statut);
        serie = r.serie;
        return avecSemaine(r.semaine);
      }
      if (action === "lien-episode") {
        const r = await lienEpisode(supabase, siteId, sem, n);
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine, { lien: `/serie-pro/episode/${r.jeton}` });
      }
      if (action === "partage") {
        const r = await noterPartage(supabase, siteId, sem, n, s(p?.ou));
        if ("erreur" in r) return non(r.erreur);
        return avecSemaine(r.semaine);
      }
      if (action === "depot") {
        const r = await depotEpisode(supabase, siteId, sem, n, s(p?.type));
        if ("erreur" in r) return non(r.erreur, 502);
        return NextResponse.json({ ok: true, ...r });
      }
      const r = await validerEpisode(supabase, siteId, serie, sem, n, s(p?.fichier));
      if ("erreur" in r) return non(r.erreur);
      // (🏘️ l'épisode du cross-over revient aussi au voisin, pour sa série)
      sem = await prevenirLesVoisins(supabase, siteId, r.semaine);
      serie = r.serie;
      return avecSemaine(sem);
    }

    // ─── ⭐ l'option avis ───
    if (action === "avis" || action.startsWith("avis-")) {
      if (!serie.lancee) return non("Entre d’abord dans ta série.");
      const s0 = serie;
      const etatAvis = async (plus: Record<string, unknown> = {}) => {
        const [invitation, avis, places] = await Promise.all([lireInvitationAvis(supabase, siteId), lesAvis(supabase, siteId), miniAllumee() ? placesDuPro(supabase, siteId) : null]);
        return rendre(serie, {
          option: { active: optionActive(s0), miniMoiRestants: miniMoiRestants(s0), parPack: MINI_MOI_PAR_PACK, prix: PRIX_OPTION_AVIS_CENTIMES },
          invitation: invitation ? await invitationPublique(supabase, siteId, invitation) : null,
          avis: await Promise.all(avis.map((a) => avisPublic(supabase, siteId, a, { contact: true }))),
          places,
          parrainage: { filleuls: (s0.filleuls ?? []).length, offerts: s0.offerts ?? 0, parFilleul: MINI_MOI_OFFERTS_PARRAINAGE },
          ...plus,
        });
      };
      if (action === "avis") return etatAvis();
      if (action === "avis-acheter") {
        const r = await acheterOptionAvis(supabase, siteId, serie, { origine: new URL(request.url).origin });
        if ("erreur" in r) return non(r.erreur, r.statut);
        return NextResponse.json({ ok: true, url: r.url });
      }
      if (action === "avis-invitation") {
        const photo = p?.photo ? photoDe(p.photo) : null;
        if (p?.photo && !photo) return non("Photo trop lourde (3 Mo au plus).");
        const r = await nouvelleInvitation(supabase, siteId, serie, { qui: p?.qui, scenario: p?.scenario, photo });
        if ("erreur" in r) return non(r.erreur, r.statut);
        return etatAvis();
      }
      if (action.startsWith("avis-message")) {
        if (action === "avis-message") {
          const inv = await lireInvitationAvis(supabase, siteId);
          const r = await nouveauMessage(supabase, siteId, serie, { clients: p?.clients, cadeau: p?.cadeau, promo: p?.promo, qui: inv?.qui[0] ?? "" });
          if ("erreur" in r) return non(r.erreur, r.statut);
          serie = r.serie;
          return rendre(serie, { message: await messagePourLePro(supabase, siteId, r.message) });
        }
        const m = await lireMessage(supabase, siteId, s(p?.id));
        if (!m) return non("Ce message n’existe plus.", 404);
        if (action === "avis-message-depot") {
          const r = await depotMessage(supabase, siteId, m, s(p?.type));
          if ("erreur" in r) return non(r.erreur, r.statut);
          return NextResponse.json({ ok: true, ...r });
        }
        if (action === "avis-message-garder") {
          const r = await garderMessage(supabase, siteId, m, s(p?.fichier));
          if ("erreur" in r) return non(r.erreur, r.statut);
          return rendre(serie, { message: await messagePourLePro(supabase, siteId, r.message) });
        }
        return non("Action inconnue.");
      }
      const inv = await lireInvitationAvis(supabase, siteId);
      if (!inv) return non("Fais d’abord ton invitation.", 404);
      const avecInv = async (i: typeof inv) => etatAvis({ invitation: await invitationPublique(supabase, siteId, i!) });
      if (action === "avis-proposer") {
        const r = await proposerInvitation(supabase, siteId, serie, inv);
        if ("erreur" in r) return non(r.erreur, r.statut);
        serie = r.serie;
        return avecInv(r.invitation);
      }
      if (action === "avis-texte") {
        const r = await choisirTexteInvitation(supabase, siteId, inv, { k: p?.k, lignes: p?.lignes });
        if ("erreur" in r) return non(r.erreur, r.statut);
        return avecInv(r.invitation);
      }
      if (action === "avis-voix") {
        const r = await direInvitation(supabase, siteId, serie, inv);
        if ("erreur" in r) return non(r.erreur, r.statut);
        serie = r.serie;
        return avecInv(r.invitation);
      }
      if (action === "avis-depot") {
        const r = await depotInvitation(supabase, siteId, s(p?.type));
        if ("erreur" in r) return non(r.erreur, r.statut);
        return NextResponse.json({ ok: true, ...r });
      }
      if (action === "avis-garder") {
        const r = await garderInvitation(supabase, siteId, inv, s(p?.fichier));
        if ("erreur" in r) return non(r.erreur, r.statut);
        return avecInv(r.invitation);
      }
      return non("Action inconnue.");
    }

    // ─── 🍽️ le menu sous la cloche ───
    if ((action === "tables" || action === "tables-suivre" || action === "table-envoyer" || action === "table-complet" || action === "table-heure") && miniAllumee()) {
      if (!serie.lancee) return non("Entre d’abord dans ta série.");
      if (action === "tables") return NextResponse.json({ ok: true, mesTables: await mesTables(supabase, siteId, serie) });
      if (action === "table-envoyer") {
        const r = await envoyerTable(supabase, siteId, serie, { plat: p?.plat, menu: p?.menu, plats: p?.plats, quand: p?.quand, clients: p?.clients });
        if ("erreur" in r) return non(r.erreur, r.statut);
      }
      if (action === "table-heure") {
        const r = await fermerHeure(supabase, siteId, p?.id, p?.heure, p?.oui !== false);
        if ("erreur" in r) return non(r.erreur, r.statut);
      }
      if (action === "table-complet") await direComplet(supabase, siteId, p?.id, p?.oui !== false);
      return NextResponse.json({ ok: true, tables: await tablesDuPro(supabase, siteId) });
    }

    // ─── les annonces (lot P5) ───
    if (action === "annonces" || action.startsWith("annonce-")) {
      if (!serie.lancee) return non("Entre d’abord dans ta série.");
      const avec = async (a: Awaited<ReturnType<typeof lireAnnonce>>, plus: Record<string, unknown> = {}) => rendre(serie, { annonce: a ? await annoncePublique(supabase, siteId, a) : null, quotas: quotasAnnonces(serie as Serie), ...plus });
      if (action === "annonces") return rendre(serie, { annonces: await lesAnnonces(supabase, siteId), quotas: quotasAnnonces(serie) });
      if (action === "annonce-nouvelle") {
        const photo = p?.photo ? photoDe(p.photo) : null;
        if (p?.photo && !photo) return non("Photo trop lourde (3 Mo au plus).");
        const r = await nouvelleAnnonce(supabase, siteId, serie, { texte: p?.texte, qui: p?.qui, ou: p?.ou, voix: p?.voix, photo, express: p?.express, etiquette: p?.etiquette, lignes: p?.lignes });
        if ("erreur" in r) return non(r.erreur, r.statut);
        return avec(r.annonce);
      }
      const a = await lireAnnonce(supabase, siteId, s(p?.id));
      if (!a) return non("Quelle annonce ?", 404);
      type R = { annonce: NonNullable<typeof a>; serie?: Serie } | { erreur: string; statut: number };
      const suite = async (r: R, plus: Record<string, unknown> = {}) => {
        if ("erreur" in r) return non(r.erreur, r.statut);
        if (r.serie) serie = r.serie;
        return avec(r.annonce, plus);
      };
      if (action === "annonce-proposer") return suite(await proposerAnnonce(supabase, siteId, serie, a));
      if (action === "annonce-texte") return suite(await choisirTexte(supabase, siteId, a, { k: p?.k, lignes: p?.lignes }));
      if (action === "annonce-voix") return suite(await direAnnonce(supabase, siteId, serie, a));
      if (action === "annonce-depot") {
        const r = await depotDansAnnonce(supabase, siteId, a, p?.quoi === "voix" ? "voix" : "video", s(p?.type), Math.max(0, Math.min(4, Number(p?.i) || 0)));
        if ("erreur" in r) return non(r.erreur, r.statut);
        return NextResponse.json({ ok: true, ...r });
      }
      if (action === "annonce-ma-voix") return suite(await garderMaVoix(supabase, siteId, a, Number(p?.i), s(p?.fichier)));
      if (action === "annonce-scene") return suite(await fabriquerScene(supabase, siteId, serie, a));
      if (action === "annonce-suivre") return avec(await suivreAnnonce(supabase, siteId, a));
      if (action === "annonce-valider") return suite(await validerAnnonce(supabase, siteId, a, s(p?.fichier)));
      if (action === "annonce-lien") {
        const r = await lienAnnonce(supabase, siteId, a);
        return "erreur" in r ? non(r.erreur, r.statut) : avec(r.annonce, { lien: `/serie-pro/episode/${r.jeton}` });
      }
      if (action === "annonce-partage") return suite(await partageAnnonce(supabase, siteId, a, s(p?.ou)));
      if (action === "annonce-epingler") return avec(await epinglerAnnonce(supabase, siteId, a, p?.oui !== false));
      if (action === "annonce-effacer") {
        await effacerAnnonce(supabase, siteId, a);
        return rendre(serie, { annonces: await lesAnnonces(supabase, siteId), quotas: quotasAnnonces(serie) });
      }
    }

    return non("Action inconnue.");
  } catch (e) {
    console.error("[serie-pro]", e);
    return non("Erreur du serveur.", 500);
  }
}
