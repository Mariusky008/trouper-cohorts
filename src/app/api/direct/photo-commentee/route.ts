// 📷 LA PHOTO COMMENTÉE (lot PC1 ; `lib/direct/photo-commentee-serveur.ts`, `docs/univers/figurines-photo.md`).
//
// GET ?fil=1 → { photos, moi, proches } : ses photos et celles de ses proches (deux derniers jours), et sa figurine (rush assis, image).
// POST { action: "proposer", photo | extrait, ia, qui } → { propositions } (ou { repliques } avec l'ange et le démon) : garde la photo en brouillon ; si `ia`, une phrase par ton.
// POST { action: "publier", texte, ton, ia, qui, attitude, texte2, sans? } → { id } : publie la photo du brouillon avec la phrase de sa figurine
//   (lot PC4 : avec `sans` { genre, phrase | a, b, fond, variante }, sans photo : la phrase fait l'image).
//   (📍 lot BP1 : avec une photo, `lieu` { id, nom, type } et `avis` oui | bof | non, facultatifs ; jamais la position).
// POST { action: "proposer-commentaire", id } → { propositions } : (lot PC2) une phrase par ton pour venir s'asseoir à côté.
// POST { action: "commenter", id, texte, ton, ia, prive } → { id } : (lot PC2) s'asseoir à côté, en public ou en privé.
// POST { action: "voix", son, duree } → { id, duree, sousTitre } : (lot PC13) sa vraie voix (1 à 5 s), sous-titrée par le modèle.
//   « publier », « commenter » et « repondre » la prennent avec { voix: id, duree }.
// POST { action: "garder-place", id, cle, prevenir } → { prenom } : (lot PC12) garder la place à côté de soi à un proche (24 h).
// POST { action: "repondre", id, a, texte, ton, ia } → { id } : (lot PC3) l'auteur répond à un commentaire (ping-pong).
// POST { action: "suivre", id, oui } → { suivie } : 🔔 (lot F5) « Me prévenir » de la conversation sous la photo d'un proche.
// GET ?scenes=1 → { scenes } : (lot PC8) « Mes scènes », deux semaines.
// GET ?reglage=1 → { scene } ; POST { action: "regle-scene", scene } : (lot PC7) « Qui peut me mettre en scène ? ».
// POST { action: "mise-en-scene", id, reponse: accepter | refuser | vrai, texte? } : (lot PC7) l'ami répond à sa mise en scène.
//   « publier » prend { ami: clé du proche, texteAmi } pour le mettre en scène.
// GET ?moment=1 → { moment } : (lot PC11) ma photo du moment (ma dernière photo commentée) pour Ma maison.
// GET ?duos=<clé>,<clé>… → { moi, photos } : (lot PC10b) la photo de chaque conversation, pour la liste en vignettes.
// GET ?duo=<clé> → { duo } : (lot PC10) la conversation au format photo (notre photo, nos deux figurines, les photos au choix).
// POST { action: "notre-photo", cle, id | photo } → {} : (lot PC10) changer notre photo.
//   (lot PC10c) ou { fond, variante } (l'animé au bonus de 7 jours sur 7), { photo, ici: true } (Là où je suis), { avant: id } (une photo d'avant).
// POST { action: "epingler", cle, message, oui } → {} : (lot PC10c) épingler un message dans nos souvenirs (oui: false le retire).
// POST { action: "face-a-face", cle } → {} : (lot PC9) le deuxième échange : nos rushes de profil sont demandés.
// POST { action: "double-verdict", photo, lieu? } → { scene, ami } : (😇😈 lot DV1) la scène de l'ange et du démon sur la photo
//   (gardée en brouillon : « publier » avec qui "ange-demon", les deux dernières répliques et `verdict` la reprend).
// 🤔 (lot DV2) « Vous feriez quoi ? » : « publier » avec { demander: [clés des proches], question } à la place de `verdict` ;
//   « commenter » avec { choix: ange | demon | deux } pour y répondre ; POST { action: "trancher", id, verdict } → {} : l'auteur tranche.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { mesScenes, mesBonsPlans, changerRegleScene, maRegleScene, repondreMiseEnScene, commenter, deposerVoix, filDesPhotos, garderPlace, mesProches, moiAssis, proposer, proposerCommentaire, publier, repondre, suivrePhoto, trancher } from "@/lib/direct/photo-commentee-serveur";
import { PHRASES_PHOTO_COMMENTEE as P } from "@/lib/direct/photo-commentee";
import { doubleVerdict } from "@/lib/direct/double-verdict-serveur";
import { monAngeEtMonDemon } from "@/lib/direct/ange-demon-fabrique-serveur";
import { PHRASES_VERDICT as V } from "@/lib/direct/double-verdict";
import { changerNotrePhoto, demanderLeFaceAFace, epinglerUnMessage, maPhotoDuMoment, notreDuo, photosDesDuos } from "@/lib/direct/notre-photo-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sansCache = { "cache-control": "private, no-store" };
const sansFigurine = () => NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 403, headers: sansCache });

export async function GET(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return sansFigurine();
  const q = new URL(req.url).searchParams;
  if (q.get("scenes") === "1") return NextResponse.json({ ok: true, scenes: await mesScenes(supabase, moi) }, { headers: sansCache });
  // 📍 (lots BP2 et BP4) l'onglet « Bons plans »
  if (q.get("bonsplans") === "1") return NextResponse.json({ ok: true, lieux: await mesBonsPlans(supabase, moi) }, { headers: sansCache });
  if (q.get("reglage") === "1") return NextResponse.json({ ok: true, scene: await maRegleScene(supabase, moi.id) }, { headers: sansCache });
  // (🐞 l'audit du 18 décembre 2026, B16 : et si son Ange et son Démon sont faits — sinon, la tuile ne s'affiche pas)
  if (q.get("moment") === "1") {
    const [moment, ad] = await Promise.all([maPhotoDuMoment(supabase, moi), monAngeEtMonDemon(supabase, moi.id).catch(() => null)]);
    return NextResponse.json({ ok: true, moment, angeDemon: Boolean(ad) }, { headers: sansCache });
  }
  if (q.has("duos")) return NextResponse.json({ ok: true, ...(await photosDesDuos(supabase, moi, q.get("duos"))) }, { headers: sansCache });
  const duo = q.get("duo");
  if (duo) {
    const d = await notreDuo(supabase, moi, duo);
    if (!d) return NextResponse.json({ error: "Cette conversation ne s’ouvre pas." }, { status: 404, headers: sansCache });
    return NextResponse.json({ ok: true, duo: d }, { headers: sansCache });
  }
  const [photos, mienne, proches] = await Promise.all([filDesPhotos(supabase, moi, { vivantes: true }), moiAssis(supabase, moi), mesProches(supabase, moi)]);
  return NextResponse.json({ ok: true, photos, moi: mienne, proches }, { headers: sansCache });
}

/** (🐞 audit du 18 déc. 2026, B9) l'IA a répondu sans rien d'utilisable : « rien trouvé à dire » ; elle n'a pas répondu
 * (Google en erreur, trop long, réseau, pas branchée) : c'est une panne, on le dit. */
const rateOuPanne = (r: { erreur?: string; detail?: string }) => (r.erreur === "rate" && (r.detail ?? "").startsWith("réponse illisible") ? P.rate : P.panneIa);

export async function POST(req: Request) {
  const p = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return sansFigurine();
  if (p?.action === "regle-scene") {
    const r = await changerRegleScene(supabase, moi, p.scene);
    return NextResponse.json(r.error ? { error: r.error } : { ok: true, scene: r.scene }, { status: r.statut ?? 200, headers: sansCache });
  }
  if (p?.action === "mise-en-scene") {
    const r = await repondreMiseEnScene(supabase, moi, p.id, p.reponse, p.texte);
    return NextResponse.json(r.error ? { error: r.error } : { ok: true }, { status: r.statut ?? 200, headers: sansCache });
  }
  if (p?.action === "proposer") {
    const r = await proposer(supabase, moi, p.photo, p.ia === true, p.qui, p.extrait);
    if ("propositions" in r) return NextResponse.json({ ok: true, propositions: r.propositions }, { headers: sansCache });
    if ("repliques" in r) return NextResponse.json({ ok: true, repliques: r.repliques }, { headers: sansCache });
    const texte = r.erreur === "plus-aujourdhui" ? "Assez de propositions pour aujourd’hui. Écris ta phrase." : r.erreur === "photo" ? "Cette photo ne passe pas. Choisis-en une autre." : rateOuPanne(r);
    return NextResponse.json({ error: texte, erreur: r.erreur, detail: r.detail }, { status: r.erreur === "photo" ? 400 : r.erreur === "plus-aujourdhui" ? 429 : 502, headers: sansCache });
  }
  if (p?.action === "proposer-commentaire") {
    const r = await proposerCommentaire(supabase, moi, p.id);
    if ("propositions" in r) return NextResponse.json({ ok: true, propositions: r.propositions }, { headers: sansCache });
    const texte = r.erreur === "plus-aujourdhui" ? "Assez de propositions pour aujourd’hui. Écris ta phrase." : r.erreur === "interdit" || r.erreur === "photo" ? "Cette photo n’est plus là." : rateOuPanne(r);
    return NextResponse.json({ error: texte, erreur: r.erreur, detail: r.detail }, { status: r.erreur === "interdit" || r.erreur === "photo" ? 404 : r.erreur === "plus-aujourdhui" ? 429 : 502, headers: sansCache });
  }
  if (p?.action === "trancher") {
    const r = await trancher(supabase, moi, p.id, p.verdict);
    return NextResponse.json(r.error ? { error: r.error } : { ok: true }, { status: r.statut ?? 200, headers: sansCache });
  }
  if (p?.action === "commenter") {
    const r = await commenter(supabase, moi, p.id, p.texte, p.ton, p.ia, p.prive, p.voix, p.duree, p.camp, p.choix, p.qui, p.att);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  if (p?.action === "voix") {
    const r = await deposerVoix(supabase, moi, p.son, p.duree);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id, duree: r.duree, sousTitre: r.sousTitre ?? "" }, { headers: sansCache });
  }
  if (p?.action === "garder-place") {
    const r = await garderPlace(supabase, moi, p.id, p.cle, p.prevenir === true);
    if (!r.prenom) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, prenom: r.prenom }, { headers: sansCache });
  }
  if (p?.action === "suivre") {
    const r = await suivrePhoto(supabase, moi, p.id, p.oui);
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, suivie: r.suivie }, { headers: sansCache });
  }
  if (p?.action === "repondre") {
    const r = await repondre(supabase, moi, p.id, p.a, p.texte, p.ton, p.ia, p.voix, p.duree, p.qui, p.att);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  if (p?.action === "epingler") {
    const r = await epinglerUnMessage(supabase, moi, p.cle, p.message, p.oui);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true }, { headers: sansCache });
  }
  if (p?.action === "double-verdict") {
    const r = await doubleVerdict(supabase, moi, p.photo, p.lieu);
    if ("scene" in r) return NextResponse.json({ ok: true, scene: r.scene, ami: r.ami }, { headers: sansCache });
    const texte = r.erreur === "plus-aujourdhui" ? V.plusAujourdhui : r.erreur === "photo" ? "Cette photo ne passe pas. Choisis-en une autre." : r.erreur === "pas-faits" ? V.pasFaits : V.rate;
    return NextResponse.json({ error: texte, erreur: r.erreur, detail: r.detail }, { status: r.erreur === "photo" || r.erreur === "pas-faits" ? 400 : r.erreur === "plus-aujourdhui" ? 429 : 502, headers: sansCache });
  }
  if (p?.action === "face-a-face") {
    const r = await demanderLeFaceAFace(supabase, moi, p.cle);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true }, { headers: sansCache });
  }
  if (p?.action === "notre-photo") {
    const r = await changerNotrePhoto(supabase, moi, p.cle, p.id, p.photo, { fond: p.fond, variante: p.variante, ici: p.ici, avant: p.avant });
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true }, { headers: sansCache });
  }
  if (p?.action === "publier") {
    const r = await publier(supabase, moi, p);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
