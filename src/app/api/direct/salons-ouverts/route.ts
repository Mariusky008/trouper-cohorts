// 🛋️ LES SALONS OUVERTS (`lib/direct/salons-ouverts.ts`, `salons-ouverts-serveur.ts` ; `docs/univers/decouvrir.md`,
// sections 5, 6 et 18 ; les lots D3 et D4) — le sien seulement (le cookie d'habitant).
//
// GET ?accueil=1                               → { cartes, age?, invitations?, demandes? } : les salons, ses passions
//                                                d'abord (`age` : dis d'abord si tu as 18 ans) ; ce qui l'attend
// GET ?salon=<id>&depuis=<ms>&connus=<q,q>     → { pouls } : qui est là, ce qui s'est dit depuis ; il redit qu'il est là
// GET ?avant=<vidéo>&salon=<id>               → { avant } : 🛋️ ceux qui l'ont vue avant moi (5 au plus, leurs réactions)
// GET ?reapparaitre=1 ; POST { action: "reapparaitre", oui } → { oui } : « Ma figurine peut réapparaître dans les salons »
// GET ?conversation=<id>                       → { messages } : les 48 dernières heures
// POST { action: "age", adulte }               → { adulte } : 18 ans ou plus (un « non » ne se retourne pas)
// POST { action: "entrer", theme }             → { ouverture } : le salon le plus rempli qui a une place
// POST { action: "ecrire", salon, sorte, texte?, cle?, a? } → { message } ; un texte relu avant de partir (`refus`)
// POST { action: "jeu", salon, sorte: "accord", texte, video } → { jeu } : 🙋 « Qui est d'accord ? » (relu ; un jeu à la fois,
//                                                un par personne et par vidéo ; le pouls porte `jeu`)
// POST { action: "voter", salon, jeu, v: "oui" | "non" } → { ok } : son vote, tant que le jeu est ouvert (30 s)
// 🎯 (le défi) POST { action: "jeu", salon, sorte: "defi", a, texte, video, quand: 30 | 60 | "fin", reste } → { jeu } ;
//    { action: "pas-maintenant-defi", salon, jeu } (le défié) ; { action: "temoigner", salon, jeu, v } (le moment de
//    vérité) ; GET ?mes-defis=1 → { points } : mon total, chez moi seulement
// POST { action: "sortir", salon, t?, duree? } → { ok } : sa place se libère (😴 parti avant la fin : sa figurine dort)
// POST { action: "signaler", salon, q, motif, message? } → { ok, exclu } ; trois en une heure : 24 h dehors
// POST { action: "ne-plus-voir" | "revoir", q } → { caches }
// 🎬 LE LOT D2, LA SÉANCE CHEZ MOI (le salon « chez-<q> » : pouls, écrire, sortir, conversation comme un salon ouvert)
// POST { action: "entrer-chez", chez: "moi" | <clé>, place? } → { ouverture } : ma télé ; chez un proche qui m'invite
// POST { action: "entrer-groupe", groupe }      → { ouverture } : 👥 (lot G4) le salon d'un de mes groupes
//                                               (`place` : le jeton d'un lien WhatsApp — sa place libre, et proches ;
//                                               `video` : 📼 chez moi, « Revoir » une vidéo déjà vue)
// POST { action: "place", salon?, chez? }      → { lien, prenom, chez? } : ➕ un lien qui réserve une place libre de ma télé
//                                                (👥 chez un proche : une place chez lui, et nous deux devenons proches)
//                                               (six heures, une personne ; `decouvrir.md` section 30)
// POST { action: "tele", salon, quoi: "video" | "suivante" | "pause" | "jouer", id? } → { seance } : l'hôte mène la télé
// POST { action: "inviter", cles: [<clé>…] }   → { invites } : trois proches au plus (une notification chacun) ; 👥 avec
//                                                `salon` et `chez` (la clé de l'hôte) : assis chez un proche, j'invite UN
//                                                DE MES proches à une place libre (l'hôte est prévenu)
// (🎞️ `entrer-chez` : l'invité avec une vidéo reçoit `tele.gardee` — il la garde, à son rythme ; `tele` : un invité met
//  aussi en pause et reprend, ensemble ; choisir la vidéo reste à l'hôte)
// POST { action: "inviter-video", id, t, cles } → { invites, titre, cle } : 👥 depuis ma télé du jour, sans la quitter —
//                                                 ma séance se cale sur cette vidéo (à cette seconde, en pause), mes
//                                                 proches sont invités avec elle (`ma-maison.md`, section 25)
// POST { action: "pas-maintenant", cle }       → { ok } : l'invitation de cet hôte s'en va
// POST { action: "rejoindre", chez }           → { invite? | demande? } : 🙋 (lot F3) demander à rejoindre la séance d'un
//                                                 proche ; l'hôte la voit dans son pouls (`rejoindre`), la fait entrer
//                                                 (« inviter ») ou la laisse :
// POST { action: "laisser-demande", cle }      → { ok }
// 📷 (21 novembre 2026, « tout pour tous » ; `decouvrir.md` section 34) DANS LA SÉANCE :
// POST { action: "tete", salon, e }            → { ok } : la tête que ma caméra voit (un mot, `null` neutre, « off »)
// GET ?salon=<chez-…>&vivante=<q>              → { vivante } : sa figurine vivante, pour copier sa tête en direct
// (le pouls d'une séance rend `tetes` : la tête de chacun, en ce moment ; `tele` : `quoi: "aller", t` — revoir un moment)
// 🗄️ LE LOT D5
// POST { action: "aimer", salon, message }     → { aimes, etagere } : trois cœurs, le message monte sur l'étagère
// GET ?etagere=<id>                            → { moments } : l'étagère du salon (de son thème)
// POST { action: "garder", salon, moment }     → { id } : le moment va sur mon étagère, dans ma maison
// POST { action: "proche", salon, q }          → { proches?, envoyee? } : « 👯 Ajouter en proche »
// POST { action: "repondre-proche", q, oui }   → { proches } : accepter (ou non) une demande reçue
// POST { action: "proposer-morceau", salon, lien? | id? } → { platine, titre, part? } : 🎵 (le lot M1) dans le salon de la
//      musique, un morceau dans la file (un lien YouTube, ou un clip de la radio du jour) ; rien ne passe : il part
// POST { action: "coeur-morceau", salon, q }   → { platine } : ❤️ fait monter (ou plus) le morceau de q dans la file
// POST { action: "retirer-morceau", salon }    → { platine } : ↩️ retire le sien de la file
// `CLIKME_SALONS_OUVERTS=0` : les salons ouverts sont fermés (404) ; les séances entre proches restent possibles.
import { lancerJeu, mesPointsDeDefis, pasMaintenantAuDefi, temoignerAuDefi, voterAuJeu } from "@/lib/direct/jeux-salon-serveur";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantOuPanne } from "@/lib/direct/habitant";
import { direSesDixHuitAns } from "@/lib/direct/majorite-serveur";
import { salonsOuverts } from "@/lib/direct/interrupteurs-serveur";
import {
  accueilDesSalons,
  actionDePlatine,
  aimerMessage,
  conversationDuSalon,
  demanderProche,
  ecrireAuSalon,
  entrerAuSalon,
  entrerAuGroupe,
  reapparaitDansLesSalons,
  reglerReapparaitre,
  spectateursAvant,
  entrerChez,
  etagereDuSalon,
  garderMoment,
  inviterALaSeance,
  poserMaTete,
  vivanteDeLaSeance,
  inviterChezMoi,
  inviterSurUneVideo,
  mesInvitations,
  reserverUnePlace,
  nePlusVoir,
  poulsDuSalon,
  demanderARejoindre,
  laisserLaDemande,
  refuserInvitation,
  repondreDemande,
  signalerAuSalon,
  sortirDuSalon,
  teleDeLaSeance,
} from "@/lib/direct/salons-ouverts-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };
// (27 novembre 2026, le propriétaire : « Pour entrer, il te faut ta figurine » alors qu'il en a une) la base qui n'a pas
// répondu n'est pas une figurine absente : 503, et l'écran propose de réessayer
const PANNE = { error: "Le salon ne répond pas pour l’instant. Réessaie dans un instant.", panne: true };
const FERMES = { error: "Les salons ouverts sont fermés pour l’instant." };
// (les séances entre proches ne passent pas par l'interrupteur des salons ouverts)
const SEANCE = new Set(["entrer-chez", "entrer-groupe", "tele", "inviter", "inviter-video", "place", "pas-maintenant", "rejoindre", "laisser-demande"]);
// (👥 lot G4 : le salon d'un groupe non plus — ses membres seulement)
const enSeance = (salon: unknown) => /^(chez|groupe)-/.test(String(salon ?? ""));

export async function GET(request: Request) {
  const u = new URL(request.url).searchParams;
  const ouverts = salonsOuverts();
  if (!ouverts && !u.get("accueil") && !enSeance(u.get("salon") ?? u.get("conversation"))) return NextResponse.json(FERMES, { status: 404, headers: sansCache });
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  // (salons fermés : l'accueil ne montre plus que les invitations devant la télé d'un proche)
  if (u.get("accueil")) return NextResponse.json({ ok: true, ...(ouverts ? await accueilDesSalons(supabase, moi) : { cartes: [], invitations: await mesInvitations(supabase, moi).catch(() => []) }) }, { headers: sansCache });
  if (u.get("etagere")) {
    const r = await etagereDuSalon(supabase, moi, u.get("etagere"));
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, moments: r.moments }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  }
  if (u.get("conversation")) {
    const r = await conversationDuSalon(supabase, moi, u.get("conversation"));
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, messages: r.messages }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  }
  // (📷 la figurine vivante de quelqu'un de la séance : pour copier sa tête en direct)
  if (u.get("vivante")) {
    const v = await vivanteDeLaSeance(supabase, moi, u.get("salon"), u.get("vivante"));
    return NextResponse.json(v.error ? { error: v.error } : { ok: true, vivante: v.vivante ?? null }, { status: v.error ? (v.statut ?? 400) : 200, headers: sansCache });
  }
  // (🛋️ « salon toujours rempli » : ceux qui ont vu cette vidéo avant moi ; ⚙️ mon réglage)
  if (u.get("avant")) {
    const r = await spectateursAvant(supabase, moi, u.get("salon"), u.get("avant"));
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, avant: r.avant ?? [] }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  }
  if (u.get("reapparaitre")) return NextResponse.json({ ok: true, oui: await reapparaitDansLesSalons(supabase, moi.id) }, { headers: sansCache });
  if (u.get("mes-defis")) return NextResponse.json({ ok: true, points: await mesPointsDeDefis(supabase, moi).catch(() => 0) }, { headers: sansCache });
  const r = await poulsDuSalon(supabase, moi, u.get("salon"), u.get("depuis"), u.get("connus"));
  return NextResponse.json(r.error ? { error: r.error } : { ok: true, pouls: r.pouls }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
}

export async function POST(request: Request) {
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (!salonsOuverts() && !SEANCE.has(String(p.action)) && !enSeance(p.salon)) return NextResponse.json(FERMES, { status: 404, headers: sansCache });
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const repondre = (r: { error?: string; statut?: number }, ok: Record<string, unknown> = {}, aussi: Record<string, unknown> = {}) =>
    NextResponse.json(r.error ? { error: r.error, ...aussi } : { ok: true, ...ok }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  if (p.action === "reapparaitre") return NextResponse.json({ ok: true, ...(await reglerReapparaitre(supabase, moi, p.oui)) }, { headers: sansCache });
  if (p.action === "age") {
    const r = await direSesDixHuitAns(supabase, moi.id, p.adulte);
    return repondre(r, { adulte: r.adulte });
  }
  if (p.action === "entrer") {
    const r = await entrerAuSalon(supabase, moi, p.theme);
    return repondre(r, { ouverture: r.ouverture }, { ...(r.age ? { age: true } : {}), ...(r.figurine ? { figurine: true } : {}), ...(r.exclu ? { exclu: true } : {}) });
  }
  if (p.action === "ecrire") {
    const r = await ecrireAuSalon(supabase, moi, p);
    return repondre(r, { message: r.message }, r.refus ? { refus: r.refus } : {});
  }
  // (🙋 les jeux du salon, 26 novembre 2026)
  if (p.action === "jeu") {
    const r = await lancerJeu(supabase, moi, p);
    return repondre(r, { jeu: r.jeu }, r.refus ? { refus: r.refus } : {});
  }
  if (p.action === "voter") return repondre(await voterAuJeu(supabase, moi, p));
  if (p.action === "pas-maintenant-defi") return repondre(await pasMaintenantAuDefi(supabase, moi, p));
  if (p.action === "temoigner") return repondre(await temoignerAuDefi(supabase, moi, p));
  if (p.action === "sortir") return repondre(await sortirDuSalon(supabase, moi, p.salon, { t: p.t, duree: p.duree }));
  if (p.action === "signaler") {
    const r = await signalerAuSalon(supabase, moi, p);
    return repondre(r, { exclu: Boolean(r.exclu) });
  }
  if (p.action === "ne-plus-voir" || p.action === "revoir") {
    const r = await nePlusVoir(supabase, moi, p.q, p.action === "revoir");
    return repondre(r, { caches: r.caches });
  }
  // 🎬 la séance chez moi
  if (p.action === "entrer-chez") {
    const r = await entrerChez(supabase, moi, p.chez, p.place, p.video);
    return repondre(r, { ouverture: r.ouverture }, r.figurine ? { figurine: true } : {});
  }
  // 👥 (lot G4) le salon d'un groupe
  if (p.action === "entrer-groupe") {
    const r = await entrerAuGroupe(supabase, moi, p.groupe);
    return repondre(r, { ouverture: r.ouverture }, { ...(r.age ? { age: true } : {}), ...(r.figurine ? { figurine: true } : {}), ...(r.exclu ? { exclu: true } : {}) });
  }
  if (p.action === "tele") {
    const r = await teleDeLaSeance(supabase, moi, p);
    return repondre(r, { seance: r.seance });
  }
  if (p.action === "tete") return repondre(await poserMaTete(supabase, moi, p.salon, p.e));
  if (p.action === "inviter") {
    // (👥 21 novembre 2026 : `salon` + `chez` — assis chez un proche, j'invite un de mes proches à une place libre)
    const r = p.salon ? await inviterALaSeance(supabase, moi, p.salon, p.chez, p.cles) : await inviterChezMoi(supabase, moi, p.cles);
    return repondre(r, { invites: r.invites });
  }
  if (p.action === "place") {
    const r = await reserverUnePlace(supabase, moi, { salon: p.salon, chez: p.chez });
    return repondre(r, { lien: r.lien, prenom: r.prenom, ...(r.chez ? { chez: r.chez } : {}) });
  }
  if (p.action === "inviter-video") {
    const r = await inviterSurUneVideo(supabase, moi, p);
    return repondre(r, { invites: r.invites, titre: r.titre, cle: r.cle });
  }
  if (p.action === "pas-maintenant") return repondre(await refuserInvitation(supabase, moi, p.cle));
  // 🙋 (lot F3) depuis le fil : demander à rejoindre la séance d'un proche ; l'hôte laisse une demande
  if (p.action === "rejoindre") {
    const r = await demanderARejoindre(supabase, moi, p.chez);
    return repondre(r, { ...(r.invite ? { invite: true } : {}), ...(r.demande ? { demande: true } : {}) });
  }
  if (p.action === "laisser-demande") return repondre(await laisserLaDemande(supabase, moi, p.cle));
  // 🗄️ l'étagère, 👯 les proches
  if (p.action === "aimer") {
    const r = await aimerMessage(supabase, moi, p);
    return repondre(r, { aimes: r.aimes, etagere: Boolean(r.etagere) });
  }
  if (p.action === "garder") {
    const r = await garderMoment(supabase, moi, p);
    return repondre(r, { id: r.id });
  }
  if (p.action === "proche") {
    const r = await demanderProche(supabase, moi, p);
    return repondre(r, { proches: Boolean(r.proches), envoyee: Boolean(r.envoyee), ...(r.deja ? { deja: true } : {}) });
  }
  if (p.action === "proposer-morceau" || p.action === "coeur-morceau" || p.action === "retirer-morceau") {
    const r = await actionDePlatine(supabase, moi, p);
    return repondre(r, { platine: r.platine, ...(r.titre ? { titre: r.titre } : {}), ...(r.part ? { part: true } : {}) });
  }
  if (p.action === "repondre-proche") {
    const r = await repondreDemande(supabase, moi, p);
    return repondre(r, { proches: Boolean(r.proches) });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
