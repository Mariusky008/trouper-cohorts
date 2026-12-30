/**
 * 🎁 UN MINI-MOI DÉJÀ FILMÉ, POSÉ AU CATALOGUE SUR LE COMPTE DU PROPRIÉTAIRE (il l'a demandé le 30 décembre 2026 : « la diva, tu peux la
 * mettre aussi avec mon compte »). Rien n'est refabriqué (0 $) : son image et sa vidéo sont dans `public/mini/offerts/`.
 *
 * Il arrive tout seul quand le propriétaire ouvre l'onglet (`essaiGestes`, et déjà un Mini-moi à lui au catalogue), une seule fois : effacé
 * ou rendu privé, il ne revient pas. Hors concours : ce n'est pas lui qui l'a inventé dans l'appli.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { lireJsonDe, offrirCree, type Cree } from "./mini-crees-serveur";
import { rangerDetoureDans } from "./mini-places-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

const DIVA: Pick<Cree, "id" | "nom" | "geste" | "personnage" | "action" | "double" | "famille" | "assise"> = {
  id: "d17ad17ad17ad17a",
  nom: "La diva",
  geste: "Elle baisse ses lunettes et te snobe",
  personnage:
    "A flamboyant diva superstar: huge black sunglasses with gold frames, a very wide-brimmed hot pink hat, a big fluffy pink feather boa around the neck, a glittering gold suit jacket, black silk trousers, shiny gold shoes, large rings. Chin up, dramatic, pouting with superiority.",
  action:
    "It slowly lowers its sunglasses with one finger and stares at the camera over them, mouth open in an outraged gasp, pushes them back up, throws the end of the feather boa over its shoulder with a dramatic sweep, then turns its head away with its chin up and a superior pout.",
  double: "",
  famille: "raler",
  assise: 0.68,
};
const POSEE = "mini/_crees-offerts/diva.json";

/** `origine` : le site lui-même, où ses deux fichiers sont servis. `true` : elle vient d'arriver. */
export async function poserLaDiva(supabase: Supabase, c: Carnet, siens: { aMoi: string; public: boolean }[], origine: string): Promise<boolean> {
  if (!c.essaiGestes || !siens.some((x) => x.aMoi === "cree" && x.public) || (await lireJsonDe(supabase, POSEE))) return false;
  const [image, video] = await Promise.all(
    ["diva.png", "diva.mp4"].map(async (n) => {
      const r = await fetch(`${origine}/mini/offerts/${n}`);
      if (!r.ok) throw new Error(`${n} : ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    }),
  );
  const d = depotDans(supabase, `mini/_crees/${DIVA.id}`);
  await rangerDetoureDans(d, image);
  if (!(await d.ecrire("video.mp4", video, "video/mp4"))) throw new Error("la vidéo de la diva est refusée par le stockage");
  // (la marque en dernier : coupée en route, la prochaine visite recommence)
  await offrirCree(supabase, c, DIVA);
  await depotDans(supabase, "mini/_crees-offerts").ecrire("diva.json", Buffer.from(JSON.stringify({ a: c.id, le: new Date().toISOString() })), "application/json");
  return true;
}
