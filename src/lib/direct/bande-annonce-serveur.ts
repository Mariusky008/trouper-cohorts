/**
 * 🎬 LA BANDE-ANNONCE DE L'INVITATION (lot AM2, `docs/univers/inviter-ajouter-partager.md`).
 *
 * Je prépare l'invitation : son prénom et les 5 répliques de ma figurine. On les garde (`bande-annonce/<id>.json`,
 * 60 jours) avec ma table ; le lien `/bande/<table>/a/<id>` les rejoue à l'invité, sans compte, et son aperçu WhatsApp
 * montre la chaise à son prénom. Les répliques passent le filtre des mots (`motInterdit`) ; 20 invitations par jour.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { motInterdit } from "./mots-interdits";
import { dernierPostPourInvite } from "./photo-commentee-serveur";
import { invitationBandeAmis, maBandeAmis } from "./bande-amis-serveur";
import { ID_BANDE_AMIS } from "./mes-bandes";
import { BANDES_ANNONCES_PAR_JOUR, BA_JOURS, ID_BA, PHRASES_BA as P, prenomInvite, repliquesNettes, type BandeAnnonceVue } from "./amis";

type Supabase = ReturnType<typeof createAdminClient>;
type Fiche = { h: string; table: string; pour: string; repliques: string[]; le: string };
const chemin = (id: string) => `bande-annonce/${id}.json`;
const cheminCompte = (h: string, jour: string) => `bande-annonce/envoyees/${h}/${jour}.json`;

const nouvelId = () => "a" + Array.from(randomBytes(10), (o) => "0123456789abcdefghijklmnopqrstuvwxyz"[o % 36]).join("");

export async function creerBandeAnnonce(
  supabase: Supabase,
  moi: Habitant,
  pour: unknown,
  repliques: unknown,
  maintenant = Date.now(),
): Promise<{ id?: string; table?: string; error?: string; statut?: number }> {
  // (ma table, jamais une adresse venue du téléphone : « Inviter » l'a créée juste avant)
  const t = (await maBandeAmis(supabase, moi).catch(() => null))?.id ?? "";
  if (!ID_BANDE_AMIS.test(t)) return { error: "Ta table ne répond pas.", statut: 404 };
  const prenom = prenomInvite(String(pour ?? ""));
  const r = repliquesNettes(repliques, prenom);
  if (r.some((x) => motInterdit(x))) return { error: P.refus, statut: 400 };
  const jour = new Date(maintenant).toISOString().slice(0, 10);
  const compte = await lireJson<{ n?: number }>(supabase, cheminCompte(moi.id, jour));
  const n = Number(compte.n) || 0;
  if (n >= BANDES_ANNONCES_PAR_JOUR) return { error: P.tropDeBa, statut: 429 };
  const id = nouvelId();
  const fiche: Fiche = { h: moi.id, table: t, pour: prenom, repliques: r, le: new Date(maintenant).toISOString() };
  await ecrireJson(supabase, chemin(id), fiche);
  await ecrireJson(supabase, cheminCompte(moi.id, jour), { n: n + 1 });
  return { id, table: t };
}

/** Ce que voit l'invité (null : lien inconnu, trop vieux, ou d'une autre table). */
export async function lireBandeAnnonce(supabase: Supabase, table: string, id: string, maintenant = Date.now()): Promise<BandeAnnonceVue | null> {
  if (!ID_BA.test(id) || !ID_BANDE_AMIS.test(table)) return null;
  const f = await lireJson<Fiche>(supabase, chemin(id));
  if (!f.h || f.table !== table || !Array.isArray(f.repliques)) return null;
  if (f.le && maintenant - Date.parse(f.le) > BA_JOURS * 86_400_000) return null;
  const inv = await invitationBandeAmis(supabase, table).catch(() => null);
  if (!inv) return null;
  return { id, table, pour: prenomInvite(String(f.pour ?? "")), repliques: repliquesNettes(f.repliques, String(f.pour ?? "")), hote: inv.hote };
}

/** 🎬 (lot AM3) Le dernier vrai post de celui qui invite, pour le portail (null : aucun ; les 15-17 ans aussi depuis le 19/12). */
export async function postDeLaBandeAnnonce(supabase: Supabase, table: string, id: string): Promise<{ photo: string; texte: string } | null> {
  if (!ID_BA.test(id) || !ID_BANDE_AMIS.test(table)) return null;
  const f = await lireJson<Fiche>(supabase, chemin(id));
  if (!f.h || f.table !== table) return null;
  return dernierPostPourInvite(supabase, f.h).catch(() => null);
}
