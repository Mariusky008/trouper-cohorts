/**
 * 🔖 « MON ANGE GARDIEN », CÔTÉ SERVEUR (`docs/univers/album.md` § 26). La forme : `mini-garde.ts`.
 *
 * Rangé à part du carnet, dans le seau privé : `mini/<id>/garde.json`, ses photos et ses vidéos dans `mini/<id>/garde/`. Une photo est
 * redessinée (le lieu où elle a été prise n'y est plus). 🔒 Rien n'est lu par une IA ; tout part avec « Tout effacer ».
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { dossier, nouvelId } from "./mini-clikme-serveur";
import { CHOSES_MAX, GARDE_MAX, NOM_GARDE_MAX, PHOTOS_GARDEES_MAX, VIDEOS_GARDEES_MAX, ranger, titreDe, type Chose, type ChosePublique } from "./mini-garde";
import { effacerFichier, ouDeposer, recevoirPiece } from "./mini-pieces-serveur";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
type Garde = { garde: ChosePublique[] } | Refus;
const FICHIER = "garde.json";
const base = (c: Carnet) => `${dossier(c.id)}/garde/`;

async function lire(supabase: Supabase, id: string): Promise<Chose[]> {
  const b = await depotDans(supabase, dossier(id)).lire(FICHIER).catch(() => null);
  if (b) return (JSON.parse(b.toString("utf8")) as { choses: Chose[] }).choses;
  // (là mais illisible, ou le stockage ne répond pas : on s'arrête, plutôt que d'écrire un coin vide par-dessus)
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(id), { limit: 100, search: FICHIER });
  if (error || data?.some((f) => f.name === FICHIER)) throw new Error("coin illisible");
  return [];
}
async function ecrire(supabase: Supabase, id: string, choses: Chose[]): Promise<void> {
  if (!(await depotDans(supabase, dossier(id)).ecrire(FICHIER, Buffer.from(JSON.stringify({ version: 1, choses })), "application/json"))) throw new Error("coin refusé par le stockage");
}
/** La plus récente d'abord. */
const enPublic = (supabase: Supabase, choses: Chose[]): Promise<ChosePublique[]> =>
  Promise.all(
    [...choses].reverse().map(async ({ fichier, nom, ...c }) => ({ ...c, titre: titreDe({ ...c, nom }), ...(fichier ? { adresse: await signer(supabase, fichier, 86_400).catch(() => "") } : {}) })),
  );
/** Encore de la place ? */
function plein(choses: Chose[], quoi: Chose["quoi"]): Refus | null {
  const combien = (q: Chose["quoi"]) => choses.filter((x) => x.quoi === q).length;
  if (quoi === "video" && combien("video") >= VIDEOS_GARDEES_MAX) return { erreur: `${VIDEOS_GARDEES_MAX} vidéos, c’est tout ce que je peux porter. Efface-en une.`, statut: 409 };
  if (quoi === "photo" && combien("photo") >= PHOTOS_GARDEES_MAX) return { erreur: `${PHOTOS_GARDEES_MAX} photos, c’est tout ce que je peux porter. Efface-en une.`, statut: 409 };
  return choses.length >= CHOSES_MAX ? { erreur: "Il n’y a plus de place. Efface quelque chose.", statut: 409 } : null;
}

export async function gardePublique(supabase: Supabase, c: Carnet): Promise<Garde> {
  return { garde: await enPublic(supabase, await lire(supabase, c.id)) };
}
/** 🔖 « Garde-moi ça » : des mots (rangés tout seuls), une photo ou une vidéo. `de` : l'ami qui l'avait écrit. */
export async function garder(supabase: Supabase, c: Carnet, o: { texte: unknown; de: unknown; piece: unknown }): Promise<Garde> {
  const quoi = (o.piece as { quoi?: unknown } | null | undefined)?.quoi;
  let neuve: Pick<Chose, "quoi" | "texte" | "valeur" | "de" | "fichier">;
  const avant = await lire(supabase, c.id);
  if (o.piece) {
    if (quoi !== "photo" && quoi !== "video") return { erreur: "Une photo ou une vidéo.", statut: 400 };
    const non = plein(avant, quoi);
    if (non) return non;
    const r = await recevoirPiece(supabase, { base: base(c), piece: o.piece, carnet: null, fichiers: "oui", mots: () => "" });
    if ("erreur" in r) return r;
    if (!("fichier" in r.piece)) return { erreur: "Une photo ou une vidéo.", statut: 400 };
    neuve = { quoi, texte: "", valeur: "", fichier: r.piece.fichier };
  } else {
    const texte = court(o.texte, GARDE_MAX);
    if (!texte) return { erreur: "Dis-moi quoi garder.", statut: 400 };
    const de = court(o.de, 30);
    // (un double toucher, ou déjà gardé : une seule fois)
    if (avant.some((x) => x.texte === texte && (x.de ?? "") === de)) return { garde: await enPublic(supabase, avant) };
    neuve = { ...ranger(texte), texte, ...(de ? { de } : {}) };
  }
  // (relu juste avant d'écrire : une vidéo met du temps à arriver)
  const choses = o.piece ? await lire(supabase, c.id) : avant;
  const non = plein(choses, neuve.quoi);
  if (non || choses.some((x) => x.fichier && x.fichier === neuve.fichier)) return non ?? { garde: await enPublic(supabase, choses) };
  const suite = [...choses, { id: nouvelId(10), le: new Date().toISOString(), ...neuve }];
  await ecrire(supabase, c.id, suite);
  return { garde: await enPublic(supabase, suite) };
}
/** 📤 Où déposer la vidéo qu'il garde. */
export async function deposerDansLeCoin(supabase: Supabase, c: Carnet, type: unknown) {
  return plein(await lire(supabase, c.id), "video") ?? ouDeposer(supabase, base(c), type);
}
/** ✏️ Un nom, pour la retrouver (vide : comme avant). */
export async function nommerGarde(supabase: Supabase, c: Carnet, id: unknown, nom: unknown): Promise<Garde> {
  const choses = await lire(supabase, c.id);
  const suite = choses.map((x) => (x.id === id ? { ...x, nom: court(nom, NOM_GARDE_MAX) || undefined } : x));
  await ecrire(supabase, c.id, suite);
  return { garde: await enPublic(supabase, suite) };
}
/** 🗑️ Effacée pour de bon, avec son fichier. */
export async function effacerGarde(supabase: Supabase, c: Carnet, id: unknown): Promise<Garde> {
  const choses = await lire(supabase, c.id);
  const x = choses.find((y) => y.id === id);
  const suite = choses.filter((y) => y !== x);
  if (x) {
    if (x.fichier) await effacerFichier(supabase, x.fichier);
    await ecrire(supabase, c.id, suite);
  }
  return { garde: await enPublic(supabase, suite) };
}
