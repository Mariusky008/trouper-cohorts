/**
 * 🎬 CLIKME PRO — LE SERVEUR DE « MA SÉRIE » (lot P1 : l'inscription et la fabrication de la troupe ;
 * `docs/univers/clikme-pro.md` § 12). La forme des données et les consignes : `serie-pro.ts`.
 *
 * Tout est rangé dans le seau privé des Mini-moi (`SEAU_FIGURINES`), sous `serie-pro/<id du commerce>/` :
 *   · `serie.json` : la série (le commerce, le ton, les personnages, ce que l'IA a coûté chaque mois) ;
 *   · `p/<id>/base.png` : son Mini-moi assis sur le vert (720 × 1280) ; `p/<id>/assis.webp` : le même, détouré ;
 *   · `p/<id>/<calme|parle>/` : ses deux rushes (video.json pendant la commande, video.mp4, fond.json, rate.json).
 * Et `serie-pro/_invitations/<jeton>.json` : le lien d'un employé (→ son commerce et son personnage).
 *
 * LE SELFIE N'EST JAMAIS GARDÉ : il arrive avec la requête, sert à fabriquer l'image de base, et s'oublie avec elle.
 * Les rushes avancent quand le téléphone du commerçant le demande (au plus un passage toutes les 10 s, aucune tâche
 * planifiée), comme la fabrique de l'Ange et du Démon (`ange-demon-fabrique-serveur.ts`).
 */
import { miniMoiDepuisSelfie, miniMoiInvente, miniMoiTransforme, recadrer } from "./serie-pro-mini-moi-serveur";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer } from "./ma-figurine-serveur";
import { STYLE_VERT } from "./rushes-serveur";
import { cleGoogle, commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { baseAvecMarge } from "./ange-demon-fabrique-serveur";
import { MARGE_AILES, margeValide } from "./photo-commentee";
import { detourer } from "./detourage-vert";
import { abonnementAllume, plafondDuMois,
  COUTS,
  ID_PERSONNAGE,
  JETON_INVITATION,
  MODELES,
  RUSHES_SERIE,
  consigneAngeDemon,
  consigneDepuisSelfie,
  consigneInvente,
  nouvelleSerie,
  type Personnage,
  type Serie,
  TENUE,
  quiInvente,
  tenueDuMetier,
  RAISON_REFUS,
  refuseParGoogle,
} from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const racineDe = (siteId: string) => `serie-pro/${siteId}`;
export const dossierPerso = (siteId: string, id: string) => `${racineDe(siteId)}/p/${id}`;
const INVITATIONS = "serie-pro/_invitations";
const ECHECS_MAX = 3;
const EN_MEME_TEMPS = 2;
/** Au plus un passage toutes les 10 s (les essais le mettent à 0 : `CLIKME_PRO_ECART_PASSAGES`). */
const ecartPassages = () => (/^\d+$/.test(s(process.env.CLIKME_PRO_ECART_PASSAGES)) ? Number(process.env.CLIKME_PRO_ECART_PASSAGES) : 10_000);
/** Selfies refaits par personnage et par jour (une image coûte, réussie ou non). */
export const ESSAIS_PAR_JOUR = 3;

const json = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));
export const nouvelId = () =>
  Array.from(randomBytes(8))
    .map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36])
    .join("");
export const mois = (d = new Date()) => d.toISOString().slice(0, 7);
const jourDeParis = (d = new Date()) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

// ─── la série ────────────────────────────────────────────────────────────────────────────────────────────────────────────

export async function lireSerie(supabase: Supabase, siteId: string): Promise<Serie | null> {
  const o = json(await depotDans(supabase, racineDe(siteId)).lire("serie.json").catch(() => null));
  return o.version === 1 && Array.isArray(o.personnages) ? (o as unknown as Serie) : null;
}
export async function ecrireSerie(supabase: Supabase, siteId: string, serie: Serie): Promise<void> {
  await depotDans(supabase, racineDe(siteId)).ecrire("serie.json", enJson(serie), "application/json");
}
/** Commencer sa série : le patron, son Ange, son Démon et le client fidèle. */
export async function commencerSerie(supabase: Supabase, siteId: string, o: { nom: string; metier: string; parrain?: string | null }): Promise<Serie> {
  const serie: Serie = { ...nouvelleSerie({ nom: o.nom, metier: o.metier, ids: [nouvelId(), nouvelId(), nouvelId(), nouvelId()] }), ...(o.parrain ? { parrain: o.parrain } : {}) };
  await ecrireSerie(supabase, siteId, serie);
  return serie;
}
/** Compter ce qu'une génération a coûté (elle compte dès qu'elle part, réussie ou non). */
export function compter(serie: Serie, dollars: number, maintenant = new Date(), quoi: "usage" | "fabrique" = "usage"): Serie {
  const m = mois(maintenant);
  const plus = (r: Record<string, number> | undefined) => ({ ...(r ?? {}), [m]: Math.round(((r?.[m] ?? 0) + dollars) * 1000) / 1000 });
  return { ...serie, couts: plus(serie.couts), ...(quoi === "usage" ? { usage: plus(serie.usage) } : {}) };
}

/** (P7) Cette génération ferait-elle passer l'usage du mois au-dessus du plafond ? */
export const auPlafond = (serie: Serie, prochain: number, maintenant = new Date()) => (serie.usage?.[mois(maintenant)] ?? 0) + prochain > plafondDuMois() + 1e-9;
export const MOT_PLAFOND = "Ton crédit d’IA du mois est épuisé : les scènes animées reviennent le 1er. Les épisodes montés, les annonces au bord et les voix restent libres.";
export const changerPerso = (serie: Serie, id: string, f: (p: Personnage) => Personnage): Serie => ({ ...serie, personnages: serie.personnages.map((p) => (p.id === id ? f(p) : p)) });

// ─── ce que voit le téléphone ────────────────────────────────────────────────────────────────────────────────────────────

export type RushPublic = { video: string; vert: true; marge?: number };
export type PersonnagePublic = Omit<Personnage, "invitation" | "paiement"> & {
  /** Son Mini-moi assis, détouré (adresse signée). */
  image?: string;
  rushes: Partial<Record<"calme" | "parle", RushPublic>>;
  /** Où en sont ses rushes (faits / 2). */
  rushesFaits: number;
  /** Son lien (une vraie personne qui fait son selfie elle-même). */
  lien?: string;
  essaisRestants: number;
};
export type SeriePublique = Omit<Serie, "personnages"> & { personnages: PersonnagePublic[]; coutMois: number; /** (P7) la part du crédit d'IA du mois déjà prise (0 à 1) */ credit: number; /** 📅 l'abonnement est-il allumé (`CLIKME_PRO_ABONNEMENT=1`) */ aboAllume: boolean; /** 🍽️ « Mon menu du jour » en plus de son métier (`serie-pro-fondateur-serveur.ts`) */ menuAussi?: true };

export const lienInvitation = (jeton: string) => `/serie-pro/${jeton}`;

export async function personnagePublic(supabase: Supabase, siteId: string, p: Personnage): Promise<PersonnagePublic> {
  const d = dossierPerso(siteId, p.id);
  const noms = await depotDans(supabase, d)
    .lister()
    .catch(() => [] as string[]);
  const rushes: PersonnagePublic["rushes"] = {};
  await Promise.all(
    RUSHES_SERIE.map(async (r) => {
      const l = await depotDans(supabase, `${d}/${r.cle}`)
        .lister()
        .catch(() => [] as string[]);
      if (!l.includes("video.mp4")) return;
      const [video, fond] = await Promise.all([signer(supabase, `${d}/${r.cle}/video.mp4`, 86_400).catch(() => ""), l.includes("fond.json") ? depotDans(supabase, `${d}/${r.cle}`).lire("fond.json").then(json) : Promise.resolve({} as Record<string, unknown>)]);
      const marge = margeValide(fond.marge);
      if (video) rushes[r.cle] = { video, vert: true, ...(marge ? { marge } : {}) };
    }),
  );
  const image = noms.includes("assis.webp") ? await signer(supabase, `${d}/assis.webp`, 86_400).catch(() => "") : "";
  const { invitation, paiement: _paiement, ...reste } = p;
  void _paiement;
  const essais = p.essais && p.essais.jour === jourDeParis() ? p.essais.n : 0;
  return { ...reste, ...(image ? { image } : {}), rushes, rushesFaits: Object.keys(rushes).length, ...(invitation ? { lien: lienInvitation(invitation) } : {}), essaisRestants: Math.max(0, ESSAIS_PAR_JOUR - essais) };
}

export async function seriePublique(supabase: Supabase, siteId: string, serie: Serie): Promise<SeriePublique> {
  const personnages = await Promise.all(serie.personnages.filter((p) => !p.accord?.retire).map((p) => personnagePublic(supabase, siteId, p)));
  const usage = serie.usage?.[mois()] ?? 0;
  return { ...serie, personnages, coutMois: serie.couts?.[mois()] ?? 0, credit: Math.min(1, plafondDuMois() ? usage / plafondDuMois() : 1), aboAllume: abonnementAllume() };
}

// ─── les images de base ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Une photo envoyée par le téléphone (data URL, 3 Mo au plus). */
export function photoDe(dataUrl: unknown): Buffer | null {
  const m = /^data:image\/(?:jpeg|jpg|png|webp);base64,(.+)$/i.exec(s(dataUrl));
  if (!m) return null;
  const b = Buffer.from(m[1], "base64");
  return b.length && b.length <= 3 * 1024 * 1024 ? b : null;
}

/** Ranger une image de base (et son détourage) ; ses anciens rushes s'en vont (ils montraient l'ancien visage). */
async function rangerBase(supabase: Supabase, siteId: string, id: string, base: Buffer): Promise<void> {
  await rangerImage(depotDans(supabase, dossierPerso(siteId, id)), base);
  await effacerRushes(supabase, siteId, id);
}
/** Une image de base et son Mini-moi détouré (`base.png`, `assis.webp`), dans ce dossier (⭐ aussi le client guest). */
export async function rangerImage(d: ReturnType<typeof depotDans>, base: Buffer): Promise<void> {
  const { data, info } = await sharp(base).resize(720, 1280, { fit: "cover" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  detourer(px);
  const assis = await sharp(Buffer.from(px), { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(360, 640)
    .webp({ quality: 86 })
    .toBuffer();
  await d.ecrire("base.png", base, "image/png");
  await d.ecrire("assis.webp", assis, "image/webp");
}
async function effacerRushes(supabase: Supabase, siteId: string, id: string) {
  await Promise.all(
    RUSHES_SERIE.map(async (r) => {
      const d = depotDans(supabase, `${dossierPerso(siteId, id)}/${r.cle}`);
      await Promise.all(["video.mp4", "video.json", "rate.json", "fond.json"].map((n) => d.effacer(n).catch(() => undefined)));
    }),
  );
}
/** Tout ce qu'on garde d'un personnage s'en va (il sort de la série). */
export async function effacerPersonnage(supabase: Supabase, siteId: string, id: string) {
  await effacerRushes(supabase, siteId, id);
  const d = depotDans(supabase, dossierPerso(siteId, id));
  await Promise.all(["base.png", "assis.webp"].map((n) => d.effacer(n).catch(() => undefined)));
}

/**
 * 📸 Le selfie d'une vraie personne → son Mini-moi assis (une image, ≈ 0,067 $). Synchrone : le téléphone attend
 * (trente secondes à une minute). Trois essais par personnage et par jour.
 */
export async function fabriquerDepuisSelfie(supabase: Supabase, siteId: string, serie: Serie, id: string, selfie: Buffer, accord: { par: "pro" | "personne" }): Promise<{ serie: Serie } | { erreur: string; statut: number; serie?: Serie }> {
  const p = serie.personnages.find((x) => x.id === id);
  if (!p || !p.reel || p.accord?.retire) return { erreur: "Ce personnage n’attend pas de selfie.", statut: 400 };
  if (!cleGoogle()) return { erreur: "Le moteur d’image n’est pas branché ici.", statut: 503 };
  const jour = jourDeParis();
  const n = p.essais?.jour === jour ? p.essais.n : 0;
  if (n >= ESSAIS_PAR_JOUR) return { erreur: "Trois essais aujourd’hui, c’est le maximum. Réessaie demain.", statut: 429 };
  // (l'essai compte dès qu'il part)
  let suivant = compter(
    changerPerso(serie, id, (x) => ({ ...x, essais: { jour, n: n + 1 }, accord: { le: new Date().toISOString(), par: accord.par } })),
    COUTS.image,
    new Date(),
    "fabrique",
  );
  await ecrireSerie(supabase, siteId, suivant);
  const im = await miniMoiDepuisSelfie(selfie, tenueDuMetier({ metierCommerce: serie.commerce.metier, metier: p.metier }), consigneDepuisSelfie({ metierCommerce: serie.commerce.metier, metier: p.metier }));
  if ("erreur" in im) return { erreur: im.erreur, statut: 502, serie: suivant };
  await rangerBase(supabase, siteId, id, im);
  suivant = changerPerso(suivant, id, (x) => ({ ...x, fabrication: "en-cours", erreur: null }));
  // (un nouveau visage du patron : son Ange et son Démon sont à refaire, s'ils étaient faits)
  if (p.role === "patron") {
    for (const x of suivant.personnages.filter((y) => y.role === "ange" || y.role === "demon")) {
      if (x.fabrication === "a-fabriquer") continue;
      await effacerPersonnage(supabase, siteId, x.id);
      suivant = changerPerso(suivant, x.id, (y) => ({ ...y, fabrication: "a-fabriquer", erreur: null }));
    }
  }
  await ecrireSerie(supabase, siteId, suivant);
  return { serie: suivant };
}

// ─── la fabrique : un passage ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * 🛠️ UN PASSAGE : d'abord une image de base qui manque (l'Ange, le Démon, un personnage inventé : à partir du Mini-moi
 * du patron), puis les rushes (deux commandés à la fois au plus, ceux en cours suivis). Rend la série à jour.
 */
export async function avancerLaTroupe(supabase: Supabase, siteId: string, serie: Serie, o: { force?: boolean } = {}): Promise<{ serie: Serie; fait: string }> {
  if (!cleGoogle()) return { serie, fait: "moteur absent" };
  const racine = depotDans(supabase, racineDe(siteId));
  if (!o.force) {
    const dernier = Date.parse(s(json(await racine.lire("_passage.json").catch(() => null)).le)) || 0;
    if (Date.now() - dernier < ecartPassages()) return { serie, fait: "trop tôt" };
  }
  await racine.ecrire("_passage.json", enJson({ le: new Date().toISOString() }), "application/json");
  let suivant = serie;
  const patron = serie.personnages.find((p) => p.role === "patron");
  const basePatron = patron && patron.fabrication !== "attend-selfie" ? await depotDans(supabase, dossierPerso(siteId, patron.id)).lire("base.png").catch(() => null) : null;

  // 1. une image de base (une par passage : elle prend une minute)
  const aFaire = serie.personnages.find((p) => !p.accord?.retire && !p.reel && p.fabrication === "a-fabriquer");
  if (aFaire && basePatron) {
    suivant = compter(suivant, COUTS.image, new Date(), "fabrique");
    suivant = changerPerso(suivant, aFaire.id, (x) => ({ ...x, fabrication: "en-cours", erreur: null }));
    await ecrireSerie(supabase, siteId, suivant);
    const consigne = aFaire.role === "ange" || aFaire.role === "demon" ? consigneAngeDemon(aFaire.role) : consigneInvente({ role: aFaire.role, nom: aFaire.nom, metier: aFaire.metier, metierCommerce: serie.commerce.metier });
    const im =
      aFaire.role === "ange" || aFaire.role === "demon"
        ? await miniMoiTransforme(basePatron, TENUE[aFaire.role], consigne)
        : await miniMoiInvente(basePatron, quiInvente({ role: aFaire.role, nom: aFaire.nom, metier: aFaire.metier, metierCommerce: serie.commerce.metier }), consigne);
    if ("erreur" in im) {
      suivant = changerPerso(suivant, aFaire.id, (x) => ({ ...x, fabrication: "a-fabriquer", erreur: im.erreur }));
      await ecrireSerie(supabase, siteId, suivant);
      return { serie: suivant, fait: `raté : ${aFaire.nom}` };
    }
    await rangerBase(supabase, siteId, aFaire.id, im);
    await ecrireSerie(supabase, siteId, suivant);
    return { serie: suivant, fait: `image ${aFaire.nom}` };
  }

  // 2. les rushes de ceux qui ont leur image
  const enFab = suivant.personnages.filter((p) => !p.accord?.retire && p.fabrication === "en-cours");
  type Vu = { p: Personnage; cle: string; consigne: string; d: ReturnType<typeof depotDans>; fait: boolean; commande: Record<string, unknown>; echecs: number; pourquoi: string };
  const vus: Vu[] = (
    await Promise.all(
      enFab.map((p) =>
        Promise.all(
          RUSHES_SERIE.map(async (r): Promise<Vu> => {
            const d = depotDans(supabase, `${dossierPerso(siteId, p.id)}/${r.cle}`);
            const l = await d.lister().catch(() => [] as string[]);
            const commande = l.includes("video.json") ? json(await d.lire("video.json").catch(() => null)) : {};
            const rate = l.includes("rate.json") ? json(await d.lire("rate.json").catch(() => null)) : {};
            return { p, cle: r.cle, consigne: r.consigne, d, fait: l.includes("video.mp4"), commande, echecs: Number(rate.n) || 0, pourquoi: s(rate.pourquoi) };
          }),
        ),
      ),
    )
  ).flat();
  const rater = async (v: Vu, brut: string) => {
    const refus = refuseParGoogle(brut);
    const pourquoi = refus ? RAISON_REFUS : brut;
    v.echecs = refus ? ECHECS_MAX : v.echecs + 1;
    v.pourquoi = pourquoi;
    await v.d.ecrire("rate.json", enJson({ n: v.echecs, pourquoi, le: new Date().toISOString() }), "application/json");
  };
  let enCours = 0;
  await Promise.all(
    vus
      .filter((v) => !v.fait && s(v.commande.id))
      .map(async (v) => {
        const suite = await suivreChezGoogle(v.d, s(v.commande.id), s(v.commande.le));
        if ("erreur" in suite) {
          await v.d.effacer("video.json").catch(() => undefined);
          v.commande = {};
          return rater(v, suite.erreur);
        }
        if ("progres" in suite) {
          enCours += 1;
          return;
        }
        v.fait = true;
        const marge = margeValide(v.commande.marge);
        await v.d.ecrire("fond.json", enJson({ fond: "vert", ...(marge ? { marge } : {}) }), "application/json");
        await v.d.effacer("video.json").catch(() => undefined);
        await v.d.effacer("rate.json").catch(() => undefined);
      }),
  );
  const aCommander = vus.filter((v) => !v.fait && !s(v.commande.id) && v.echecs < ECHECS_MAX).slice(0, Math.max(0, EN_MEME_TEMPS - enCours));
  let commandes = 0;
  for (const v of aCommander) {
    const base = await depotDans(supabase, dossierPerso(siteId, v.p.id))
      .lire("base.png")
      .catch(() => null);
    if (!base) {
      await rater(v, "image de base illisible");
      continue;
    }
    // (😇😈 le propriétaire, 20 décembre 2026 : les ailes ne sont jamais coupées — chaque rush assis part d'une image
    // rapetissée autour de son assise ; `RushEnBoucle` l'agrandit d'autant à l'écran)
    const image = await baseAvecMarge(base, MARGE_AILES);
    const c = await commanderUneVideoGoogle(`${STYLE_VERT}\nAction: ${v.consigne}`, image, { resolution: "360p", secondes: 3, boucle: true });
    if ("erreur" in c) {
      await rater(v, c.erreur);
      continue;
    }
    // (compté seulement quand Google accepte la commande : un refus ne coûte rien)
    suivant = compter(suivant, COUTS.rush, new Date(), "fabrique");
    commandes += 1;
    v.commande = { id: c.id };
    await v.d.ecrire("video.json", enJson({ id: c.id, le: new Date().toISOString(), modele: c.modele, moteur: "google", fond: "vert", marge: MARGE_AILES }), "application/json");
  }
  // 3. où en est chacun
  for (const p of enFab) {
    const siens = vus.filter((v) => v.p.id === p.id);
    if (siens.every((v) => v.fait)) suivant = changerPerso(suivant, p.id, (x) => ({ ...x, fabrication: "pret", erreur: null }));
    else if (siens.some((v) => !v.fait && v.echecs >= ECHECS_MAX)) {
      // (la vraie raison, pour la voir à l'écran : « Le moteur vidéo a échoué trois fois » ne disait rien)
      const pourquoi = siens.find((v) => !v.fait && v.echecs >= ECHECS_MAX)?.pourquoi ?? "";
      suivant = changerPerso(suivant, p.id, (x) => ({ ...x, fabrication: "rate", erreur: pourquoi === RAISON_REFUS ? RAISON_REFUS : `Le moteur vidéo a échoué trois fois${pourquoi ? ` : ${pourquoi.slice(0, 300)}` : "."}` }));
    }
  }
  await ecrireSerie(supabase, siteId, suivant);
  return { serie: suivant, fait: [commandes ? `${commandes} commandé(s)` : "", enCours ? `${enCours} en cours` : ""].filter(Boolean).join(", ") || "rien" };
}

/**
 * ↺ Refaire un personnage raté. Si son image est faite (seules ses vidéos ont raté), on la garde : seules les vidéos
 * repartent, rien de l'image n'est repayé. Sinon, son image et ses rushes (une vraie personne refait son selfie).
 */
export async function refairePersonnage(supabase: Supabase, siteId: string, serie: Serie, id: string): Promise<Serie> {
  const p = serie.personnages.find((x) => x.id === id);
  if (!p) return serie;
  // (🚫 refusée par Google : la même image serait refusée encore. Un personnage inventé, l'Ange ou le Démon reçoit une
  // nouvelle tête ; une vraie personne refait son selfie)
  if (p.fabrication === "rate" && !refuseParGoogle(p.erreur)) {
    const image = await depotDans(supabase, dossierPerso(siteId, id))
      .lire("base.png")
      .catch(() => null);
    if (image) {
      // (✂️ recadré au passage, sans rien repayer : la tête dans le rond, assis à la bonne hauteur)
      const recadree = await recadrer(image).catch(() => null);
      if (recadree) await rangerImage(depotDans(supabase, dossierPerso(siteId, id)), recadree);
      await effacerRushes(supabase, siteId, id);
      const suivant = changerPerso(serie, id, (x) => ({ ...x, fabrication: "en-cours", erreur: null }));
      await ecrireSerie(supabase, siteId, suivant);
      return suivant;
    }
  }
  await effacerPersonnage(supabase, siteId, id);
  const suivant = changerPerso(serie, id, (x) => ({ ...x, fabrication: x.reel ? "attend-selfie" : "a-fabriquer", erreur: null }));
  await ecrireSerie(supabase, siteId, suivant);
  return suivant;
}

// ─── le lien d'un employé ───────────────────────────────────────────────────────────────────────────────────────────────

export async function creerInvitation(supabase: Supabase, siteId: string, serie: Serie, id: string): Promise<{ serie: Serie; jeton: string }> {
  const p = serie.personnages.find((x) => x.id === id);
  if (p?.invitation) return { serie, jeton: p.invitation };
  const jeton = randomBytes(24).toString("base64url");
  await depotDans(supabase, INVITATIONS).ecrire(`${jeton}.json`, enJson({ site: siteId, id, le: new Date().toISOString() }), "application/json");
  const suivant = changerPerso(serie, id, (x) => ({ ...x, invitation: jeton }));
  await ecrireSerie(supabase, siteId, suivant);
  return { serie: suivant, jeton };
}

/** Le commerce et le personnage d'un lien (rien si le lien est faux, ou si la personne est sortie de la série). */
export async function lireInvitation(supabase: Supabase, jeton: string): Promise<{ siteId: string; serie: Serie; perso: Personnage } | null> {
  if (!JETON_INVITATION.test(jeton)) return null;
  const o = json(await depotDans(supabase, INVITATIONS).lire(`${jeton}.json`).catch(() => null));
  const siteId = s(o.site);
  const id = s(o.id);
  if (!/^[0-9a-f-]{36}$/i.test(siteId) || !ID_PERSONNAGE.test(id)) return null;
  const serie = await lireSerie(supabase, siteId);
  const perso = serie?.personnages.find((p) => p.id === id && p.invitation === jeton);
  return serie && perso ? { siteId, serie, perso } : null;
}
export async function oublierInvitation(supabase: Supabase, jeton: string) {
  await depotDans(supabase, INVITATIONS)
    .effacer(`${jeton}.json`)
    .catch(() => undefined);
}

/** Le modèle d'un rôle (pour l'écran : ses caractères tout prêts). */
export const caracteresDuRole = (p: Personnage) => MODELES[p.role].caracteres;
