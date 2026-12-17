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
import { dossierMessages, hDeCle, nomsDuFil, nomsRecents, pairDe, qui8, seParlent, type FicheMessage } from "./talkie-serveur";
import { texteLuDuMessage } from "./talkie";
import { moiAssis } from "./photo-commentee-serveur";
import { BONUS_JOURS, FOND_BONUS, PHOTOS_D_AVANT_MAX, RUSH_ASSIS, RUSH_DEBOUT, SOUVENIRS_MAX, fondDuoValide, idPhotoValide, joursSurSept, type Acteur, type FondDuoChoisi, type NotreDuo, type Souvenirs } from "./photo-commentee";

type Supabase = ReturnType<typeof createAdminClient>;

const duoJson = (pair: string) => `duos-photo/${pair}.json`;
const duoImage = (pair: string, id: string) => `duos-photo/${pair}-${id}.jpg`;
const sesPhotos = (h: string) => `${h}/photo-commentee/photos.json`;
const fichePhoto = (id: string) => `photos-commentees/${id}.jpg`;
const ficheJson = (id: string) => `photos-commentees/${id}.json`;
/** (lot PC10c : `fond` à la place d'une photo, `ici` pour « Là où je suis ») */
type FicheDuo = { id?: string; fond?: FondDuoChoisi; ici?: true; par: string; prenom: string; le: string };
/** 📌 (lot PC10c) nos souvenirs : les messages épinglés et nos photos d'avant (leurs images restent rangées) */
const duoSouvenirs = (pair: string) => `duos-photo/${pair}-souvenirs.json`;
type FicheSouvenirs = {
  epingles?: { id: string; texte: string; de: string; prenom: string; le: string }[];
  photos?: { id: string; par: string; prenom: string; le: string }[];
};
const ID_IMAGE_DUO = /^[a-z0-9]{10}$/;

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
  const [f, lui, mienne, choix, profilLui, profilMoi, bonus, souv] = await Promise.all([
    lireJson<Partial<FicheDuo>>(supabase, duoJson(d.pair)),
    acteurDe(supabase, d.h),
    moiAssis(supabase, moi),
    photosAuChoix(supabase, moi.id, d.h),
    rushVu(supabase, d.h, RUSH_PROFIL.cle).catch(() => null),
    rushVu(supabase, moi.id, RUSH_PROFIL.cle).catch(() => null),
    aLeBonus(supabase, moi, d.pair),
    lireJson<FicheSouvenirs>(supabase, duoSouvenirs(d.pair)),
  ]);
  const photo = f.id ? await signer(supabase, duoImage(d.pair, f.id)) : "";
  const fond = !photo && f.fond ? fondDuoValide(f.fond.fond, f.fond.variante) : null;
  return {
    photo: photo || null,
    change: f.id && f.le ? { prenom: f.par === moi.id ? "" : s(f.prenom), moi: f.par === moi.id, le: f.le, recent: Date.now() - Date.parse(f.le) < 3 * 86_400_000 } : null,
    lui: { assis: lui.assis, debout: lui.debout, figurine: lui.figurine },
    prenom: lui.prenom,
    moi: { assis: mienne.assis, debout: mienne.debout, figurine: mienne.figurine },
    attitudes: mienne.attitudes,
    choix,
    profil: { lui: profilLui, moi: profilMoi },
    // (le fond animé se garde tant que le bonus dure ; sinon il redevient un dégradé)
    fond: fond && fond.fond === FOND_BONUS && !bonus ? { fond: "degrade", variante: fond.variante } : fond,
    ici: photo && f.ici && f.le && Date.now() - Date.parse(f.le) < 86_400_000 ? { prenom: f.par === moi.id ? "" : s(f.prenom), moi: f.par === moi.id } : null,
    bonus,
    souvenirs: await nosSouvenirs(supabase, moi, d.pair, souv),
  };
}

/** 🔓 (lot PC10c) 7 jours sur 7 : on s'est écrit tous les deux chacun des sept derniers jours (les cent derniers messages). */
async function aLeBonus(supabase: Supabase, moi: Habitant, pair: string): Promise<boolean> {
  const moi8 = qui8(moi.id);
  const noms = await nomsRecents(supabase, pair).catch(() => []);
  return joursSurSept(noms.map((n) => ({ moi: n.de8 === moi8, le: new Date(n.ts).toISOString() }))) >= BONUS_JOURS;
}

/** 📌 Nos souvenirs, vus par moi (les photos d'avant signées une heure). */
async function nosSouvenirs(supabase: Supabase, moi: Habitant, pair: string, f: FicheSouvenirs): Promise<Souvenirs> {
  const epingles = (Array.isArray(f.epingles) ? f.epingles : []).map((e) => ({ id: s(e.id), texte: s(e.texte), prenom: e.de === moi.id ? "" : s(e.prenom), moi: e.de === moi.id, le: s(e.le) }));
  const photos = await Promise.all(
    (Array.isArray(f.photos) ? f.photos : [])
      .filter((x) => ID_IMAGE_DUO.test(s(x.id)))
      .map(async (x) => ({ id: x.id, url: await signer(supabase, duoImage(pair, x.id)), prenom: x.par === moi.id ? "" : s(x.prenom), moi: x.par === moi.id, le: s(x.le) })),
  );
  return { epingles, photos: photos.filter((x) => x.url) };
}

/** 📌 (lot PC10c) Épingler un message de la conversation dans nos souvenirs, ou l'en retirer. */
export async function epinglerUnMessage(supabase: Supabase, moi: Habitant, cle: unknown, idBrut: unknown, oui: unknown): Promise<{ ok?: true; error?: string; statut?: number }> {
  const d = await lesDeux(supabase, moi, cle);
  if (!d) return { error: "Cette conversation n'est pas la tienne.", statut: 403 };
  const id = s(idBrut);
  if (!/^[a-z0-9]{1,40}$/.test(id)) return { error: "Quel message ?", statut: 400 };
  const f = await lireJson<FicheSouvenirs>(supabase, duoSouvenirs(d.pair));
  const epingles = (Array.isArray(f.epingles) ? f.epingles : []).filter((e) => e.id !== id);
  if (oui !== false) {
    const n = (await nomsDuFil(supabase, d.pair)).find((x) => x.id === id);
    if (!n) return { error: "Ce message n'est plus là.", statut: 404 };
    const m = await lireJson<FicheMessage>(supabase, `${dossierMessages(d.pair)}/${n.nom}`);
    const texte = texteLuDuMessage(m).slice(0, 300);
    if (!texte) return { error: "Ce message ne s'épingle pas.", statut: 400 };
    const de = s(m.de) === d.h ? d.h : moi.id;
    const prenom = de === moi.id ? s(moi.prenom) : (await quiEst(supabase, d.h, cacheQui()))?.prenom ?? "";
    epingles.unshift({ id, texte, de, prenom: prenom.slice(0, 40), le: new Date(n.ts).toISOString() });
  }
  if (!(await ecrireJson(supabase, duoSouvenirs(d.pair), { ...f, epingles: epingles.slice(0, SOUVENIRS_MAX) }))) return { error: "Ça n'a pas marché : réessaie.", statut: 502 };
  return { ok: true };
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
export async function changerNotrePhoto(
  supabase: Supabase,
  moi: Habitant,
  cle: unknown,
  idBrut: unknown,
  photoBrute: unknown,
  // (lot PC10c) un fond, « Là où je suis », ou une de nos photos d'avant
  autre: { fond?: unknown; variante?: unknown; ici?: unknown; avant?: unknown } = {},
): Promise<{ ok?: true; error?: string; statut?: number }> {
  const d = await lesDeux(supabase, moi, cle);
  if (!d) return { error: "Vous pourrez choisir votre photo quand vous vous serez ajoutés tous les deux.", statut: 403 };
  const avant = await lireJson<Partial<FicheDuo>>(supabase, duoJson(d.pair));
  const qui = { par: moi.id, prenom: s(moi.prenom).slice(0, 40), le: new Date().toISOString() };
  // 🎨 un fond (l'animé seulement au bonus de 7 jours sur 7)
  if (autre.fond !== undefined) {
    const fond = fondDuoValide(autre.fond, autre.variante);
    if (!fond) return { error: "Quel fond ?", statut: 400 };
    if (fond.fond === FOND_BONUS && !(await aLeBonus(supabase, moi, d.pair))) return { error: "Les fonds animés s'ouvrent à 7 jours sur 7.", statut: 403 };
    if (!(await ecrireJson(supabase, duoJson(d.pair), { fond, ...qui } satisfies FicheDuo))) return { error: "Le fond n'est pas parti. Réessaie.", statut: 502 };
    await garderLaPhotoDAvant(supabase, d.pair, avant);
    return { ok: true };
  }
  // 🖼️ une de nos photos d'avant
  const ancienne = s(autre.avant);
  if (ancienne) {
    const souv = await lireJson<FicheSouvenirs>(supabase, duoSouvenirs(d.pair));
    if (!ID_IMAGE_DUO.test(ancienne) || !(souv.photos ?? []).some((x) => x.id === ancienne)) return { error: "Cette photo n'est plus là.", statut: 404 };
    if (!(await ecrireJson(supabase, duoJson(d.pair), { id: ancienne, ...qui } satisfies FicheDuo))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
    await garderLaPhotoDAvant(supabase, d.pair, avant, ancienne);
    return { ok: true };
  }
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
  const fiche: FicheDuo = { id: nouvel, ...(autre.ici === true && !id ? { ici: true as const } : {}), ...qui };
  if (!(await ecrireJson(supabase, duoJson(d.pair), fiche))) return { error: "La photo n'est pas partie. Réessaie.", statut: 502 };
  await garderLaPhotoDAvant(supabase, d.pair, avant);
  return { ok: true };
}

/** 🖼️ La photo qu'on quitte rejoint nos souvenirs (la plus récente d'abord ; celle qu'on reprend en sort). */
async function garderLaPhotoDAvant(supabase: Supabase, pair: string, avant: Partial<FicheDuo>, reprise = ""): Promise<void> {
  const souv = await lireJson<FicheSouvenirs>(supabase, duoSouvenirs(pair));
  let photos = (Array.isArray(souv.photos) ? souv.photos : []).filter((x) => x.id !== reprise);
  if (avant.id && ID_IMAGE_DUO.test(avant.id) && avant.id !== reprise)
    photos = [{ id: avant.id, par: s(avant.par), prenom: s(avant.prenom), le: s(avant.le) }, ...photos.filter((x) => x.id !== avant.id)];
  await ecrireJson(supabase, duoSouvenirs(pair), { ...souv, photos: photos.slice(0, PHOTOS_D_AVANT_MAX) }).catch(() => false);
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
