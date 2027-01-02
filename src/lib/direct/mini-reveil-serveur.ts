/**
 * ⏰ RÉVEILLER UN AMI, CÔTÉ SERVEUR (`docs/univers/reveil.md` § 6). La forme : `mini-reveil.ts`. Son mot est un message de leur conversation
 * (`mini-amis-serveur.ts`), scellé : celui qui dort sait qu'il l'attend, jamais ce qu'il dit. Rien ne tourne la nuit : c'est le téléphone de celui qui
 * dort qui vient le chercher, à l'heure de son réveil.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { PLUS_LA, baseDesPieces, dire, droitsEntre, ecrireFil, filPublic, lireFil, type Resultat, type UnReveil } from "./mini-amis-serveur";
import { estRoleMini, type Carnet, type FilPublic } from "./mini-clikme";
import { dossier, lireCarnet } from "./mini-clikme-serveur";
import { signer } from "./ma-figurine-serveur";
import { MOT_REVEIL_MAX, TROP_TARD_MS, estScelle, type MotDuMatin } from "./mini-reveil";
import { prevenirMini } from "./mini-notif-serveur";
import { effacerFichier, recevoirPiece } from "./mini-pieces-serveur";
import { motInterdit } from "./mots-interdits";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
const PAR_JOUR = 15;
/** Une page rechargée pendant qu'il sonne, ou pendant les cinq minutes : le mot se redit. */
const REDIT_MS = 20 * 60_000;
const aDire = (m: UnReveil) => estScelle(m) || Boolean(m.ouvert && !m.debout && Date.now() - Date.parse(m.ouvert) < REDIT_MS);
const estUnReveil = (m: { quoi: string }): m is UnReveil => m.quoi === "reveil";

/** Le soir : un mot, ou sa vraie voix, dit par un de ses Mini-moi. Un seul par ami : le nouveau remplace celui d'avant. */
export async function laisserUnReveil(supabase: Supabase, c: Carnet, ami: unknown, recu: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  const autre = a && (await lireCarnet(supabase, a.id));
  if (!a || !autre?.amis?.some((x) => x.id === c.id)) return PLUS_LA;
  const p = (recu && typeof recu === "object" ? recu : {}) as Record<string, unknown>;
  if (!estRoleMini(p.role) || !c.roles[p.role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  const jour = new Date().toISOString().slice(0, 10);
  const f = await lireFil(supabase, c.id, a.id);
  if (f.messages.filter((m) => estUnReveil(m) && m.de === c.id && m.le.startsWith(jour)).length >= PAR_JOUR) return { erreur: "Tu as beaucoup changé d’avis ! La suite demain.", statut: 429 };
  let quoi: Pick<UnReveil, "mot" | "voix">;
  if (p.donnees === undefined) {
    const mot = court(p.mot, MOT_REVEIL_MAX);
    if (!mot) return { erreur: "Écris-lui un mot.", statut: 400 };
    if (motInterdit(mot)) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
    quoi = { mot };
  } else {
    // (🎙️ les règles d'un message vocal)
    const v = await recevoirPiece(supabase, { base: baseDesPieces(c.id, a.id), piece: { quoi: "vocal", donnees: p.donnees }, carnet: c, fichiers: droitsEntre(c, autre), mots: () => "" });
    if ("erreur" in v) return v;
    if (v.piece.quoi !== "vocal") return { erreur: "On ne t’a pas entendu. Recommence.", statut: 400 };
    quoi = { voix: { fichier: v.piece.fichier, duree: v.piece.duree } };
  }
  await retirerLeReveil(supabase, c, a.id);
  await dire(supabase, c.id, a.id, { quoi: "reveil", role: p.role, ...quoi });
  return filPublic(supabase, c, a.id);
}
/** Celui d'avant s'en va, avec sa voix, tant que l'autre dort. */
async function retirerLeReveil(supabase: Supabase, c: Carnet, ami: string): Promise<void> {
  const f = await lireFil(supabase, c.id, ami);
  const partent = f.messages.filter((m): m is UnReveil => estUnReveil(m) && m.de === c.id && estScelle(m));
  if (!partent.length) return;
  await ecrireFil(supabase, c.id, ami, { ...f, messages: f.messages.filter((m) => !partent.some((x) => x === m)) });
  await Promise.all(partent.map((m) => m.voix && effacerFichier(supabase, m.voix.fichier)));
}

/** Le matin : son réveil sonne, les mots scellés s'ouvrent (le plus ancien d'abord). */
export async function ouvrirMesReveils(supabase: Supabase, c: Carnet): Promise<MotDuMatin[]> {
  const tous = await Promise.all(
    (c.amis ?? []).map(async (a) => {
      const f = await lireFil(supabase, c.id, a.id);
      const siens = f.messages.filter((m): m is UnReveil => estUnReveil(m) && m.de === a.id && aDire(m));
      if (!siens.length) return [];
      const autre = await lireCarnet(supabase, a.id);
      if (!autre) return [];
      const ouvert = new Date().toISOString();
      await ecrireFil(supabase, c.id, a.id, { ...f, messages: f.messages.map((m) => (siens.some((x) => x === m) ? { ...(m as UnReveil), ouvert: (m as UnReveil).ouvert ?? ouvert } : m)) });
      const peut = droitsEntre(c, autre) === "oui";
      return Promise.all(
        siens
          .filter((m) => m.mot || peut)
          .map(async (m) => ({
            le: m.le,
            id: m.id,
            ami: a.id,
            prenom: autre.prenom,
            role: m.role,
            image: await signer(supabase, `${dossier(a.id)}/roles/${m.role}/mini.webp`, 86_400).catch(() => ""),
            mot: m.mot ?? "",
            voix: m.voix ? await signer(supabase, m.voix.fichier, 86_400).catch(() => "") : "",
          })),
      );
    }),
  );
  return tous
    .flat()
    .sort((x, y) => x.le.localeCompare(y.le))
    .map(({ le: _, ...m }) => m);
}
/** Ce que l'ami verra : il a repoussé, puis il s'est levé. */
export async function direMonReveil(supabase: Supabase, c: Carnet, ami: unknown, message: unknown, quoi: "encore" | "debout"): Promise<void> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return;
  const f = await lireFil(supabase, c.id, a.id);
  await ecrireFil(supabase, c.id, a.id, { ...f, messages: f.messages.map((m) => (estUnReveil(m) && m.id === message && m.de === a.id && m.ouvert ? { ...m, ...(quoi === "encore" ? { encore: true } : { debout: new Date().toISOString() }) } : m)) });
}

// ─── en secours : la page s'est fermée pendant la nuit (§ 7) ───
const TABLE = "clik_mini_reveils";
/** La page sonne à l'heure, et le dit aussitôt (`ouvrirMesReveils`) ; sinon, la notification part une minute après. */
const SECOURS_MS = 60_000;
/** Il règle son réveil (`quand`, en millisecondes) ou l'arrête (0). La table n'est pas encore là : le réveil marche quand même. */
export async function noterMonReveil(supabase: Supabase, c: Carnet, quand: unknown): Promise<void> {
  const q = Number(quand) || 0;
  const t = Date.now();
  if (q > t - SECOURS_MS && q < t + 26 * 3_600_000) await supabase.from(TABLE).upsert({ mini: c.id, quand: new Date(q + SECOURS_MS).toISOString() }, { onConflict: "mini" });
  else await supabase.from(TABLE).delete().eq("mini", c.id);
}
export async function sonnerEnSecours(supabase: Supabase): Promise<number> {
  // (effacés d'abord : jamais deux fois)
  const { data } = await supabase.from(TABLE).delete().lte("quand", new Date().toISOString()).select("mini,quand");
  const dus = ((data ?? []) as { mini: string; quand: string }[]).filter((x) => Date.now() - Date.parse(x.quand) < TROP_TARD_MS);
  for (let i = 0; i < dus.length; i += 20)
    await Promise.all(dus.slice(i, i + 20).map((x) => prevenirMini(supabase, x.mini, { titre: "C’est l’heure !", corps: "Ton Mini-moi t’attend pour te lever.", url: "/m#reveil", tag: "reveil", ttl: 1800 }).catch(() => undefined)));
  return dus.length;
}
