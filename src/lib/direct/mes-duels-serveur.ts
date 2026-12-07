/**
 * ⚔️ « MES DUELS » DANS MA MAISON, CÔTÉ SERVEUR (6 décembre 2026 — `mes-duels.ts`).
 *
 * Mes duels sont déjà notés dans `<h>/duels.json` (ceux que j'ai lancés, et les défis qu'on m'a lancés) : on relit les
 * plus récents (deux jours au plus), puis chaque duel, et on ne garde que ceux qui sont en cours. Rien de nouveau n'est
 * écrit, et rien n'est gardé : Ma maison montre l'état d'à présent (vingt lectures au plus).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { lireJson } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { mesCaches } from "./salons-ouverts-serveur";
import { cheminMes, lireDuel, type MesDuels } from "./duel-eclair-serveur";
import { MES_DUELS, monDuel, trierMesDuels, type MonDuel } from "./mes-duels";

type Supabase = ReturnType<typeof createAdminClient>;

/** ⚔️ Mes duels en cours (à jouer, en attente, au vote, en direct), à moi seul. */
export async function mesDuelsEnCours(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<MonDuel[]> {
  const [mes, caches] = await Promise.all([lireJson<MesDuels>(supabase, cheminMes(moi.id)).catch(() => ({}) as MesDuels), mesCaches(supabase, moi.id).catch(() => [] as string[])]);
  const cache = new Set(caches);
  const recents = (Array.isArray(mes.l) ? mes.l : []).filter((x) => maintenant - (Number(x.le) || 0) < MES_DUELS.ageMaxMs).slice(0, MES_DUELS.lus);
  const lus = await Promise.all(
    recents.map(async (x) => {
      const d = await lireDuel(supabase, x.m, x.video, x.id).catch(() => null);
      if (!d) return null;
      // (ma clé dans cette maison-là : celle du duel)
      const q = d.ha === moi.id ? d.a.q : d.hb === moi.id && d.b ? d.b.q : qui8(moi.id);
      const autre = d.a.q === q ? d.b : d.a;
      if (autre && cache.has(autre.q)) return null;
      return monDuel(d, q, maintenant);
    }),
  );
  return trierMesDuels(lus.filter((x): x is MonDuel => x !== null));
}
