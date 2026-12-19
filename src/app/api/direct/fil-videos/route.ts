// 🎞️ DÉCOUVRIR, LE FIL DES VIDÉOS DU JOUR (lot FV1, 28 novembre 2026 ; `lib/direct/fil-videos.ts`,
// `fil-videos-serveur.ts`, `docs/univers/fil-videos.md`). Le sien seulement : celui du cookie d'habitant.
//
// GET              → { fil } : les vidéos du jour de sa maison, dans l'ordre, et les thèmes du filtre.
// GET ?video=<id>  → { details } : ceux qui l'ont vue avant lui (leurs réactions à leur seconde), les mots dits à leur
//                    seconde, combien ont réagi, combien de mots, ses réactions à lui.
// POST { action: "reagir", id, t, cle, cote? }     → { ok, garde } : sa réaction à cette seconde (😇😈 lot AD4 : `cote`, faite par son ange ou son démon).
// POST { action: "dire", id, t, texte, accord }    → { ecrit } : un mot dans la discussion de la vidéo, à sa seconde.
// 🪧 (phase 1, P3) POST { action: "planter", id, t, texte, accord } → { pancarte } ; { action: "pancarte-effacer", id } ;
//    { action: "pancarte-signaler", id, q } → { cache } : la pancarte plantée à la seconde.
// 📺 (lot R9) POST { action: "commenter", id, t, sorte: "pancarte" | "ecrit" | "voix" | "reaction" (D4), texte | son + duree | reaction, gags } →
//    { commentaire } ; { action: "commentaire-effacer", id } ; { action: "commentaire-signaler", id, q } → { cache }.
// ⚖️ (phase 1, P4) POST { action: "camp", id, camp: 1 | 2 } → { camps } : choisir son camp à la fin de la vidéo.
// ⚔️ (phase 2, D1-D2) POST { action: "duel-adversaire", id, sauf? } → { adversaire? } ; { action: "duel-lancer", id, contre | ouvert,
//    t? } → { duel } ; { action: "duel-jouer", id, duel, arme: "voix" | "pancarte" | "preuve", son + duree | texte | t } → { duel } ;
//    { action: "duel-decliner", id, duel } : le duel éclair. 🤝 (E4) `accord: true` au lancer et à la réponse ;
//    { action: "duel-accord", id, duel, oui } → { duel } : un joueur change d'avis sur le partage. 🚶 (D4) { action: "duel-salle", id, duel } → { salle } ;
//    { action: "duel-bouger", id, duel, cote: "a" | "b" } (traverser) | { …, coeur: "a" | "b" } (❤️, ou le reprendre) → { salle }.
// ❓ (R3b) { action: "duel-question", id, duel, a: "a" | "b", texte } → { salle } : ma question à un joueur (une par duel) ;
//    { action: "duel-reponse", id, duel, question: <clé de qui l'a posée>, arme: "voix" | "ecrit", texte? | son + duree } → { salle }.
//      ✨ (lot L3) `moment: { de, s }` : le tour regardé et la seconde de son passage (les meilleurs moments de l’épisode).
//      😂 `reaction: "rire" | "surprise" | "fache" | "reflexion" | "bravo"` (avec `moment`) : la rangée « Réagis », pendant un tour.
// ⚔️ (lot L2) le duel en direct, quand les deux sont dans la salle (`duel-lancer` le voit tout seul) : { action:
//    "duel-accepter", id, duel, accord? } → { duel } (ses 20 s) ; { action: "duel-direct", id, duel } → { duel, salle }.
// 🛋️ (lot FV2) la salle de la vidéo, en direct :
// GET ?salle=<id>&depuis=<ms>                      → { salle } : qui y est (nommés), combien la regardent sans entrer
//                                                    (comptés), ce qui s'y est passé depuis `depuis`.
// POST { action: "regarder", id }                  → { salle } : elle joue sur son écran (redit toutes les 12 s).
// POST { action: "entrer", id }                    → { salle } : il a déplié la salle ; réagir et dire un mot font
//                                                    entrer aussi.
// POST { action: "sortir", id }                    → { ok } : une autre vidéo, l'appli en arrière-plan.
// 🪪 (lot FV7) la fiche d'une figurine de la salle (là maintenant, ou qui l'a vue plus tôt) :
// GET ?vivante=<clé>&id=<vidéo>                     → { vivante } : 🎭 sa figurine vivante (sa tête prend l'émotion quand il
//                                                    réagit), ou `null` ; quelqu'un qu'il ne voit pas dans la salle : 404.
// GET ?fiche=<clé>&id=<vidéo>                       → { fiche } : prénom et figurine, ses passions, sa maison (ouverte à
//                                                    tous), son bonjour, « c'est ton proche ».
// POST { action: "geste", id, a, cle }             → { ok } : 👋 👏 😂 vers quelqu'un qui est là maintenant.
// POST { action: "proche", id, q }                 → { proches?, envoyee?, deja? } : « 👯 Ajouter en proche ».
// POST { action: "signaler", id, q, motif }        → { exclu } ; POST { action: "ne-plus-voir", q } → { caches }.
// 🎮 (lot FV9) les jeux de la salle, pour qui y est :
// POST { action: "jeu", id, sorte, texte, a?, quand?, reste? } → { jeu } : 🙋 « Qui est d'accord ? », 🎯 un défi ;
// POST { action: "jeu-voter", id, jeu, v } ; { action: "jeu-pas-maintenant", id, jeu } ; { action: "jeu-temoigner", id, jeu, v }.
// 🧭 (lot FV4) ce qui vit autour des vidéos :
// GET ?autour=1                                    → { autour } : « Quoi de neuf ? », la surprise d'une visite, les
//                                                    séances de ses proches, un rendez-vous de Mes groupes ; ☀️ en haut,
//                                                    les réactions du moment (`reactions`, 30 novembre 2026).
// 👯 (« Mes groupes », 30 novembre 2026) ce que ses proches ont aimé :
// GET ?commentaires=1                              → { moments } : 🃏 les moments commentés des dernières 24 h (cartes du fil).
// GET ?proches=1                                   → { proches } : ses proches qui ont réagi ces sept derniers jours.
// GET ?proche=<clé>                                → { fil } : le fil d'un proche (seulement ses vidéos) ; pas un proche : 404.
// GET ?humeurs=1                                   → { humeurs: { moi, quoiDeNeuf } } : les humeurs du jour de ses proches
//                                                    (ou des maisons à découvrir), pour « Ma maison » (30 novembre 2026).
// ⭐ (phase 3, lot E3) GET ?episodes=1             → { groupes } : mes épisodes de duel, rangés par paire (Ma maison).
// ⚔️ (6 décembre 2026, « Mes duels ») GET ?mes-duels=1 → { duels } : mes duels en cours (à jouer, en attente, au vote de
//    21 h, en direct), pour Ma maison — à moi seul (`mes-duels.ts`).
// Sans figurine : le fil seul (`visiteur: true`, les vidéos à regarder), tout le reste 401 ; sans âge dit : 403 avec `age` (l'écran le demande d'abord).
import { lirePremiersPas } from "@/lib/direct/premiers-pas-serveur";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantOuPanne } from "@/lib/direct/habitant";
import { autourDesVideos, humeursDuJourDeMesProches } from "@/lib/direct/fil-decouvrir-serveur";
import { chrono } from "@/lib/direct/lenteur-serveur";
import { mesDuelsEnCours } from "@/lib/direct/mes-duels-serveur";
import { campAuFil, commentaireAuFil, momentsCommentesDuFil, duelAuFil, mesEpisodesDuFil, detailsDeLaVideo, direAuFil, pancarteAuFil, filDUnProche, mesProchesQuiOntAime, entrerDansLaSalle, ficheDansLaSalle, filDesVideos, filDuVisiteur, gesteDansLaSalle, jouerDansLaSalle, nePlusVoirDansLaSalle, procheDepuisLaSalle, reagirAuFil, regarderLaVideo, salleDeLaVideo, signalerDansLaSalle, sortirDeLaSalle, vivanteDansLaSalle } from "@/lib/direct/fil-videos-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_FIGURINE = { error: "Crée d’abord ton Mini-moi sur ce téléphone.", sansFigurine: true };
const PANNE = { error: "Le serveur ne répond pas pour l’instant.", panne: true };

type Reponse = { error?: string; statut?: number; age?: true } & Record<string, unknown>;
const rendre = (r: Reponse) => {
  const { statut, ...corps } = r;
  return NextResponse.json(corps.error ? { error: corps.error, ...(corps.age ? { age: true } : {}), ...(corps.refus ? { refus: corps.refus } : {}) } : { ok: true, ...corps }, { status: corps.error ? (statut ?? 400) : 200, headers: sansCache });
};

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  const q = new URL(request.url).searchParams;
  // (👀 S4 : sans figurine, le fil se regarde quand même — seulement les vidéos du jour ; le reste demande la figurine)
  if (!moi && !q.size) {
    try {
      return rendre(await filDuVisiteur(supabase));
    } catch (e) {
      console.error("[fil-videos] visiteur", e instanceof Error ? e.message : String(e));
      return NextResponse.json(PANNE, { status: 503, headers: sansCache });
    }
  }
  if (!moi) return NextResponse.json(SANS_FIGURINE, { status: 401, headers: sansCache });
  const video = q.get("video");
  try {
    if (q.get("salle") !== null) return rendre(await salleDeLaVideo(supabase, moi, q.get("salle"), q.get("depuis")));
    if (q.get("fiche") !== null) return rendre(await ficheDansLaSalle(supabase, moi, q.get("id"), q.get("fiche")));
    if (q.get("vivante") !== null) return rendre(await vivanteDansLaSalle(supabase, moi, { id: q.get("id"), q: q.get("vivante") }));
    if (q.get("autour") !== null) return rendre({ autour: await autourDesVideos(supabase, moi) });
    if (q.get("episodes") !== null) return rendre({ groupes: await mesEpisodesDuFil(supabase, moi) });
    if (q.get("mes-duels") !== null) return rendre({ duels: await mesDuelsEnCours(supabase, moi) });
    if (q.get("commentaires") !== null) return rendre(await momentsCommentesDuFil(supabase, moi));
    if (q.get("humeurs") !== null) return rendre({ humeurs: await humeursDuJourDeMesProches(supabase, moi) });
    if (q.get("proches") !== null) {
      // (🐢 30 novembre 2026, le soir : « 30 à 50 secondes » — écrit dans le journal si c'est lent)
      const c = chrono("proches-ont-aime");
      const r = await c.part("proches", mesProchesQuiOntAime(supabase, moi));
      c.fin();
      return rendre(r);
    }
    if (q.get("proche") !== null) return rendre(await filDUnProche(supabase, moi, q.get("proche")));
    if (video !== null) return rendre(await detailsDeLaVideo(supabase, moi, video));
    // (👣 les premiers pas, lot 3 : le premier jour, la salle la plus pleine d'abord)
    const premiers = await lirePremiersPas(supabase, moi.id).catch(() => null);
    return rendre(await filDesVideos(supabase, moi, { premierJour: premiers?.jour === 1 }));
  } catch (e) {
    console.error("[fil-videos]", e instanceof Error ? e.message : String(e));
    return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  }
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  if (!moi) return NextResponse.json(SANS_FIGURINE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (p.action === "reagir") return rendre(await reagirAuFil(supabase, moi, p));
  if (p.action === "dire") return rendre((await direAuFil(supabase, moi, p)) as Reponse);
  if (p.action === "planter") return rendre((await pancarteAuFil(supabase, moi, "planter", p)) as Reponse);
  if (p.action === "commenter") return rendre((await commentaireAuFil(supabase, moi, "commenter", p)) as Reponse);
  if (p.action === "commentaire-effacer") return rendre((await commentaireAuFil(supabase, moi, "effacer", p)) as Reponse);
  if (p.action === "commentaire-signaler") return rendre((await commentaireAuFil(supabase, moi, "signaler", p)) as Reponse);
  if (p.action === "pancarte-effacer") return rendre((await pancarteAuFil(supabase, moi, "effacer", p)) as Reponse);
  if (p.action === "pancarte-signaler") return rendre((await pancarteAuFil(supabase, moi, "signaler", p)) as Reponse);
  if (p.action === "camp") return rendre((await campAuFil(supabase, moi, p)) as Reponse);
  if (p.action === "duel-adversaire") return rendre((await duelAuFil(supabase, moi, "adversaire", p)) as Reponse);
  if (p.action === "duel-lancer") return rendre((await duelAuFil(supabase, moi, "lancer", p)) as Reponse);
  if (p.action === "duel-jouer") return rendre((await duelAuFil(supabase, moi, "jouer", p)) as Reponse);
  if (p.action === "duel-decliner") return rendre((await duelAuFil(supabase, moi, "decliner", p)) as Reponse);
  if (p.action === "duel-accord") return rendre((await duelAuFil(supabase, moi, "accord", p)) as Reponse);
  if (p.action === "duel-salle") return rendre((await duelAuFil(supabase, moi, "salle", p)) as Reponse);
  if (p.action === "duel-bouger") return rendre((await duelAuFil(supabase, moi, "bouger", p)) as Reponse);
  if (p.action === "duel-accepter") return rendre((await duelAuFil(supabase, moi, "accepter", p)) as Reponse);
  if (p.action === "duel-direct") return rendre((await duelAuFil(supabase, moi, "direct", p)) as Reponse);
  if (p.action === "duel-question") return rendre((await duelAuFil(supabase, moi, "question", p)) as Reponse);
  if (p.action === "duel-reponse") return rendre((await duelAuFil(supabase, moi, "reponse", p)) as Reponse);
  if (p.action === "regarder") return rendre(await regarderLaVideo(supabase, moi, p));
  if (p.action === "entrer") return rendre(await entrerDansLaSalle(supabase, moi, p));
  if (p.action === "sortir") return rendre(await sortirDeLaSalle(supabase, moi, p));
  if (p.action === "geste") return rendre(await gesteDansLaSalle(supabase, moi, p));
  if (p.action === "proche") return rendre((await procheDepuisLaSalle(supabase, moi, p)) as Reponse);
  if (p.action === "signaler") return rendre(await signalerDansLaSalle(supabase, moi, p));
  if (p.action === "ne-plus-voir") return rendre(await nePlusVoirDansLaSalle(supabase, moi, p));
  if (p.action === "jeu") return rendre(await jouerDansLaSalle(supabase, moi, "lancer", p));
  if (p.action === "jeu-voter") return rendre(await jouerDansLaSalle(supabase, moi, "voter", p));
  if (p.action === "jeu-pas-maintenant") return rendre(await jouerDansLaSalle(supabase, moi, "pas-maintenant", p));
  if (p.action === "jeu-temoigner") return rendre(await jouerDansLaSalle(supabase, moi, "temoigner", p));
  return NextResponse.json({ error: "Demande inconnue." }, { status: 400, headers: sansCache });
}
