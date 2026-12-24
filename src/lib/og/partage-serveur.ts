/**
 * 🔗 QUI MONTRER DANS L'APERÇU D'UN LIEN (`scene-partage.tsx` le dessine, `/api/mini/apercu` le sert). Un lien par sorte :
 * les nôtres (`x=`), et ceux d'une personne ou d'un commerce, avec le jeton du lien partagé (jamais autre chose de lui).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { JETON_MINI, costume, miniAllumee, type RoleMini } from "@/lib/direct/mini-clikme";
import { carnetDuLien, dossier, lireCarnet } from "@/lib/direct/mini-clikme-serveur";
import { placeDuLien } from "@/lib/direct/mini-places-serveur";
import { telecharger } from "@/lib/direct/ma-figurine-serveur";
import { serieProAllumee, type Serie } from "@/lib/direct/serie-pro";
import { dossierPerso, lireInvitation } from "@/lib/direct/serie-pro-serveur";
import { lireGuest } from "@/lib/direct/serie-pro-invites-serveur";
import { siteDuLienAvis, siteDuLienMessage } from "@/lib/direct/serie-pro-avis-serveur";
import { duDepot } from "./du-depot";
import type { ScenePartage } from "./scene-partage";

type Supabase = ReturnType<typeof createAdminClient>;
const KILIAN = ["/serie-pro/accueil/kilian-ange-assis.webp", "/serie-pro/accueil/kilian-demon-assis.webp"];
const ANGE_DEMON = [costume("ange"), costume("demon")];
const lus = (chemins: string[]) => chemins.map(duDepot).filter((b): b is Buffer => Boolean(b));

export const APERCUS_FIXES = ["accueil", "entree", "cadeau", "pro"] as const;
export type ApercuFixe = (typeof APERCUS_FIXES)[number];
export function apercuFixe(x: ApercuFixe): ScenePartage {
  if (x === "pro") return { decor: "showman", assis: lus(KILIAN), bulle: "On joue dans votre série !", parle: 1 };
  if (x === "cadeau") return { decor: "showman", assis: lus([costume("ange"), costume("normal"), costume("demon")]), bulle: "Cadeau ! Il nous manque ta tête", parle: 1 };
  return { decor: "normal", assis: lus([KILIAN[0], costume("normal"), KILIAN[1]]), bulle: "Il me manque ta tête !", parle: 1 };
}

const sonMiniMoi = async (supabase: Supabase, c: { id: string; role: RoleMini; roles: Partial<Record<RoleMini, unknown>> }) => (c.roles[c.role] ? await telecharger(supabase, `${dossier(c.id)}/roles/${c.role}/mini.webp`) : null) ?? duDepot(costume(c.role));
/** Le patron, ou l'Ange et le Démon du commerce ; leurs costumes tant qu'ils ne sont pas prêts. */
async function deLaTroupe(supabase: Supabase, siteId: string, serie: Serie, roles: ("patron" | "ange" | "demon")[]): Promise<Buffer[]> {
  const la = await Promise.all(
    roles.map(async (r) => {
      const p = serie.personnages.find((x) => x.role === r && !x.accord?.retire);
      return p ? telecharger(supabase, `${dossierPerso(siteId, p.id)}/assis.webp`).catch(() => null) : null;
    }),
  );
  return la.every(Boolean) ? (la as Buffer[]) : lus(roles.length > 1 ? ANGE_DEMON : [costume("normal")]);
}

/** L'aperçu d'un lien à jeton ; `null` si le lien ne mène nulle part. */
export async function apercuDUnLien(supabase: Supabase, sorte: string, jeton: string): Promise<ScenePartage | null> {
  if (miniAllumee() && JETON_MINI.test(jeton)) {
    if (sorte === "m") {
      const c = await carnetDuLien(supabase, jeton);
      const lui = c && (await sonMiniMoi(supabase, c));
      // (son lien à lui : l'image dit de le garder)
      return c && lui ? { decor: c.role, assis: [lui], bulle: "Chut, ce lien est à moi !" } : null;
    }
    if (sorte === "place") {
      const g = await placeDuLien(supabase, jeton);
      const c = g && (await lireCarnet(supabase, g.place.de));
      const lui = c && (await sonMiniMoi(supabase, c));
      return c && lui ? { decor: c.role, assis: [lui], bulle: "Viens t’asseoir !", siege: true } : null;
    }
  }
  if (!serieProAllumee()) return null;
  if (sorte === "employe") {
    const g = await lireInvitation(supabase, jeton);
    return g && { decor: "showman", assis: await deLaTroupe(supabase, g.siteId, g.serie, ["patron"]), bulle: "Viens dans la série !", siege: true };
  }
  if (sorte === "guest") {
    const g = await lireGuest(supabase, jeton);
    return g && { decor: "showman", assis: await deLaTroupe(supabase, g.siteId, g.serie, ["patron"]), bulle: "Je t’invite dans l’épisode !", siege: true };
  }
  if (sorte === "avis") {
    const g = await siteDuLienAvis(supabase, jeton);
    return g && { decor: "normal", assis: await deLaTroupe(supabase, g.siteId, g.serie, ["ange", "demon"]), bulle: "Alors, ton avis ?", parle: 1, siege: true };
  }
  if (sorte === "message") {
    const g = await siteDuLienMessage(supabase, jeton);
    return g && { decor: "normal", assis: await deLaTroupe(supabase, g.siteId, g.serie, ["patron"]), bulle: "J’ai un message pour toi !" };
  }
  return null;
}
