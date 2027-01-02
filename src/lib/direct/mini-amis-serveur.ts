/**
 * 👯 LE PETIT CLIKME — LES AMIS, PRÊTER SES MINI-MOI, LA SURPRISE, LES MESSAGES (lot MC5, `docs/univers/mini-clikme.md` § 3.4
 * et 3.5).
 *
 * Deux amis : l'un a gardé une place à l'autre, qui est venu (ou qui connaissait déjà ce commerce). Chacun choisit les Mini-moi
 * qu'il prête ; les prêter, c'est accepter d'être surpris : son ami écrit tout ce que son Mini-moi dit, sans lui demander. Lui,
 * il la découvre EN PREMIER. Tant qu'il ne l'a pas vue, l'auteur ne reçoit pas l'image finie ; retirée, elle disparaît partout.
 *
 * Rangé dans le seau privé :
 *   · `mini/_fils/<a>-<b>.json` : ce que se disent deux amis (leurs mots, leurs surprises, ce qu'ils se demandent) ;
 *     une scène envoyée y est à côté (`<a>-<b>-<n>.jpg`), une photo, une vidéo, une voix aussi (`<a>-<b>-p-<n>`, § 17 de l'album) ;
 *   · `mini/_surprises/<empreinte du jeton>.json`, `.jpg`, `-flou.jpg` : une surprise, et l'image cachée que montre son lien.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, signer } from "./ma-figurine-serveur";
import { AMIS_PAR_SCENE, JETON_MINI, MOT_MAX, estRoleMini, ideeMini, type AmiPublic, type Carnet, type FilPublic, type MessagePublic, type Montre, type RoleMini, type Souvenir, type SurprisePublique } from "./mini-clikme";
import { dossier, ecrireCarnet, imageRecue, lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { GESTES_OUVERTS, effetDe, estUnCoup, gesteMini, pourTous, rushDe, saitFaire, seFilme, type DroitCoups, type Geste, type Rush } from "./mini-gestes";
import { pouvoirDe, pouvoirsSur, seTouche, type Pouvoir } from "./mini-super";
import { clipsDuPouvoir } from "./mini-super-serveur";
import { clipsDe, clipsDuMot, filmsDuMot, oublierVols, peutEmmener, toutFaire, type Passager } from "./mini-gestes-serveur";
import { EN_HAUT_MS, SCENE_MAX, SCENE_MIN, estStyleScene, partageDuFilm, placeParDefaut, partageEnMots, type Duree, type FilmPublic, type MotDuPartage } from "./mini-film";
import { emoticones, peutEnvoyer } from "./mini-crees-serveur";
import { comprendre } from "./mini-mots";
import { adressesDuFilm, avancerFilm, creditsDe, effacerFilm, encoreLa, filmEnCours, finirFilm, libererPlateau, oublierFilms, preparerFilm, tournerFilm, type FicheFilm, type SceneDuFilm } from "./mini-film-serveur";
import { jourDeParis, sceneDuJour } from "./mini-jour";
import { venteMiniOuverte } from "./mini-achat-serveur";
import { ageDuMois } from "./mini-lettres";
import { ceQuiChange, memeMonde, mondeEnMots, MONDE_OUVERT, mondeRecu, type Monde, type MondePublic } from "./mini-monde";
import { apres, corpsDuMot, pieceEnMots, prevenirMini } from "./mini-notif-serveur";
import { motsDeLaPiece, nomDeLaPiece, type DroitFichiers, type Piece } from "./mini-pieces";
import { estScelle, reveilEnMots, type ReveilRange } from "./mini-reveil";
import { LIVE_ATTENTE_MS, liveEnMots, livePublic, type LiveRange } from "./mini-live";
import { PIECES_PAR_JOUR, droitFichiers, effacerFichier, effacerPiece, ouDeposer, piecePublique, recevoirPiece } from "./mini-pieces-serveur";
import { PLUIE_JOURS_MAX, attentionDe, dessinEnMots, pourTousLesAges, reponseEnMots, reveilArrive, type CleAttention, type Quand, type ReponseAttention, type Trait } from "./mini-attentions";
import { meteoDe } from "./meteo-serveur";
import { motInterdit } from "./mots-interdits";
import { villeSlug } from "./ville";
import { court } from "./serie-pro-semaine";
import sharp from "sharp";

type Supabase = ReturnType<typeof createAdminClient>;
export type Resultat<T> = T | { erreur: string; statut: number };
type Message = { id: string; de: string; le: string } & ({ quoi: "mot"; texte: string } | { quoi: "scene"; image: string } | { quoi: "surprise"; surprise: string } | { quoi: "demande"; role: RoleMini } | { quoi: "ami" } | { quoi: "piece"; piece: Piece } | { /** 😄 un Mini-moi inventé (`mini-crees-serveur.ts`) */ quoi: "emoticone"; mini: string; nom: string; /** ✋ le message qu'il attrape */ sur?: string } | { quoi: "geste"; geste: Geste; role: RoleMini; /** le message auquel il réagit */ sur: string; /** 🍅 lequel de ses Mini-moi l'autre a pris ça avec */ cible?: RoleMini } | { quoi: "ciel"; /** 🌤️ leur monde, en entier */ monde: Monde; /** celui d'avant */ avant: Monde | null; /** 🎭 le Mini-moi qu'il y met */ role?: RoleMini } | { quoi: "film"; /** 🎬 (`mini-film-serveur.ts`) */ film: string; titre: string; secondes: Duree; /** 🎭 leurs messages, rejoués */ scene?: SceneDuFilm } | { /** 📤 montrer ce film ailleurs */ quoi: "partage"; film: string; mot: MotDuPartage } | { /** 🌷 (`mini-attentions-serveur.ts`) */ quoi: "attention"; attention: CleAttention; role: RoleMini; mot?: string; trait?: Trait; voix?: { fichier: string; duree: number }; /** 🚶 le Mini-moi avec qui il marche */ cible?: RoleMini; /** l'autre l'a vécue, à quelle heure ; ce qu'il a répondu */ vecue?: string; oui?: boolean } | ({ quoi: "reponse" } & ReponseAttention) | ({ /** 🎙️ (`mini-live-serveur.ts`) */ quoi: "live" } & Omit<LiveRange, "le">) | ({ /** ⏰ (`mini-reveil-serveur.ts`) */ quoi: "reveil" } & ReveilRange));
/** 🚫 Ce que « Plus de gestes ici » cache. */
const estUnGeste = (m: { quoi: Message["quoi"] }) => m.quoi === "geste" || m.quoi === "emoticone";
/** `attend` : des attentions pas encore arrivées ; l'autre n'en sait rien. */
type Fil = { messages: Message[]; /** jusqu'où chacun a lu */ lu: Record<string, string>; attend?: (UneAttention & { quand: Quand })[] };
export type UneAttention = Extract<Message, { quoi: "attention" }>;
export type UnReveil = Extract<Message, { quoi: "reveil" }>;
export type UnLive = Extract<Message, { quoi: "live" }>;
type Surprise = {
  version: 1;
  de: string;
  prenomDe: string;
  le: string;
  place: "photo" | "bord";
  /** ce que dit son Mini-moi à lui */
  texte: string;
  role: RoleMini;
  pour: { id: string; prenom: string; role: RoleMini; texte: string; vue: string | null }[];
};
const FILS = "mini/_fils";
const SURPRISES = "mini/_surprises";
const AMIS_MAX = 60;
const MESSAGES_MAX = 300;
const SURPRISES_PAR_JOUR = 20;
/** (à un même ami) */
const SCENES_PAR_JOUR = 20;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const empreinte = (jeton: string) => createHash("sha256").update(`clikme-surprise:${jeton}`).digest("hex");
const nomDuFil = (a: string, b: string) => `${[a, b].sort().join("-")}.json`;

async function lireJson<T>(supabase: Supabase, d: string, nom: string): Promise<T | null> {
  const b = await depotDans(supabase, d)
    .lire(nom)
    .catch(() => null);
  try {
    const v = JSON.parse(b?.toString("utf8") || "null");
    return v && typeof v === "object" ? (v as T) : null;
  } catch {
    return null;
  }
}
const ecrire = async (supabase: Supabase, d: string, nom: string, o: unknown) => {
  if (!(await depotDans(supabase, d).ecrire(nom, Buffer.from(JSON.stringify(o)), "application/json"))) throw new Error("message refusé par le stockage");
};
export const lireFil = async (supabase: Supabase, a: string, b: string): Promise<Fil> => (await lireJson<Fil>(supabase, FILS, nomDuFil(a, b))) ?? { messages: [], lu: {} };
export const baseDesPieces = (a: string, b: string) => `${FILS}/${nomDuFil(a, b).replace(".json", "")}-p-`;
export const ecrireFil = (supabase: Supabase, a: string, b: string, f: Fil) => ecrire(supabase, FILS, nomDuFil(a, b), f);
/** Un message qui s'en va emporte son fichier. */
const effacerMessage = async (supabase: Supabase, m: Message, a: string, b: string) => {
  if (m.quoi === "film") await effacerFilm(supabase, a, b, m.film);
  if (m.quoi === "scene") await depotDans(supabase, FILS).effacer(m.image);
  if (m.quoi === "piece") await effacerPiece(supabase, m.piece);
  if ((m.quoi === "attention" || m.quoi === "reveil") && m.voix) await effacerFichier(supabase, m.voix.fichier);
};
const lireSurprise = (supabase: Supabase, jeton: string) => (JETON_MINI.test(jeton) ? lireJson<Surprise>(supabase, SURPRISES, `${empreinte(jeton)}.json`) : Promise.resolve(null));
export type SansDate<T> = T extends unknown ? Omit<T, "id" | "de" | "le"> : never;
/** Un message part. `sansBruit` : il ne prévient pas. */
export async function dire(supabase: Supabase, de: string, a: string, m: SansDate<Message>, sansBruit = false): Promise<void> {
  // (relu juste avant d'écrire : ils s'écrivent parfois en même temps)
  const f = await lireFil(supabase, de, a);
  const le = new Date().toISOString();
  // (🌷 « Quand il m'écrira » : il vient d'écrire, elles arrivent juste après)
  const venues = m.quoi === "mot" || m.quoi === "piece" ? (f.attend ?? []).filter((x) => x.de === a && x.quand === "ecrit") : [];
  const messages = [...f.messages, { id: nouvelId(10), de, le, ...m }, ...venues.map((x, k) => arrivee(x, Date.parse(le) + 1 + k))];
  // (leur monde reste, même quand le message qui l'a posé devient vieux)
  const monde = messages.findLastIndex((x) => x.quoi === "ciel");
  const garde = (_: Message, k: number) => k === monde || k >= messages.length - MESSAGES_MAX;
  for (const x of messages.filter((y, k) => !garde(y, k))) await effacerMessage(supabase, x, de, a);
  await ecrire(supabase, FILS, nomDuFil(de, a), { ...f, messages: messages.filter(garde), lu: { ...f.lu, [de]: le }, ...(venues.length ? { attend: f.attend?.filter((x) => !venues.includes(x)) } : {}) });
  if (sansBruit) return;
  apres(async () => {
    // (« Plus de gestes ici » : il n'en voit plus, on ne l'en prévient pas non plus)
    if (estUnGeste(m) && (await lireCarnet(supabase, a))?.sansGestes?.includes(de)) return;
    const auteur = await lireCarnet(supabase, de);
    if (auteur) await prevenirMini(supabase, a, { ...motDeLaNotif(m, auteur.prenom), url: `/m#fil-${de}`, tag: `fil-${de}`, prenom: auteur.prenom, ...(m.quoi === "live" ? { ttl: LIVE_ATTENTE_MS / 1000 } : {}) });
  });
}
const arrivee = ({ quand: _, ...m }: NonNullable<Fil["attend"]>[number], le: number): Message => ({ ...m, le: new Date(le).toISOString() });
/** 🌷 Les attentions que son ami lui a préparées arrivent, si c'est le moment (il ouvre ClikMe : c'est là qu'on regarde). */
async function livrer(supabase: Supabase, c: Carnet, ami: string): Promise<Fil> {
  const f = await lireFil(supabase, c.id, ami);
  const siennes = (f.attend ?? []).filter((x) => x.de === ami && x.quand !== "ecrit");
  if (!siennes.length) return f;
  const temps = siennes.some((x) => x.quand === "pluie") ? await meteoDe(supabase, villeSlug(c.ville)).catch(() => null) : null;
  const pleut = temps?.cle === "pluie" || temps?.cle === "orage";
  const venues = siennes.filter((x) => (x.quand === "reveil" ? reveilArrive(x.le) : pleut || Date.now() - Date.parse(x.le) > PLUIE_JOURS_MAX * 86_400_000));
  if (!venues.length) return f;
  const suite: Fil = { ...f, messages: [...f.messages, ...venues.map((x, k) => arrivee(x, Date.now() + k))], attend: f.attend?.filter((x) => !venues.includes(x)) };
  await ecrireFil(supabase, c.id, ami, suite);
  return suite;
}
/** 🔔 Ce que dit la notification (tout message passe par `dire`, donc prévient). */
function motDeLaNotif(m: SansDate<Message>, prenom: string): { titre: string; corps: string } {
  if (m.quoi === "mot") return { titre: prenom, corps: corpsDuMot(m.texte) };
  if (m.quoi === "piece") return pieceEnMots(prenom, m.piece.quoi);
  if (m.quoi === "scene") return pieceEnMots(prenom, "joue");
  if (m.quoi === "surprise") return { titre: `${prenom} t’a fait une surprise`, corps: "Touche pour l’ouvrir." };
  if (m.quoi === "demande") return { titre: `${prenom} voudrait jouer avec un de tes Mini-moi`, corps: "Touche pour lui répondre." };
  if (m.quoi === "geste") return { titre: `${prenom} ${gesteMini(m.geste)?.lui ?? "a réagi"}${m.geste === "tomate" ? " 🍅" : ""}`, corps: "Touche pour voir." };
  if (m.quoi === "emoticone") return { titre: `${prenom} t’envoie : ${m.nom}`, corps: "Touche pour voir." };
  if (m.quoi === "film") return { titre: `${prenom} a ${m.scene ? "transformé vos messages en scène" : "fait un film de vous deux"}`, corps: m.titre };
  if (m.quoi === "partage") return { titre: `${prenom} ${partageEnMots(false, m.mot)}`, corps: m.mot === "demande" ? "Touche pour lui répondre." : "Touche pour voir." };
  if (m.quoi === "ciel") return { titre: `${prenom} ${mondeEnMots(false, ceQuiChange(m.avant, m.monde), m.role)}`, corps: "Touche pour voir." };
  if (m.quoi === "attention") return { titre: `${prenom} ${attentionDe(m.attention)!.lui}`, corps: "Touche pour l’ouvrir." };
  if (m.quoi === "reponse") return { titre: `${prenom} ${reponseEnMots(false, m.oui, m.attention)}`, corps: m.mot || "Touche pour lui écrire." };
  if (m.quoi === "live") return { titre: `${prenom} te propose un live`, corps: "Touche pour lui parler, avec ton Mini-moi." };
  if (m.quoi === "reveil") return { titre: `${prenom} te réveille demain`, corps: "Règle ton réveil : son mot t’attend." };
  // (un nouveau message doit avoir ses mots à lui, ci-dessus)
  m satisfies { quoi: "ami" };
  return { titre: `${prenom} et toi, vous êtes amis`, corps: "Touche pour lui écrire." };
}

/** 📬 Ce qu'ils s'étaient dit par un lien, avant d'être amis : leur conversation commence avec. */
export async function reprendreLesMots(supabase: Supabase, a: string, b: string, mots: { de: string; le: string; texte: string; piece?: Piece; ciel?: { monde: Monde; avant: Monde | null; role?: RoleMini }; geste?: { geste: Geste; role: RoleMini }; attention?: Omit<UneAttention, "id" | "de" | "le" | "quoi"> & { quand?: Quand }; reponse?: ReponseAttention }[]): Promise<void> {
  const f = await lireFil(supabase, a, b);
  // (🌷 celles qui attendaient leur moment l'attendent encore)
  const attend = mots.flatMap(({ de, le, attention: x }) => (x?.quand ? [{ id: nouvelId(10), de, le, quoi: "attention" as const, ...x, quand: x.quand }] : []));
  const messages: Message[] = [...mots.filter((m) => !m.attention?.quand).map((m) => ({ id: nouvelId(10), de: m.de, le: m.le, ...(m.attention ? { quoi: "attention" as const, ...m.attention } : m.reponse ? { quoi: "reponse" as const, ...m.reponse } : m.piece ? { quoi: "piece" as const, piece: m.piece } : m.ciel ? { quoi: "ciel" as const, ...m.ciel } : m.geste ? { quoi: "geste" as const, geste: m.geste.geste, role: m.geste.role, sur: "" } : { quoi: "mot" as const, texte: m.texte }) })), ...f.messages].sort((x, y) => x.le.localeCompare(y.le));
  await ecrire(supabase, FILS, nomDuFil(a, b), { ...f, messages: messages.slice(-MESSAGES_MAX), lu: { ...f.lu, [a]: new Date().toISOString() }, ...(attend.length ? { attend: [...(f.attend ?? []), ...attend] } : {}) });
}

// ─── devenir amis, ne plus l'être ────────────────────────────────────────────────────────────────────────────────────────

export const sontAmis = (c: Carnet, id: string) => Boolean(c.amis?.some((a) => a.id === id));
/** 🤝 Écrit dans les deux carnets ; rend le sien à jour. */
export async function devenirAmis(supabase: Supabase, c: Carnet, id: string): Promise<Carnet> {
  const autre = c.id === id ? null : await lireCarnet(supabase, id);
  if (!autre) return c;
  const le = new Date().toISOString();
  const avec = (x: Carnet, y: Carnet): Carnet => (sontAmis(x, y.id) || (x.amis?.length ?? 0) >= AMIS_MAX ? x : { ...x, amis: [...(x.amis ?? []), { id: y.id, prenom: y.prenom, le }] });
  const [moi, lui] = [avec(c, autre), avec(autre, c)];
  if (lui !== autre) {
    await ecrireCarnet(supabase, lui);
    await dire(supabase, c.id, autre.id, { quoi: "ami" });
  }
  if (moi !== c) await ecrireCarnet(supabase, moi);
  return moi;
}
/** 🚪 Ne plus être amis : leurs messages et leurs surprises disparaissent des deux côtés. */
export async function quitterAmi(supabase: Supabase, c: Carnet, id: unknown): Promise<Carnet> {
  const a = c.amis?.find((x) => x.id === id);
  if (!a) return c;
  const f = await lireFil(supabase, c.id, a.id);
  for (const m of [...f.messages, ...(f.attend ?? [])]) {
    if (m.quoi === "surprise") await detruireSurprise(supabase, m.surprise);
    await effacerMessage(supabase, m, c.id, a.id);
  }
  await oublierFilms(supabase, c.id, a.id);
  await depotDans(supabase, FILS)
    .effacer(nomDuFil(c.id, a.id))
    .catch(() => undefined);
  // (et les vols où l'on voit l'autre)
  await Promise.all([oublierVols(supabase, c.id, a.id), oublierVols(supabase, a.id, c.id)]);
  const autre = await lireCarnet(supabase, a.id);
  if (autre) await ecrireCarnet(supabase, { ...autre, amis: autre.amis?.filter((x) => x.id !== c.id) });
  // (relu : ses souvenirs de surprises viennent d'être retirés)
  const frais = (await lireCarnet(supabase, c.id)) ?? c;
  const carnet = { ...frais, amis: frais.amis?.filter((x) => x.id !== a.id) };
  await ecrireCarnet(supabase, carnet);
  return carnet;
}
/** 🗑️ « Tout effacer » : il quitte tous ses amis. */
export async function oublierAmis(supabase: Supabase, c: Carnet): Promise<void> {
  let x = c;
  for (const a of c.amis ?? []) x = await quitterAmi(supabase, x, a.id);
}

// ─── prêter ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 🤲 Un Mini-moi prêté à ses amis, ou repris (rien n'est prêté tant qu'il ne l'a pas dit). */
export async function preter(supabase: Supabase, c: Carnet, role: unknown, oui: boolean): Promise<Resultat<{ carnet: Carnet }>> {
  if (!estRoleMini(role) || !c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (c.roles[role]?.par === "essai") return { erreur: "Il n’est pas encore à toi.", statut: 400 };
  const pretes = (c.pretes ?? []).filter((r) => r !== role);
  const carnet = { ...c, pretes: oui ? [...pretes, role] : pretes };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
/** ✋ « Tu me prêtes ton Démon ? » (une fois par rôle, tant qu'il n'a pas répondu en le prêtant). */
export async function demanderRole(supabase: Supabase, c: Carnet, ami: unknown, role: unknown): Promise<Resultat<{ ok: true }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a || !estRoleMini(role)) return { erreur: "Ton ami n’est plus là.", statut: 404 };
  const f = await lireFil(supabase, c.id, a.id);
  if (!f.messages.some((m) => m.quoi === "demande" && m.de === c.id && m.role === role)) await dire(supabase, c.id, a.id, { quoi: "demande", role });
  return { ok: true };
}

// ─── ce qu'il voit ───────────────────────────────────────────────────────────────────────────────────────────────────────

const sonImage = (supabase: Supabase, x: Carnet, cle: RoleMini) => signer(supabase, `${dossier(x.id)}/roles/${cle}/mini.webp`, 86_400).catch(() => "");
const imagesPretees = (supabase: Supabase, x: Carnet) => Promise.all((x.pretes ?? []).filter((r) => x.roles[r]).map(async (cle) => ({ cle, image: await sonImage(supabase, x, cle) })));
/** 🎭 Le Mini-moi sous lequel `x` se montre ici : le dernier qu'il y a mis lui-même (en changeant leur ciel, ou par un geste) ; sinon un de ceux qu'il prête, et d'abord celui qu'il joue. */
export function roleMontre(f: Fil, x: Carnet): RoleMini | null {
  const m = f.messages.findLast((y) => y.de === x.id && (y.quoi === "geste" || (y.quoi === "ciel" && y.role)) && x.roles[(y as { role: RoleMini }).role]);
  if (m && "role" in m && m.role) return m.role;
  const pretes = (x.pretes ?? []).filter((r) => x.roles[r]);
  return pretes.includes(x.role) ? x.role : (pretes[0] ?? null);
}
async function montre(supabase: Supabase, f: Fil, x: Carnet | null): Promise<Montre | null> {
  const role = x && roleMontre(f, x);
  return x && role ? { role, image: await sonImage(supabase, x, role) } : null;
}
/** 👯 Ses amis : ce qu'ils prêtent, le dernier message, la surprise qui l'attend. */
export async function amisPublics(supabase: Supabase, c: Carnet): Promise<AmiPublic[]> {
  const tous = await Promise.all(
    (c.amis ?? []).map(async (a): Promise<AmiPublic | null> => {
      const [x, f] = await Promise.all([lireCarnet(supabase, a.id), livrer(supabase, c, a.id)]);
      if (!x) return null;
      const prets = await imagesPretees(supabase, x);
      const vus = c.sansGestes?.includes(a.id) ? f.messages.filter((y) => !estUnGeste(y)) : f.messages;
      const m = vus.at(-1);
      const nouveaux = vus.filter((y) => y.de !== c.id && y.le > (f.lu[c.id] ?? ""));
      let surprise: string | null = null;
      for (const y of f.messages) {
        if (y.quoi !== "surprise" || y.de === c.id || surprise) continue;
        if ((await lireSurprise(supabase, y.surprise))?.pour.some((p) => p.id === c.id && !p.vue)) surprise = y.surprise;
      }
      // (une surprise que son ami vient de voir : c'est une nouvelle aussi)
      const vues: string[] = [];
      for (const y of f.messages) if (y.quoi === "surprise" && y.de === c.id && ((await lireSurprise(supabase, y.surprise))?.pour.find((p) => p.id === a.id)?.vue ?? "") > (f.lu[c.id] ?? "")) vues.push(y.surprise);
      return {
        id: a.id,
        prenom: x.prenom,
        prets,
        montre: await montre(supabase, f, x),
        fermes: (Object.keys(x.roles) as RoleMini[]).filter((r) => !x.pretes?.includes(r)),
        dernier: m ? { quoi: m.quoi, texte: m.quoi === "mot" ? m.texte : m.quoi === "emoticone" ? m.nom : m.quoi === "ciel" ? mondeEnMots(m.de === c.id, ceQuiChange(m.avant, m.monde), m.role) : m.quoi === "film" ? (m.scene ? "Vos messages, en scène" : "Un film de vous deux") : m.quoi === "partage" ? partageEnMots(m.de === c.id, m.mot) : m.quoi === "live" ? liveEnMots({ moi: m.de === c.id, ...livePublic(m) }, x.prenom) : m.quoi === "reveil" ? reveilEnMots(m.de === c.id, estScelle(m), x.prenom) : m.quoi === "attention" ? attentionDe(m.attention)![m.de === c.id ? "moi" : "lui"] : m.quoi === "reponse" ? reponseEnMots(m.de === c.id, m.oui, m.attention) : m.quoi === "piece" ? nomDeLaPiece(m.piece.quoi) : m.quoi === "geste" ? (gesteMini(m.geste)?.[m.de === c.id ? "moi" : "lui"] ?? "") : "", role: m.quoi === "demande" ? m.role : null, moi: m.de === c.id, le: m.le } : null,
        nouveaux: nouveaux.length + vues.length,
        surprise,
        reveil: f.messages.some((y) => y.quoi === "reveil" && y.de === a.id && estScelle(y)),
        vue: vues.at(-1) ?? null,
      };
    }),
  );
  return tous.filter((a) => a !== null).sort((a, b) => (b.dernier?.le ?? "").localeCompare(a.dernier?.le ?? ""));
}

/** Une surprise, vue par lui : son image seulement s'il a le droit de la voir. */
async function surprisePublique(supabase: Supabase, jeton: string, c: Carnet): Promise<SurprisePublique | null> {
  const x = await lireSurprise(supabase, jeton);
  const moi = x?.pour.find((p) => p.id === c.id);
  if (!x || (x.de !== c.id && !moi)) return null;
  const tousVus = x.pour.every((p) => p.vue);
  const visible = moi ? Boolean(moi.vue) : tousVus;
  const image = await signer(supabase, `${SURPRISES}/${empreinte(jeton)}${visible ? "" : "-flou"}.jpg`, 86_400).catch(() => "");
  return { jeton, de: x.de === c.id ? "" : x.prenomDe, ami: x.de === c.id ? "" : x.de, pour: x.pour.map((p) => ({ prenom: p.prenom, vue: Boolean(p.vue) })), le: x.le, visible, image, texte: visible ? (moi ?? x).texte : "" };
}
/** 💬 Leur conversation (l'ouvrir, c'est l'avoir lue). */
export async function filPublic(supabase: Supabase, c: Carnet, ami: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return { erreur: "Ton ami n’est plus là.", statut: 404 };
  const tourne = await filmQuiSeTourne(supabase, c, a.id);
  const f = await livrer(supabase, c, a.id);
  if (f.messages.length) await ecrire(supabase, FILS, nomDuFil(c.id, a.id), { ...f, lu: { ...f.lu, [c.id]: new Date().toISOString() } });
  const autre = await lireCarnet(supabase, a.id);
  const fichiers = droitsEntre(c, autre);
  const [mien, lui] = await Promise.all([c, autre].map((x) => montre(supabase, f, x)));
  const sansGestes = Boolean(c.sansGestes?.includes(a.id));
  const gestes = new Map([c.id, a.id].map((id) => [id, clipsDe(supabase, id)] as const));
  const appris = new Map<string, ReturnType<typeof clipsDuPouvoir>>();
  const sesPouvoirs = (id: string, p: Pouvoir) => appris.get(`${id}-${p}`) ?? appris.set(`${id}-${p}`, clipsDuPouvoir(supabase, id, p)).get(`${id}-${p}`)!;
  const dernierFilm = f.messages.findLastIndex((m) => m.quoi === "film");
  // (il laisse la place après un jour, ou dès que l'un des deux change le ciel)
  const enHaut = dernierFilm >= 0 && Date.now() - Date.parse(f.messages[dernierFilm].le) < EN_HAUT_MS && !f.messages.slice(dernierFilm + 1).some((m) => m.quoi === "ciel");
  const leFilm = async (m: Extract<Message, { quoi: "film" }>): Promise<FilmPublic> => ({ id: m.film, moi: m.de === c.id, etat: "pret", titre: m.titre, secondes: m.secondes, ...(await adressesDuFilm(supabase, c.id, a.id, m.film)), le: m.le, enHaut: enHaut && m === f.messages[dernierFilm], neuf: m.de !== c.id && m.le > (f.lu[c.id] ?? ""), partage: partageDe(f, c.id, m.film), ...(m.scene ? { bulles: m.scene.mots.map(({ de, ...x }) => ({ a: 0, ...placeParDefaut(de === m.de), ...x, moi: de === c.id })) } : {}) });
  const monde = mondeDe(f, c.id);
  const poseLe = f.messages.findLast((m) => m.quoi === "ciel")?.le ?? "2020-01-01";
  const attention = async (m: UneAttention, base: { id: string; moi: boolean; le: string }, quand?: Quand): Promise<MessagePublic> => {
    const rien = { ...base, quoi: "attention" as const, attention: m.attention, mot: "", trait: [], voix: "", vecue: Boolean(m.vecue), oui: m.oui, quand };
    if (!base.moi && fichiers !== "oui" && !pourTousLesAges(m.attention)) return { ...rien, ferme: fichiers };
    const autreId = base.moi ? a.id : c.id;
    const pas = (id: string, role?: RoleMini) => (role ? gestes.get(id)!(role, "marche", m.le).then((x) => x.clip) : Promise.resolve(""));
    const [voix, marche] = await Promise.all([m.voix ? signer(supabase, m.voix.fichier, 86_400).catch(() => "") : "", m.attention === "balade" ? Promise.all([pas(m.de, m.role), pas(autreId, m.cible)]) : undefined]);
    return { ...rien, mot: m.mot ?? "", trait: m.trait ?? [], voix, marche };
  };
  const emoticone = emoticones(supabase, c);
  const messages = await Promise.all(
    (sansGestes ? f.messages.filter((m) => !estUnGeste(m)) : f.messages).slice(-60).map(async (m): Promise<MessagePublic> => {
      const base = { id: m.id, moi: m.de === c.id, le: m.le };
      if (m.quoi === "surprise") return { ...base, quoi: "surprise", surprise: await surprisePublique(supabase, m.surprise, c) };
      if (m.quoi === "scene") return { ...base, quoi: "scene", image: await signer(supabase, `${FILS}/${m.image}`, 86_400).catch(() => "") };
      if (m.quoi === "piece") return { ...base, quoi: "piece", piece: await piecePublique(supabase, m.piece, { mienne: base.moi, fichiers, auteur: m.de, face: (base.moi ? lui : mien)?.image ?? "" }) };
      if (m.quoi === "demande") return { ...base, quoi: "demande", role: m.role };
      if (m.quoi === "film") return { ...base, quoi: "film", film: await leFilm(m) };
      if (m.quoi === "partage") return { ...base, quoi: "partage", mot: m.mot, attend: !base.moi && m.mot === "demande" && f.messages.findLast((x) => x.quoi === "partage" && x.film === m.film) === m, film: m.film };
      if (m.quoi === "ciel") return { ...base, quoi: "ciel", change: ceQuiChange(m.avant, m.monde), fond: m.monde.fond, role: m.role };
      if (m.quoi === "emoticone") return { ...base, quoi: "emoticone", nom: m.nom, sur: m.sur, emoticone: base.moi || fichiers === "oui" ? await emoticone(m.mini) : null, ferme: !base.moi && fichiers !== "oui" ? fichiers : undefined, neuf: !base.moi && m.le > (f.lu[c.id] ?? "") };
      if (m.quoi === "geste") {
        const pouvoir = pouvoirDe(m.geste);
        if (pouvoir) {
          const [clips, image] = await Promise.all([sesPouvoirs(m.de, pouvoir), signer(supabase, `${dossier(m.de)}/roles/${m.role}/mini.webp`, 86_400).catch(() => "")]);
          return { ...base, quoi: "geste", geste: m.geste, role: m.role, sur: m.sur, image, clip: clips?.envolee ?? "", attend: false, neuf: !base.moi && m.le > (f.lu[c.id] ?? ""), ...(clips ? { pouvoir: clips } : {}) };
        }
        const un = async (id: string, role: RoleMini, quoi: Rush | null, avec?: Passager) => {
          const [clip, image] = await Promise.all([quoi ? gestes.get(id)!(role, quoi, m.le, avec) : { clip: "", attend: false }, signer(supabase, `${dossier(id)}/roles/${role}/mini.webp`, 86_400).catch(() => "")]);
          return { ...clip, image };
        };
        const quoi = m.cible ? effetDe(m.geste, m.cible) : null;
        const sien = m.cible && { id: m.de === c.id ? a.id : c.id, role: m.cible };
        // (le vol : les deux sont dans la même vidéo)
        const [x, y] = await Promise.all([un(m.de, m.role, seFilme(m.geste) ? rushDe(m.geste) : null, quoi === "envol" ? sien : undefined), quoi && sien ? un(sien.id, sien.role, quoi === "envol" ? null : quoi) : null]);
        // (il se joue quand les deux sont là : son geste, et ce que l'autre reçoit)
        const attend = x.attend || Boolean(x.clip && y?.attend);
        return { ...base, quoi: "geste", geste: m.geste, role: m.role, sur: m.sur, image: x.image, clip: attend ? "" : x.clip, attend, neuf: !base.moi && m.le > (f.lu[c.id] ?? ""), ...(quoi && y ? { effet: { quoi, image: y.image, clip: y.clip } } : {}) };
      }
      if (m.quoi === "attention") return attention(m, base);
      if (m.quoi === "reponse") return { ...base, quoi: "reponse", attention: m.attention, oui: m.oui, mot: m.mot };
      if (m.quoi === "live") return { ...base, quoi: "live", ...livePublic(m) };
      if (m.quoi === "reveil") {
        const scelle = estScelle(m);
        // (⏰ celui qui dort sait qu'un mot l'attend, jamais ce qu'il dit)
        const voit = base.moi || !scelle;
        const ferme = m.voix && !base.moi && fichiers !== "oui" ? fichiers : undefined;
        return { ...base, quoi: "reveil", role: m.role, etat: scelle ? "scelle" : "ouvert", mot: voit ? (m.mot ?? "") : "", voix: voit && m.voix && !ferme ? await signer(supabase, m.voix.fichier, 86_400).catch(() => "") : "", duree: m.voix?.duree ?? 0, encore: Boolean(m.encore), debout: Boolean(m.debout), ferme };
      }
      return m.quoi === "mot" ? { ...base, quoi: "mot", texte: m.texte } : { ...base, quoi: "ami" };
    }),
  );
  const mot = f.messages.findLast((m) => m.quoi === "mot");
  const jouer = async (id: string, x: Montre | null) => (x && mot ? clipsDuMot(supabase, id, x.role, mot.texte, mot.de === id) : { clips: {}, attend: false });
  const [duMien, duSien] = sansGestes ? [] : await Promise.all([jouer(c.id, mien), jouer(a.id, lui)]);
  const duMot = mot && duMien && duSien ? { mot: mot.id, mien: duMien.clips, lui: duSien.clips, attend: duMien.attend || duSien.attend } : null;
  // (celles qu'il a préparées, et qui attendent leur moment : lui seul les voit)
  messages.push(...(await Promise.all((f.attend ?? []).filter((m) => m.de === c.id).map((m) => attention(m, { id: m.id, moi: true, le: m.le }, m.quand)))));
  return { fil: { duMot, ami: a.id, prenom: a.prenom, lui, mien: mien?.role ?? null, messages, pluie: Boolean(autre?.ville && villeSlug(autre.ville)), fichiers, live: { droit: fichiers, canal: fichiers === "oui" ? canalDuFil(c.id, a.id) : "" }, coups: coupsEntre(c, fichiers), sansGestes, monde, ciel: MONDE_OUVERT, film: tourne ?? messages.findLast((m) => m.quoi === "film")?.film ?? null, studio: MONDE_OUVERT ? { droit: fichiers, ...(await creditsDe(supabase, c)), vente: venteMiniOuverte() } : null, jour: MONDE_OUVERT && !enHaut && !monde?.neuf && Date.now() - Date.parse(poseLe) > EN_HAUT_MS ? sceneDuJour(c.id, a.id, jourDeParis()) : null } };
}
/** 🎬 Le film qui se tourne, vu par celui qui l'a demandé (l'autre aura la surprise). Resté en route, il avance ou il est remboursé ici. */
async function filmQuiSeTourne(supabase: Supabase, c: Carnet, ami: string): Promise<FilmPublic | null> {
  let x = await filmEnCours(supabase, c.id, ami);
  // (son tournage s'en occupe pendant cinq minutes ; après, il est à nous)
  if (x && (x.etat !== "tourne" || Date.now() - Date.parse(x.le) > SEUL_MS)) x = await avancerFilm(supabase, x);
  if (x?.etat === "pret" && (await annoncerFilm(supabase, x))) return null;
  // (« pret », pas encore annoncé : pour lui, il se tourne toujours)
  return x && x.etat !== "rate" && x.de === c.id ? { id: x.id, moi: true, etat: "tourne", titre: "", secondes: x.secondes, adresse: "", affiche: "", le: x.le, enHaut: false, neuf: false } : null;
}
const SEUL_MS = 5 * 60_000;
/** 🎬 Il est prêt : il entre dans leur conversation, une seule fois (`false` : quelqu'un d'autre s'en occupe). */
async function annoncerFilm(supabase: Supabase, x: FicheFilm): Promise<boolean> {
  if (!(await finirFilm(supabase, x))) return false;
  // (entre-temps, ils ne sont plus amis : personne ne le verra)
  if (!(await encoreLa(supabase, x))) await effacerFilm(supabase, x.de, x.a, x.id);
  else {
    // (il a été payé : on vérifie qu'une écriture au même instant ne l'a pas fait disparaître)
    for (let k = 0; k < 3; k++) {
      await dire(supabase, x.de, x.a, { quoi: "film", film: x.id, titre: x.titre, secondes: x.secondes, ...(x.scene ? { scene: x.scene } : {}) }, k > 0);
      await new Promise((ok) => setTimeout(ok, 700));
      if ((await lireFil(supabase, x.de, x.a)).messages.some((m) => m.quoi === "film" && m.film === x.id)) break;
    }
  }
  await libererPlateau(supabase, x);
  return true;
}
/** 🎬 Un film de tous les deux. `tourner` : le tournage, à lancer quand la réponse est partie. */
export async function demanderFilm(supabase: Supabase, c: Carnet, ami: unknown, o: { idee: unknown; /** 🔍 en haute qualité */ haute: boolean; /** 🎭 les messages à rejouer, et le genre */ scene?: { messages: unknown; style: unknown }; origine: string }): Promise<Resultat<{ fil: FilPublic; tourner: () => Promise<void> }>> {
  const a = c.amis?.find((x) => x.id === ami);
  const x = a && (await lireCarnet(supabase, a.id));
  if (!a || !x) return PLUS_LA;
  if (!MONDE_OUVERT) return { erreur: "Pas encore ouvert.", statut: 409 };
  if (droitsEntre(c, x) !== "oui") return { erreur: "Ici, les films ne sont pas possibles.", statut: 403 };
  if (!c.roles[c.role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (!Object.keys(x.roles).length) return { erreur: `${a.prenom} n’a pas encore de Mini-moi.`, statut: 409 };
  // (son visage n'y joue que s'il le prête ; la demande part, rien n'est pris)
  const cible = x.pretes?.includes(x.role) && x.roles[x.role] ? x.role : x.pretes?.find((r) => x.roles[r]);
  if (!cible) {
    await demanderRole(supabase, c, a.id, x.roles[x.role] ? x.role : Object.keys(x.roles)[0]);
    return { erreur: `Il faut son Mini-moi. ${a.prenom} a reçu ta demande.`, statut: 409 };
  }
  const f = await lireFil(supabase, c.id, a.id);
  const scene = o.scene && scenePossible(f, o.scene);
  if (scene && "erreur" in scene) return scene;
  const r = await preparerFilm(supabase, c, x, cible, scene ? { idee: "", haute: o.haute, scene } : { idee: o.idee, haute: o.haute });
  if ("erreur" in r) return r;
  const deja = f.messages.flatMap((m) => (m.quoi === "film" ? [m.titre] : [])).slice(-6);
  const lieu = f.messages.findLast((m) => m.quoi === "ciel");
  const tourner = async () => {
    const fini = await tournerFilm(supabase, r.film, { lieu: lieu?.quoi === "ciel" ? lieu.monde.fond : "", deja, origine: o.origine });
    if (fini.etat === "pret") await annoncerFilm(supabase, fini);
  };
  const suite = await filPublic(supabase, c, a.id);
  return "erreur" in suite ? suite : { fil: suite.fil, tourner };
}
/** 🎭 Les messages qu'il a choisis, relus dans leur conversation (jamais ceux que le téléphone raconte), dans leur ordre. */
function scenePossible(f: Fil, o: { messages: unknown; style: unknown }): SceneDuFilm | { erreur: string; statut: number } {
  const ids = new Set(Array.isArray(o.messages) ? o.messages : []);
  const mots = f.messages.flatMap((m) => (m.quoi === "mot" && ids.has(m.id) ? [{ de: m.de, texte: m.texte }] : []));
  if (!estStyleScene(o.style)) return { erreur: "Choisis un genre.", statut: 400 };
  if (mots.length !== ids.size || mots.length < SCENE_MIN || mots.length > SCENE_MAX) return { erreur: `Choisis de ${SCENE_MIN} à ${SCENE_MAX} messages.`, statut: 400 };
  // (un deuil, une rupture, une détresse : on n'en rit pas, et rien n'est pris ; « c'était un accident » n'est que l'excuse de toutes les disputes)
  if (mots.some((m) => comprendre(m.texte.replace(/c.(?:é|e)tait (?:juste )?un accident/i, "pardon")) === "grave")) return { erreur: "Pas de scène avec ces mots-là. Ils comptent trop.", statut: 400 };
  return { style: o.style, mots };
}
const partageDe = (f: Fil, moi: string, film: string) => partageDuFilm(f.messages.flatMap((m) => (m.quoi === "partage" && m.film === film ? [{ moi: m.de === moi, mot: m.mot }] : [])));
/** 📤 Montrer leur film ailleurs : il le demande, ou répond à l'autre. */
export async function partagerFilm(supabase: Supabase, c: Carnet, ami: unknown, film: unknown, oui: boolean): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  const f = await lireFil(supabase, c.id, a.id);
  if (typeof film !== "string" || !f.messages.some((m) => m.quoi === "film" && m.film === film)) return { erreur: "Ce film n’est plus là.", statut: 404 };
  const la = partageDe(f, c.id, film);
  if (la === "refuse") return { erreur: `${a.prenom} préfère le garder pour vous deux.`, statut: 409 };
  // (deux touchers de suite : une seule demande)
  const mot = !oui ? (la === "demander" ? null : "non") : la === "repondre" ? "oui" : la === "demander" ? "demande" : null;
  if (mot) await dire(supabase, c.id, a.id, { quoi: "partage", film, mot });
  return filPublic(supabase, c, a.id);
}
/** 🌤️ Leur monde : le dernier que l'un des deux a posé. */
function mondeDe(f: Fil, moi: string): MondePublic | null {
  const m = f.messages.findLast((x) => x.quoi === "ciel");
  return m?.quoi === "ciel" ? { id: m.id, moi: m.de === moi, neuf: m.de !== moi && m.le > (f.lu[moi] ?? ""), la: m.monde, avant: m.avant } : null;
}
/** 🌤️ Il change leur ciel, pose ou retire une attention. Encore à lui, sans rien entre les deux : une seule ligne dans la conversation, et son ami n'est prévenu qu'une fois. */
export async function changerMonde(supabase: Supabase, c: Carnet, ami: unknown, recu: unknown, voulu?: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  if (!MONDE_OUVERT) return { erreur: "Pas encore ouvert.", statut: 409 };
  const monde = mondeRecu(recu, court);
  if (monde.mot && motInterdit(monde.mot)) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  const f = await lireFil(supabase, c.id, a.id);
  const m = f.messages.findLast((x) => x.quoi === "ciel");
  const la = m?.quoi === "ciel" ? m.monde : null;
  // (🎭 il y met un autre de ses Mini-moi ; sans rien dire : celui qu'on y voyait déjà)
  const vuAvant = roleMontre(f, c);
  const role = estRoleMini(voulu) && c.roles[voulu] ? voulu : undefined;
  if (memeMonde(la, monde) && (!role || role === vuAvant)) return filPublic(supabase, c, a.id);
  const aussitot = m?.quoi === "ciel" && m.de === c.id && m === f.messages.at(-1) ? m : null;
  if (aussitot) await ecrire(supabase, FILS, nomDuFil(c.id, a.id), { ...f, messages: f.messages.filter((x) => x !== aussitot) });
  // (il a remis comme avant, sans que l'autre ait rien vu : il ne s'est rien passé)
  const vu = !aussitot || (f.lu[a.id] ?? "") > aussitot.le;
  // (il retouche le ciel juste après : le Mini-moi qu'il venait d'y mettre reste)
  const garde = role ?? aussitot?.role;
  const sans = aussitot ? roleMontre({ ...f, messages: f.messages.filter((x) => x !== aussitot) }, c) : vuAvant;
  if (aussitot && !vu && memeMonde(aussitot.avant, monde) && (!garde || garde === sans)) return filPublic(supabase, c, a.id);
  await dire(supabase, c.id, a.id, { quoi: "ciel", monde, avant: aussitot && !vu ? aussitot.avant : la, role: garde }, !vu);
  return filPublic(supabase, c, a.id);
}
export const coupsEntre = (c: Carnet, fichiers: DroitFichiers): DroitCoups => (fichiers !== "oui" ? fichiers : toutFaire(c) ? "oui" : "payer");
export const droitsEntre = (c: Carnet, autre: Carnet | null): DroitFichiers => droitFichiers(ageDuMois(c.naissance), ageDuMois(autre?.naissance));
/** 🎙️ Où leurs deux téléphones se font signe (« regarde, il y a du nouveau ») : personne d'autre ne peut deviner cette adresse. */
const canalDuFil = (a: string, b: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "essai").update(`clikme-fil:${nomDuFil(a, b)}`).digest("base64url").slice(0, 32);
export const PLUS_LA = { erreur: "Ton ami n’est plus là.", statut: 404 };
/** 📤 Où déposer sa vidéo, avant de l'envoyer à son ami. */
export async function deposerChezAmi(supabase: Supabase, c: Carnet, ami: unknown, type: unknown) {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  if (droitsEntre(c, await lireCarnet(supabase, a.id)) !== "oui") return { erreur: "Ici, seulement des mots et des scènes.", statut: 403 };
  return ouDeposer(supabase, baseDesPieces(c.id, a.id), type);
}
/** 📎 Une photo, une vidéo, sa voix ou une scène, à son ami. */
export async function envoyerPiece(supabase: Supabase, c: Carnet, ami: unknown, piece: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  const jour = new Date().toISOString().slice(0, 10);
  if ((await lireFil(supabase, c.id, a.id)).messages.filter((m) => m.quoi === "piece" && m.de === c.id && m.le.startsWith(jour)).length >= PIECES_PAR_JOUR) return { erreur: "Vous avez beaucoup partagé ! La suite demain.", statut: 429 };
  const r = await recevoirPiece(supabase, { base: baseDesPieces(c.id, a.id), piece, carnet: c, fichiers: droitsEntre(c, await lireCarnet(supabase, a.id)), mots: (t) => (motInterdit(t) ? "Pas ce mot-là. Trouve mieux !" : "") });
  if ("erreur" in r) return r;
  await dire(supabase, c.id, a.id, { quoi: "piece", piece: r.piece });
  return filPublic(supabase, c, a.id);
}
/** 🙈 L'un des deux la retire : elle disparaît pour les deux. */
export async function retirerPiece(supabase: Supabase, c: Carnet, ami: unknown, message: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  const f = await lireFil(supabase, c.id, a.id);
  // (🌷 pas encore arrivée : il change d'avis, l'autre n'en saura rien)
  const prevue = f.attend?.find((x) => x.id === message && x.de === c.id);
  if (prevue) {
    await ecrireFil(supabase, c.id, a.id, { ...f, attend: f.attend?.filter((x) => x !== prevue) });
    await effacerMessage(supabase, prevue, c.id, a.id);
  }
  const m = f.messages.find((x) => x.id === message || (x.quoi === "film" && x.film === message));
  if (m?.quoi === "piece" || m?.quoi === "scene" || m?.quoi === "film" || (m?.quoi === "reveil" && m.de === c.id)) {
    await ecrire(supabase, FILS, nomDuFil(c.id, a.id), { ...f, messages: f.messages.filter((x) => x !== m && !(m.quoi === "film" && x.quoi === "partage" && x.film === m.film)) });
    await effacerMessage(supabase, m, c.id, a.id);
  }
  return filPublic(supabase, c, a.id);
}
/** 🚩 Ce que son ami lui a envoyé, pour le signaler : ses mots, et les fichiers à garder pour les relire. */
export async function ceQuIlADit(supabase: Supabase, c: Carnet, ami: unknown): Promise<{ id: string; prenom: string; texte: string; fichiers: string[] } | null> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return null;
  const siens = (await lireFil(supabase, c.id, a.id)).messages.filter((m) => m.de === a.id);
  return {
    id: a.id,
    prenom: a.prenom,
    texte: siens.map((m) => (m.quoi === "mot" ? m.texte : m.quoi === "emoticone" ? m.nom : m.quoi === "ciel" ? (m.monde.mot ?? "") : m.quoi === "piece" ? motsDeLaPiece(m.piece) : m.quoi === "attention" ? [m.mot, m.trait?.length ? dessinEnMots(attentionDe(m.attention)!.nom, m.trait) : ""].filter(Boolean).join(" ") : "")).filter(Boolean).join("\n"),
    fichiers: siens.flatMap((m) => (m.quoi === "scene" ? [`${FILS}/${m.image}`] : m.quoi === "piece" && "fichier" in m.piece ? [m.piece.fichier] : m.quoi === "attention" && m.voix ? [m.voix.fichier] : [])),
  };
}
/** ✍️ Un mot à son ami. */
export async function ecrireMot(supabase: Supabase, c: Carnet, ami: unknown, texte: unknown): Promise<Resultat<{ fil: FilPublic; films: () => Promise<{ carnet: Carnet; role: RoleMini; rush: Rush }[]> }>> {
  const a = c.amis?.find((x) => x.id === ami);
  const t = court(texte, MOT_MAX);
  if (!a) return { erreur: "Ton ami n’est plus là.", statut: 404 };
  if (!t) return { erreur: "Écris-lui un mot.", statut: 400 };
  if (motInterdit(t)) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  await dire(supabase, c.id, a.id, { quoi: "mot", texte: t });
  const r = await filPublic(supabase, c, a.id);
  if ("erreur" in r) return r;
  // (🎬 § 35 : ce que ce mot fait filmer, une fois la réponse partie)
  const films = async () => {
    const x = await lireCarnet(supabase, a.id);
    const { mien, lui } = r.fil;
    return r.fil.sansGestes || x?.sansGestes?.includes(c.id) ? [] : filmsDuMot(t, mien && { carnet: c, role: mien }, x && lui && { carnet: x, role: lui.role });
  };
  return { fil: r.fil, films };
}

/** 😆 Il réagit au dernier message de son ami, avec un de ses Mini-moi ; un nouveau remplace le sien sur ce message (sauf un coup : la tomate, la poussée). `films` : ce qui se filme, si ce n'est pas déjà fait. */
export async function reagir(supabase: Supabase, c: Carnet, ami: unknown, o: { geste: unknown; role: unknown; /** 🌟 le message touché, pour un pouvoir */ sur?: unknown }): Promise<Resultat<{ fil: FilPublic; films: { carnet: Carnet; role: RoleMini; rush: Rush; avec?: Passager }[] }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  if (!GESTES_OUVERTS) return { erreur: "Pas encore ouvert.", statut: 409 };
  const geste = gesteMini(o.geste)?.cle;
  if (!geste || !estRoleMini(o.role) || !c.roles[o.role] || !saitFaire(o.role, geste)) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  const f = await lireFil(supabase, c.id, a.id);
  if (geste === "vu" && f.messages.findLast((m) => !estUnGeste(m) && m.quoi !== "ami")?.de !== c.id) return { erreur: `${a.prenom} t’a déjà répondu.`, statut: 409 };
  const films: { carnet: Carnet; role: RoleMini; rush: Rush; avec?: Passager }[] = seFilme(geste) ? [{ carnet: c, role: o.role, rush: rushDe(geste) }] : [];
  // (🌟 un pouvoir ne filme rien ici : il l'a appris avant)
  const pouvoir = pouvoirDe(geste);
  const touche = pouvoir ? f.messages.find((m) => m.id === o.sur && m.quoi === "mot") : undefined;
  if (pouvoir) {
    if (touche?.quoi !== "mot") return { erreur: "Ce message n’est plus là.", statut: 404 };
    if (!pouvoirsSur(touche.de === c.id, touche.texte).includes(pouvoir)) return { erreur: "Ce message-là, il n’y touche pas.", statut: 409 };
    if (!(await clipsDuPouvoir(supabase, c.id, pouvoir))) return { erreur: "Il s’entraîne encore.", statut: 409 };
  }
  let cible: RoleMini | undefined;
  if (!pourTous(geste)) {
    const x = await lireCarnet(supabase, a.id);
    const droit = coupsEntre(c, droitsEntre(c, x));
    if (!x || droit !== "oui") return { erreur: droit === "payer" ? "Ça vient avec les 2,99 €." : "Ici, seulement les rires.", statut: 403 };
    if (effetDe(geste) && !Object.keys(x.roles).length) return { erreur: `${a.prenom} n’a pas encore de Mini-moi.`, statut: 409 };
    // (un coup à la fois : à l'autre de répondre, d'un mot ou d'un geste)
    const depuis = f.messages.findLastIndex((m) => m.de === a.id && m.quoi !== "ami");
    if (estUnCoup(geste) && f.messages.slice(depuis + 1).some((m) => m.quoi === "geste" && m.de === c.id && estUnCoup(m.geste))) return { erreur: `À ${a.prenom} de répondre d’abord.`, statut: 429 };
    // (son Mini-moi ne se montre ici que s'il le prête : on le lui demande)
    cible = effetDe(geste) ? (x.pretes?.includes(x.role) && x.roles[x.role] ? x.role : x.pretes?.find((r) => x.roles[r])) : undefined;
    if (effetDe(geste) && !cible) {
      await demanderRole(supabase, c, a.id, x.roles[x.role] ? x.role : Object.keys(x.roles)[0]);
      return { erreur: `Il faut son Mini-moi. ${a.prenom} a reçu ta demande.`, statut: 409 };
    }
    const effet = cible ? effetDe(geste, cible) : null;
    if (effet === "envol" && cible) {
      if (!(await peutEmmener(supabase, c.id, a.id))) return { erreur: "Ton Héros a déjà emmené cinq amis.", statut: 429 };
      films[0].avec = { id: a.id, role: cible };
    } else if (effet && cible) films.push({ carnet: x, role: cible, rush: effet });
  }
  // (« Tu as lu » se pose sur ce qu'on lui a dit, sans réponse)
  const sur = touche?.id ?? [...f.messages].reverse().find((m) => m.de === (geste === "vu" ? c.id : a.id) && !estUnGeste(m) && m.quoi !== "ami")?.id ?? "";
  const reste = f.messages.filter((m) => !(m.quoi === "geste" && m.de === c.id && m.sur === sur && !estUnCoup(m.geste) && !estUnCoup(geste)));
  if (reste.length < f.messages.length) await ecrire(supabase, FILS, nomDuFil(c.id, a.id), { ...f, messages: reste });
  await dire(supabase, c.id, a.id, { quoi: "geste", geste, role: o.role, sur, ...(cible ? { cible } : {}) });
  const r = await filPublic(supabase, c, a.id);
  return "erreur" in r ? r : { fil: r.fil, films };
}
const EMOTICONES_PAR_JOUR = 60;
/** 😄 Un Mini-moi inventé surgit entre eux deux : le sien, ou un qu'il a pris. */
export async function envoyerEmoticone(supabase: Supabase, c: Carnet, ami: unknown, mini: unknown, voulu?: unknown): Promise<Resultat<{ fil: FilPublic }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  if (droitsEntre(c, await lireCarnet(supabase, a.id)) !== "oui") return { erreur: "Ici, seulement des mots et des scènes.", statut: 403 };
  const x = await peutEnvoyer(supabase, c, mini);
  if (!x) return { erreur: "Ce Mini-moi n’est pas encore à toi.", statut: 403 };
  const jour = new Date().toISOString().slice(0, 10);
  const { messages } = await lireFil(supabase, c.id, a.id);
  if (messages.filter((m) => m.quoi === "emoticone" && m.de === c.id && m.le.startsWith(jour)).length >= EMOTICONES_PAR_JOUR) return { erreur: "Ils sont fatigués ! La suite demain.", statut: 429 };
  // (✋ le message touché, sinon le dernier de son ami, sinon le dernier tout court ; jamais un message grave)
  const mots = x.attrape ? messages.filter((m) => m.quoi === "mot" && seTouche(m.texte)) : [];
  const sur = (mots.find((m) => m.id === voulu) ?? mots.findLast((m) => m.de === a.id) ?? mots.at(-1))?.id;
  await dire(supabase, c.id, a.id, { quoi: "emoticone", mini: x.id, nom: x.nom, ...(sur ? { sur } : {}) });
  return filPublic(supabase, c, a.id);
}
/** 🚫 « Plus de gestes ici » : il n'en voit plus aucun avec cet ami, qui n'en sait rien ; ou il les remet. */
export async function gestesIci(supabase: Supabase, c: Carnet, ami: unknown, oui: boolean): Promise<Resultat<{ fil: FilPublic; carnet: Carnet }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return PLUS_LA;
  const reste = (c.sansGestes ?? []).filter((x) => x !== a.id);
  const carnet = { ...c, sansGestes: oui ? reste : [...reste, a.id] };
  await ecrireCarnet(supabase, carnet);
  const r = await filPublic(supabase, carnet, a.id);
  return "erreur" in r ? r : { fil: r.fil, carnet };
}

/** 🖼️ Une scène à lui, chez son ami : une copie, qui reste si la sienne s'en va des souvenirs. */
export async function envoyerScene(supabase: Supabase, c: Carnet, ami: unknown, recue: unknown): Promise<Resultat<{ ok: true }>> {
  const a = c.amis?.find((x) => x.id === ami);
  if (!a) return { erreur: "Ton ami n’est plus là.", statut: 410 };
  const jour = new Date().toISOString().slice(0, 10);
  if ((await lireFil(supabase, c.id, a.id)).messages.filter((m) => m.quoi === "scene" && m.de === c.id && m.le.startsWith(jour)).length >= SCENES_PAR_JOUR) return { erreur: "Il est fatigué ! Il rejoue demain.", statut: 429 };
  const octets = await imageRecue(recue);
  if (!octets) return { erreur: "L’image n’est pas arrivée. Réessaie.", statut: 400 };
  const image = `${nomDuFil(c.id, a.id).replace(".json", "")}-${nouvelId(10)}.jpg`;
  if (!(await depotDans(supabase, FILS).ecrire(image, octets, "image/jpeg"))) throw new Error("scène refusée par le stockage");
  await dire(supabase, c.id, a.id, { quoi: "scene", image });
  return { ok: true };
}

// ─── la surprise ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export type SurpriseRecue = { place: unknown; textes: unknown; role: unknown; amis: unknown; image: unknown };
/** 🎁 Il a tout écrit, même ce que disent ses amis. Elle part : eux la voient d'abord. */
export async function envoyerSurprise(supabase: Supabase, c: Carnet, o: SurpriseRecue): Promise<Resultat<{ jeton: string }>> {
  const max = ideeMini("photo")!.max;
  const role = estRoleMini(o.role) ? o.role : c.role;
  if (!c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (!(c.pretes ?? []).some((r) => c.roles[r])) return { erreur: "Prête d’abord un Mini-moi : il faut qu’il puisse se venger !", statut: 409 };
  const demandes = (Array.isArray(o.amis) ? o.amis : []).slice(0, AMIS_PAR_SCENE) as { id?: unknown; role?: unknown }[];
  if (!demandes.length || new Set(demandes.map((d) => d?.id)).size !== demandes.length) return { erreur: "Avec quel ami ?", statut: 400 };
  const textes = (Array.isArray(o.textes) ? o.textes : []).slice(0, demandes.length + 1).map((t) => court(t, max));
  if (textes.some((t) => motInterdit(t))) return { erreur: "Pas ce mot-là. Trouve mieux !", statut: 400 };
  const pour: Surprise["pour"] = [];
  for (const [k, d] of demandes.entries()) {
    const x = sontAmis(c, s(d?.id)) ? await lireCarnet(supabase, s(d?.id)) : null;
    if (!x || !estRoleMini(d.role)) return { erreur: "Ton ami n’est plus là.", statut: 404 };
    if (!x.roles[d.role] || !x.pretes?.includes(d.role)) return { erreur: `${x.prenom} ne prête plus ce Mini-moi.`, statut: 409 };
    pour.push({ id: x.id, prenom: x.prenom, role: d.role, texte: textes[k + 1] ?? "", vue: null });
  }
  const le = new Date().toISOString();
  const jour = (c.surprises ?? []).filter((x) => x.slice(0, 10) === le.slice(0, 10));
  if (jour.length >= SURPRISES_PAR_JOUR) return { erreur: "Il est fatigué ! Il rejoue demain.", statut: 429 };
  const image = await imageRecue(o.image);
  if (!image) return { erreur: "L’image n’est pas arrivée. Réessaie.", statut: 400 };
  const jeton = randomBytes(24).toString("base64url");
  const e = empreinte(jeton);
  const d = depotDans(supabase, SURPRISES);
  // (l'image cachée : on devine deux silhouettes, on ne lit rien)
  const flou = await sharp(image).resize(630, 788).blur(34).modulate({ brightness: 0.6 }).jpeg({ quality: 70 }).toBuffer();
  if (!(await d.ecrire(`${e}.jpg`, image, "image/jpeg")) || !(await d.ecrire(`${e}-flou.jpg`, flou, "image/jpeg"))) throw new Error("surprise refusée par le stockage");
  await ecrire(supabase, SURPRISES, `${e}.json`, { version: 1, de: c.id, prenomDe: c.prenom, le, place: o.place === "bord" ? "bord" : "photo", texte: textes[0] ?? "", role, pour } satisfies Surprise);
  for (const p of pour) await dire(supabase, c.id, p.id, { quoi: "surprise", surprise: jeton });
  await ecrireCarnet(supabase, { ...c, surprises: [...jour, le] });
  return { jeton };
}
/** 👀 Il la regarde : s'il est celui qu'on surprend, elle est vue, et devient un souvenir. Vue par tous, l'auteur l'a aussi. */
export async function voirSurprise(supabase: Supabase, c: Carnet, jeton: unknown): Promise<Resultat<{ carnet: Carnet; surprise: SurprisePublique }>> {
  const x = await lireSurprise(supabase, s(jeton));
  const moi = x?.pour.find((p) => p.id === c.id);
  if (!x || (x.de !== c.id && !moi)) return { erreur: "Cette surprise n’est plus là.", statut: 410 };
  let carnet = c;
  if (moi && !moi.vue) {
    const pour = x.pour.map((p) => (p === moi ? { ...p, vue: new Date().toISOString() } : p));
    await ecrire(supabase, SURPRISES, `${empreinte(s(jeton))}.json`, { ...x, pour });
    const image = await depotDans(supabase, SURPRISES).lire(`${empreinte(s(jeton))}.jpg`);
    const auteur = await lireCarnet(supabase, x.de);
    if (image) {
      carnet = await souvenirDeSurprise(supabase, c, s(jeton), image, { role: moi.role, texte: moi.texte, place: x.place, avec: [x.prenomDe, ...pour.filter((p) => p.id !== c.id).map((p) => p.prenom)] });
      if (auteur && pour.every((p) => p.vue)) await souvenirDeSurprise(supabase, auteur, s(jeton), image, { role: x.role, texte: x.texte, place: x.place, avec: pour.map((p) => p.prenom) });
    }
  }
  const surprise = await surprisePublique(supabase, s(jeton), c);
  return surprise ? { carnet, surprise } : { erreur: "Cette surprise n’est plus là.", statut: 410 };
}
async function souvenirDeSurprise(supabase: Supabase, c: Carnet, jeton: string, image: Buffer, o: { role: RoleMini; texte: string; place: "photo" | "bord"; avec: string[] }): Promise<Carnet> {
  const souvenir: Souvenir = { id: nouvelId(10), le: new Date().toISOString(), lieu: "", phrase: o.texte, role: o.role, scene: { idee: "photo", place: o.place, textes: [o.texte] }, avec: o.avec, surprise: jeton };
  await depotDans(supabase, `${dossier(c.id)}/souvenirs`).ecrire(`${souvenir.id}.jpg`, image, "image/jpeg");
  const carnet = { ...c, souvenirs: [...c.souvenirs, souvenir] };
  await ecrireCarnet(supabase, carnet);
  return carnet;
}
/** 🙈 « Retirer » (celui qu'on surprend, ou l'auteur) : elle disparaît partout, des souvenirs aussi. */
export async function retirerSurprise(supabase: Supabase, c: Carnet, jeton: unknown): Promise<Resultat<{ carnet: Carnet }>> {
  const x = await lireSurprise(supabase, s(jeton));
  if (x && x.de !== c.id && !x.pour.some((p) => p.id === c.id)) return { erreur: "Cette surprise n’est plus là.", statut: 410 };
  await detruireSurprise(supabase, s(jeton));
  return { carnet: (await lireCarnet(supabase, c.id)) ?? c };
}
async function detruireSurprise(supabase: Supabase, jeton: string): Promise<void> {
  const x = await lireSurprise(supabase, jeton);
  if (!x) return;
  const e = empreinte(jeton);
  const d = depotDans(supabase, SURPRISES);
  for (const id of [x.de, ...x.pour.map((p) => p.id)]) {
    const c = await lireCarnet(supabase, id);
    const siens = c?.souvenirs.filter((y) => y.surprise === jeton) ?? [];
    if (!c || !siens.length) continue;
    for (const y of siens) await depotDans(supabase, `${dossier(id)}/souvenirs`).effacer(`${y.id}.jpg`);
    await ecrireCarnet(supabase, { ...c, souvenirs: c.souvenirs.filter((y) => y.surprise !== jeton) });
  }
  // (le json en dernier : une coupure au milieu laisse de quoi recommencer)
  for (const nom of [`${e}.jpg`, `${e}-flou.jpg`, `${e}.json`]) await d.effacer(nom);
}
/** 🔗 L'aperçu de son lien dans WhatsApp : qui l'envoie, et l'image cachée. */
export async function apercuSurprise(supabase: Supabase, jeton: string): Promise<{ de: string; image: Buffer } | null> {
  const x = await lireSurprise(supabase, jeton);
  const image = x ? await depotDans(supabase, SURPRISES).lire(`${empreinte(jeton)}-flou.jpg`).catch(() => null) : null;
  return x && image ? { de: x.prenomDe, image } : null;
}
