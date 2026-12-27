/**
 * ⭐ CLIKME PRO — LE SERVEUR DE L'OPTION AVIS. La forme, les réglages et les consignes : `serie-pro-avis.ts`.
 *
 * Rangé sous `serie-pro/<id du commerce>/avis/` :
 *   · `invitation.json`, `photo.jpg`, `voix/*.wav|webm`, `invitation-<t>.mp4|webm` : la vidéo d'invitation (une à la fois) ;
 *   · `c/<id>.json` : l'avis d'un client (un fichier par avis : deux clients en même temps ne s'écrasent pas) ;
 *     `c/<id>/` : son Mini-moi (`base.png`, `assis.webp`), son rush (`clin/video.mp4`), les voix des compliments, sa vidéo ;
 *   · `m/<id>.json`, `m/<id>/` : une vidéo-message (sa voix, sa vidéo) ;
 *   · `ip/<jour>-<empreinte>.json` : les selfies d'un même téléphone ce jour-là.
 * Les liens publics : `serie-pro/_avis/<jeton>.json` (→ le commerce) ; `serie-pro/_messages/<jeton>.json` (→ le commerce,
 * le message, le client).
 */
import { miniMoiDepuisSelfie, tenueClient } from "./serie-pro-mini-moi-serveur";
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { STYLE_VERT } from "./rushes-serveur";
import {
  baseGoogle,
  cleGoogle,
  commanderUneVideoGoogle,
  suivreChezGoogle,
} from "./pieces-vivantes-serveur";
import { baseAvecMarge } from "./ange-demon-fabrique-serveur";
import { MARGE_AILES, margeValide } from "./photo-commentee";
import {
  compter,
  ecrireSerie,
  lireSerie,
  personnagePublic,
  rangerImage,
  type PersonnagePublic,
} from "./serie-pro-serveur";
import {
  consigneDepuisSelfie,
  peutJouer,
  presents,
  type Serie,
  enPause,
} from "./serie-pro";
import {
  jsonSouple,
  lundiDe,
  texteDit,
  type Replique,
} from "./serie-pro-semaine";
import { direUneReplique } from "./serie-pro-semaine-serveur";
import { lirePropositions } from "./serie-pro-annonce";
import {
  CADEAUX_MESSAGE,
  CONSIGNE_RUSH_CLIENT,
  COUT_AVIS,
  ID_AVIS,
  JETON_AVIS,
  MINI_MOI_PAR_PACK,
  MINI_MOI_PAR_INVITATION,
  PROMO_MAX,
  SCENARIOS_AVIS,
  SELFIES_AVIS_PAR_JOUR,
  consigneComplimentsAvis,
  consigneInvitationAvis,
  emailValide,
  lireRepliquesAvis,
  noteValide,
  prenomAvis,
  telValide,
  texteAvis,
  texteMessage,
  type AvisClient,
  type CadeauMessage,
  type InvitationAvis,
  type MessageAvis,
  type ScenarioAvis,
} from "./serie-pro-avis";
import { court } from "./serie-pro-semaine";
import { consigneSelfieRole, estRoleMini, estRoleRire, miniAllumee, tenueDuRole } from "./mini-clikme";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const racine = (siteId: string) => `serie-pro/${siteId}/avis`;
const dossierClient = (siteId: string, id: string) =>
  `${racine(siteId)}/c/${id}`;
const dossierMessage = (siteId: string, id: string) =>
  `${racine(siteId)}/m/${id}`;
const LIENS_AVIS = "serie-pro/_avis";
const LIENS_MESSAGES = "serie-pro/_messages";
const modeleTexte = () =>
  s(process.env.CLIKME_PRO_TEXTE_MODEL) || "gemini-3.8-flash";
const jourDeParis = (d = new Date()) =>
  new Intl.DateTimeFormat("fr-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
const empreinte = (v: string) =>
  createHash("sha256").update(`clikme-avis:${v}`).digest("hex").slice(0, 32);
const nouvelIdAvis = () => randomBytes(8).toString("hex").slice(0, 10);
const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));

// ─── l'option : des packs de 30 clients (9,90 €) ──────────────────────────────────────────────────────────────────────────

/** Un pack acheté au moins une fois : l'invitation et les vidéos-messages restent ouvertes. */
export const optionActive = (serie: Serie) => (serie.avis?.commandes ?? []).length > 0;
/** Les Mini-moi de clients qui restent dans ses packs. */
export const miniMoiRestants = (serie: Serie) => Math.max(0, serie.avis?.restants ?? 0);
/** ✓ Payé (ou offert par le propriétaire, dans l'admin) : des Mini-moi de plus dans ses packs. Une commande ne compte qu'une fois. */
export function ajouterPack(serie: Serie, commande: string, combien: number = MINI_MOI_PAR_PACK): Serie {
  if ((serie.avis?.commandes ?? []).includes(commande)) return serie;
  return {
    ...serie,
    avis: { ...serie.avis, restants: miniMoiRestants(serie) + combien, commandes: [...(serie.avis?.commandes ?? []), commande].slice(-50) },
  };
}

// ─── 1. l'invitation ─────────────────────────────────────────────────────────────────────────────────────────────────────

export async function lireInvitationAvis(
  supabase: Supabase,
  siteId: string,
): Promise<InvitationAvis | null> {
  const o = json(
    await depotDans(supabase, racine(siteId))
      .lire("invitation.json")
      .catch(() => null),
  );
  return ID_AVIS.test(s(o.id)) ? (o as unknown as InvitationAvis) : null;
}
async function ecrireInvitation(
  supabase: Supabase,
  siteId: string,
  i: InvitationAvis,
) {
  await depotDans(supabase, racine(siteId)).ecrire(
    "invitation.json",
    enJson(i),
    "application/json",
  );
}

export type InvitationPublique = Omit<InvitationAvis, "repliques" | "video"> & {
  repliques: (Replique & { son?: string })[];
  photoUrl?: string;
  video?: string;
  scenarioNom: string;
};
export async function invitationPublique(
  supabase: Supabase,
  siteId: string,
  i: InvitationAvis,
): Promise<InvitationPublique> {
  const d = racine(siteId);
  const [photoUrl, video, sons] = await Promise.all([
    signer(supabase, `${d}/photo.jpg`, 86_400).catch(() => ""),
    i.video
      ? signer(supabase, `${d}/${i.video}`, 86_400).catch(() => "")
      : Promise.resolve(""),
    Promise.all(
      i.repliques.map((r) =>
        r.voix
          ? signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "")
          : Promise.resolve(""),
      ),
    ),
  ]);
  const { video: _v, repliques, ...reste } = i;
  void _v;
  return {
    ...reste,
    scenarioNom: SCENARIOS_AVIS.find((x) => x.cle === i.scenario)?.nom ?? "",
    repliques: repliques.map((r, k) => ({
      ...r,
      ...(sons[k] ? { son: sons[k] } : {}),
    })),
    ...(photoUrl ? { photoUrl } : {}),
    ...(video ? { video } : {}),
  };
}

/** Une nouvelle invitation : sa photo (ou celle de la semaine), un ou deux Mini-moi prêts, un scénario. Le lien reste le même. */
export async function nouvelleInvitation(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  o: { qui: unknown; scenario: unknown; photo: Buffer | null },
): Promise<Resultat<{ invitation: InvitationAvis }>> {
  if (!optionActive(serie))
    return { erreur: "L’option avis n’est pas active.", statut: 402 };
  const jouent = presents(serie).filter(peutJouer);
  const qui = Array.from(
    new Set((Array.isArray(o.qui) ? o.qui : []).map(s)),
  ).filter((id) => jouent.some((p) => p.id === id));
  if (qui.length < 1 || qui.length > MINI_MOI_PAR_INVITATION)
    return {
      erreur: `Choisis un ou ${MINI_MOI_PAR_INVITATION} Mini-moi prêts.`,
      statut: 400,
    };
  const scenario = (
    SCENARIOS_AVIS.some((x) => x.cle === o.scenario) ? o.scenario : "verdict"
  ) as ScenarioAvis;
  const photo =
    o.photo ??
    (await depotDans(supabase, `serie-pro/${siteId}/semaines/${lundiDe()}`)
      .lire("photo.jpg")
      .catch(() => null));
  if (!photo)
    return { erreur: "Il faut une photo : prends-en une.", statut: 400 };
  const d = depotDans(supabase, racine(siteId));
  const avant = await lireInvitationAvis(supabase, siteId);
  if (avant)
    await Promise.all([
      ...avant.repliques
        .filter((r) => r.voix)
        .map((r) => d.effacer(`voix/${r.voix}`).catch(() => undefined)),
      avant.video
        ? d.effacer(avant.video).catch(() => undefined)
        : Promise.resolve(),
    ]);
  const jpeg = await sharp(photo)
    .rotate()
    .resize(1080, 1440, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 86 })
    .toBuffer();
  await d.ecrire("photo.jpg", jpeg, "image/jpeg");
  const invitation: InvitationAvis = {
    id: nouvelIdAvis(),
    creee: new Date().toISOString(),
    scenario,
    qui,
    repliques: [],
    lien: avant?.lien ?? null,
  };
  await ecrireInvitation(supabase, siteId, invitation);
  return { invitation };
}

async function texteIA(consigne: string): Promise<unknown> {
  const r = await fetch(
    `${baseGoogle()}/v1beta/models/${modeleTexte()}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": cleGoogle(),
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: consigne }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 1,
        },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  ).catch(() => null);
  if (!r?.ok) return null;
  const j = (await r.json().catch(() => ({}))) as {
    candidates?: {
      content?: { parts?: { text?: string; thought?: boolean }[] };
    }[];
  };
  return jsonSouple(
    (j.candidates?.[0]?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join(""),
  );
}

/** ✨ L'IA écrit : trois façons de l'inviter (≈ 0,004 $). */
export async function proposerInvitation(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  i: InvitationAvis,
): Promise<Resultat<{ invitation: InvitationAvis; serie: Serie }>> {
  if (!cleGoogle())
    return { erreur: "Le moteur de texte n’est pas branché ici.", statut: 503 };
  const qui = i.qui
    .map((id) => serie.personnages.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const suite = compter(serie, COUT_AVIS.texte, new Date(), "fabrique");
  await ecrireSerie(supabase, siteId, suite);
  const v = await texteIA(
    consigneInvitationAvis({
      commerce: serie.commerce,
      ton: serie.ton,
      qui,
      scenario: i.scenario,
    }),
  );
  const propositions = v ? lirePropositions(v, i.qui) : [];
  if (!propositions.length)
    return {
      erreur: "Les propositions ne sont pas sorties comme il faut. Réessaie.",
      statut: 502,
    };
  const invitation: InvitationAvis = { ...i, propositions };
  await ecrireInvitation(supabase, siteId, invitation);
  return { invitation, serie: suite };
}

/** Le texte retenu : une proposition (`k`) ou ses lignes à lui (« ✎ J'écris moi-même »). Les anciennes voix s'en vont. */
export async function choisirTexteInvitation(
  supabase: Supabase,
  siteId: string,
  i: InvitationAvis,
  o: { k?: unknown; lignes?: unknown },
): Promise<Resultat<{ invitation: InvitationAvis }>> {
  let repliques: Replique[] = [];
  const k = Number(o.k);
  if (Number.isInteger(k) && i.propositions?.[k]) repliques = i.propositions[k];
  else if (Array.isArray(o.lignes))
    repliques = lireRepliquesAvis({ repliques: o.lignes }, i.qui, 4);
  if (!repliques.length) return { erreur: "Quel texte ?", statut: 400 };
  const d = depotDans(supabase, racine(siteId));
  await Promise.all(
    i.repliques
      .filter((r) => r.voix)
      .map((r) => d.effacer(`voix/${r.voix}`).catch(() => undefined)),
  );
  const invitation: InvitationAvis = {
    ...i,
    repliques: repliques.map((r) => ({ qui: r.qui, texte: r.texte })),
    video: null,
  };
  await ecrireInvitation(supabase, siteId, invitation);
  return { invitation };
}

/** 🔊 Les voix des répliques (la voix fixe de chaque Mini-moi), dans `dossier/voix/`. */
async function direLesRepliques(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  dossier: string,
  repliques: Replique[],
): Promise<Resultat<{ repliques: Replique[]; serie: Serie }>> {
  const d = depotDans(supabase, dossier);
  let suite = serie;
  const out = [...repliques];
  for (let k = 0; k < out.length; k++) {
    const r = out[k];
    if (r.voix) continue;
    const p = serie.personnages.find((x) => x.id === r.qui);
    suite = compter(suite, COUT_AVIS.voix, new Date(), "fabrique");
    const wav = await direUneReplique(
      texteDit(r.texte, "familial"),
      p?.voix || "Puck",
    );
    if (!wav) {
      await ecrireSerie(supabase, siteId, suite);
      return { erreur: "Une voix n’est pas sortie. Réessaie.", statut: 502 };
    }
    const nom = `ia-${k}-${Date.now().toString(36)}.wav`;
    await d.ecrire(`voix/${nom}`, wav, "audio/wav");
    out[k] = { ...r, voix: nom };
  }
  await ecrireSerie(supabase, siteId, suite);
  return { repliques: out, serie: suite };
}

export async function direInvitation(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  i: InvitationAvis,
): Promise<Resultat<{ invitation: InvitationAvis; serie: Serie }>> {
  if (!cleGoogle())
    return { erreur: "Le moteur de voix n’est pas branché ici.", statut: 503 };
  if (!i.repliques.length)
    return { erreur: "Choisis d’abord le texte.", statut: 400 };
  const r = await direLesRepliques(
    supabase,
    siteId,
    serie,
    racine(siteId),
    i.repliques,
  );
  if ("erreur" in r) return r;
  const invitation: InvitationAvis = { ...i, repliques: r.repliques };
  await ecrireInvitation(supabase, siteId, invitation);
  return { invitation, serie: r.serie };
}

/** Où le téléphone dépose une vidéo montée (une adresse signée, pour lui seul). */
async function depot(
  supabase: Supabase,
  dossier: string,
  nom: string,
  type: string,
): Promise<
  Resultat<{ seau: string; chemin: string; jeton: string; fichier: string }>
> {
  const fichier = `${nom}-${Date.now().toString(36)}.${type.includes("mp4") ? "mp4" : "webm"}`;
  const chemin = `${dossier}/${fichier}`;
  const { data, error } = await supabase.storage
    .from(SEAU_FIGURINES)
    .createSignedUploadUrl(chemin, { upsert: true });
  if (error || !data?.token)
    return { erreur: "Le dépôt n’a pas pu s’ouvrir. Réessaie.", statut: 502 };
  return {
    seau: SEAU_FIGURINES,
    chemin: data.path ?? chemin,
    jeton: data.token,
    fichier,
  };
}
async function arrivee(
  supabase: Supabase,
  dossier: string,
  nom: string,
  fichier: string,
) {
  return (
    new RegExp(`^${nom}-[a-z0-9]+\\.(mp4|webm)$`).test(fichier) &&
    (
      await depotDans(supabase, dossier)
        .lister()
        .catch(() => [] as string[])
    ).includes(fichier)
  );
}

export const depotInvitation = (
  supabase: Supabase,
  siteId: string,
  type: string,
) => depot(supabase, racine(siteId), "invitation", type);

/** ✓ L'invitation montée est arrivée : gardée, et son lien public (le même d'une invitation à l'autre). */
export async function garderInvitation(
  supabase: Supabase,
  siteId: string,
  i: InvitationAvis,
  fichier: string,
): Promise<Resultat<{ invitation: InvitationAvis }>> {
  if (!(await arrivee(supabase, racine(siteId), "invitation", fichier)))
    return { erreur: "La vidéo n’est pas arrivée. Réessaie.", statut: 400 };
  const d = depotDans(supabase, racine(siteId));
  if (i.video && i.video !== fichier)
    await d.effacer(i.video).catch(() => undefined);
  let lien = i.lien;
  if (!lien) {
    lien = randomBytes(18).toString("base64url");
    await depotDans(supabase, LIENS_AVIS).ecrire(
      `${lien}.json`,
      enJson({ site: siteId, le: new Date().toISOString() }),
      "application/json",
    );
  }
  const invitation: InvitationAvis = { ...i, video: fichier, lien };
  await ecrireInvitation(supabase, siteId, invitation);
  return { invitation };
}

// ─── 2. 3. le client ─────────────────────────────────────────────────────────────────────────────────────────────────────

export async function siteDuLienAvis(
  supabase: Supabase,
  jeton: string,
): Promise<{
  siteId: string;
  serie: Serie;
  invitation: InvitationAvis;
} | null> {
  if (!JETON_AVIS.test(jeton)) return null;
  const siteId = s(
    json(
      await depotDans(supabase, LIENS_AVIS)
        .lire(`${jeton}.json`)
        .catch(() => null),
    ).site,
  );
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return null;
  const [serie, invitation] = await Promise.all([
    lireSerie(supabase, siteId),
    lireInvitationAvis(supabase, siteId),
  ]);
  if (!serie || !invitation?.video || invitation.lien !== jeton) return null;
  return { siteId, serie, invitation };
}

export async function lireAvis(
  supabase: Supabase,
  siteId: string,
  id: string,
): Promise<AvisClient | null> {
  if (!ID_AVIS.test(id)) return null;
  const o = json(
    await depotDans(supabase, `${racine(siteId)}/c`)
      .lire(`${id}.json`)
      .catch(() => null),
  );
  return o.id === id ? (o as unknown as AvisClient) : null;
}
async function ecrireAvis(supabase: Supabase, siteId: string, a: AvisClient) {
  await depotDans(supabase, `${racine(siteId)}/c`).ecrire(
    `${a.id}.json`,
    enJson(a),
    "application/json",
  );
}
/** Son avis, s'il a la bonne clé (gardée par son téléphone). */
export async function avisDuClient(
  supabase: Supabase,
  siteId: string,
  id: unknown,
  cle: unknown,
): Promise<AvisClient | null> {
  const a = await lireAvis(supabase, siteId, s(id));
  return a && s(cle) && a.cle === empreinte(s(cle)) ? a : null;
}

// 🎭 (le petit ClikMe, `mini-clikme-serveur.ts`) où est rangé son avis ; le noter quand il garde son Mini-moi
export const dossierAvis = racine;
export const dossierAvisClient = dossierClient;
export const avisDuClientParId = lireAvis;
export async function marquerCarnet(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
  carnet: string,
): Promise<AvisClient> {
  const suivant: AvisClient = { ...a, carnet };
  await ecrireAvis(supabase, siteId, suivant);
  return suivant;
}

export type AvisPublic = Omit<
  AvisClient,
  "cle" | "compliments" | "video" | "contact" | "carnet"
> & {
  /** 🎭 il a gardé son Mini-moi (son petit ClikMe existe) */
  garde: boolean;
  image?: string;
  clin?: { video: string; vert: true; marge?: number };
  compliments: (Replique & { son?: string })[];
  video?: string;
  contact?: { email: string; tel: string; cadeaux: boolean } | null;
};
export async function avisPublic(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
  o: { contact: boolean },
): Promise<AvisPublic> {
  const d = dossierClient(siteId, a.id);
  const noms = await depotDans(supabase, d)
    .lister()
    .catch(() => [] as string[]);
  const clinNoms =
    a.mini === "pret"
      ? await depotDans(supabase, `${d}/clin`)
          .lister()
          .catch(() => [] as string[])
      : [];
  const [image, clin, fond, video, sons] = await Promise.all([
    noms.includes("assis.webp")
      ? signer(supabase, `${d}/assis.webp`, 86_400).catch(() => "")
      : Promise.resolve(""),
    clinNoms.includes("video.mp4")
      ? signer(supabase, `${d}/clin/video.mp4`, 86_400).catch(() => "")
      : Promise.resolve(""),
    clinNoms.includes("fond.json")
      ? depotDans(supabase, `${d}/clin`)
          .lire("fond.json")
          .then(json)
          .catch(() => ({}) as Record<string, unknown>)
      : Promise.resolve({} as Record<string, unknown>),
    a.video
      ? signer(supabase, `${d}/${a.video}`, 86_400).catch(() => "")
      : Promise.resolve(""),
    Promise.all(
      a.compliments.map((r) =>
        r.voix
          ? signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "")
          : Promise.resolve(""),
      ),
    ),
  ]);
  const { cle: _c, compliments, video: _v, contact, carnet, ...reste } = a;
  void _c;
  void _v;
  const marge = margeValide(fond.marge);
  return {
    ...reste,
    garde: Boolean(carnet),
    ...(image ? { image } : {}),
    ...(clin
      ? {
          clin: {
            video: clin,
            vert: true as const,
            ...(marge ? { marge } : {}),
          },
        }
      : {}),
    compliments: compliments.map((r, k) => ({
      ...r,
      ...(sons[k] ? { son: sons[k] } : {}),
    })),
    ...(video ? { video } : {}),
    contact:
      o.contact && contact
        ? { email: contact.email, tel: contact.tel, cadeaux: contact.cadeaux }
        : null,
  };
}

/** Ce que voit le client : le commerce, la scène (sa photo, les Mini-moi du pro), et s'il aura son Mini-moi. */
export type ScenePublique = {
  commerce: string;
  metier: string;
  invitation: InvitationPublique;
  persos: PersonnagePublic[];
  miniMoi: boolean;
  /** 🎭 le petit ClikMe est ouvert : il choisit son rôle, et il pourra garder son Mini-moi */
  petitClikme: boolean;
};
export async function scenePublique(
  supabase: Supabase,
  g: { siteId: string; serie: Serie; invitation: InvitationAvis },
): Promise<ScenePublique> {
  const persos = await Promise.all(
    g.invitation.qui
      .map((id) => g.serie.personnages.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => personnagePublic(supabase, g.siteId, p)),
  );
  return {
    commerce: g.serie.commerce.nom,
    metier: g.serie.commerce.metier,
    invitation: await invitationPublique(supabase, g.siteId, g.invitation),
    persos: persos.map((p) => ({
      ...p,
      invitation: undefined,
      lien: undefined,
    })),
    miniMoi: miniMoiRestants(g.serie) > 0,
    petitClikme: miniAllumee(),
  };
}

/** Selfies du même téléphone (son adresse IP), par commerce et par jour. */
async function selfiesDuJour(
  supabase: Supabase,
  siteId: string,
  ip: string,
  ajouter: boolean,
): Promise<number> {
  const d = depotDans(supabase, `${racine(siteId)}/ip`);
  const nom = `${jourDeParis()}-${empreinte(ip)}.json`;
  const n = Number(json(await d.lire(nom).catch(() => null)).n) || 0;
  if (ajouter) await d.ecrire(nom, enJson({ n: n + 1 }), "application/json");
  return n;
}

/** Un Mini-moi peut-il encore se faire chez ce pro ? (Il en reste dans ses packs, et sa série n'est pas en pause.) */
export const peutOffrir = (serie: Serie) =>
  miniMoiRestants(serie) > 0 && Boolean(cleGoogle()) && !enPause(serie);
/**
 * Un Mini-moi du pack est pris, et l'image comptée dès qu'elle part (dans la fabrication, hors du crédit d'IA du mois) ; trois
 * selfies par téléphone et par jour.
 */
export async function prendreUnMiniMoi(
  supabase: Supabase,
  g: { siteId: string; serie: Serie },
  ip: string,
): Promise<Resultat<{ serie: Serie }>> {
  if (
    (await selfiesDuJour(supabase, g.siteId, ip, false)) >=
    SELFIES_AVIS_PAR_JOUR
  )
    return {
      erreur:
        "Trois selfies aujourd’hui, c’est le maximum. Continue en silhouette, ou reviens demain.",
      statut: 429,
    };
  await selfiesDuJour(supabase, g.siteId, ip, true);
  const fraiche = (await lireSerie(supabase, g.siteId)) ?? g.serie;
  let serie = compter(fraiche, COUT_AVIS.image, new Date(), "fabrique");
  serie = {
    ...serie,
    avis: { ...serie.avis, restants: Math.max(0, miniMoiRestants(serie) - 1) },
  };
  await ecrireSerie(supabase, g.siteId, serie);
  return { serie };
}

/**
 * 🤳 Il entre : son avis commence (une clé pour son téléphone). Avec un selfie et s'il reste des Mini-moi dans les packs du pro :
 * son Mini-moi (UNE image, synchrone), puis son rush clin d'œil commandé (suivi par `suivreClient`). Sinon : la silhouette.
 */
export async function entrerClient(
  supabase: Supabase,
  g: { siteId: string; serie: Serie },
  o: {
    selfie: Buffer | null;
    prenom: unknown;
    /** 🎭 le rôle choisi avant le selfie (le petit ClikMe) */
    role?: unknown;
    ip: string;
    avis?: AvisClient | null;
  },
): Promise<Resultat<{ avis: AvisClient; cle?: string }>> {
  const { siteId } = g;
  let cle: string | undefined;
  let a = o.avis ?? null;
  if (a?.video) return { erreur: "Ta vidéo est déjà faite.", statut: 400 };
  if (!a) {
    cle = randomBytes(24).toString("base64url");
    a = {
      id: nouvelIdAvis(),
      cree: new Date().toISOString(),
      cle: empreinte(cle),
      prenom: prenomAvis(o.prenom),
      note: 0,
      texte: "",
      mini: "silhouette",
      compliments: [],
    };
  }
  if (!o.selfie) {
    a = { ...a, mini: a.mini === "pret" ? "pret" : "silhouette" };
    await ecrireAvis(supabase, siteId, a);
    return { avis: a, ...(cle ? { cle } : {}) };
  }
  // (le selfie : seulement s'il reste des Mini-moi dans ses packs, et pas plus de trois par téléphone et par jour)
  // (📅 une série en pause ne fabrique plus de Mini-moi de client)
  if (!peutOffrir(g.serie)) {
    a = { ...a, mini: "silhouette" };
    await ecrireAvis(supabase, siteId, a);
    return { avis: a, ...(cle ? { cle } : {}) };
  }
  const pris = await prendreUnMiniMoi(supabase, g, o.ip);
  if ("erreur" in pris) return pris;
  let serie = pris.serie;
  const role = miniAllumee() && estRoleMini(o.role) && !estRoleRire(o.role) ? o.role : "normal";
  a = { ...a, mini: "fabrique", role, erreur: null };
  await ecrireAvis(supabase, siteId, a);
  const im = await (role === "normal"
    ? miniMoiDepuisSelfie(
        o.selfie,
        tenueClient(),
        consigneDepuisSelfie({ metierCommerce: serie.commerce.metier, metier: "client du commerce" }),
      )
    : miniMoiDepuisSelfie(o.selfie, tenueDuRole(role), consigneSelfieRole(role)));
  if ("erreur" in im) {
    a = { ...a, mini: "rate", erreur: im.erreur };
    await ecrireAvis(supabase, siteId, a);
    return { avis: a, ...(cle ? { cle } : {}) };
  }
  const d = depotDans(supabase, dossierClient(siteId, a.id));
  await rangerImage(d, im);
  // 😉 son seul rush : 3 s, 360p, en boucle (≈ 0,076 $)
  const c = await commanderUneVideoGoogle(
    `${STYLE_VERT}\nAction: ${CONSIGNE_RUSH_CLIENT}`,
    await baseAvecMarge(im, MARGE_AILES),
    { resolution: "360p", secondes: 3, boucle: true },
  );
  if (!("erreur" in c)) {
    serie = compter(serie, COUT_AVIS.rush, new Date(), "fabrique");
    await ecrireSerie(supabase, siteId, serie);
    await depotDansClin(supabase, siteId, a.id).ecrire(
      "video.json",
      enJson({
        id: c.id,
        le: new Date().toISOString(),
        modele: c.modele,
        moteur: "google",
        fond: "vert",
        marge: MARGE_AILES,
      }),
      "application/json",
    );
  } else {
    // (sans rush, son Mini-moi assis reste : il joue en image fixe)
    a = { ...a, mini: "pret" };
  }
  await ecrireAvis(supabase, siteId, a);
  return { avis: a, ...(cle ? { cle } : {}) };
}
const depotDansClin = (supabase: Supabase, siteId: string, id: string) =>
  depotDans(supabase, `${dossierClient(siteId, id)}/clin`);

/** ⏳ Son rush est-il prêt ? (Le téléphone repasse toutes les quelques secondes.) */
export async function suivreClient(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
): Promise<AvisClient> {
  if (a.mini !== "fabrique") return a;
  const d = depotDansClin(supabase, siteId, a.id);
  const commande = json(await d.lire("video.json").catch(() => null));
  if (!s(commande.id)) return a;
  const suite = await suivreChezGoogle(d, s(commande.id), s(commande.le));
  if ("progres" in suite) return a;
  if ("fait" in suite) {
    const marge = margeValide(commande.marge);
    await d.ecrire(
      "fond.json",
      enJson({ fond: "vert", ...(marge ? { marge } : {}) }),
      "application/json",
    );
  }
  await d.effacer("video.json").catch(() => undefined);
  // (raté : son Mini-moi assis joue en image fixe)
  const suivant: AvisClient = { ...a, mini: "pret", erreur: null };
  await ecrireAvis(supabase, siteId, suivant);
  return suivant;
}

/** ⭐ Son avis (sa note, ses mots, son accord) → les compliments des Mini-moi du pro, écrits puis dits (≈ 0,01 $). */
export async function donnerAvis(
  supabase: Supabase,
  g: { siteId: string; serie: Serie; invitation: InvitationAvis },
  a: AvisClient,
  o: { prenom: unknown; note: unknown; texte: unknown; accord: unknown },
): Promise<Resultat<{ avis: AvisClient }>> {
  if (a.video) return { erreur: "Ta vidéo est déjà faite.", statut: 400 };
  const note = noteValide(o.note);
  if (!note) return { erreur: "Combien d’étoiles ?", statut: 400 };
  const texte = texteAvis(o.texte).replace(/\^/g, "");
  const prenom = prenomAvis(o.prenom) || a.prenom;
  if (a.note === note && a.texte === texte && a.compliments.length) {
    const suivant = {
      ...a,
      prenom,
      accord: o.accord === true ? (a.accord ?? new Date().toISOString()) : null,
    };
    await ecrireAvis(supabase, g.siteId, suivant);
    return { avis: suivant };
  }
  if (!cleGoogle())
    return { erreur: "Le moteur de texte n’est pas branché ici.", statut: 503 };
  const qui = g.invitation.qui
    .map((id) => g.serie.personnages.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const serie = compter(
    (await lireSerie(supabase, g.siteId)) ?? g.serie,
    COUT_AVIS.texte,
    new Date(),
    "fabrique",
  );
  await ecrireSerie(supabase, g.siteId, serie);
  const v = await texteIA(
    consigneComplimentsAvis({
      commerce: serie.commerce,
      ton: serie.ton,
      qui,
      prenom,
      note,
      texte,
    }),
  );
  const repliques = lireRepliquesAvis(v, g.invitation.qui);
  if (!repliques.length)
    return {
      erreur: "Les Mini-moi n’ont pas trouvé leurs mots. Réessaie.",
      statut: 502,
    };
  const d = depotDans(supabase, dossierClient(g.siteId, a.id));
  await Promise.all(
    a.compliments
      .filter((r) => r.voix)
      .map((r) => d.effacer(`voix/${r.voix}`).catch(() => undefined)),
  );
  const dits = await direLesRepliques(
    supabase,
    g.siteId,
    serie,
    dossierClient(g.siteId, a.id),
    repliques,
  );
  if ("erreur" in dits) return dits;
  const suivant: AvisClient = {
    ...a,
    prenom,
    note,
    texte,
    accord: o.accord === true ? (a.accord ?? new Date().toISOString()) : null,
    compliments: dits.repliques,
  };
  await ecrireAvis(supabase, g.siteId, suivant);
  return { avis: suivant };
}

export const depotClient = (
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
  type: string,
) => depot(supabase, dossierClient(siteId, a.id), "avis", type);
export async function garderClient(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
  fichier: string,
): Promise<Resultat<{ avis: AvisClient }>> {
  if (!a.note) return { erreur: "Ton avis d’abord.", statut: 400 };
  if (!(await arrivee(supabase, dossierClient(siteId, a.id), "avis", fichier)))
    return { erreur: "Ta vidéo n’est pas arrivée. Réessaie.", statut: 400 };
  if (a.video && a.video !== fichier)
    await depotDans(supabase, dossierClient(siteId, a.id))
      .effacer(a.video)
      .catch(() => undefined);
  const suivant: AvisClient = { ...a, video: fichier };
  await ecrireAvis(supabase, siteId, suivant);
  return { avis: suivant };
}

/** 🎁 Pour recevoir sa vidéo : un e-mail ou un téléphone ; et, à part, son accord pour les cadeaux du commerce. */
export async function donnerContact(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
  o: { email: unknown; tel: unknown; cadeaux: unknown },
): Promise<Resultat<{ avis: AvisClient }>> {
  const email = emailValide(o.email);
  const tel = telValide(o.tel);
  if (!email && !tel)
    return { erreur: "Un e-mail ou un numéro de téléphone.", statut: 400 };
  const suivant: AvisClient = {
    ...a,
    contact: {
      email,
      tel,
      cadeaux: o.cadeaux === true,
      le: new Date().toISOString(),
    },
    stop: o.cadeaux === true ? null : a.stop,
  };
  await ecrireAvis(supabase, siteId, suivant);
  return { avis: suivant };
}

/** 🗑️ Il retire tout : son Mini-moi, ses mots, sa vidéo, ses coordonnées. */
export async function retirerAvis(
  supabase: Supabase,
  siteId: string,
  a: AvisClient,
): Promise<void> {
  const d = depotDans(supabase, dossierClient(siteId, a.id));
  const fichiers = [
    "base.png",
    "assis.webp",
    "clin/video.mp4",
    "clin/video.json",
    "clin/fond.json",
    ...a.compliments.filter((r) => r.voix).map((r) => `voix/${r.voix}`),
    ...(a.video ? [a.video] : []),
  ];
  await Promise.all(fichiers.map((n) => d.effacer(n).catch(() => undefined)));
  await depotDans(supabase, `${racine(siteId)}/c`)
    .effacer(`${a.id}.json`)
    .catch(() => undefined);
}

// ─── 4. « Mes avis » et les vidéos-messages ──────────────────────────────────────────────────────────────────────────────

/** Tous ses avis (les 200 derniers, ou `max`), les plus récents d'abord ; ceux qui n'ont pas encore mis d'étoiles sont laissés. */
export async function lesAvis(
  supabase: Supabase,
  siteId: string,
  max = 200,
): Promise<AvisClient[]> {
  const { data } = await supabase.storage
    .from(SEAU_FIGURINES)
    .list(`${racine(siteId)}/c`, { limit: 1000 });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[])
    .map((f) => s(f.name))
    .filter((n) => /^[a-z0-9]{10}\.json$/.test(n))
    .map((n) => n.slice(0, 10));
  const tous = await Promise.all(
    ids.map((id) => lireAvis(supabase, siteId, id)),
  );
  return tous
    .filter((a): a is AvisClient => Boolean(a?.note))
    .sort((x, y) => y.cree.localeCompare(x.cree))
    .slice(0, max);
}

export async function lireMessage(
  supabase: Supabase,
  siteId: string,
  id: string,
): Promise<MessageAvis | null> {
  if (!ID_AVIS.test(id)) return null;
  const o = json(
    await depotDans(supabase, `${racine(siteId)}/m`)
      .lire(`${id}.json`)
      .catch(() => null),
  );
  return o.id === id ? (o as unknown as MessageAvis) : null;
}
async function ecrireMessage(
  supabase: Supabase,
  siteId: string,
  m: MessageAvis,
) {
  await depotDans(supabase, `${racine(siteId)}/m`).ecrire(
    `${m.id}.json`,
    enJson(m),
    "application/json",
  );
}

/** 💌 Une vidéo-message pour ces clients (ceux qui ont dit oui aux cadeaux, et pas « stop ») : le texte, puis sa voix. */
export async function nouveauMessage(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  o: { clients: unknown; cadeau: unknown; promo: unknown; qui: string },
): Promise<Resultat<{ message: MessageAvis; serie: Serie }>> {
  if (!optionActive(serie))
    return { erreur: "L’option avis n’est pas active.", statut: 402 };
  const cadeau = (
    CADEAUX_MESSAGE.some((x) => x.cle === o.cadeau) ? o.cadeau : ""
  ) as CadeauMessage | "";
  if (!cadeau) return { erreur: "Quel cadeau ?", statut: 400 };
  const promo = court(o.promo, PROMO_MAX).replace(/\^/g, "");
  if (cadeau === "promo" && promo.length < 3)
    return { erreur: "Écris ta promo.", statut: 400 };
  const voulus = Array.from(
    new Set((Array.isArray(o.clients) ? o.clients : []).map(s)),
  ).slice(0, 200);
  const clients = (
    await Promise.all(voulus.map((id) => lireAvis(supabase, siteId, id)))
  ).filter((a): a is AvisClient =>
    Boolean(
      a?.contact?.cadeaux && !a.stop && (a.contact.email || a.contact.tel),
    ),
  );
  if (!clients.length)
    return {
      erreur: "Choisis des clients qui ont dit oui aux cadeaux.",
      statut: 400,
    };
  if (cadeau === "mini" && clients.every((a) => a.mini !== "pret"))
    return { erreur: "Aucun de ces clients n’a son Mini-moi.", statut: 400 };
  if (cadeau === "video" && clients.every((a) => !a.video))
    return { erreur: "Aucun de ces clients n’a sa vidéo.", statut: 400 };
  const qui =
    presents(serie).find((p) => p.id === o.qui && peutJouer(p)) ??
    presents(serie).find(peutJouer);
  if (!qui) return { erreur: "Aucun Mini-moi prêt pour parler.", statut: 400 };
  const id = nouvelIdAvis();
  const dit = await direLesRepliques(
    supabase,
    siteId,
    serie,
    dossierMessage(siteId, id),
    [{ qui: qui.id, texte: texteMessage(cadeau, promo) }],
  );
  if ("erreur" in dit) return dit;
  const message: MessageAvis = {
    id,
    cree: new Date().toISOString(),
    cadeau,
    promo,
    repliques: dit.repliques,
    pour: clients.map((a) => ({ client: a.id, jeton: "" })),
  };
  await ecrireMessage(supabase, siteId, message);
  return { message, serie: dit.serie };
}

export type MessagePublicPro = Omit<
  MessageAvis,
  "repliques" | "video" | "pour"
> & {
  repliques: (Replique & { son?: string })[];
  video?: string;
  pour: {
    client: string;
    prenom: string;
    lien?: string;
    email: string;
    tel: string;
  }[];
};
export async function messagePourLePro(
  supabase: Supabase,
  siteId: string,
  m: MessageAvis,
): Promise<MessagePublicPro> {
  const d = dossierMessage(siteId, m.id);
  const [video, sons, avis] = await Promise.all([
    m.video
      ? signer(supabase, `${d}/${m.video}`, 86_400).catch(() => "")
      : Promise.resolve(""),
    Promise.all(
      m.repliques.map((r) =>
        r.voix
          ? signer(supabase, `${d}/voix/${r.voix}`, 86_400).catch(() => "")
          : Promise.resolve(""),
      ),
    ),
    Promise.all(m.pour.map((x) => lireAvis(supabase, siteId, x.client))),
  ]);
  const { video: _v, repliques, pour, ...reste } = m;
  void _v;
  return {
    ...reste,
    repliques: repliques.map((r, k) => ({
      ...r,
      ...(sons[k] ? { son: sons[k] } : {}),
    })),
    ...(video ? { video } : {}),
    pour: pour.map((x, k) => ({
      client: x.client,
      prenom: avis[k]?.prenom ?? "",
      ...(x.jeton ? { lien: `/serie-pro/message/${x.jeton}` } : {}),
      email: avis[k]?.stop ? "" : (avis[k]?.contact?.email ?? ""),
      tel: avis[k]?.stop ? "" : (avis[k]?.contact?.tel ?? ""),
    })),
  };
}

export const depotMessage = (
  supabase: Supabase,
  siteId: string,
  m: MessageAvis,
  type: string,
) => depot(supabase, dossierMessage(siteId, m.id), "message", type);

/** ✓ La vidéo-message montée est arrivée : un lien pour chacun (sa page : son prénom, la vidéo, son cadeau). */
export async function garderMessage(
  supabase: Supabase,
  siteId: string,
  m: MessageAvis,
  fichier: string,
): Promise<Resultat<{ message: MessageAvis }>> {
  if (
    !(await arrivee(supabase, dossierMessage(siteId, m.id), "message", fichier))
  )
    return { erreur: "La vidéo n’est pas arrivée. Réessaie.", statut: 400 };
  const d = depotDans(supabase, dossierMessage(siteId, m.id));
  if (m.video && m.video !== fichier)
    await d.effacer(m.video).catch(() => undefined);
  const pour = await Promise.all(
    m.pour.map(async (x) => {
      if (x.jeton) return x;
      const jeton = randomBytes(18).toString("base64url");
      await depotDans(supabase, LIENS_MESSAGES).ecrire(
        `${jeton}.json`,
        enJson({
          site: siteId,
          message: m.id,
          client: x.client,
          le: new Date().toISOString(),
        }),
        "application/json",
      );
      return { ...x, jeton };
    }),
  );
  const message: MessageAvis = { ...m, video: fichier, pour };
  await ecrireMessage(supabase, siteId, message);
  // (noté chez chaque client : « reçu le … »)
  await Promise.all(
    pour.map(async (x) => {
      const a = await lireAvis(supabase, siteId, x.client);
      if (a && !(a.envois ?? []).some((e) => e.message === m.id))
        await ecrireAvis(supabase, siteId, {
          ...a,
          envois: [
            ...(a.envois ?? []),
            { le: new Date().toISOString(), message: m.id },
          ].slice(-20),
        });
    }),
  );
  return { message };
}

/** La page d'un client qui reçoit une vidéo-message : son prénom, la vidéo, son cadeau. */
export type MessageClient = {
  commerce: string;
  prenom: string;
  video: string;
  cadeau: CadeauMessage;
  promo: string;
  mini?: string;
  saVideo?: string;
  stop: boolean;
};
async function cibleMessage(
  supabase: Supabase,
  jeton: string,
): Promise<{ siteId: string; m: MessageAvis; a: AvisClient } | null> {
  if (!JETON_AVIS.test(jeton)) return null;
  const o = json(
    await depotDans(supabase, LIENS_MESSAGES)
      .lire(`${jeton}.json`)
      .catch(() => null),
  );
  const siteId = s(o.site);
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return null;
  const [m, a] = await Promise.all([
    lireMessage(supabase, siteId, s(o.message)),
    lireAvis(supabase, siteId, s(o.client)),
  ]);
  if (
    !m?.video ||
    !a ||
    !m.pour.some((x) => x.jeton === jeton && x.client === a.id)
  )
    return null;
  return { siteId, m, a };
}
/** Le commerce d'où vient ce message (l'aperçu de son lien). */
export async function siteDuLienMessage(supabase: Supabase, jeton: string): Promise<{ siteId: string; serie: Serie } | null> {
  const siteId = (await cibleMessage(supabase, jeton))?.siteId;
  const serie = siteId ? await lireSerie(supabase, siteId) : null;
  return siteId && serie ? { siteId, serie } : null;
}
export async function messageClient(
  supabase: Supabase,
  jeton: string,
): Promise<MessageClient | null> {
  const c = await cibleMessage(supabase, jeton);
  if (!c) return null;
  const serie = await lireSerie(supabase, c.siteId);
  if (!serie) return null;
  const dc = dossierClient(c.siteId, c.a.id);
  const [video, mini, saVideo] = await Promise.all([
    signer(
      supabase,
      `${dossierMessage(c.siteId, c.m.id)}/${c.m.video}`,
      86_400,
    ).catch(() => ""),
    c.m.cadeau === "mini" && c.a.mini === "pret"
      ? signer(supabase, `${dc}/base.png`, 86_400).catch(() => "")
      : Promise.resolve(""),
    c.m.cadeau === "video" && c.a.video
      ? signer(supabase, `${dc}/${c.a.video}`, 86_400).catch(() => "")
      : Promise.resolve(""),
  ]);
  if (!video) return null;
  return {
    commerce: serie.commerce.nom,
    prenom: c.a.prenom,
    video,
    cadeau: c.m.cadeau,
    promo: c.m.cadeau === "promo" ? c.m.promo : "",
    ...(mini ? { mini } : {}),
    ...(saVideo ? { saVideo } : {}),
    stop: Boolean(c.a.stop),
  };
}
/** « Ne plus rien recevoir » : il n'apparaît plus dans les envois du commerce. */
export async function stopMessages(
  supabase: Supabase,
  jeton: string,
): Promise<boolean> {
  const c = await cibleMessage(supabase, jeton);
  if (!c) return false;
  await ecrireAvis(supabase, c.siteId, {
    ...c.a,
    stop: c.a.stop ?? new Date().toISOString(),
    contact: c.a.contact ? { ...c.a.contact, cadeaux: false } : c.a.contact,
  });
  return true;
}

/** 🍽️ « Qui peut m’écrire ? » (`mes-pros-serveur.ts`) : non, plus rien ne lui arrive de ce pro ; oui, il peut lui écrire dans Messages. */
export async function direSesPros(supabase: Supabase, siteId: string, a: AvisClient, oui: boolean): Promise<void> {
  await ecrireAvis(supabase, siteId, { ...a, pros: oui, stop: oui ? null : (a.stop ?? new Date().toISOString()), contact: a.contact && !oui ? { ...a.contact, cadeaux: false } : a.contact });
}

// ─── 5. 🤝 le parrainage ────────────────────────────────────────────────────────────────────────────────────────────────

/** Le commerce parrain (son slug) : une série ClikMe Pro lancée. */
export async function siteDuParrain(
  supabase: Supabase,
  slug: unknown,
): Promise<string | null> {
  const sl = s(slug).toLowerCase();
  if (!/^[a-z0-9-]{3,80}$/.test(sl)) return null;
  const { data } = await supabase
    .from("human_vitrine_sites")
    .select("id, metadata")
    .eq("slug", sl)
    .maybeSingle();
  const r = data as { id?: string; metadata?: Record<string, unknown> } | null;
  if (!r?.id || r.metadata?.serie_pro !== true) return null;
  const serie = await lireSerie(supabase, r.id).catch(() => null);
  return serie?.lancee ? sl : null;
}

/** Le filleul lance sa série : son parrain reçoit 3 personnages offerts (une seule fois par filleul). */
export async function crediterParrain(
  supabase: Supabase,
  filleulId: string,
  serie: Serie,
  offerts: number,
): Promise<Serie> {
  if (!serie.parrain || serie.parrainCompte) return serie;
  const { data } = await supabase
    .from("human_vitrine_sites")
    .select("id")
    .eq("slug", serie.parrain)
    .maybeSingle();
  const parrainId = s((data as { id?: string } | null)?.id);
  const suivant = { ...serie, parrainCompte: true };
  if (parrainId && parrainId !== filleulId) {
    const p = await lireSerie(supabase, parrainId);
    if (p && !(p.filleuls ?? []).includes(filleulId))
      await ecrireSerie(supabase, parrainId, {
        ...p,
        offerts: (p.offerts ?? 0) + offerts,
        filleuls: [...(p.filleuls ?? []), filleulId],
      });
  }
  return suivant;
}
