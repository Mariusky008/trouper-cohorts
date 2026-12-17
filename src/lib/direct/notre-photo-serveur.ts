/**
 * 💬 MESSAGES AU FORMAT PHOTO, CÔTÉ SERVEUR (lot PC10 ; `docs/univers/figurines-photo.md` § 11, écrans 14 et 15).
 *
 * Chaque conversation entre deux proches a SA photo : les deux figurines s'assoient sur son bord bas. Elle est rangée une
 * fois pour les deux (`duos-photo/<paire>.json` + `.jpg`) ; chacun peut la changer, l'autre voit « X a changé votre photo ».
 * On la choisit parmi les photos commentées de l'un ou de l'autre (onglet Figurines), ou on en prend une nouvelle.
 * Les messages, eux, restent ceux de la conversation (`/api/direct/proches`) : rien n'est déplacé.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { photoRecue } from "./ange-demon-photo-serveur";
import { deposer, ecrireJson, lireJson, signer, telecharger } from "./ma-figurine-serveur";
import { cacheQui, quiEst } from "./scene-du-jour-serveur";
import { RUSH_PROFIL, demanderLeProfil, rushVu } from "./rushes-serveur";
import { hDeCle, pairDe, seParlent } from "./talkie-serveur";
import { moiAssis } from "./photo-commentee-serveur";
import { RUSH_ASSIS, RUSH_DEBOUT, idPhotoValide, type Acteur, type NotreDuo } from "./photo-commentee";

type Supabase = ReturnType<typeof createAdminClient>;

const duoJson = (pair: string) => `duos-photo/${pair}.json`;
const duoImage = (pair: string, id: string) => `duos-photo/${pair}-${id}.jpg`;
const sesPhotos = (h: string) => `${h}/photo-commentee/photos.json`;
const fichePhoto = (id: string) => `photos-commentees/${id}.jpg`;
const ficheJson = (id: string) => `photos-commentees/${id}.json`;
type FicheDuo = { id: string; par: string; prenom: string; le: string };

const nouvelId = () => {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(10)].map((x) => a[x % a.length]).join("");
};

async function lesDeux(supabase: Supabase, moi: Habitant, cle: unknown): Promise<{ h: string; pair: string } | null> {
  const h = await hDeCle(supabase, cle);
  if (!h || h === moi.id || !(await seParlent(supabase, moi.id, h))) return null;
  return { h, pair: pairDe(moi.id, h) };
}

/** Sa figurine sur le bord : assise si son rush assis est tourné, sinon debout, sinon son image. */
async function acteurDe(supabase: Supabase, h: string): Promise<Acteur & { prenom: string }> {
  const [assis, debout, q] = await Promise.all([
    rushVu(supabase, h, RUSH_ASSIS).catch(() => null),
    rushVu(supabase, h, RUSH_DEBOUT).catch(() => null),
    quiEst(supabase, h, cacheQui()),
  ]);
  return { assis: assis ?? null, debout: assis ? null : (debout ?? null), figurine: q?.image ?? "", prenom: q?.prenom ?? "" };
}

/** Les photos commentées qu'on peut prendre pour la conversation : les six dernières de chacun. */
async function photosAuChoix(supabase: Supabase, a: string, b: string): Promise<{ id: string; url: string }[]> {
  const listes = await Promise.all([a, b].map((h) => lireJson<{ p?: { id: string; sans?: true }[] }>(supabase, sesPhotos(h))));
  // (une publication sans photo n'a pas d'image à prendre)
  const ids = listes.flatMap((l) => (Array.isArray(l.p) ? l.p.filter((x) => !x.sans).slice(0, 6).map((x) => x.id) : [])).filter((id) => idPhotoValide(id));
  return Promise.all(ids.map(async (id) => ({ id, url: await signer(supabase, fichePhoto(id)) }))).then((l) => l.filter((x) => x.url));
}

/** La conversation au format photo : notre photo, nos deux figurines, qui l'a changée, et les photos qu'on peut prendre. */
export async function notreDuo(supabase: Supabase, moi: Habitant, cle: unknown): Promise<NotreDuo | null> {
  const d = await lesDeux(supabase, moi, cle);
  if (!d) return null;
  const [f, lui, mienne, choix, profilLui, profilMoi] = await Promise.all([
    lireJson<Partial<FicheDuo>>(supabase, duoJson(d.pair)),
    acteurDe(supabase, d.h),
    moiAssis(supabase, moi),
    photosAuChoix(supabase, moi.id, d.h),
    rushVu(supabase, d.h, RUSH_PROFIL.cle).catch(() => null),
    rushVu(supabase, moi.id, RUSH_PROFIL.cle).catch(() => null),
  ]);
  const photo = f.id ? await signer(supabase, duoImage(d.pair, f.id)) : "";
  return {
    photo: photo || null,
    change: f.id && f.le ? { prenom: f.par === moi.id ? "" : s(f.prenom), moi: f.par === moi.id, le: f.le, recent: Date.now() - Date.parse(f.le) < 3 * 86_400_000 } : null,
    lui: { assis: lui.assis, debout: lui.debout, figurine: lui.figurine },
    prenom: lui.prenom,
    moi: { assis: mienne.assis, debout: mienne.debout, figurine: mienne.figurine },
    attitudes: mienne.attitudes,
    choix,
    profil: { lui: profilLui, moi: profilMoi },
  };
}

/**
 * 👥 (lot PC9) Le deuxième échange d'une conversation : le rush de profil de chacun des deux est demandé (une fois ; il
 * est tourné par la fabrique, ≈ 0,14 $ par personne, décidé le 17 décembre 2026). En attendant, on reste côte à côte.
 */
export async function demanderLeFaceAFace(supabase: Supabase, moi: Habitant, cle: unknown): Promise<{ ok: boolean; error?: string; statut?: number }> {
  const d = await lesDeux(supabase, moi, cle);
  if (!d) return { ok: false, error: "Cette conversation n’est pas la tienne.", statut: 403 };
  await Promise.all([demanderLeProfil(supabase, moi.id), demanderLeProfil(supabase, d.h)].map((x) => x.catch(() => false)));
  return { ok: true };
}

const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/** Changer notre photo : une de nos photos commentées (`id`), ou une nouvelle (`photo`, un JPEG réduit par le téléphone). */
export async function changerNotrePhoto(supabase: Supabase, moi: Habitant, cle: unknown, idBrut: unknown, photoBrute: unknown): Promise<{ ok?: true; error?: string; statut?: number }> {
  const d = await lesDeux(supabase, moi, cle);
  if (!d) return { error: "Vous pourrez choisir votre photo quand vous vous serez ajoutés tous les deux.", statut: 403 };
  let octets: Buffer | null = null;
  const id = idPhotoValide(idBrut);
  if (id) {
    const fiche = await lireJson<{ h?: string }>(supabase, ficheJson(id));
    if (fiche.h !== moi.id && fiche.h !== d.h) return { error: "Cette photo n'est plus là.", statut: 404 };
    octets = await telecharger(supabase, fichePhoto(id));
  } else {
    const p = photoRecue(photoBrute);
    if (p) octets = Buffer.from(p.data, "base64");
  }
  if (!octets) return { error: "Cette photo ne passe pas. Choisis-en une autre.", statut: 400 };
  const nouvel = nouvelId();
  if (!(await deposer(supabase, duoImage(d.pair, nouvel), octets, "image/jpeg"))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  const fiche: FicheDuo = { id: nouvel, par: moi.id, prenom: s(moi.prenom).slice(0, 40), le: new Date().toISOString() };
  if (!(await ecrireJson(supabase, duoJson(d.pair), fiche))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  return { ok: true };
}

/** (lot PC11, écran 16) Ma photo du moment : ma dernière photo commentée, avec ma phrase, et ma figurine sur son bord. */
export async function maPhotoDuMoment(supabase: Supabase, moi: Habitant): Promise<{ photo: string | null; texte: string; moi: Acteur }> {
  const [l, mienne] = await Promise.all([lireJson<{ p?: { id: string; sans?: true }[] }>(supabase, sesPhotos(moi.id)), moiAssis(supabase, moi)]);
  const id = Array.isArray(l.p) ? l.p.filter((x) => !x.sans).map((x) => x.id).find((x) => idPhotoValide(x)) : undefined;
  const acteur = { assis: mienne.assis, debout: mienne.debout, figurine: mienne.figurine };
  if (!id) return { photo: null, texte: "", moi: acteur };
  const [f, photo] = await Promise.all([lireJson<{ texte?: string }>(supabase, ficheJson(id)), signer(supabase, fichePhoto(id))]);
  return { photo: photo || null, texte: s(f.texte), moi: acteur };
}

/** (lot PC10b, écran 13) Pour la liste des conversations : la photo de chaque duo (s'il en a une), et l'image de ma figurine. */
export async function photosDesDuos(supabase: Supabase, moi: Habitant, clesBrutes: unknown): Promise<{ moi: string; photos: Record<string, string> }> {
  const cles = (typeof clesBrutes === "string" ? clesBrutes.split(",") : []).map(s).filter(Boolean).slice(0, 30);
  const [q, paires] = await Promise.all([
    quiEst(supabase, moi.id, cacheQui()),
    Promise.all(
      cles.map(async (cle) => {
        const d = await lesDeux(supabase, moi, cle).catch(() => null);
        if (!d) return null;
        const f = await lireJson<Partial<FicheDuo>>(supabase, duoJson(d.pair));
        const url = f.id ? await signer(supabase, duoImage(d.pair, f.id)) : "";
        return url ? ([cle, url] as const) : null;
      }),
    ),
  ]);
  return { moi: q?.image ?? "", photos: Object.fromEntries(paires.filter((x): x is readonly [string, string] => Boolean(x))) };
}
