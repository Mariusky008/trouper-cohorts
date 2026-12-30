/**
 * 🎁 DES MINI-MOI DÉJÀ FILMÉS, POSÉS AU CATALOGUE SUR LE COMPTE DU PROPRIÉTAIRE (il l'a demandé le 30 décembre 2026 : « on avait déjà refait ce
 * Mini-moi, plus stretch », « la diva, tu peux la mettre aussi avec mon compte »). Rien n'est refabriqué (0 $) : leurs images et leurs vidéos
 * sont dans `public/mini/offerts/`.
 *
 * Ils arrivent tout seuls quand le propriétaire ouvre l'onglet (`essaiGestes`, et déjà un Mini-moi à lui au catalogue), une seule fois :
 * effacés ou rendus privés, ils ne reviennent pas. Hors concours : ils n'ont pas été inventés dans l'appli.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { lireJsonDe, offrirCree, type Cree } from "./mini-crees-serveur";
import { rangerDetoureDans } from "./mini-places-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

const OFFERTS: (Pick<Cree, "id" | "nom" | "geste" | "personnage" | "action" | "double" | "famille" | "assise" | "attrape"> & { fichier: string })[] = [
  {
    fichier: "diva",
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
  },
  {
    fichier: "heros",
    id: "e1a571c0e1a571c0",
    nom: "Le héros élastique",
    geste: "Son bras s’étire très haut, attrape ton message et le ramène",
    personnage:
      "An energetic anime-style hero sporting spiky, messy bright blue hair standing up in all directions. The outfit consists of a vivid orange zip-up jacket with rolled-up sleeves, dark denim shorts, and oversized, chunky white-and-red sneakers. Fingerless gloves cover both hands, ready for action. The posture is springy, dynamic, and full of shonen hero confidence, directly facing forward.",
    action:
      "The character crouches slightly, then launches the right arm straight up into the free space above the head, stretching it like rubber to three times its normal length, while the blank card floats into the frame from the top. High in the frame, the hand catches the blank card by its lower edge before the middle of the shot. The elongated arm stays visibly long for a moment, then snaps back to normal, bringing the blank card down in front of the chest. The character grins with triumph and keeps holding the blank card by ONE edge, flat and facing the camera, until the very last frame.",
    double: "",
    famille: "feter",
    attrape: true,
  },
];
const POSES = "mini/_crees-offerts";

/** `origine` : le site lui-même, où leurs fichiers sont servis. `true` : au moins un vient d'arriver. */
export async function poserLesOfferts(supabase: Supabase, c: Carnet, siens: { aMoi: string; public: boolean }[], origine: string): Promise<boolean> {
  if (!c.essaiGestes || !siens.some((x) => x.aMoi === "cree" && x.public)) return false;
  const faits = await Promise.all(
    OFFERTS.map(async ({ fichier, ...x }) => {
      if (await lireJsonDe(supabase, `${POSES}/${fichier}.json`)) return false;
      const [image, video] = await Promise.all(
        [`${fichier}.png`, `${fichier}.mp4`].map(async (n) => {
          const r = await fetch(`${origine}/mini/offerts/${n}`);
          if (!r.ok) throw new Error(`${n} : ${r.status}`);
          return Buffer.from(await r.arrayBuffer());
        }),
      );
      const d = depotDans(supabase, `mini/_crees/${x.id}`);
      await rangerDetoureDans(d, image);
      if (!(await d.ecrire("video.mp4", video, "video/mp4"))) throw new Error(`${fichier} : vidéo refusée par le stockage`);
      // (la marque en dernier : coupée en route, la prochaine visite recommence)
      await offrirCree(supabase, c, x);
      await depotDans(supabase, POSES).ecrire(`${fichier}.json`, Buffer.from(JSON.stringify({ a: c.id, le: new Date().toISOString() })), "application/json");
      return true;
    }),
  );
  return faits.some(Boolean);
}
