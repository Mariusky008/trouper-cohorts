// 🎭 LA SCÈNE DU JOUR (`docs/univers/scene-du-jour.md` ; `lib/direct/scene-du-jour-serveur.ts`).
//
// GET                                   → { jour, soir, humeur, mienne, amis } : sa scène, et celles de ses amis
// GET ?amis=1                           → { amis: [{ cle, prenom, image }] } : pour « Seulement… »
// GET ?de=<clé>                         → { scene: boolean } : 🧭 (menu à 4) ce proche a une scène que je peux voir
//                                          aujourd'hui (« 🎭 Sa scène » dans la conversation)
// POST { action: "entrer", cle, geste, rush? } → { scene } : il entre dans la scène de cet ami, d'un geste (avant 21 h) ; l'ami
//                                          est prévenu tout de suite (après la réponse)
// POST { action: "pour", cles | "amis" } → { scene } : « Qui la voit » (tous ses amis, ou seulement une à cinq personnes)
// POST { action: "decor", decor }        → { scene } : 🎲 (lot SC5) le décor de sa scène (facultatif)
// POST { action: "envie", envie | null } → { scene } : 💬 (lot SC5) ce dont il a envie (facultatif)
// POST { action: "habiller", habits } → { scene } : 🎬 (lot SM1) tout l'habillage d'un coup (univers, surprise, phrase,
//   effet, envie, qui la voit : « amis » ou une à cinq clés de profil), depuis « Partager ma scène »
// POST { action: "mot", cle?, texte } → { scene } : 💬 (lot FA2) un mot sous sa scène (sans clé) ou sous celle d'un ami
// POST { action: "reagir", cle?, rush } → { scene } : 🎬 (FJ1) réagir avec sa figurine (un de ses rushes ; `rush` vide :
//      retirer sa réaction) sous sa scène (sans clé) ou celle d'un ami
// POST { action: "ici", image }        → { nom, url } : 📷 (lot SM3) la photo « Là où je suis » (data URL JPEG), déposée
//   avant « Partager » ; elle entre dans sa scène avec `habits.ici = nom`
// POST { action: "voix", son, duree }   → { voix: { nom, duree }, url } : 🎙 (lot SM3) sa voix (5 s), même chose
//   (`habits.voix`)
// POST { action: "lien" }               → { id, url } : 🔗 (lot SC2) le lien WhatsApp de sa scène (pas chez les 15-17 ans)
// SANS COMPTE (le lien) :
// GET ?lien=<id>                        → { scene } : ce que voit celui qui ouvre le lien
// POST { action: "entrer-lien", id, geste, prenom? } → { scene } : il entre d'un geste, avec la figurine de départ (son
//                                          téléphone garde un jeton, le cookie `clikme_scene_invite`)
// (sa scène naît avec son humeur : `POST /api/direct/rituel { action: "humeur" }`)
// Un ami se désigne toujours par sa clé de profil, jamais par son identifiant.
import { NextResponse, after } from "next/server";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { etatPhotoDecor, fairePhotoDuDecor } from "@/lib/direct/scenes-photo-serveur";
import { aUneSceneVisible, deposerPhotoIci, deposerSaVoix, ecrireUnMot, reagirAvecSaFigurine, amisPourSeulement, changerQuiLaVoit, changerSaScene, entrerDansLaScene, repondreAUnPassage, entrerParLeLien, jetonInviteValide, lienDeMaScene, mesScenes, nouveauJetonInvite, sceneDuLien } from "@/lib/direct/scene-du-jour-serveur";
import { adresseDuLien } from "@/lib/direct/scene-du-jour";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi." };
const COOKIE_INVITE = "clikme_scene_invite";

// (📸 DP2 : la photo d'un décor se fait en fond, après la réponse : 20 à 60 s chez Google)
export const maxDuration = 120;

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const lien = new URL(request.url).searchParams.get("lien");
  if (lien) {
    const scene = await sceneDuLien(supabase, lien, jetonInviteValide((await cookies()).get(COOKIE_INVITE)?.value));
    return scene ? NextResponse.json({ ok: true, scene }, { headers: sansCache }) : NextResponse.json({ error: "Ce lien n’existe pas." }, { status: 404, headers: sansCache });
  }
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  const de = new URL(request.url).searchParams.get("de");
  if (de) return NextResponse.json({ ok: true, scene: await aUneSceneVisible(supabase, moi, de) }, { headers: sansCache });
  // 📸 (14/12) où en est sa photo de ce décor (l'aperçu de « Ta scène prend vie » la montre dès qu'elle est faite)
  const photo = new URL(request.url).searchParams.get("photo");
  if (photo) return NextResponse.json({ ok: true, ...(await etatPhotoDecor(supabase, moi.id, photo)) }, { headers: sansCache });
  if (new URL(request.url).searchParams.get("amis")) return NextResponse.json({ ok: true, amis: await amisPourSeulement(supabase, moi) }, { headers: sansCache });
  const scenes = await mesScenes(supabase, moi);
  // 📸 (15/12, « ma figurine se met devant la scène ») sa scène publiée sans passer par le studio : sa photo se fait en fond
  const aFaire = scenes.photoAFaire;
  if (aFaire) {
    const origine = new URL(request.url).origin;
    after(() => fairePhotoDuDecor(supabase, moi.id, aFaire, origine).catch(() => null));
  }
  return NextResponse.json({ ok: true, ...scenes }, { headers: sansCache });
}

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  // 🔗 (lot SC2) sans compte : entrer par le lien
  if (p?.action === "entrer-lien") {
    const jar = await cookies();
    const jeton = jetonInviteValide(jar.get(COOKIE_INVITE)?.value) ?? nouveauJetonInvite();
    const r = await entrerParLeLien(supabase, p.id, jeton, p.geste, p.prenom);
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    const prevenir = r.prevenir;
    if (prevenir) after(() => prevenir().catch(() => null));
    const rep = NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
    rep.cookies.set(COOKIE_INVITE, jeton, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86_400 });
    return rep;
  }
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  // 📸 (DP2) sa scène en photo dans ce décor : faite en fond la première fois (≈ 20 s), gardée ensuite
  if (p?.action === "photo-decor") {
    const origine = new URL(request.url).origin;
    after(() => fairePhotoDuDecor(supabase, moi.id, p.decor, origine).catch(() => null));
    return NextResponse.json({ ok: true }, { headers: sansCache });
  }
  if (p?.action === "ici") {
    const r = await deposerPhotoIci(supabase, moi, p.image);
    if (!r.nom) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, nom: r.nom, url: r.url }, { headers: sansCache });
  }
  if (p?.action === "voix") {
    const r = await deposerSaVoix(supabase, moi, p.son, p.duree);
    if (!r.voix) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, voix: r.voix, url: r.url }, { headers: sansCache });
  }
  if (p?.action === "lien") {
    const r = await lienDeMaScene(supabase, moi);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id, url: adresseDuLien(new URL(request.url).origin, r.id) }, { headers: sansCache });
  }
  if (p?.action === "entrer") {
    const r = await entrerDansLaScene(supabase, moi, p.cle, p.geste, p.rush, { passage: p.passage, dit: p.dit, voix: p.voix, pancarte: p.pancarte });
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    const prevenir = r.prevenir;
    if (prevenir) after(() => prevenir().catch(() => null));
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  // ↩ (P3) il répond à un passage dans sa scène
  if (p?.action === "repondre") {
    const r = await repondreAUnPassage(supabase, moi, p.cle, p.texte);
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  if (p?.action === "reagir") {
    const r = await reagirAvecSaFigurine(supabase, moi, p.cle, p.rush);
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  if (p?.action === "mot") {
    const r = await ecrireUnMot(supabase, moi, p.cle, p.texte);
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    const prevenir = r.prevenir;
    if (prevenir) after(() => prevenir().catch(() => null));
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  if (p?.action === "decor" || p?.action === "envie" || p?.action === "habiller") {
    const r = await changerSaScene(supabase, moi, p.action === "habiller" ? { habits: p.habits } : p.action === "decor" ? { decor: p.decor } : { envie: p.envie ?? null });
    if (!r.scene) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  if (p?.action === "pour") {
    const r = await changerQuiLaVoit(supabase, moi, p.cles);
    if (!r.scene) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
}
