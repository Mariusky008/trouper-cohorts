/**
 * 🎙️ LE LIVE ENTRE DEUX AMIS, CÔTÉ SERVEUR (`docs/univers/live.md` § 6). La forme : `mini-live.ts`. Le serveur ne voit jamais passer une
 * voix : il range la proposition dans leur conversation, et donne à eux deux seulement le code où leurs téléphones se retrouvent.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { PLUS_LA, dire, droitsEntre, ecrireFil, filPublic, lireFil, type Resultat, type UnLive } from "./mini-amis-serveur";
import type { Carnet, FilPublic } from "./mini-clikme";
import { lireCarnet } from "./mini-clikme-serveur";
import { LIVE_MAX_MS, livePublic } from "./mini-live";

type Supabase = ReturnType<typeof createAdminClient>;
const PAR_JOUR = 30;

/** `faire` : proposer, accepter, refuser, annuler (personne n'a répondu), finir. Rend leur conversation. */
export async function faireLive(supabase: Supabase, c: Carnet, ami: unknown, o: { faire: unknown; message?: unknown; secondes?: unknown }): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  const autre = a && (await lireCarnet(supabase, a.id));
  // (il faut être ami des deux côtés)
  if (!a || !autre?.amis?.some((x) => x.id === c.id)) return PLUS_LA;
  const f = await lireFil(supabase, c.id, a.id);
  const lives = f.messages.filter((m): m is UnLive => m.quoi === "live");
  const changer = async (m: UnLive, plus: Partial<UnLive>) => {
    // (relu : l'autre a pu écrire entre-temps)
    const frais = await lireFil(supabase, c.id, a.id);
    await ecrireFil(supabase, c.id, a.id, { ...frais, messages: frais.messages.map((x) => (x.id === m.id && x.quoi === "live" ? { ...x, ...plus } : x)) });
    return filPublic(supabase, c, a.id);
  };
  if (o.faire === "proposer" || o.faire === "accepter") {
    const droit = droitsEntre(c, autre);
    if (droit !== "oui") return { erreur: droit === "age" ? "Ta date de naissance d’abord." : "Ici, le live n’est pas possible.", statut: 403 };
    if (!c.roles[c.role]) return { erreur: "Il te faut un Mini-moi pour y aller.", statut: 409 };
  }
  if (o.faire === "proposer") {
    const enCours = lives.findLast((m) => livePublic(m).code);
    // (ils se le proposent au même moment, ou il revient dans le leur)
    if (enCours) return enCours.de === c.id || enCours.accepte ? filPublic(supabase, c, a.id) : changer(enCours, { accepte: new Date().toISOString() });
    const jour = new Date().toISOString().slice(0, 10);
    if (lives.filter((m) => m.de === c.id && m.le.startsWith(jour)).length >= PAR_JOUR) return { erreur: "Vous vous êtes beaucoup appelés ! La suite demain.", statut: 429 };
    await dire(supabase, c.id, a.id, { quoi: "live", code: randomBytes(18).toString("base64url") });
    return filPublic(supabase, c, a.id);
  }
  const m = lives.find((x) => x.id === o.message);
  if (!m) return { erreur: "Ce live n’est plus là.", statut: 404 };
  const { etat } = livePublic(m);
  if (o.faire === "accepter") {
    if (etat === "encours") return filPublic(supabase, c, a.id);
    if (etat !== "attend" || m.de === c.id) return { erreur: `Trop tard ! Propose un live à ${a.prenom}.`, statut: 409 };
    return changer(m, { accepte: new Date().toISOString() });
  }
  if (m.fin) return filPublic(supabase, c, a.id);
  if (o.faire === "refuser" && m.de !== c.id && !m.accepte) return changer(m, { fin: "non" });
  if (o.faire === "annuler" && m.de === c.id && !m.accepte) return changer(m, { fin: "manque" });
  if (o.faire === "finir" && m.accepte) return changer(m, { fin: "fini", secondes: Math.max(0, Math.min(LIVE_MAX_MS / 1000, Math.round(Number(o.secondes) || 0))) });
  return filPublic(supabase, c, a.id);
}
