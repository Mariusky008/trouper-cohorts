// 👥 MES GROUPES (lots G1 et G2, 26 novembre 2026 ; `docs/univers/mes-groupes.md`) — le sien seulement (le cookie d'habitant).
//
// GET → { invitations, demandes, seances, propositions, adulte? } :
//       · la rangée « Avec mes proches », faite de ce qui existait déjà (G1) — 🎬 les invitations devant la télé d'un
//         proche (lot D2), 👯 les demandes de proche (lot D5), et les séances en cours chez mes proches (lot F3) ; leurs
//         gestes passent par la route des salons, comme avant ;
//       · 📣 « Propositions de groupes » (G2, `groupes-serveur.ts`) : celles que je peux voir, les plus proches d'abord.
// POST { action: "proposer", nom, theme, video? | lien?, quand, pour: "tous" | "proches", places, mot? } → { proposition }
// POST { action: "confirmer" | "laisser", id }   → { proposition } : ma place
// POST { action: "autre-heure", id, quand }      → { proposition } : une autre heure (celui qui propose : il la prend)
// POST { action: "retirer", id }                 → { ok } : sa proposition s'en va
// POST { action: "signaler", id }                → { ok } : trois personnes, et elle disparaît
// POST { action: "entrer", id }                  → { aller } : à l'heure dite, où aller
// 💛 (lot G4) GET → aussi { groupes } : tous mes groupes (et ceux où un proche m'invite) ; leur salon : `/univers/salons?groupe=<id>`
// POST { action: "garder", id }                  → { proposition, groupe? } : « On garde ce groupe ? » à la fin de la séance
// POST { action: "creer-groupe", nom, theme, mot?, cles } → { groupe } : un groupe tout de suite, avec des proches
// POST { action: "garder-groupe" | "non-merci", groupe } → { groupe? } : un proche m'invite dans son groupe
// 📅💬 (lot G5, `groupes-vie-serveur.ts`) GET `?groupe=<id>` → { vie } : ses rendez-vous et sa discussion (membres seulement)
// POST { action: "rdv-ajouter", groupe, nom, recurrence, jour?, heure, minute, quand?, idee? } → { rdv, message? }
// POST { action: "rdv-repondre", groupe, rdv, reponse: "viens" | "absent" | "tard" } → { rdv, entre? }
// POST { action: "rdv-retirer", groupe, rdv }    → { ok } : celui qui l'a posé
// POST { action: "ecrire-groupe", groupe, texte } → { message }
// 🎬 (lot G6, `groupes-jour-serveur.ts`) GET `?groupe=<id>` → aussi { aujourdhui } : la sélection du jour, les rôles
// POST { action: "jour-proposer", groupe, video? | lien?, mot? } → { aujourdhui } : ma vidéo du jour, et mon mot
// POST { action: "jour-retirer", groupe }         → { aujourdhui }
// POST { action: "jour-envie", groupe, video, oui } → { aujourdhui, retenue? } : 🙋
// 📖 (lot G7, `groupes-journal-serveur.ts`) GET `?groupe=<id>&journal=1` → { journal } : notre histoire
// 🌱 (lot G8, `groupes-grandir-serveur.ts`) GET `?groupe=<id>` → aussi { accueils } : ceux qu'on propose d'accueillir
// POST { action: "theme-ajouter", groupe, theme }  → { themes } : ＋ thème
// POST { action: "accueil-proposer", groupe, cle } → { accueils } : un de mes proches (je suis partant)
// POST { action: "accueil-partant", groupe, q }    → { accueils, invite? } : au deuxième partant, il est invité
// POST { action: "quitter-groupe", groupe }        → { ok }
// POST { action: "signaler-groupe", groupe, q, motif?, message? } → { caches } : je ne vois plus ses messages
// 🌡️ (lot L4, `bande-serveur.ts`) GET `?barometre=1` → { barometre } : mon baromètre ClikMe (à part : il ne ralentit pas le reste)
import { NextResponse } from "next/server";
// 🔥 (lot L5) POST { action: "bande", bande, reponse: "oui" | "pas-maintenant" | "quitter" | "etiquette", etiquette? } → { bande }
// 💬 (lot L5) GET `?salon-bande=<id>&apres=<id du dernier message>&lu=1` → { salon } : le salon de la bande
//    GET `?ligne-bande=1` → { ligne } : ma bande dans la liste de Messages (seulement si j'ai dit oui)
//    POST { action: "bande-ecrire", bande, texte? | geste? } → { message }
import { bandePourMessages, ecrireABande, monBarometre, repondreBande, salonDeBande } from "@/lib/direct/bande-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { maisonDeMoi, mesDemandes, mesInvitations, seancesDesProches } from "@/lib/direct/salons-ouverts-serveur";
import { accueilsDuGroupe, ajouterTheme, partantAccueil, proposerAccueil, quitterGroupe, signalerDansLeGroupe } from "@/lib/direct/groupes-grandir-serveur";
import { qui8 } from "@/lib/direct/talkie-serveur";
import { chrono } from "@/lib/direct/lenteur-serveur";
import { garde, oublier, souvenu } from "@/lib/direct/memoire-courte";
import { journalDuGroupe } from "@/lib/direct/groupes-journal-serveur";
import { aujourdhuiDuGroupe, envieDuJour, proposerVideoDuJour, retirerVideoDuJour } from "@/lib/direct/groupes-jour-serveur";
import { ajouterRdv, ecrireAuGroupe, repondreRdv, retirerRdv, vieDuGroupe } from "@/lib/direct/groupes-vie-serveur";
import { autreHeure, confirmer, creerGroupe, entrer, garder, mesGroupes, propositionsPourMoi, proposer, repondreGroupe, retirer, signaler } from "@/lib/direct/groupes-serveur";

export const dynamic = "force-dynamic";

const MES_GROUPES_MS = 8_000;
const cleMesGroupes = (h: string) => `mes-groupes:${h}`;

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  if (new URL(request.url).searchParams.get("barometre")) {
    const barometre = await monBarometre(supabase, moi).catch(() => null);
    return NextResponse.json(barometre ? { ok: true, barometre } : { error: "Le baromètre ne répond pas pour l’instant." }, { status: barometre ? 200 : 503, headers: sansCache });
  }
  const sp = new URL(request.url).searchParams;
  if (sp.get("salon-bande")) {
    const r = await salonDeBande(supabase, moi, { bande: sp.get("salon-bande"), apres: sp.get("apres"), lu: sp.get("lu") === "1" }).catch(() => ({ error: "Le salon ne répond pas pour l’instant.", statut: 503 }));
    return NextResponse.json("salon" in r && r.salon ? { ok: true, salon: r.salon } : { error: r.error }, { status: "salon" in r && r.salon ? 200 : (r.statut ?? 400), headers: sansCache });
  }
  if (sp.get("ligne-bande")) {
    const ligne = await bandePourMessages(supabase, moi).catch(() => null);
    return NextResponse.json({ ok: true, ligne }, { headers: sansCache });
  }
  const groupe = new URL(request.url).searchParams.get("groupe");
  if (groupe && new URL(request.url).searchParams.get("journal")) {
    const r = await journalDuGroupe(supabase, moi, groupe);
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, journal: r.journal }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  }
  if (groupe) {
    const [r, j] = await Promise.all([vieDuGroupe(supabase, moi, groupe), aujourdhuiDuGroupe(supabase, moi, groupe).catch(() => ({}) as Awaited<ReturnType<typeof aujourdhuiDuGroupe>>)]);
    const accueils = r.error ? [] : await accueilsDuGroupe(supabase, String(groupe), qui8(moi.id)).catch(() => []);
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, vie: r.vie, accueils, ...(j.aujourdhui ? { aujourdhui: j.aujourdhui } : {}) }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  }
  // (🐢 30 novembre 2026, le soir : « 30 à 50 secondes » — chaque partie chronométrée, écrite dans le journal si c'est lent)
  // (🐢 8 décembre 2026, encore 2,8 s : la réponse est gardée quelques secondes sur ce serveur — l'onglet y revient à chaque
  // passage — et un geste de sa part (POST) l'oublie aussitôt)
  if (sp.get("frais")) oublier(cleMesGroupes(moi.id));
  const corps = await souvenu(cleMesGroupes(moi.id), garde(MES_GROUPES_MS), async () => {
    const c = chrono("mes-groupes");
    const [invitations, demandes, seances, propositions, maison, groupes] = await Promise.all([
      c.part("invitations", mesInvitations(supabase, moi).catch(() => [])),
      c.part("demandes", mesDemandes(supabase, moi).catch(() => [])),
      c.part("seances", seancesDesProches(supabase, moi).catch(() => [])),
      c.part("propositions", propositionsPourMoi(supabase, moi).catch(() => [])),
      c.part("maison", maisonDeMoi(supabase, moi.id).catch(() => null)),
      c.part("groupes", mesGroupes(supabase, moi).catch(() => [])),
    ]);
    c.fin();
    return { ok: true, invitations, demandes, seances, propositions, groupes, ...(maison === "adultes" ? { adulte: true } : {}) };
  });
  return NextResponse.json(corps, { headers: sansCache });
}

export async function POST(request: Request) {
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  oublier(cleMesGroupes(moi.id));
  const repondre = (r: { error?: string; statut?: number }, ok: Record<string, unknown> = {}) =>
    NextResponse.json(r.error ? { error: r.error } : { ok: true, ...ok }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
  if (p.action === "bande-ecrire") {
    const r = await ecrireABande(supabase, moi, p);
    return repondre(r, { message: r.message });
  }
  if (p.action === "bande") {
    const r = await repondreBande(supabase, moi, p);
    return repondre(r, { bande: r.bande ?? null });
  }
  if (p.action === "proposer") {
    const r = await proposer(supabase, moi, p);
    return repondre(r, { proposition: r.proposition });
  }
  if (p.action === "confirmer" || p.action === "laisser") {
    const r = await confirmer(supabase, moi, p.id, p.action === "laisser");
    return repondre(r, { proposition: r.proposition });
  }
  if (p.action === "autre-heure") {
    const r = await autreHeure(supabase, moi, p.id, p.quand);
    return repondre(r, { proposition: r.proposition });
  }
  if (p.action === "retirer") return repondre(await retirer(supabase, moi, p.id));
  if (p.action === "signaler") return repondre(await signaler(supabase, moi, p.id));
  if (p.action === "entrer") {
    const r = await entrer(supabase, moi, p.id);
    return repondre(r, { aller: r.aller });
  }
  if (p.action === "garder") {
    const r = await garder(supabase, moi, p.id);
    return repondre(r, { proposition: r.proposition, ...(r.groupe ? { groupe: r.groupe } : {}) });
  }
  if (p.action === "creer-groupe") {
    const r = await creerGroupe(supabase, moi, p);
    return repondre(r, { groupe: r.groupe });
  }
  if (p.action === "garder-groupe" || p.action === "non-merci") {
    const r = await repondreGroupe(supabase, moi, p.groupe, p.action === "non-merci");
    return repondre(r, r.groupe ? { groupe: r.groupe } : {});
  }
  if (p.action === "rdv-ajouter") {
    const r = await ajouterRdv(supabase, moi, p);
    return repondre(r, { rdv: r.rdv, ...(r.message ? { message: r.message } : {}) });
  }
  if (p.action === "rdv-repondre") {
    const r = await repondreRdv(supabase, moi, p);
    return repondre(r, { rdv: r.rdv, ...(r.entre ? { entre: true } : {}) });
  }
  if (p.action === "rdv-retirer") return repondre(await retirerRdv(supabase, moi, p));
  if (p.action === "ecrire-groupe") {
    const r = await ecrireAuGroupe(supabase, moi, p);
    return repondre(r, { message: r.message });
  }
  if (p.action === "jour-proposer" || p.action === "jour-retirer") {
    const r = p.action === "jour-proposer" ? await proposerVideoDuJour(supabase, moi, p) : await retirerVideoDuJour(supabase, moi, p);
    return repondre(r, { aujourdhui: r.aujourdhui });
  }
  if (p.action === "jour-envie") {
    const r = await envieDuJour(supabase, moi, p);
    return repondre(r, { aujourdhui: r.aujourdhui, ...(r.retenue ? { retenue: true } : {}) });
  }
  if (p.action === "theme-ajouter") {
    const r = await ajouterTheme(supabase, moi, p);
    return repondre(r, { themes: r.themes });
  }
  if (p.action === "accueil-proposer" || p.action === "accueil-partant") {
    const r = p.action === "accueil-proposer" ? await proposerAccueil(supabase, moi, p) : await partantAccueil(supabase, moi, p);
    return repondre(r, { accueils: r.accueils, ...("invite" in r && r.invite ? { invite: true } : {}) });
  }
  if (p.action === "quitter-groupe") return repondre(await quitterGroupe(supabase, moi, p));
  if (p.action === "signaler-groupe") {
    const r = await signalerDansLeGroupe(supabase, moi, p);
    return repondre(r, { caches: r.caches });
  }
  return NextResponse.json({ error: "Je ne sais pas faire ça." }, { status: 400, headers: sansCache });
}
