/**
 * 🛋️ LES HABITUÉS DU SALON, LEURS FIGURINES (le serveur ; `habitues-salle.ts`).
 *
 * Le propriétaire, le 3 décembre 2026 : « je voulais avoir les figurines qu'on a dans /univers/visage, ce sont mes amis qui
 * m'ont donné leur autorisation » ; « il faut qu'ils fassent humain ». Les habitués prennent donc les figurines de l'essai
 * du visage (`figurinesDeLaDemo`, celles que la bienvenue montre déjà), sauf la sienne : un rôle par ami, dans l'ordre
 * (le premier : l'Enthousiaste…). Jamais une photo, jamais leur prénom : le nom du rôle. Leurs fichiers passent par la
 * route publique de la démo (gardés une journée), la liste est gardée une heure.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { FigurineVivante } from "./expressions-figurine";
import { adresseDemo } from "./bienvenue-demo-serveur";
import { HABITUES } from "./habitues-salle";
import { oublier, souvenu } from "./memoire-courte";
import { figurinesDeLaDemo } from "./visage-essai-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

/** Les figurines des habitués, dans l'ordre des rôles (quatre au plus ; moins si moins d'amis sont prêts). */
export async function figurinesDesHabitues(supabase: Supabase): Promise<FigurineVivante[]> {
  const l = await souvenu("habitues-figurines", 10 * 60_000, async () => {
    const amis = (await figurinesDeLaDemo(supabase)).filter((f) => !f.moi).slice(0, HABITUES.length);
    return amis.map((f) => ({
      ratio: f.ratio,
      corps: adresseDemo(f.id, f.corps),
      tete: { src: adresseDemo(f.id, f.tete), boite: f.boite, pivot: f.pivot },
      expressions: Object.fromEntries(Object.entries(f.expressions).map(([e, nom]) => [e, adresseDemo(f.id, nom as string)])) as FigurineVivante["expressions"],
    }));
  });
  // (aucun ami prêt : on ne le retient pas, la prochaine lecture regarde de nouveau)
  if (!l.length) oublier("habitues-figurines");
  return l;
}
