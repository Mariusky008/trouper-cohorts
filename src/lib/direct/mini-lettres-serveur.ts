/**
 * 💌 LA RÉPONSE D'UN AMI, SANS COMPTE, CÔTÉ SERVEUR (`docs/univers/album.md` § 12, protections du § 6.2). La forme : `mini-lettres.ts`.
 *
 * Un lien par envoi, un seul ami, une semaine pour répondre. L'ami dit son mois de naissance : on n'en garde que « 18 ans ou plus », ou
 * pas. Rien n'arrive chez l'autre sans qu'il accepte. Rangé dans le seau privé :
 *   · `mini/_lettres/<empreinte du jeton>.json` et `.jpg` : ce que dit son Mini-moi, et l'image que montre le lien ;
 *   · `mini/_lettres/<empreinte>-reponse.json` : la réponse (le premier arrivé l'écrit) ;
 *   · `mini/_lettres/<empreinte>-lui.json` et `-elle.json` : la suite de leur conversation (chacun n'écrit que dans le sien : deux
 *     messages au même instant ne s'effacent pas) ; `<empreinte>-vu.json` : jusqu'où l'ami a lu, quand un ciel l'attendait (§ 24) ; leurs photos, vidéos et voix à côté (`<empreinte>-p-<n>`, § 17) ;
 *   · `mini/<id>/lettres.json` : celles qu'il a envoyées, ce qu'il en a fait, ceux qu'il a bloqués ;
 *   · `mini/_signalements/<id>.json` : ce que le propriétaire doit relire (`/admin/humain/signales`).
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { signaler as signalerPanne } from "@/lib/signaler";
import { SITE_URL } from "@/lib/site-url";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson, signer } from "./ma-figurine-serveur";
import { ceQuIlADit, coupsEntre, devenirAmis, quitterAmi, reprendreLesMots } from "./mini-amis-serveur";
import { ditOuLeTrouver } from "./mini-album";
import { attentionDe, dessinEnMots, pourTousLesAges, quandsDe, reponseEnMots, reveilArrive, type AttentionPublique, type CleAttention, type Quand, type ReponseAttention } from "./mini-attentions";
import { QUI_ATTENDENT, attentionRecue, type Preparee } from "./mini-attentions-serveur";
import { JETON_MINI, estRoleMini, prenomMini, type Carnet, type RoleMini } from "./mini-clikme";
import { carnetDuLien, dossier, ecrireCarnet, imageRecue, lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { GESTES_OUVERTS, estUnCoup, gesteMini, joueSeul, pourTous, rushDe, saitFaire, seFilme, type Geste, type Rush } from "./mini-gestes";
import { clipsDe, matinPublic, momentPublic } from "./mini-gestes-serveur";
import { AGE_LETTRES, DECISIONS, LETTRES_OUVERTES, LETTRE_JOURS, PHRASE, PHRASE_MAX, REPONSE, REPONSE_JOURS, REPONSE_MAX, SILENCE_JOURS, ageDuMois, type Decision, type DroitLettres, type EtatCadeau, type LettrePublique, type LettresPubliques, type MotLettre, type SuitePublique } from "./mini-lettres";
import { matinRecu, type Matin } from "./mini-matin";
import { ceQuiChange, fondDuMonde, memeMonde, mondeEnMots, MONDE_OUVERT, mondeRecu, type Change, type CleFond, type Monde, type MondePublic } from "./mini-monde";
import { motsDeLaPiece, type DroitFichiers, type Piece } from "./mini-pieces";
import { PIECES_PAR_JOUR, effacerFichier, effacerPiece, ouDeposer, piecePublique, recevoirPiece } from "./mini-pieces-serveur";
import { jugerTrois } from "./mini-trois-serveur";
import { motInterdit } from "./mots-interdits";
import { joindreAilleurs } from "./salons-ouverts";
import { cadeauEnAttente, cadeauOuvert, cadeauPris, motDuCadeau, offrirEnCredits, offrirSaPlace, verifierCadeau, type Cadeau } from "./mini-cadeau-serveur";
import { abonneDeLaLettre, abonnerMini, apres, corpsDuMot, oublierNotif, pieceEnMots, prevenirMini } from "./mini-notif-serveur";
import type { Moment } from "./mini-videos";
import { momentRecu } from "./mini-videos-serveur";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
type Lettre = { version: 1; de: string; prenom: string; role: RoleMini; phrase: string; /** 🌇 le décor choisi avec (§ 34) */ fond?: CleFond; /** 📺 § 30 */ moment?: Moment; /** 🌅 § 31 */ matin?: Matin; le: string; /** celui qui l'envoie a dit avoir 18 ans */ majeur: boolean; fermee?: boolean };
/** `ferme` : partie nulle part (moins de 15 ans, ou bloqué) ; `efface` : son auteur ou celui qui la reçoit l'a retirée. */
type Reponse = { le: string; texte: string; prenom: string; majeur: boolean; appareil: string; carnet?: string; /** il propose d’être amis */ ami?: boolean; cle: string; ferme?: boolean; efface?: boolean; /** ils sont devenus amis : la suite est dans leur conversation */ amis?: boolean };
type Mot = { id: string; texte: string; le: string; piece?: Piece; /** 🌤️ leur monde, en entier, et celui d'avant */ ciel?: { monde: Monde; avant: Monde | null; /** 🎭 le Mini-moi qu'il y met (celui qui a écrit la lettre : l'ami n'en a pas) */ role?: RoleMini }; /** 😆 son geste, seul (§ 29) */ geste?: { geste: Geste; role: RoleMini; sur: string }; /** 🌷 (§ 36) ; `quand` : elle attend son moment */ attention?: Preparee & { quand?: Quand }; /** 🫴 sa réponse à une invitation */ reponse?: ReponseAttention };
/** Ce que l'un des deux a dit, et ce qu'il a retiré chez l'autre. */
type Mots = { mots: Mot[]; retires?: string[]; /** 🌷 celles de l'autre qu'il a vécues, et ce qu'il a répondu */ vecues?: Record<string, { oui?: boolean }>; /** celles de l'autre qui attendaient, et l'heure où elles sont arrivées chez lui */ venues?: Record<string, string> };
/** Un mot, avec ce que l'autre côté en dit. */
type MotVu = Mot & { vecue?: { oui?: boolean } };
type Cote = "elle" | "lui";
type Envoyee = { e: string; le: string; phrase: string; fond?: CleFond; moment?: Moment; matin?: Matin; role: RoleMini; lue?: boolean; /** jusqu'où il a lu la suite */ vu?: string; /** son lien, pour le renvoyer à son ami */ jeton?: string; /** 🎁 (`mini-cadeau-serveur.ts`) */ cadeau?: Cadeau; /** 🔳 ouverte par son QR code */ qr?: boolean };
type MesLettres = { envoyees: Envoyee[]; /** appareils et petits ClikMe qu'il ne veut plus lire */ bloques: string[] };
type Signalement = { id: string; le: string; quoi: "reponse" | "lettre" | "ami" | "mini" | /** 🌙 un inconnu, à 21 h (`mini-trois-serveur.ts`) */ "trois"; /** 🎨 le Mini-moi signalé, au catalogue */ mini?: string; texte: string; prenom: string; /** qui l'a écrit, qui l'a signalé */ auteur: string; par: string; /** ses photos, vidéos et voix, recopiées ici */ fichiers?: string[] };

const LETTRES = "mini/_lettres";
const SIGNALEMENTS = "mini/_signalements";
const LETTRES_PAR_JOUR = 20;
const REPONSES_PAR_JOUR = 20;
/** conversations ouvertes par un même QR code */
const QR_PAR_JOUR = 20;
/** (chacun, dans une même conversation) */
const MOTS_PAR_JOUR = 100;
const MOTS_MAX = 200;
const JOUR = 86_400_000;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const hache = (quoi: string, v: string) => createHash("sha256").update(`clikme-${quoi}:${v}`).digest("hex");
const empreinte = (jeton: string) => hache("lettre", jeton);
const vieille = (le: string, jours: number) => Date.now() - Date.parse(le) > jours * JOUR;
const cheminMiennes = (id: string) => `${dossier(id)}/lettres.json`;

const lireLettre = async (supabase: Supabase, e: string): Promise<Lettre | null> => {
  const x = await lireJson<Lettre>(supabase, `${LETTRES}/${e}.json`);
  return x.de ? (x as Lettre) : null;
};
const lireReponse = async (supabase: Supabase, e: string): Promise<Reponse | null> => {
  const x = await lireJson<Reponse>(supabase, `${LETTRES}/${e}-reponse.json`);
  return x.le ? (x as Reponse) : null;
};
const lireCote = async (supabase: Supabase, e: string, cote: Cote): Promise<Mots> => ({ mots: [], ...(await lireJson<Mots>(supabase, `${LETTRES}/${e}-${cote}.json`)) });
/** Les deux côtés, sans ce qui a été retiré. */
const lireMots = async (supabase: Supabase, e: string): Promise<Record<Cote, MotVu[]>> => {
  const [elle, lui] = await Promise.all([lireCote(supabase, e, "elle"), lireCote(supabase, e, "lui")]);
  const retires = new Set([...(elle.retires ?? []), ...(lui.retires ?? [])]);
  const vus = (de: Mots, chez: Mots) =>
    de.mots.filter((m) => !retires.has(m.id)).map((m): MotVu => {
      const venue = chez.venues?.[m.id];
      return m.attention ? { ...m, vecue: chez.vecues?.[m.id], ...(venue ? { le: venue, attention: { ...m.attention, quand: undefined } } : {}) } : m;
    });
  return { elle: vus(elle, lui), lui: vus(lui, elle) };
};
type Suite = (MotVu & { moi: boolean })[];
/** Les deux côtés remis dans l'ordre, vus par l'un des deux. (🌷 ce qui attend son moment : seulement celui qui l'a préparé) */
const laSuite = async (supabase: Supabase, e: string, moi: Cote): Promise<Suite> => {
  const { elle, lui } = await lireMots(supabase, e);
  return [...elle.map((m) => ({ ...m, moi: moi === "elle" })), ...lui.map((m) => ({ ...m, moi: moi === "lui" }))].filter((m) => m.moi || !m.attention?.quand).sort((a, b) => a.le.localeCompare(b.le));
};
const autreCote = (cote: Cote): Cote => (cote === "elle" ? "lui" : "elle");
/** 🌷 Celles que l'autre lui a préparées arrivent, si c'est le moment (`ecrit` : il vient d'écrire). C'est lui qui le note, de son côté. */
const livrer = async (supabase: Supabase, e: string, cote: Cote, ecrit = false) => {
  const venues = (await lireMots(supabase, e))[autreCote(cote)].filter((m) => (ecrit ? m.attention?.quand === "ecrit" : m.attention?.quand === "reveil" && reveilArrive(m.le)));
  if (!venues.length) return;
  const x = await lireCote(supabase, e, cote);
  const t = Date.now();
  await ecrire(supabase, `${LETTRES}/${e}-${cote}.json`, { ...x, venues: { ...x.venues, ...Object.fromEntries(venues.map((m, k) => [m.id, new Date(t + 1 + k).toISOString()])) } } satisfies Mots);
};
/** Entre eux deux : jamais de photo, de vidéo ni de voix entre un adulte et un mineur (§ 6.2). */
const fichiersEntre = (a: boolean, b: boolean): DroitFichiers => (a === b ? "oui" : "non");
const attentionPublique = async (supabase: Supabase, a: NonNullable<Mot["attention"]>, o: { moi: boolean; fichiers: DroitFichiers; vecue?: { oui?: boolean } }): Promise<AttentionPublique> => {
  const rien = { attention: a.attention, mot: "", trait: [], voix: "", vecue: Boolean(o.vecue), oui: o.vecue?.oui, quand: a.quand };
  // (l'un des deux a eu 18 ans depuis)
  if (!o.moi && o.fichiers !== "oui" && !pourTousLesAges(a.attention)) return { ...rien, ferme: o.fichiers };
  return { ...rien, mot: a.mot ?? "", trait: a.trait ?? [], voix: a.voix ? await signer(supabase, a.voix.fichier, 86_400).catch(() => "") : "" };
};
/** Ce qu'il a envoyé là s'en va, avec son fichier. */
const effacerSesFichiers = async (supabase: Supabase, m: Mot) => {
  await effacerPiece(supabase, m.piece);
  if (m.attention?.voix) await effacerFichier(supabase, m.attention.voix.fichier);
};
/** 🚩 Pour le relire. */
const enMots = (m: Mot): string => {
  const a = m.attention;
  if (a) return [a.mot, a.trait?.length ? dessinEnMots(attentionDe(a.attention)!.nom, a.trait) : ""].filter(Boolean).join(" ");
  return m.texte || (m.piece ? motsDeLaPiece(m.piece) : (m.ciel?.monde.mot ?? ""));
};
const sesFichiers = (m: Mot): string[] => (m.attention?.voix ? [m.attention.voix.fichier] : m.piece && "fichier" in m.piece ? [m.piece.fichier] : []);
/** (seule celle qui a envoyé le lien a un Mini-moi ici : une scène vient toujours d'elle) */
const enPublic = (supabase: Supabase, suite: Suite, de: string, fichiers: DroitFichiers, vu: string): Promise<MotLettre[]> => {
  const clips = suite.some((m) => m.geste) ? clipsDe(supabase, de) : null;
  return Promise.all(suite.map(async ({ piece, ciel, geste, attention, vecue, ...m }) => {
    if (attention) return { ...m, attention: await attentionPublique(supabase, attention, { moi: m.moi, fichiers, vecue }) };
    if (geste && clips && seFilme(geste.geste)) {
      const [x, image] = await Promise.all([clips(geste.role, rushDe(geste.geste), m.le), signer(supabase, `${dossier(de)}/roles/${geste.role}/mini.webp`, 86_400).catch(() => "")]);
      return { ...m, geste: { ...geste, ...x, image, neuf: !m.moi && m.le > vu } };
    }
    return piece ? { ...m, piece: await piecePublique(supabase, piece, { mienne: m.moi, fichiers, auteur: de, face: "" }) } : ciel ? { ...m, ciel: { change: ceQuiChange(ciel.avant, ciel.monde), fond: ciel.monde.fond, role: ciel.role } } : m;
  }));
};
/** 🌤️ Leur monde : le dernier que l'un des deux a posé ; `vu` : jusqu'où celui qui regarde a lu. */
const leurMonde = (suite: Suite, vu: string): MondePublic | null => {
  const m = suite.findLast((x) => x.ciel);
  return m?.ciel ? { id: m.id, moi: m.moi, neuf: !m.moi && m.le > vu, la: m.ciel.monde, avant: m.ciel.avant } : null;
};
const jusquOu = async (supabase: Supabase, e: string) => s((await lireJson<{ vu: string }>(supabase, `${LETTRES}/${e}-vu.json`)).vu);
const baseDesPieces = (e: string) => `${LETTRES}/${e}-p-`;
const dansSonCote = async (supabase: Supabase, e: string, cote: Cote, m: Omit<Mot, "id" | "le">) => {
  const x = await lireCote(supabase, e, cote);
  const mots = [...x.mots, { id: nouvelId(10), ...m, le: new Date().toISOString() }];
  // (leur monde ne s'en va pas avec les vieux messages)
  const monde = mots.findLast((y) => y.ciel);
  const partis = mots.slice(0, -MOTS_MAX).filter((y) => y !== monde);
  for (const y of partis) await effacerSesFichiers(supabase, y);
  await ecrire(supabase, `${LETTRES}/${e}-${cote}.json`, { ...x, mots: mots.filter((y) => !partis.includes(y)) } satisfies Mots);
};
const ajouterMot = async (supabase: Supabase, e: string, cote: Cote, v: unknown): Promise<{ ok: true } | Refus> => {
  const texte = court(v, REPONSE_MAX);
  if (!texte) return { erreur: "Écris un mot.", statut: 400 };
  const non = refus(texte);
  if (non) return { erreur: non, statut: 400 };
  if ((await lireCote(supabase, e, cote)).mots.filter((m) => !vieille(m.le, 1)).length >= MOTS_PAR_JOUR) return { erreur: "Vous avez beaucoup parlé ! La suite demain.", statut: 429 };
  await dansSonCote(supabase, e, cote, { texte });
  await livrer(supabase, e, cote, true);
  return { ok: true };
};
const ajouterPiece = async (supabase: Supabase, e: string, cote: Cote, o: { piece: unknown; carnet: Carnet | null; fichiers: DroitFichiers }): Promise<{ ok: true } | Refus> => {
  if ((await lireCote(supabase, e, cote)).mots.filter((m) => m.piece && !vieille(m.le, 1)).length >= PIECES_PAR_JOUR) return { erreur: "Vous avez beaucoup partagé ! La suite demain.", statut: 429 };
  const r = await recevoirPiece(supabase, { ...o, base: baseDesPieces(e), mots: refus });
  if ("erreur" in r) return r;
  await dansSonCote(supabase, e, cote, { texte: "", piece: r.piece });
  await livrer(supabase, e, cote, true);
  return { ok: true };
};
/**
 * 🌤️ L'un des deux change leur ciel, pose ou retire une attention (`changerMonde`, `mini-amis-serveur.ts`, avec les mêmes règles :
 * encore à lui, sans rien entre les deux, une seule ligne ; et l'autre n'est prévenu qu'une fois). `vuParLui` : jusqu'où l'autre a lu.
 */
const poserMonde = async (supabase: Supabase, e: string, cote: Cote, recu: unknown, vuParLui: string, voulu?: { role: RoleMini; /** celui de sa lettre */ dit: RoleMini }): Promise<{ ok: true; /** à lui dire : ce qui a changé */ change: Change | null } | Refus> => {
  const monde = mondeRecu(recu, court);
  const non = monde.mot ? refus(monde.mot) : "";
  if (non) return { erreur: non, statut: 400 };
  const suite = await laSuite(supabase, e, cote);
  const m = suite.findLast((x) => x.ciel);
  const la = m?.ciel?.monde ?? null;
  const montreDans = (l: Suite) => l.findLast((x) => x.moi && x.ciel?.role)?.ciel?.role ?? voulu?.dit;
  if (memeMonde(la, monde) && (!voulu || voulu.role === montreDans(suite))) return { ok: true, change: null };
  const x = await lireCote(supabase, e, cote);
  if (x.mots.filter((y) => !vieille(y.le, 1)).length >= MOTS_PAR_JOUR) return { erreur: "Vous avez beaucoup parlé ! La suite demain.", statut: 429 };
  const aussitot = m?.ciel && m.moi && m === suite.findLast((y) => !y.attention?.quand) ? m : null;
  const vu = !aussitot || vuParLui > aussitot.le;
  if (aussitot) await ecrire(supabase, `${LETTRES}/${e}-${cote}.json`, { ...x, mots: x.mots.filter((y) => y.id !== aussitot.id) } satisfies Mots);
  const avant = aussitot && !vu ? aussitot.ciel!.avant : la;
  // (il retouche le ciel juste après : le Mini-moi qu'il venait d'y mettre reste)
  const role = voulu?.role ?? aussitot?.ciel?.role;
  // (il a remis comme avant, sans que l'autre ait rien vu : il ne s'est rien passé)
  if (aussitot && !vu && memeMonde(avant, monde) && (!role || role === montreDans(suite.filter((y) => y !== aussitot)))) return { ok: true, change: null };
  await dansSonCote(supabase, e, cote, { texte: "", ciel: { monde, avant, role } });
  return { ok: true, change: vu ? ceQuiChange(avant, monde) : null };
};
/** 🙈 L'un des deux la retire : elle disparaît pour les deux (chacun n'écrit que dans son côté). */
const oterPiece = async (supabase: Supabase, e: string, cote: Cote, id: unknown) => {
  const { elle, lui } = await lireMots(supabase, e);
  // (🌷 une attention ne se reprend que par celui qui l'a préparée, tant qu'elle attend)
  const m = [...elle, ...lui].find((x) => x.id === id && x.piece) ?? (cote === "elle" ? elle : lui).find((x) => x.id === id && x.attention?.quand);
  if (!m) return;
  const x = await lireCote(supabase, e, cote);
  await ecrire(supabase, `${LETTRES}/${e}-${cote}.json`, { ...x, retires: [...(x.retires ?? []), m.id].slice(-MOTS_MAX) } satisfies Mots);
  await effacerSesFichiers(supabase, m);
};
/** Toute leur suite s'en va, avec ses fichiers. */
const effacerLaSuite = async (supabase: Supabase, e: string) => {
  const { elle, lui } = await lireMots(supabase, e);
  for (const m of [...elle, ...lui]) await effacerSesFichiers(supabase, m);
  for (const cote of ["lui", "elle", "vu"]) await depotDans(supabase, LETTRES).effacer(`${e}-${cote}.json`);
};
const lireMiennes = async (supabase: Supabase, id: string): Promise<MesLettres> => ({ envoyees: [], bloques: [], ...(await lireJson<MesLettres>(supabase, cheminMiennes(id))) });
/** Avant d'y écrire : là mais illisible, ou le stockage ne répond pas, on s'arrête plutôt que d'oublier ceux qu'il a bloqués. */
const lireAvantDEcrire = async (supabase: Supabase, id: string): Promise<MesLettres> => {
  const x = await lireMiennes(supabase, id);
  if (x.envoyees.length || x.bloques.length) return x;
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(id), { limit: 100, search: "lettres.json" });
  const la = data?.some((f) => f.name === "lettres.json");
  if (error || (la && !(await depotDans(supabase, dossier(id)).lire("lettres.json").catch(() => null)))) throw new Error("lettres illisibles");
  return x;
};
const ecrire = async (supabase: Supabase, chemin: string, x: unknown) => {
  if (!(await ecrireJson(supabase, chemin, x))) throw new Error("lettre refusée par le stockage");
};
const detruire = async (supabase: Supabase, e: string) => {
  await effacerLaSuite(supabase, e);
  await oublierNotif(supabase, abonneDeLaLettre(e));
  for (const nom of [`${e}-reponse.json`, `${e}.jpg`, `${e}.json`]) await depotDans(supabase, LETTRES).effacer(nom);
};
/** Ce qui ne part pas, dans un sens comme dans l'autre. */
const refus = (t: string): string => {
  if (motInterdit(t)) return "Pas ce mot-là. Trouve mieux !";
  if (joindreAilleurs(t)) return "Ni numéro, ni adresse, ni réseau social ici.";
  return ditOuLeTrouver(t) ? "On saurait où te trouver. Écris-le sans l’adresse ni le nom de l’école." : "";
};

// ─── celui qui envoie ────────────────────────────────────────────────────────────────────────────────────────────────────

/** 🎂 Peut-il parler à quelqu'un de nouveau ? (dès 15 ans) */
export const droitLettres = (c: Carnet): DroitLettres => {
  if (!LETTRES_OUVERTES) return "non";
  const age = ageDuMois(c.naissance);
  return age === null ? "demander" : age >= AGE_LETTRES ? "oui" : "non";
};
const majeur = (c: Carnet) => (ageDuMois(c.naissance) ?? 0) >= 18;

/** 🎂 Son mois de naissance, dit une fois (il ne se change pas d'un toucher). */
export async function direAge(supabase: Supabase, c: Carnet, naissance: unknown): Promise<{ carnet: Carnet } | Refus> {
  if (ageDuMois(c.naissance) !== null) return { carnet: c };
  if (ageDuMois(naissance) === null) return { erreur: "Ta date de naissance ?", statut: 400 };
  const carnet = { ...c, naissance: s(naissance) };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
/** 💌 Son Mini-moi part : un lien neuf, pour une seule réponse. */
export async function envoyerLettre(supabase: Supabase, c: Carnet, o: { phrase: unknown; role: unknown; image: unknown; /** 🌇 */ fond?: unknown; /** 📺 une vidéo du jour, à sa seconde */ moment?: unknown; /** 🌅 la surprise du matin */ matin?: unknown }): Promise<{ jeton: string } | Refus> {
  if (droitLettres(c) !== "oui") return { erreur: "Pas encore ouvert.", statut: 409 };
  const role = estRoleMini(o.role) ? o.role : c.role;
  const phrase = court(o.phrase, PHRASE_MAX);
  if (!c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (!phrase) return { erreur: "Il lui dit quoi ?", statut: 400 };
  const non = refus(phrase);
  if (non) return { erreur: non, statut: 400 };
  const m = o.moment ? await momentRecu(supabase, c, { ...(o.moment as object), role }) : null;
  if (m && "erreur" in m) return m;
  const matin = o.matin ? matinRecu(o.matin, Object.keys(c.roles) as RoleMini[]) : null;
  const nomRefuse = matin?.pour && refus(matin.pour);
  if (nomRefuse) return { erreur: nomRefuse, statut: 400 };
  const fond = fondDuMonde(o.fond)?.cle;
  const avec = { ...(fond ? { fond } : {}), ...(matin ? { matin } : m ? { moment: m.moment } : {}) };
  const miennes = await lireAvantDEcrire(supabase, c.id);
  if (miennes.envoyees.filter((x) => !x.qr && !vieille(x.le, 1)).length >= LETTRES_PAR_JOUR) return { erreur: "Il est fatigué ! Il repart demain.", statut: 429 };
  const image = await imageRecue(o.image);
  if (!image) return { erreur: "L’image n’est pas arrivée. Réessaie.", statut: 400 };
  return poster(supabase, c, miennes, { phrase, role, ...avec }, await sharp(image).resize(630, 788).jpeg({ quality: 80 }).toBuffer());
}
/** (un lien neuf, rangé avec les siens) */
async function poster(supabase: Supabase, c: Carnet, miennes: MesLettres, o: Pick<Envoyee, "phrase" | "role" | "fond" | "moment" | "matin" | "qr">, image: Buffer): Promise<{ jeton: string }> {
  const { qr, ...dit } = o;
  const jeton = randomBytes(24).toString("base64url");
  const e = empreinte(jeton);
  const le = new Date().toISOString();
  if (!(await depotDans(supabase, LETTRES).ecrire(`${e}.jpg`, image, "image/jpeg"))) throw new Error("lettre refusée par le stockage");
  await ecrire(supabase, `${LETTRES}/${e}.json`, { version: 1, de: c.id, prenom: c.prenom, ...dit, le, majeur: majeur(c) } satisfies Lettre);
  // (celles d'il y a plus d'une semaine, jamais répondues : elles s'effacent)
  const gardees: Envoyee[] = [];
  for (const x of miennes.envoyees) {
    if (vieille(x.le, LETTRE_JOURS) && !(await lireReponse(supabase, x.e))) await detruire(supabase, x.e);
    else gardees.push(x);
  }
  await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: [...gardees, { e, le, ...dit, jeton, ...(qr ? { qr } : {}) }] });
  return { jeton };
}
/** 🔳 Quelqu'un sans Mini-moi scanne son QR code (`mini-qr-serveur.ts`) : une conversation s'ouvre, à eux deux. */
export async function lettreDuQr(supabase: Supabase, c: Carnet): Promise<{ jeton: string } | Refus> {
  const miennes = await lireAvantDEcrire(supabase, c.id);
  if (miennes.envoyees.filter((x) => x.qr && !vieille(x.le, 1)).length >= QR_PAR_JOUR) return { erreur: "Son code a beaucoup servi aujourd’hui. Reviens demain.", statut: 429 };
  const mini = await depotDans(supabase, `${dossier(c.id)}/roles/${c.role}`).lire("mini.webp").catch(() => null);
  if (!mini || !c.roles[c.role]) return { erreur: "Son Mini-moi n’est pas encore prêt.", statut: 409 };
  // (l'image que montre leur lien, s'il le lui renvoie dans WhatsApp)
  const lui = await sharp(mini).resize({ height: 560, width: 560, fit: "inside" }).toBuffer();
  const image = await sharp({ create: { width: 630, height: 788, channels: 3, background: "#4a2a63" } }).composite([{ input: lui, gravity: "south" }]).jpeg({ quality: 80 }).toBuffer();
  return poster(supabase, c, miennes, { phrase: "On se parle ici ?", role: c.role, qr: true }, image);
}
/** (il ne veut plus rien lire de lui) */
export const estBloque = async (supabase: Supabase, id: string, carnet: string) => (await lireMiennes(supabase, id)).bloques.includes(carnet);
/** 🔳 Il dit oui à quelqu'un avec qui il parlait déjà par un lien : leurs mots les suivent. `null` : ils ne se parlaient pas. */
export async function reprendreSaLettre(supabase: Supabase, c: Carnet, ami: string): Promise<Carnet | null> {
  for (const x of (await lireMiennes(supabase, c.id)).envoyees.filter((y) => y.lue).reverse()) {
    const r = await lireReponse(supabase, x.e);
    if (r?.carnet !== ami || !r.ami || r.ferme || r.efface || r.amis) continue;
    const y = await deciderReponse(supabase, c, x.e, "amis");
    if ("carnet" in y && y.carnet) return y.carnet;
  }
  return null;
}
/** 📬 Les réponses qui l'attendent, et celles qu'il a acceptées, la plus récente d'abord. */
export async function lettresPubliques(supabase: Supabase, c: Carnet): Promise<LettresPubliques> {
  if (!LETTRES_OUVERTES) return { droit: "non", reponses: [] };
  const { envoyees } = await lireMiennes(supabase, c.id);
  const reponses = await Promise.all(
    // (celles qu'il lit d'abord : des liens restés sans réponse ne les font pas disparaître)
    [...envoyees.filter((x) => x.lue).slice(-60), ...envoyees.filter((x) => !x.lue).slice(-60)].map(async (x) => {
      const r = await lireReponse(supabase, x.e);
      if (!r || r.ferme || r.efface || r.amis || (!x.lue && vieille(r.le, REPONSE_JOURS))) return null;
      if (x.lue) await livrer(supabase, x.e, "elle");
      const mots = x.lue ? await laSuite(supabase, x.e, "elle") : [];
      const dernier = mots.at(-1)?.le ?? r.le;
      if (x.lue && vieille(dernier, SILENCE_JOURS)) return null;
      return { id: x.e, phrase: x.phrase, fond: x.fond, moment: x.moment && (await momentPublic(supabase, c.id, x.moment)), matin: x.matin && (await matinPublic(supabase, c.id, x.matin)), role: x.role, prenom: r.prenom, le: r.le, majeur: r.majeur && !majeur(c), texte: x.lue ? r.texte : null, ami: Boolean(r.ami && r.carnet && r.carnet !== c.id && !c.amis?.some((a) => a.id === r.carnet)), mots: await enPublic(supabase, mots, c.id, fichiersEntre(majeur(c), r.majeur), x.vu ?? ""), fichiers: fichiersEntre(majeur(c), r.majeur), coups: coupsEntre(c, fichiersEntre(majeur(c), r.majeur)), nouveaux: x.lue ? mots.filter((m) => !m.moi && m.le > (x.vu ?? "")).length : 1, lien: x.jeton ?? "", monde: leurMonde(mots, x.vu ?? ""), ciel: Boolean(x.lue) && MONDE_OUVERT, cadeau: await etatCadeau(supabase, c, x, r), dejaMini: Boolean(x.lue && !r.ami && r.carnet && r.carnet !== c.id) };
    }),
  );
  return { droit: droitLettres(c), reponses: reponses.filter((r) => r !== null).sort((a, b) => (b.mots.at(-1)?.le ?? b.le).localeCompare(a.mots.at(-1)?.le ?? a.le)) };
}
/**
 * 🎁 Peut-il lui offrir son Mini-moi ? Comme leurs photos, jamais entre un adulte et un mineur ; et pas à qui en a déjà un.
 */
async function etatCadeau(supabase: Supabase, c: Carnet, x: Envoyee, r: Reponse): Promise<EtatCadeau> {
  if (x.cadeau?.code) return (await cadeauPris(supabase, x.cadeau)) ? "pris" : "offert";
  // (il a répondu depuis le téléphone de celui qui lui écrit : ce Mini-moi-là n'est pas le sien)
  return x.lue && (!r.carnet || r.carnet === c.id) && MONDE_OUVERT && cadeauOuvert() && fichiersEntre(majeur(c), r.majeur) === "oui" ? "possible" : "non";
}
/** 🪙 Il le lui offre, avec ses crédits, ou `gratuit` (🥇 la place qu'il a à donner) : le code se range avec la lettre, et l'ami est prévenu, une fois. */
export async function offrirSonMiniMoi(supabase: Supabase, c: Carnet, id: unknown, gratuit = false): Promise<{ ok: true } | Refus> {
  const x = (await lireAvantDEcrire(supabase, c.id)).envoyees.find((y) => y.e === id);
  const r = x ? await lireReponse(supabase, x.e) : null;
  if (!x?.lue || !r || r.ferme || r.efface || r.amis) return FINIE;
  if ((await etatCadeau(supabase, c, x, r)) !== "possible") return { erreur: x.cadeau?.code ? "Tu le lui as déjà offert." : "Ce n’est pas possible ici.", statut: 409 };
  const p = gratuit ? await offrirSaPlace(supabase, c, x.e, r.prenom) : await offrirEnCredits(supabase, c, x.e);
  if (!p && gratuit) return { erreur: "Ton Mini-moi gratuit a déjà été offert.", statut: 409 };
  if (!p) return { erreur: "Il te manque des crédits.", statut: 402 };
  const miennes = await lireAvantDEcrire(supabase, c.id);
  if (miennes.envoyees.some((y) => y.e === x.e && !y.cadeau?.code)) {
    await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: miennes.envoyees.map((y) => (y.e === x.e ? { ...y, cadeau: { commande: p.commande, le: new Date().toISOString(), code: p.code } } : y)) });
    prevenirLAmi(supabase, c, x.e, { cadeau: true });
  }
  return { ok: true };
}
/** ✓ Le retour d'un cadeau payé chez Stripe (jusqu'au 28 décembre 2026) : le code se range avec la lettre, et l'ami est prévenu, une fois. */
export async function cadeauPaye(supabase: Supabase, commande: string): Promise<{ pour: string; lettre: string } | { erreur: string }> {
  const p = await verifierCadeau(supabase, commande);
  if ("erreur" in p) return p;
  const c = await lireCarnet(supabase, p.carnet);
  if (c) {
    const miennes = await lireAvantDEcrire(supabase, c.id);
    if (miennes.envoyees.some((y) => y.e === p.lettre && !y.cadeau?.code)) {
      await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: miennes.envoyees.map((y) => (y.e === p.lettre ? { ...y, cadeau: { commande, le: p.le, code: p.code } } : y)) });
      prevenirLAmi(supabase, c, p.lettre, { cadeau: true });
    }
  }
  return { pour: p.pour, lettre: p.lettre };
}
/** 🔄 Il a payé puis fermé la page avant le retour : on le retrouve à sa visite suivante. */
export async function rattraperCadeaux(supabase: Supabase, c: Carnet): Promise<void> {
  if (!cadeauOuvert()) return;
  for (const x of (await lireMiennes(supabase, c.id)).envoyees) if (x.cadeau && cadeauEnAttente(x.cadeau)) await cadeauPaye(supabase, x.cadeau.commande).catch(() => undefined);
}
/** ✅ Il la lit ; ou elle s'efface, et, s'il le veut, son auteur est bloqué (il n'en sait rien), ou signalé. */
export async function deciderReponse(supabase: Supabase, c: Carnet, id: unknown, quoi: unknown): Promise<{ ok: true; carnet?: Carnet } | Refus> {
  const miennes = await lireAvantDEcrire(supabase, c.id);
  const x = miennes.envoyees.find((y) => y.e === id);
  const r = x ? await lireReponse(supabase, x.e) : null;
  if (!x || !r || r.ferme || r.efface || r.amis) return { erreur: "Cette réponse n’est plus là.", statut: 410 };
  if (!DECISIONS.some((d) => d === quoi)) return { erreur: "Que veux-tu en faire ?", statut: 400 };
  const decision = quoi as Decision;
  if (decision === "lire") {
    // (ouvrir la conversation, c'est l'avoir lue)
    await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: miennes.envoyees.map((y) => (y === x ? { ...y, lue: true, vu: new Date().toISOString() } : y)) });
    return { ok: true };
  }
  if (decision === "amis") {
    // (chacun l'a voulu : lui en le proposant, elle après avoir lu sa réponse)
    if (!x.lue || !r.ami || !r.carnet || r.carnet === c.id) return { erreur: "Ce n’est pas encore possible.", statut: 409 };
    const autre = r.carnet;
    const { elle, lui } = await lireMots(supabase, x.e);
    const suite = [...elle.map((m) => ({ ...m, moi: true })), ...lui.map((m) => ({ ...m, moi: false }))];
    const sonRole = (await lireCarnet(supabase, autre))?.role ?? "normal";
    const carnet = await devenirAmis(supabase, c, autre);
    if (!carnet.amis?.some((a) => a.id === autre)) return { erreur: "Ton ami n’est plus là.", statut: 410 };
    await reprendreLesMots(supabase, c.id, autre, [{ de: c.id, le: x.le, texte: x.phrase, piece: x.matin ? { quoi: "matin", ...x.matin, mot: x.phrase } : x.moment && { quoi: "moment", ...x.moment, mot: x.phrase } }, { de: autre, le: r.le, texte: r.texte }, ...suite.map((m) => ({ de: m.moi ? c.id : autre, le: m.le, texte: m.texte, piece: m.piece, ciel: m.ciel, geste: m.geste, reponse: m.reponse, attention: m.attention && { ...m.attention, role: m.moi ? c.role : sonRole, ...(m.vecue ? { vecue: m.le, oui: m.vecue.oui } : {}) } }))]);
    await ecrire(supabase, `${LETTRES}/${x.e}-reponse.json`, { ...r, texte: "", amis: true } satisfies Reponse);
    for (const cote of ["elle", "lui", "vu"]) await depotDans(supabase, LETTRES).effacer(`${x.e}-${cote}.json`);
    await oublierNotif(supabase, abonneDeLaLettre(x.e));
    return { ok: true, carnet };
  }
  if (decision === "signaler") {
    const recus = (await lireMots(supabase, x.e)).lui.filter((m) => !m.attention?.quand);
    await garderSignalement(supabase, { quoi: "reponse", texte: [r.texte, ...recus.map(enMots)].filter(Boolean).join("\n"), prenom: r.prenom, auteur: r.carnet ?? r.appareil, par: c.id }, recus.flatMap(sesFichiers));
  }
  const bloques = decision === "effacer" ? miennes.bloques : [...new Set([...miennes.bloques, r.appareil, ...(r.carnet ? [r.carnet] : [])])];
  await ecrire(supabase, cheminMiennes(c.id), { envoyees: miennes.envoyees.filter((y) => y !== x), bloques });
  await detruire(supabase, x.e);
  return { ok: true };
}
const saConversation = async (supabase: Supabase, c: Carnet, id: unknown): Promise<{ e: string; role: RoleMini; fichiers: DroitFichiers } | null> => {
  const x = (await lireMiennes(supabase, c.id)).envoyees.find((y) => y.e === id);
  const r = x?.lue ? await lireReponse(supabase, x.e) : null;
  return x && r && !r.ferme && !r.efface && !r.amis ? { e: x.e, role: x.role, fichiers: fichiersEntre(majeur(c), r.majeur) } : null;
};
const PAS_ENCORE = { erreur: "Pas encore ouvert.", statut: 409 };
const FINIE = { erreur: "Cette conversation n’est plus là.", statut: 410 };
/** ✍️ Il continue la conversation. */
export async function ecrireDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, texte: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  const r = await ajouterMot(supabase, la.e, "elle", texte);
  if ("ok" in r) prevenirLAmi(supabase, c, la.e, { texte });
  return r;
}
/** 🌤️ Il change leur ciel : son ami n'a pas de Mini-moi, il le voit quand même (§ 24). */
export async function cielDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, monde: unknown, voulu?: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  if (!MONDE_OUVERT) return PAS_ENCORE;
  const role = estRoleMini(voulu) && c.roles[voulu] ? voulu : undefined;
  const r = await poserMonde(supabase, la.e, "elle", monde, await jusquOu(supabase, la.e), role ? { role, dit: la.role } : undefined);
  if ("ok" in r && r.change) prevenirLAmi(supabase, c, la.e, { change: r.change, role });
  return r;
}
/**
 * 😆 Il réagit d'un geste, seul : son ami n'a pas de Mini-moi (§ 29). Les mêmes règles qu'entre amis (`reagir`, `mini-amis-serveur.ts`) :
 * il le possède, tout sauf rire vient avec les 2,99 € et jamais entre un adulte et un mineur. `film` : à filmer, la première fois.
 */
export async function gesteDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, o: { geste: unknown; role: unknown }): Promise<{ film: { role: RoleMini; rush: Rush } } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  if (!GESTES_OUVERTS) return PAS_ENCORE;
  const geste = gesteMini(o.geste)?.cle;
  if (!geste || !estRoleMini(o.role) || !c.roles[o.role] || !saitFaire(o.role, geste)) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (!joueSeul(geste) || !seFilme(geste)) return { erreur: "Ça se joue à deux : il faut son Mini-moi.", statut: 409 };
  const droitIci = coupsEntre(c, la.fichiers);
  if (!pourTous(geste) && droitIci !== "oui") return { erreur: droitIci === "payer" ? "Ça vient avec les 2,99 €." : "Ici, seulement les rires.", statut: 403 };
  const dits = (await laSuite(supabase, la.e, "elle")).filter((m) => !m.geste && !m.attention?.quand);
  if (geste === "vu" && !dits.at(-1)?.moi) return { erreur: "Il t’a déjà été répondu.", statut: 409 };
  const x = await lireCote(supabase, la.e, "elle");
  if (x.mots.filter((m) => !vieille(m.le, 1)).length >= MOTS_PAR_JOUR) return { erreur: "Vous avez beaucoup parlé ! La suite demain.", statut: 429 };
  const sur = dits.findLast((m) => m.moi === (geste === "vu"))?.id ?? (geste === "vu" ? PHRASE : REPONSE);
  // (une réaction par message : la nouvelle remplace la sienne)
  const reste = x.mots.filter((m) => !(m.geste?.sur === sur && !estUnCoup(m.geste.geste)));
  if (reste.length < x.mots.length) await ecrire(supabase, `${LETTRES}/${la.e}-elle.json`, { ...x, mots: reste } satisfies Mots);
  await dansSonCote(supabase, la.e, "elle", { texte: "", geste: { geste, role: o.role, sur } });
  prevenirLAmi(supabase, c, la.e, { geste });
  return { film: { role: o.role, rush: rushDe(geste) } };
}
/**
 * 🌷 L'un des deux prépare une attention (§ 36). L'ami sans compte n'a ni ville (pas de « quand il pleuvra ») ni Mini-moi (leur marche ne
 * se filme pas : on avance à la première personne).
 */
const poserAttention = async (supabase: Supabase, e: string, cote: Cote, recu: unknown, o: { carnet: Carnet | null; fichiers: DroitFichiers }): Promise<{ ok: true; /** à lui dire tout de suite */ attention?: CleAttention } | Refus> => {
  if (!MONDE_OUVERT) return PAS_ENCORE;
  const p = (recu && typeof recu === "object" ? recu : {}) as Record<string, unknown>;
  const x = await lireCote(supabase, e, cote);
  if (x.mots.filter((m) => !vieille(m.le, 1)).length >= MOTS_PAR_JOUR || x.mots.filter((m) => m.attention && !vieille(m.le, 1)).length >= PIECES_PAR_JOUR) return { erreur: "Vous avez beaucoup partagé ! La suite demain.", statut: 429 };
  const cle = attentionDe(p.attention)?.cle;
  const quand = cle && quandsDe(cle, false).find((q) => q === p.quand);
  if (quand && (await lireMots(supabase, e))[cote].filter((m) => m.attention?.quand).length >= QUI_ATTENDENT) return { erreur: "Cinq attentions attendent déjà.", statut: 429 };
  const r = await attentionRecue(supabase, p, { ...o, base: baseDesPieces(e), mots: refus });
  if ("erreur" in r) return r;
  await dansSonCote(supabase, e, cote, { texte: "", attention: { ...r.preparee, ...(quand ? { quand } : {}) } });
  return { ok: true, attention: quand ? undefined : r.preparee.attention };
};
/** 🫴 L'autre l'a vécue, une seule fois ; à une invitation, il répond. */
const vivre = async (supabase: Supabase, e: string, cote: Cote, message: unknown, oui: unknown, fichiers: DroitFichiers): Promise<{ ok: true; reponse?: ReponseAttention } | Refus> => {
  const m = (await lireMots(supabase, e))[autreCote(cote)].find((y) => y.id === message && y.attention && !y.attention.quand);
  if (!m?.attention) return { erreur: "Elle n’est plus là.", statut: 404 };
  if (m.vecue) return { ok: true };
  const { attention, mot = "" } = m.attention;
  if (!pourTousLesAges(attention) && fichiers !== "oui") return { erreur: "Ici, seulement pour faire plaisir.", statut: 403 };
  const invite = Boolean(attentionDe(attention)?.invite);
  if (invite && typeof oui !== "boolean") return { erreur: "Oui ou non ?", statut: 400 };
  const x = await lireCote(supabase, e, cote);
  await ecrire(supabase, `${LETTRES}/${e}-${cote}.json`, { ...x, vecues: { ...x.vecues, [m.id]: invite ? { oui: oui === true } : {} } } satisfies Mots);
  if (!invite) return { ok: true };
  const reponse = { attention, oui: oui === true, mot };
  await dansSonCote(supabase, e, cote, { texte: "", reponse });
  return { ok: true, reponse };
};
export async function attentionDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, recu: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  const r = await poserAttention(supabase, la.e, "elle", recu, { carnet: c, fichiers: la.fichiers });
  if ("ok" in r && r.attention) prevenirLAmi(supabase, c, la.e, { attention: r.attention });
  return r;
}
export async function vivreDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, message: unknown, oui: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  const r = await vivre(supabase, la.e, "elle", message, oui, la.fichiers);
  if ("ok" in r && r.reponse) prevenirLAmi(supabase, c, la.e, { reponse: r.reponse });
  return r;
}
/** 📎 Il y met une photo, une vidéo, sa voix ou une scène (§ 17) ; ou il en retire une. */
export async function deposerDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, type: unknown) {
  const la = await saConversation(supabase, c, id);
  return la?.fichiers === "oui" ? ouDeposer(supabase, baseDesPieces(la.e), type) : FINIE;
}
export async function pieceDansLaLettre(supabase: Supabase, c: Carnet, id: unknown, piece: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  const r = await ajouterPiece(supabase, la.e, "elle", { piece, carnet: c, fichiers: la.fichiers });
  if ("ok" in r) prevenirLAmi(supabase, c, la.e, { piece });
  return r;
}
export async function retirerDeLaLettre(supabase: Supabase, c: Carnet, id: unknown, message: unknown): Promise<{ ok: true } | Refus> {
  const la = await saConversation(supabase, c, id);
  if (!la) return FINIE;
  await oterPiece(supabase, la.e, "elle", message);
  return { ok: true };
}
/** 🚩 Un ami de « Messages » : ce qu'il a envoyé est gardé pour être relu, et ils ne sont plus amis. */
export async function signalerAmi(supabase: Supabase, c: Carnet, ami: unknown): Promise<Carnet> {
  const x = await ceQuIlADit(supabase, c, ami);
  if (!x) return c;
  await garderSignalement(supabase, { quoi: "ami", texte: x.texte, prenom: x.prenom, auteur: x.id, par: c.id }, x.fichiers);
  return quitterAmi(supabase, c, x.id);
}
/** 🗑️ « Tout effacer » : ses envois et leurs réponses (`lettres.json` part avec son dossier). */
export async function oublierLettres(supabase: Supabase, c: Carnet): Promise<void> {
  for (const x of (await lireAvantDEcrire(supabase, c.id)).envoyees) await detruire(supabase, x.e);
}

// ─── l'ami qui ouvre le lien ─────────────────────────────────────────────────────────────────────────────────────────────

const ouverte = async (supabase: Supabase, jeton: string) => {
  const x = LETTRES_OUVERTES && JETON_MINI.test(jeton) ? await lireLettre(supabase, empreinte(jeton)) : null;
  if (!x || x.fermee) return null;
  // (on y a répondu : le lien reste leur conversation)
  return !vieille(x.le, LETTRE_JOURS) || (await enCours(supabase, empreinte(jeton))) ? x : null;
};
const enCours = async (supabase: Supabase, e: string): Promise<boolean> => {
  const r = await lireReponse(supabase, e);
  if (!r || r.ferme || r.efface) return false;
  return !vieille((await laSuite(supabase, e, "lui")).at(-1)?.le ?? r.le, SILENCE_JOURS);
};
const PLUS_LA = { erreur: "Ce lien a déjà servi, ou il n’est plus là.", statut: 410 };
export async function lettrePublique(supabase: Supabase, jeton: unknown): Promise<LettrePublique | null> {
  const x = await ouverte(supabase, s(jeton));
  const c = x ? await lireCarnet(supabase, x.de) : null;
  if (!x || !c?.roles[x.role]) return null;
  const image = await signer(supabase, `${dossier(x.de)}/roles/${x.role}/mini.webp`, 86_400).catch(() => "");
  return { prenom: x.prenom, role: x.role, image, phrase: x.phrase, fond: x.fond, moment: x.moment && (await momentPublic(supabase, x.de, x.moment)), matin: x.matin && (await matinPublic(supabase, x.de, x.matin)), etat: (await lireReponse(supabase, empreinte(s(jeton)))) ? "fermee" : "ouverte" };
}
/** 🔗 L'image que montre son lien dans WhatsApp. */
export async function apercuLettre(supabase: Supabase, jeton: string): Promise<{ de: string; image: Buffer } | null> {
  const x = await ouverte(supabase, jeton);
  const image = x ? await depotDans(supabase, LETTRES).lire(`${empreinte(jeton)}.jpg`).catch(() => null) : null;
  return x && image ? { de: x.prenom, image } : null;
}
/**
 * ↩️ Il répond, une fois. `cle` : pour l'effacer depuis son téléphone. `adulte` : il a moins de 18 ans, celui qui a envoyé 18 ans ou
 * plus ; on le lui dit, il confirme.
 */
export async function repondreLettre(supabase: Supabase, jeton: unknown, o: { texte: unknown; prenom: unknown; naissance: unknown; appareil: unknown; mini: unknown; confirme: boolean; ip: string }): Promise<{ cle: string } | { adulte: true } | Refus> {
  const x = await ouverte(supabase, s(jeton));
  const e = empreinte(s(jeton));
  if (!x || (await lireReponse(supabase, e))) return PLUS_LA;
  const texte = court(o.texte, REPONSE_MAX);
  const prenom = prenomMini(o.prenom);
  const age = ageDuMois(o.naissance);
  if (!texte) return { erreur: "Écris-lui un mot.", statut: 400 };
  if (!prenom) return { erreur: "Ton prénom ?", statut: 400 };
  if (age === null) return { erreur: "Ta date de naissance ?", statut: 400 };
  const non = refus(texte) || refus(prenom);
  if (non) return { erreur: non, statut: 400 };
  const compteur = `mini/_ip/${new Date().toISOString().slice(0, 10)}-lettre-${hache("mini-ip", o.ip).slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, compteur)).n) || 0;
  if (n >= REPONSES_PAR_JOUR) return { erreur: "Trop de réponses aujourd’hui. Reviens demain.", statut: 429 };
  if (age >= AGE_LETTRES && age < 18 && x.majeur && !o.confirme) return { adulte: true };
  const appareil = hache("appareil", /^[\w-]{16,64}$/.test(s(o.appareil)) ? s(o.appareil) : o.ip);
  const carnet = s(o.mini) ? (await carnetDuLien(supabase, s(o.mini)))?.id : undefined;
  const { bloques } = await lireMiennes(supabase, x.de);
  const bloque = bloques.includes(appareil) || Boolean(carnet && bloques.includes(carnet));
  const cle = randomBytes(24).toString("base64url");
  // (moins de 15 ans, ou bloqué : le lien se ferme, et l'on ne garde rien de ce qu'il a écrit)
  const ferme = age < AGE_LETTRES || bloque;
  const r: Reponse = { le: new Date().toISOString(), texte: ferme ? "" : texte, prenom: ferme ? "" : prenom, majeur: age >= 18, appareil, ...(carnet ? { carnet } : {}), cle: hache("reponse", cle), ...(ferme ? { ferme } : {}) };
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${LETTRES}/${e}-reponse.json`, Buffer.from(JSON.stringify(r)), { contentType: "application/json", upsert: false });
  if (error) {
    // (deux au même instant : une seule réponse ; sinon le stockage est en panne, et il faut le dire)
    if (await lireReponse(supabase, e)) return PLUS_LA;
    throw new Error(error.message);
  }
  await ecrireJson(supabase, compteur, { n: n + 1 });
  // (pas ses mots : il accepte d'abord de le lire)
  if (!ferme) apres(() => prevenirMini(supabase, x.de, { titre: `${prenom} t’a répondu`, corps: "Touche pour lire.", url: `/m#reponse-${e}`, tag: `reponse-${e.slice(0, 12)}`, prenom }));
  return age < AGE_LETTRES ? { erreur: `Répondre ici, c’est à partir de ${AGE_LETTRES} ans.`, statut: 403 } : { cle };
}
/** 🔑 Sa réponse à lui, avec sa clé. */
const laSienne = async (supabase: Supabase, jeton: unknown, cle: unknown): Promise<{ e: string; x: Lettre; r: Reponse } | null> => {
  const x = await ouverte(supabase, s(jeton));
  const e = empreinte(s(jeton));
  const r = x ? await lireReponse(supabase, e) : null;
  return x && r && !r.efface && r.cle === hache("reponse", s(cle)) ? { e, x, r } : null;
};
const aEteLue = async (supabase: Supabase, de: string, e: string) => (await lireMiennes(supabase, de)).envoyees.find((y) => y.e === e);
/** 💬 Leur conversation, vue par l'ami. (Bloqué ou trop jeune : rien ne le lui dit, elle n'est simplement jamais lue.) */
export async function suiteLettre(supabase: Supabase, jeton: unknown, cle: unknown): Promise<SuitePublique | null> {
  const la = await laSienne(supabase, jeton, cle);
  if (!la) return null;
  const { e, x, r } = la;
  const envoyee = r.ferme || r.amis ? undefined : await aEteLue(supabase, x.de, e);
  const lue = Boolean(envoyee?.lue);
  // (une lettre d'avant le 24 décembre 2026 n'avait pas gardé son lien : il le rapporte en l'ouvrant)
  if (lue && !envoyee!.jeton) {
    const m = await lireAvantDEcrire(supabase, x.de);
    await ecrire(supabase, cheminMiennes(x.de), { ...m, envoyees: m.envoyees.map((y) => (y.e === e ? { ...y, jeton: s(jeton) } : y)) });
  }
  const cadeau = lue && envoyee?.cadeau?.code && !(await cadeauPris(supabase, envoyee.cadeau)) ? envoyee.cadeau.code : "";
  const fichiers = fichiersEntre(x.majeur, r.majeur);
  if (lue) await livrer(supabase, e, "lui");
  const [suite, vu, c] = lue ? await Promise.all([laSuite(supabase, e, "lui"), jusquOu(supabase, e), lireCarnet(supabase, x.de)]) : [[], "", null];
  const monde = leurMonde(suite, vu);
  // (un geste aussi ne se joue tout seul qu'une fois)
  if (monde?.neuf || suite.some((m) => m.geste && !m.moi && m.le > vu)) await ecrire(supabase, `${LETTRES}/${e}-vu.json`, { vu: new Date().toISOString() });
  // (🎭 comme il a choisi de se montrer depuis sa lettre)
  const montre = suite.findLast((m) => !m.moi && m.ciel?.role && c?.roles[m.ciel.role])?.ciel?.role;
  const lui = montre ? { role: montre, image: await signer(supabase, `${dossier(x.de)}/roles/${montre}/mini.webp`, 86_400).catch(() => "") } : null;
  return { lui, texte: r.texte, lue, amis: Boolean(r.amis), propose: Boolean(r.ami), mots: await enPublic(supabase, suite, x.de, fichiers, vu), fichiers, monde, ciel: c !== null && MONDE_OUVERT, prenom: r.prenom, cadeau };
}
/** Il peut continuer : seulement quand l'autre a accepté de le lire. */
const ilContinue = async (supabase: Supabase, jeton: unknown, cle: unknown) => {
  const la = await laSienne(supabase, jeton, cle);
  const envoyee = la ? await aEteLue(supabase, la.x.de, la.e) : undefined;
  return !la || la.r.ferme || la.r.amis || !envoyee?.lue ? null : { ...la, vu: envoyee.vu ?? "", fichiers: fichiersEntre(la.x.majeur, la.r.majeur) };
};
/** ✍️ L'ami continue : un mot, ou une photo, une vidéo, sa voix (§ 17). */
export async function continuerLettre(supabase: Supabase, jeton: unknown, cle: unknown, o: { texte: unknown } | { piece: unknown }): Promise<{ suite: SuitePublique } | Refus> {
  const la = await ilContinue(supabase, jeton, cle);
  if (!la) return FINIE;
  const r = "piece" in o ? await ajouterPiece(supabase, la.e, "lui", { piece: o.piece, carnet: null, fichiers: la.fichiers }) : await ajouterMot(supabase, la.e, "lui", o.texte);
  if ("erreur" in r) return r;
  apres(() => prevenirMini(supabase, la.x.de, { ...ceQuIlRecoit(la.r.prenom, o), url: `/m#reponse-${la.e}`, tag: `reponse-${la.e.slice(0, 12)}`, prenom: la.r.prenom }));
  return { suite: (await suiteLettre(supabase, jeton, cle))! };
}
/** 🌤️ L'ami aussi change leur ciel, sans compte, si celui qui lui a écrit l'a. */
export async function cielParLAmi(supabase: Supabase, jeton: unknown, cle: unknown, monde: unknown): Promise<{ suite: SuitePublique } | Refus> {
  const la = await ilContinue(supabase, jeton, cle);
  if (!la) return FINIE;
  const c = await lireCarnet(supabase, la.x.de);
  if (!c || !MONDE_OUVERT) return PAS_ENCORE;
  const r = await poserMonde(supabase, la.e, "lui", monde, la.vu);
  if ("erreur" in r) return r;
  const { change } = r;
  if (change) apres(() => prevenirMini(supabase, la.x.de, { ...ceQuIlRecoit(la.r.prenom, { change }), url: `/m#reponse-${la.e}`, tag: `reponse-${la.e.slice(0, 12)}`, prenom: la.r.prenom }));
  return { suite: (await suiteLettre(supabase, jeton, cle))! };
}
/** 🌷 L'ami aussi en prépare une, ou vit celle qu'il a reçue. */
export async function attentionParLAmi(supabase: Supabase, jeton: unknown, cle: unknown, o: { envoi: unknown } | { message: unknown; oui: unknown }): Promise<{ suite: SuitePublique } | Refus> {
  const la = await ilContinue(supabase, jeton, cle);
  if (!la) return FINIE;
  const r = "envoi" in o ? await poserAttention(supabase, la.e, "lui", o.envoi, { carnet: null, fichiers: la.fichiers }) : await vivre(supabase, la.e, "lui", o.message, o.oui, la.fichiers);
  if ("erreur" in r) return r;
  const recu: Recu | null = "attention" in r && r.attention ? { attention: r.attention } : "reponse" in r && r.reponse ? { reponse: r.reponse } : null;
  if (recu) apres(() => prevenirMini(supabase, la.x.de, { ...ceQuIlRecoit(la.r.prenom, recu), url: `/m#reponse-${la.e}`, tag: `reponse-${la.e.slice(0, 12)}`, prenom: la.r.prenom }));
  return { suite: (await suiteLettre(supabase, jeton, cle))! };
}
export async function deposerParLAmi(supabase: Supabase, jeton: unknown, cle: unknown, type: unknown) {
  const la = await ilContinue(supabase, jeton, cle);
  return la?.fichiers === "oui" ? ouDeposer(supabase, baseDesPieces(la.e), type) : FINIE;
}
export async function retirerParLAmi(supabase: Supabase, jeton: unknown, cle: unknown, message: unknown): Promise<{ suite: SuitePublique } | Refus> {
  const la = await ilContinue(supabase, jeton, cle);
  if (!la) return FINIE;
  await oterPiece(supabase, la.e, "lui", message);
  return { suite: (await suiteLettre(supabase, jeton, cle))! };
}
/** 🗑️ Il reprend ce qu'il a écrit (lu ou pas). */
export async function effacerReponse(supabase: Supabase, jeton: unknown, cle: unknown): Promise<void> {
  if (!JETON_MINI.test(s(jeton))) return;
  const e = empreinte(s(jeton));
  const r = await lireReponse(supabase, e);
  if (!r || r.cle !== hache("reponse", s(cle))) return;
  await ecrire(supabase, `${LETTRES}/${e}-reponse.json`, { ...r, texte: "", prenom: "", efface: true } satisfies Reponse);
  await effacerLaSuite(supabase, e);
  await oublierNotif(supabase, abonneDeLaLettre(e));
}
/** 🤝 Il a son Mini-moi, et propose d'être amis : l'autre décidera, une fois sa réponse lue. */
export async function proposerAmis(supabase: Supabase, jeton: unknown, cle: unknown, mini: unknown): Promise<{ ok: true } | Refus> {
  const c = await carnetDuLien(supabase, s(mini));
  const e = empreinte(s(jeton));
  const r = JETON_MINI.test(s(jeton)) ? await lireReponse(supabase, e) : null;
  if (!c || !r || r.cle !== hache("reponse", s(cle))) return PLUS_LA;
  if (!r.efface && !r.ferme && !r.amis) await ecrire(supabase, `${LETTRES}/${e}-reponse.json`, { ...r, carnet: c.id, ami: true } satisfies Reponse);
  return { ok: true };
}
/** 🚩 L'ami signale ce que dit ce Mini-moi : le lien se ferme, le propriétaire le relit. */
export async function signalerLettre(supabase: Supabase, jeton: unknown, ip: string): Promise<void> {
  const x = await ouverte(supabase, s(jeton));
  if (!x) return;
  const recus = (await lireMots(supabase, empreinte(s(jeton)))).elle.filter((m) => !m.attention?.quand);
  await garderSignalement(supabase, { quoi: "lettre", texte: [x.phrase, x.moment ? `(${x.moment.titre})` : "", ...recus.map(enMots)].filter(Boolean).join("\n"), prenom: x.prenom, auteur: x.de, par: hache("mini-ip", ip).slice(0, 24) }, recus.flatMap(sesFichiers));
  await ecrire(supabase, `${LETTRES}/${empreinte(s(jeton))}.json`, { ...x, fermee: true } satisfies Lettre);
}

// ─── ce que le propriétaire relit ────────────────────────────────────────────────────────────────────────────────────────

/** `fichiers` : recopiés, car la conversation s'efface aussitôt (les vingt derniers). */
export async function garderSignalement(supabase: Supabase, x: Omit<Signalement, "id" | "le" | "fichiers">, fichiers: string[] = []): Promise<void> {
  const le = new Date().toISOString();
  const id = `${le.slice(0, 10)}-${nouvelId(10)}`;
  const gardes: string[] = [];
  for (const [k, f] of fichiers.slice(-20).entries()) {
    const nom = `${id}-${k}.${f.split(".").at(-1)}`;
    const { error } = await supabase.storage.from(SEAU_FIGURINES).copy(f, `${SIGNALEMENTS}/${nom}`);
    if (error) signalerPanne("petit ClikMe · fichier signalé", error);
    else gardes.push(nom);
  }
  await ecrire(supabase, `${SIGNALEMENTS}/${id}.json`, { id, le, ...x, texte: x.texte.slice(-4000), fichiers: gardes } satisfies Signalement);
  await prevenir().catch((e) => signalerPanne("petit ClikMe · signalement", e));
}
const DE_CLIKME = () => s(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>");
/** 🔔 Ce que dit la notification : ses mots, ou ce qu'il vient d'envoyer. */
type Recu = { texte: unknown } | { piece: unknown } | { change: Change; role?: RoleMini } | { geste: Geste } | { cadeau: true } | { attention: CleAttention } | { reponse: ReponseAttention };
const ceQuIlRecoit = (prenom: string, o: Recu) =>
  "cadeau" in o ? motDuCadeau(prenom) : "attention" in o ? { titre: `${prenom} ${attentionDe(o.attention)!.lui}`, corps: "Touche pour l’ouvrir." } : "reponse" in o ? { titre: `${prenom} ${reponseEnMots(false, o.reponse.oui, o.reponse.attention)}`, corps: o.reponse.mot || "Touche pour lui écrire." } : "geste" in o ? { titre: `${prenom} ${gesteMini(o.geste)?.lui ?? "a réagi"}`, corps: "Touche pour voir." } : "change" in o ? { titre: `${prenom} ${mondeEnMots(false, o.change, o.role)}`, corps: "Touche pour voir." } : "piece" in o ? pieceEnMots(prenom, s((o.piece as { quoi?: unknown } | null)?.quoi)) : { titre: prenom, corps: corpsDuMot(court(o.texte, REPONSE_MAX)) };
/** 🔔 L'ami sans compte, s'il l'a demandé sur son téléphone : son lien rouvre leur conversation. */
const prevenirLAmi = (supabase: Supabase, c: Carnet, e: string, o: Recu) =>
  apres(async () => {
    const jeton = (await lireMiennes(supabase, c.id)).envoyees.find((y) => y.e === e)?.jeton;
    if (jeton) await prevenirMini(supabase, abonneDeLaLettre(e), { ...ceQuIlRecoit(c.prenom, o), url: `/m/mot/${jeton}`, tag: `lettre-${e.slice(0, 12)}` });
  });
/** 🔔 L'ami sans compte veut être prévenu sur ce téléphone (sa clé prouve que c'est lui). */
export async function abonnerLAmi(supabase: Supabase, jeton: unknown, cle: unknown, abonnement: unknown): Promise<{ ok: true } | Refus> {
  const la = await laSienne(supabase, jeton, cle);
  return la ? abonnerMini(supabase, abonneDeLaLettre(la.e), abonnement, true) : FINIE;
}
/** (sans le contenu : il se lit dans l'admin) */
async function prevenir(): Promise<void> {
  const to = s(process.env.SITE_NOTIFY_EMAIL || process.env.ADMIN_NOTIFICATION_EMAIL);
  const key = s(process.env.RESEND_API_KEY);
  if (!to || !key) return console.warn("[mini] signalement gardé, e-mail non envoyé : réglage absent");
  const { Resend } = await import("resend");
  const { error } = await new Resend(key).emails.send({ from: DE_CLIKME(), to, subject: "🚩 Un message signalé sur ClikMe", text: `Quelqu'un a signalé un message d'un Mini-moi. À relire : ${SITE_URL}/admin/humain/signales` });
  if (error) throw new Error(error.message);
}
export async function lesSignalements(supabase: Supabase): Promise<(Signalement & { adresses: string[] })[]> {
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(SIGNALEMENTS, { limit: 1000, sortBy: { column: "name", order: "desc" } });
  if (error) throw new Error(error.message);
  const tous = await Promise.all((data ?? []).filter((f) => f.name.endsWith(".json")).slice(0, 200).map((f) => lireJson<Signalement>(supabase, `${SIGNALEMENTS}/${f.name}`)));
  return Promise.all(tous.filter((x): x is Signalement => Boolean(x.id)).map(async (x) => ({ ...x, adresses: await Promise.all((x.fichiers ?? []).map((f) => signer(supabase, `${SIGNALEMENTS}/${f}`))) })));
}
export async function classerSignalement(supabase: Supabase, id: unknown, /** 🌙 il ne reviendra plus jamais à 21 h */ banni = false): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9]{10}$/.test(s(id))) return;
  const x = await lireJson<Signalement>(supabase, `${SIGNALEMENTS}/${s(id)}.json`);
  if (x.quoi === "trois") await jugerTrois(supabase, s(x.auteur), s(x.par), banni);
  for (const f of x.fichiers ?? []) await effacerFichier(supabase, `${SIGNALEMENTS}/${f}`);
  await depotDans(supabase, SIGNALEMENTS).effacer(`${s(id)}.json`);
}
