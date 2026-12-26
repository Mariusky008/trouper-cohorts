/**
 * 📎 LES PHOTOS, VIDÉOS, VOIX ET SCÈNES D'UNE CONVERSATION, CÔTÉ SERVEUR (`docs/univers/album.md` § 17). La forme : `mini-pieces.ts`.
 *
 * Les mêmes pour deux amis (`mini-amis-serveur.ts`) et pour un ami sans compte (`mini-lettres-serveur.ts`) : chacun donne la `base` de
 * sa conversation (le début du nom de ses fichiers, dans le seau privé), et les efface avec elle. Une photo est redessinée (le lieu où
 * elle a été prise n'y est plus) ; une voix n'est gardée que si c'en est une ; une vidéo part tout droit du téléphone au stockage, puis on
 * regarde ce qui est arrivé. Une scène ne pèse rien : trois répliques, jouées par les deux Mini-moi chez celui qui la regarde.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { estRoleMini, type Carnet, type RoleMini } from "./mini-clikme";
import { dossier, nouvelId } from "./mini-clikme-serveur";
import { AGE_LETTRES } from "./mini-lettres";
import { CIELS, FILM_MAX_OCTETS, PHOTO_COTE, REPLIQUES, REPLIQUE_MAX, VOCAL_HZ, VOCAL_MAX_S, type DroitFichiers, type Piece, type PiecePublique } from "./mini-pieces";
import { MOT_MOMENT_MAX } from "./mini-videos";
import { matinPublic, momentPublic } from "./mini-gestes-serveur";
import { MOT_MATIN_MAX, matinRecu } from "./mini-matin";
import { momentRecu } from "./mini-videos-serveur";
import { court } from "./serie-pro-semaine";
import { extVideo } from "./video";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
/** (chacun, dans une même conversation) */
export const PIECES_PAR_JOUR = 40;
const PAS_ARRIVEE = { erreur: "Ça n’est pas arrivé. Réessaie.", statut: 400 };

const ranger = async (supabase: Supabase, chemin: string, octets: Buffer, type: string) => {
  const k = chemin.lastIndexOf("/");
  if (!(await depotDans(supabase, chemin.slice(0, k)).ecrire(chemin.slice(k + 1), octets, type))) throw new Error("pièce refusée par le stockage");
};
const recu = (v: unknown, type: string, max: number): Buffer | null => {
  const debut = `data:${type};base64,`;
  const t = s(v);
  return t.startsWith(debut) && t.length <= debut.length + max ? Buffer.from(t.slice(debut.length), "base64") : null;
};
/** Sa voix : un WAV d'une piste, 16 bits. On garde le son seul, et on refait l'en-tête. */
function voixRecue(v: unknown): { octets: Buffer; duree: number } | null {
  const b = recu(v, "audio/wav", 1_500_000);
  if (!b || b.length < 44 + VOCAL_HZ || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 16) !== "WAVEfmt ") return null;
  if (b.readUInt16LE(20) !== 1 || b.readUInt16LE(22) !== 1 || b.readUInt32LE(24) !== VOCAL_HZ || b.readUInt16LE(34) !== 16 || b.toString("latin1", 36, 40) !== "data") return null;
  const son = b.subarray(44, 44 + Math.floor((b.length - 44) / 2) * 2);
  const duree = son.length / 2 / VOCAL_HZ;
  if (duree > VOCAL_MAX_S + 1) return null;
  const tete = Buffer.from(b.subarray(0, 44));
  tete.writeUInt32LE(36 + son.length, 4);
  tete.writeUInt32LE(son.length, 40);
  return { octets: Buffer.concat([tete, son]), duree: Math.round(duree * 10) / 10 };
}
async function rangerVoix(supabase: Supabase, base: string, donnees: unknown): Promise<{ fichier: string; duree: number } | Refus> {
  const v = voixRecue(donnees);
  if (!v) return { erreur: "On ne t’a pas entendu. Recommence.", statut: 400 };
  const fichier = `${base}${nouvelId(10)}.wav`;
  await ranger(supabase, fichier, v.octets, "audio/wav");
  return { fichier, duree: v.duree };
}
/** Ce qui est vraiment arrivé dans le stockage : ses premiers octets, et son poids. */
async function filmArrive(supabase: Supabase, chemin: string): Promise<boolean> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).createSignedUrl(chemin, 60);
  if (!data?.signedUrl) return false;
  const r = await fetch(data.signedUrl, { cache: "no-store", headers: { range: "bytes=0-15" } }).catch(() => null);
  if (!r?.ok || !r.body) return false;
  const poids = Number(r.headers.get("content-range")?.split("/")[1] ?? r.headers.get("content-length")) || 0;
  const lecteur = r.body.getReader();
  const debut = Buffer.from((await lecteur.read()).value ?? []);
  // (sans l'attendre : Next garde un double de la réponse, et cette promesse ne finirait qu'avec lui)
  void lecteur.cancel().catch(() => undefined);
  const mp4 = ["ftyp", "moov", "wide", "mdat"].includes(debut.toString("latin1", 4, 8));
  const webm = debut.length > 3 && debut.readUInt32BE(0) === 0x1a45dfa3;
  return (mp4 || webm) && poids <= FILM_MAX_OCTETS;
}

/** 📤 Où déposer sa vidéo : une adresse pour elle seule. */
export async function ouDeposer(supabase: Supabase, base: string, type: unknown): Promise<{ depot: { seau: string; chemin: string; jeton: string; fichier: string } } | Refus> {
  const ext = extVideo(type);
  if (!ext) return { erreur: "Cette vidéo ne peut pas partir. Essaie avec une autre.", statut: 400 };
  const fichier = `${nouvelId(10)}.${ext}`;
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).createSignedUploadUrl(`${base}${fichier}`);
  if (error || !data?.token) return { erreur: "Ça n’a pas marché. Réessaie.", statut: 502 };
  return { depot: { seau: SEAU_FIGURINES, chemin: data.path ?? `${base}${fichier}`, jeton: data.token, fichier } };
}
/** 📥 Ce qu'il envoie, vérifié et rangé. `mots` : ce qu'une réplique n'a pas le droit de dire (`""` : c'est bon). */
export async function recevoirPiece(supabase: Supabase, o: { base: string; piece: unknown; /** les siens : il joue avec un des siens (`null` : il n'a pas de Mini-moi) */ carnet: Carnet | null; fichiers: DroitFichiers; mots: (t: string) => string }): Promise<{ piece: Piece } | Refus> {
  const p = (o.piece && typeof o.piece === "object" ? o.piece : {}) as Record<string, unknown>;
  if (p.quoi === "joue") {
    if (!o.carnet) return { erreur: "Il te faut un Mini-moi pour jouer.", statut: 409 };
    const role = estRoleMini(p.role) ? p.role : o.carnet.role;
    if (!o.carnet.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
    const textes = (Array.isArray(p.textes) ? p.textes : []).slice(0, REPLIQUES).map((t) => court(t, REPLIQUE_MAX));
    if (textes.length !== REPLIQUES || !textes.some(Boolean)) return { erreur: "Écris ce qu’ils disent.", statut: 400 };
    const non = textes.map(o.mots).find(Boolean);
    if (non) return { erreur: non, statut: 400 };
    return { piece: { quoi: "joue", role, ciel: CIELS.find((x) => x === p.ciel) ?? "jour", textes } };
  }
  if (p.quoi === "moment") {
    if (!o.carnet) return { erreur: "Il te faut un Mini-moi pour la montrer.", statut: 409 };
    const mot = court(p.mot, MOT_MOMENT_MAX);
    const non = mot ? o.mots(mot) : "";
    if (non) return { erreur: non, statut: 400 };
    const r = await momentRecu(supabase, o.carnet, p);
    return "erreur" in r ? r : { piece: { quoi: "moment", ...r.moment, ...(mot ? { mot } : {}) } };
  }
  if (p.quoi === "matin") {
    const m = o.carnet && matinRecu(p, Object.keys(o.carnet.roles) as RoleMini[]);
    if (!m) return { erreur: "Cette surprise n’est plus là.", statut: 409 };
    const nomRefuse = m.pour && o.mots(m.pour);
    if (nomRefuse) return { erreur: nomRefuse, statut: 400 };
    // (🌅 § 31 : jamais sans un mot ; ou sa voix, avec les règles des vocaux, juste en dessous)
    if (p.donnees === undefined) {
      const mot = court(p.mot, MOT_MATIN_MAX);
      const non = mot ? o.mots(mot) : "Dis-lui un petit mot avec.";
      return non ? { erreur: non, statut: 400 } : { piece: { quoi: "matin", ...m, mot } };
    }
    const v = o.fichiers === "oui" ? await rangerVoix(supabase, o.base, p.donnees) : { erreur: "Ici, écris-lui un mot.", statut: 403 };
    return "erreur" in v ? v : { piece: { quoi: "matin", ...m, ...v } };
  }
  if (o.fichiers !== "oui") return { erreur: o.fichiers === "age" ? "Ta date de naissance d’abord." : "Ici, seulement des mots et des scènes.", statut: 403 };
  if (p.quoi === "photo") {
    const b = recu(p.donnees, "image/jpeg", 3_600_000);
    const octets = b && (await sharp(b, { limitInputPixels: 24_000_000 }).rotate().resize(PHOTO_COTE, PHOTO_COTE, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer().catch(() => null));
    if (!octets) return { erreur: "Cette photo n’est pas arrivée. Réessaie.", statut: 400 };
    const fichier = `${o.base}${nouvelId(10)}.jpg`;
    await ranger(supabase, fichier, octets, "image/jpeg");
    return { piece: { quoi: "photo", fichier } };
  }
  if (p.quoi === "vocal") {
    const v = await rangerVoix(supabase, o.base, p.donnees);
    return "erreur" in v ? v : { piece: { quoi: "vocal", ...v } };
  }
  if (p.quoi !== "video" || !/^[a-z0-9]{10}\.(mp4|mov|webm)$/.test(s(p.fichier))) return PAS_ARRIVEE;
  const fichier = `${o.base}${s(p.fichier)}`;
  if (await filmArrive(supabase, fichier)) return { piece: { quoi: "video", fichier } };
  await effacerFichier(supabase, fichier);
  return { erreur: "Cette vidéo ne peut pas partir. Essaie avec une autre.", statut: 400 };
}

export async function effacerFichier(supabase: Supabase, chemin: string): Promise<void> {
  const k = chemin.lastIndexOf("/");
  await depotDans(supabase, chemin.slice(0, k)).effacer(chemin.slice(k + 1));
}
/** 🗑️ Une pièce s'en va avec son message. */
export const effacerPiece = async (supabase: Supabase, p: Piece | undefined): Promise<void> => {
  if (p && "fichier" in p) await effacerFichier(supabase, p.fichier);
};

/**
 * 🛡️ (§ 6.2) Une photo, une vidéo, une voix : à partir de 15 ans, et jamais entre un adulte et un mineur. `age` : le sien manque ; celui de
 * l'autre manque : ça part, et l'autre ne la verra qu'après avoir dit le sien.
 */
export function droitFichiers(moi: number | null, lui: number | null): DroitFichiers {
  if (moi === null) return "age";
  if (moi < AGE_LETTRES || (lui !== null && lui < AGE_LETTRES)) return "non";
  return lui === null || moi >= 18 === lui >= 18 ? "oui" : "non";
}
const imageDe = (supabase: Supabase, id: string, role: RoleMini) => signer(supabase, `${dossier(id)}/roles/${role}/mini.webp`, 86_400).catch(() => "");
/** 👀 Une pièce, vue par l'un des deux. `auteur` : le petit ClikMe de qui l'envoie ; `face` : l'image de l'autre, s'il la prête. */
export async function piecePublique(supabase: Supabase, p: Piece, o: { mienne: boolean; fichiers: DroitFichiers; auteur: string; face: string }): Promise<PiecePublique> {
  if (p.quoi === "joue") return { quoi: "joue", role: p.role, ciel: p.ciel, textes: p.textes, images: [await imageDe(supabase, o.auteur, p.role), o.face] };
  if (p.quoi === "moment") return { ...p, ...(await momentPublic(supabase, o.auteur, p)), image: await imageDe(supabase, o.auteur, p.role) };
  if (p.quoi === "matin" && "mot" in p) return { quoi: "matin", mot: p.mot, ...(await matinPublic(supabase, o.auteur, p)) };
  if (!o.mienne && o.fichiers !== "oui") return { quoi: "cachee", de: p.quoi === "matin" ? "vocal" : p.quoi, pourquoi: o.fichiers };
  const adresse = await signer(supabase, p.fichier, 86_400).catch(() => "");
  if (p.quoi === "matin") return { quoi: "matin", voix: { adresse, duree: p.duree }, ...(await matinPublic(supabase, o.auteur, p)) };
  return p.quoi === "vocal" ? { quoi: "vocal", adresse, duree: p.duree } : { quoi: p.quoi, adresse };
}
