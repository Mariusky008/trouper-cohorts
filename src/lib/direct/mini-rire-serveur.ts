/**
 * 🤡 LES MINI-MOI POUR RIRE (le propriétaire, 26 décembre 2026, `docs/univers/mini-clikme.md` § 3.12) : lui à 80 ans, bébé, en zombie du
 * lundi, en diva. Un essai gratuit d'un jour, d'un seul des quatre, puis 1,99 € (6,99 € les quatre). Une image et une vidéo
 * (≈ 0,14 $), faites une seule fois : l'essai fini, ses fichiers restent, et l'acheter ne refabrique rien.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { ESSAIS_RIRE_PAR_JOUR, RIRE_MINI, estRoleRire, fabriqueEnCours, peutEssayerRire, type Carnet, type CarnetPublic, type RoleMini, type RoleOuvert, type RoleRire } from "./mini-clikme";
import { dossier, ecrireCarnet, nouvelId } from "./mini-clikme-serveur";
import { clipsDe } from "./mini-gestes-serveur";
import { fabriquerRoles } from "./mini-places-serveur";
import { recadrer } from "./serie-pro-mini-moi-serveur";
import { imageDeBase } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };

// ─── l'image ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Qui il devient, et sa pose. (« 80 ans » : lunettes, nœud papillon et canne sont refusés en vidéo, trop près d'un film connu.) */
const DEVIENT: Record<RoleRire, [string, string]> = {
  vieux: [
    "It is now this same person at EIGHTY years old, an original character: deep friendly wrinkles, long silver-white hair with the same texture as before, bushy grey eyebrows; if there was a beard or a moustache it is still there, now grey, otherwise none. NO glasses, NO bow tie, NO cane. A proud sporty grandparent: a shiny retro tracksuit in electric purple and orange with white stripes on the sleeves, a turquoise cap worn slightly sideways, a neon pink bum bag around the waist, oversized chunky white sneakers. No logo, no letters. Grumpy, one eyebrow raised.",
    "both hands on its knees",
  ],
  bebe: [
    "It is now this same person as a chubby BABY of about one year: round cheeks, the same hair colour and texture but short and fluffy, the same eyes and eyebrows, NO beard and NO moustache, one tiny tooth, a sky-blue footed pyjama with small white stars and a white bib. Sulky trembling lower lip, about to cry.",
    "chubby hands on its knees, a blue dummy hanging on a ribbon from the bib",
  ],
  zombie: [
    "It is now this same person as a funny MONDAY-MORNING ZOMBIE before coffee: pale grey-lilac skin (never green), huge dark bags under half-closed eyes, the same hair but completely wild and sticking up, a crumpled striped blue and white pyjama buttoned wrong, a loose red tie around the neck, one sock and one slipper. No blood, no wounds, cute and comical. Mouth slightly open, exhausted.",
    "one hand holding an empty white coffee mug on its knee, the other arm hanging limp",
  ],
  diva: [
    "It is now this same person as a flamboyant DIVA superstar: huge black sunglasses with gold frames, the same hair (and the same beard, if any), a very wide-brimmed hot pink hat, a big fluffy pink feather boa around the neck, a glittering gold suit jacket, black silk trousers, shiny gold shoes, large rings. Chin up, dramatic, pouting with superiority.",
    "legs elegantly crossed, one hand on its chest, the other on its knee",
  ],
};
const consigneRire = (role: RoleRire) =>
  `Transform this exact collectible caricature figurine (very big head, small body, glossy vinyl 3D render). Remove any wings, horns, tail, halo, cape or prop it had. It must stay instantly recognisable as the SAME person: same face shape, eyes, nose, skin tone, same gender. ${DEVIENT[role][0]}
Pose: SITTING on the edge of an invisible block, seen from the front, thighs toward the camera, lower legs hanging down, ${DEVIENT[role][1]}. Looking at the camera. Full body visible from hair to shoes, centered, the figurine fills about 45% of the image height, plenty of margin on every side. Background: perfectly flat uniform pure chroma-key green (#00FF00): no floor, no shadow, no seat visible, no text. Nothing green on the figurine or its clothes. Fully dressed, family-friendly, very funny, lovable.`;
/** 🎨 À partir d'un Mini-moi déjà à lui, avec le moteur qui a réussi les quatre du premier coup, puis recadré comme les autres. */
export async function fabriquerRire(base: Buffer, role: RoleRire): Promise<Buffer | { erreur: string }> {
  const im = await imageDeBase(base, consigneRire(role));
  return "erreur" in im ? im : recadrer(im);
}

// ─── l'essai d'un jour ───────────────────────────────────────────────────────────────────────────────────────────────────

/** ⏳ Son jour est passé : il n'est plus dans ses Mini-moi (appelé à chaque lecture du carnet). */
export function sansEssaiFini(c: Carnet): Carnet {
  const fini = (Object.entries(c.roles) as [RoleMini, RoleOuvert][]).filter(([, r]) => r.par === "essai" && Date.parse(r.fin ?? "") <= Date.now()).map(([r]) => r);
  if (!fini.length) return c;
  const roles = Object.fromEntries(Object.entries(c.roles).filter(([r]) => !fini.includes(r as RoleMini))) as Carnet["roles"];
  return { ...c, roles, role: fini.includes(c.role) ? (roles.normal ? "normal" : (Object.keys(roles)[0] as RoleMini)) : c.role };
}

/** 🤡 « L'essayer aujourd'hui » : il se fabrique ; son jour commence quand il est là. Raté, il peut recommencer une fois. */
export async function essayerRire(supabase: Supabase, c: Carnet, role: unknown): Promise<Resultat<{ carnet: Carnet }>> {
  if (!estRoleRire(role)) return { erreur: "Quel Mini-moi ?", statut: 400 };
  if (c.roles[role]) return { carnet: c };
  if (c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  if (!peutEssayerRire(c)) return { erreur: "Tu as déjà eu ton essai.", statut: 409 };
  if (fabriqueEnCours(c)) return { erreur: "Il se prépare déjà. Une minute !", statut: 409 };
  const jour = depotDans(supabase, `mini/_essais-rire/${new Date().toISOString().slice(0, 10)}`);
  if ((await jour.lister()).length >= ESSAIS_RIRE_PAR_JOUR) return { erreur: "Ils sont tous de sortie aujourd’hui. Reviens demain !", statut: 429 };
  // (compté AVANT de payer)
  const prises = (c.essaiRire?.prises ?? 0) + 1;
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`mini/_essais-rire/${new Date().toISOString().slice(0, 10)}/${c.id}-${prises}-${nouvelId(6)}.json`, Buffer.from("{}"), { contentType: "application/json", upsert: false });
  if (error) throw new Error(error.message);
  const parti: Carnet = { ...c, essaiRire: { role, prises }, enCours: { role, roles: [role], le: new Date().toISOString() } };
  await ecrireCarnet(supabase, parti);
  const r = await fabriquerRoles(supabase, parti, [role], { par: "essai", jouer: true });
  if ("erreur" in r) return prises < 2 ? { erreur: "Il n’est pas sorti cette fois. Réessaie.", statut: 502 } : { erreur: "Il ne veut pas sortir. Désolé !", statut: 502 };
  const carnet: Carnet = { ...r.carnet, essaiRire: { role, prises, fin: r.carnet.roles[role]!.fin } };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}

/** 💳 Il l'achète pendant ou après son essai : ses fichiers sont là, il est à lui tout de suite. */
export function garderEssai(c: Carnet, achetes: readonly RoleMini[]): Pick<Carnet, "roles" | "role"> {
  const e = c.essaiRire;
  return e?.fin && achetes.includes(e.role) ? { role: e.role, roles: { ...c.roles, [e.role]: { le: new Date().toISOString(), par: "achat" } } } : { role: c.role, roles: c.roles };
}

/** Ce qu'en voit son téléphone ; un numéro qui se filme avance au passage. */
export async function rirePublic(supabase: Supabase, c: Carnet): Promise<CarnetPublic["rire"]> {
  const e = c.essaiRire;
  const paye = Boolean(e && c.roles[e.role] && c.roles[e.role]?.par !== "essai");
  const siens = RIRE_MINI.filter((r) => c.roles[r.cle]);
  const clips = siens.length ? clipsDe(supabase, c.id) : null;
  const [image, ...tournent] = await Promise.all([e?.fin ? signer(supabase, `${dossier(c.id)}/roles/${e.role}/mini.webp`, 86_400).catch(() => "") : "", ...siens.map(async (r) => (await clips!(r.cle, "numero", c.roles[r.cle]!.le)).attend)]);
  return { peut: peutEssayerRire(c), essai: e?.fin && !paye ? { role: e.role, fin: e.fin, image } : null, tourne: tournent.some(Boolean) };
}
