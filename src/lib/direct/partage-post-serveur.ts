/**
 * 📤 PARTAGER UN POST HORS DE CLIKME (lot AM6, `docs/univers/inviter-ajouter-partager.md`).
 *
 * Je partage une de MES photos (jamais celle d'un autre, ni les réponses des autres : décidé le 18 décembre 2026) : on
 * garde `partage-post/<id>.json` { h, photo, table, le } (60 jours, 20 partages par jour), avec ma table (`maBandeAmis`) :
 * le lien `/post/<id>` (lot AM7) mène l'ami à s'asseoir à côté de moi, comme l'invitation. La page lit ma phrase dans la
 * fiche de la photo au moment où on l'ouvre : si je la retire, le lien ne montre plus rien.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { conversationDuPost, maPhotoAPartager, octetsDeLaPhoto } from "./photo-commentee-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { creerBandeAmis, invitationBandeAmis, maBandeAmis } from "./bande-amis-serveur";
import { ID_BANDE_AMIS } from "./mes-bandes";
import { ID_PARTAGE, PARTAGES_PAR_JOUR, PARTAGE_JOURS, PHRASES_PARTAGE as P, type MessagePartage, type PartageVue } from "./amis";

type Supabase = ReturnType<typeof createAdminClient>;
type Fiche = { h: string; photo: string; table: string; le: string; /** 💬 (F5) avec la conversation */ conv?: true };
const chemin = (id: string) => `partage-post/${id}.json`;
const cheminCompte = (h: string, jour: string) => `partage-post/envoyes/${h}/${jour}.json`;
const nouvelId = () => "p" + Array.from(randomBytes(10), (o) => "0123456789abcdefghijklmnopqrstuvwxyz"[o % 36]).join("");

export async function creerPartage(supabase: Supabase, moi: Habitant, photo: unknown, maintenant = Date.now()): Promise<{ id?: string; error?: string; statut?: number }> {
  const post = await maPhotoAPartager(supabase, moi, photo);
  if (!post) return { error: P.pasCePost, statut: 404 };
  // (ma table, jamais une adresse venue du téléphone : elle est créée si je n'en ai pas encore)
  const table = (await maBandeAmis(supabase, moi).catch(() => null))?.id ?? (await creerBandeAmis(supabase, moi, {}, maintenant).catch(() => null))?.bande?.id ?? "";
  if (!ID_BANDE_AMIS.test(table)) return { error: "Ta table ne répond pas.", statut: 404 };
  const jour = new Date(maintenant).toISOString().slice(0, 10);
  const compte = await lireJson<{ n?: number }>(supabase, cheminCompte(moi.id, jour));
  const n = Number(compte.n) || 0;
  if (n >= PARTAGES_PAR_JOUR) return { error: P.tropDePartages, statut: 429 };
  const id = nouvelId();
  const fiche: Fiche = { h: moi.id, photo: post.id, table, le: new Date(maintenant).toISOString() };
  await ecrireJson(supabase, chemin(id), fiche);
  await ecrireJson(supabase, cheminCompte(moi.id, jour), { n: n + 1 });
  return { id };
}

/** La fiche, si le lien vit encore (60 jours) et que la photo est toujours la sienne, partageable. */
async function fiche(supabase: Supabase, id: string, maintenant: number): Promise<(Fiche & { texte: string }) | null> {
  if (!ID_PARTAGE.test(id)) return null;
  const f = await lireJson<Fiche>(supabase, chemin(id));
  if (!f.h || !f.photo || !f.table || !ID_BANDE_AMIS.test(f.table)) return null;
  if (f.le && maintenant - Date.parse(f.le) > PARTAGE_JOURS * 86_400_000) return null;
  const post = await maPhotoAPartager(supabase, { id: f.h } as Habitant, f.photo);
  if (!post) return null;
  return { h: f.h, photo: f.photo, table: f.table, le: f.le ?? "", texte: post.texte, ...(f.conv ? { conv: true as const } : {}) };
}

/** Ce que voit l'ami, sans compte (null : lien inconnu, trop vieux, ou post retiré). */
export async function lirePartage(supabase: Supabase, id: string, maintenant = Date.now()): Promise<PartageVue | null> {
  const f = await fiche(supabase, id, maintenant);
  if (!f) return null;
  const inv = await invitationBandeAmis(supabase, f.table).catch(() => null);
  if (!inv) return null;
  // 💬 (F5) relue à chaque ouverture : un réglage changé, un message retiré, ça se voit tout de suite
  const conversation = f.conv ? await conversationDuPost(supabase, f.photo, f.h).catch(() => []) : [];
  return { id, table: f.table, texte: f.texte, hote: inv.hote, ...(conversation.length ? { conversation } : {}) };
}

/**
 * 💬 (lot F5) Avec ou sans la conversation : seulement mon partage, et seulement si j'ai 18 ans ou plus. Rend la
 * conversation telle qu'elle sortira (pour la vidéo).
 */
export async function changerConversation(supabase: Supabase, moi: Habitant, id: unknown, avec: unknown, maintenant = Date.now()): Promise<{ conversation?: MessagePartage[]; error?: string; statut?: number }> {
  const i = String(id ?? "");
  if (!ID_PARTAGE.test(i)) return { error: P.pasCePost, statut: 404 };
  const f = await lireJson<Fiche>(supabase, chemin(i));
  if (f.h !== moi.id) return { error: P.pasCePost, statut: 404 };
  if (avec === true && (await sesDixHuitAns(supabase, moi.id).catch(() => null)) !== true) return { error: P.pasCePost, statut: 403 };
  const { conv: _avant, ...reste } = f;
  void _avant;
  await ecrireJson(supabase, chemin(i), avec === true ? { ...reste, conv: true } : reste);
  const x = await fiche(supabase, i, maintenant);
  return { conversation: avec === true && x ? await conversationDuPost(supabase, x.photo, x.h).catch(() => []) : [] };
}

/** Les octets de la photo partagée (servie depuis notre adresse : `/post/<id>/photo`). */
export async function photoDuPartage(supabase: Supabase, id: string, maintenant = Date.now()): Promise<Buffer | null> {
  const f = await fiche(supabase, id, maintenant);
  return f ? octetsDeLaPhoto(supabase, f.photo) : null;
}
