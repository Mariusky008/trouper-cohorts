/**
 * 💌 LA RÉPONSE D'UN AMI, SANS COMPTE, CÔTÉ SERVEUR (`docs/univers/album.md` § 12, protections du § 6.2). La forme : `mini-lettres.ts`.
 *
 * Un lien par envoi, une seule réponse, une semaine. L'ami dit son mois de naissance : on n'en garde que « 18 ans ou plus », ou
 * pas. Rien n'arrive chez l'autre sans qu'il accepte. Rangé dans le seau privé :
 *   · `mini/_lettres/<empreinte du jeton>.json` et `.jpg` : ce que dit son Mini-moi, et l'image que montre le lien ;
 *   · `mini/_lettres/<empreinte>-reponse.json` : la réponse (le premier arrivé l'écrit) ;
 *   · `mini/<id>/lettres.json` : celles qu'il a envoyées, ce qu'il en a fait, ceux qu'il a bloqués ;
 *   · `mini/_signalements/<id>.json` : ce que le propriétaire doit relire (`/admin/humain/signales`).
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { signaler as signalerPanne } from "@/lib/signaler";
import { SITE_URL } from "@/lib/site-url";
import { SEAU_FIGURINES, depotDans, ecrireJson, lireJson, signer } from "./ma-figurine-serveur";
import { devenirAmis } from "./mini-amis-serveur";
import { ditOuLeTrouver } from "./mini-album";
import { JETON_MINI, estRoleMini, prenomMini, type Carnet, type RoleMini } from "./mini-clikme";
import { carnetDuLien, dossier, ecrireCarnet, imageRecue, lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { AGE_LETTRES, DECISIONS, LETTRES_OUVERTES, LETTRE_JOURS, PHRASE_MAX, REPONSE_JOURS, REPONSE_MAX, ageDuMois, type Decision, type DroitLettres, type LettrePublique, type LettresPubliques } from "./mini-lettres";
import { motInterdit } from "./mots-interdits";
import { joindreAilleurs } from "./salons-ouverts";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
type Lettre = { version: 1; de: string; prenom: string; role: RoleMini; phrase: string; le: string; /** celui qui l'envoie a dit avoir 18 ans */ majeur: boolean; fermee?: boolean };
/** `ferme` : partie nulle part (moins de 15 ans, ou bloqué) ; `efface` : son auteur ou celui qui la reçoit l'a retirée. */
type Reponse = { le: string; texte: string; prenom: string; majeur: boolean; appareil: string; carnet?: string; /** il propose d’être amis */ ami?: boolean; cle: string; ferme?: boolean; efface?: boolean };
type Envoyee = { e: string; le: string; phrase: string; role: RoleMini; lue?: boolean };
type MesLettres = { envoyees: Envoyee[]; /** appareils et petits ClikMe qu'il ne veut plus lire */ bloques: string[] };
type Signalement = { id: string; le: string; quoi: "reponse" | "lettre"; texte: string; prenom: string; /** qui l'a écrit, qui l'a signalé */ auteur: string; par: string };

const LETTRES = "mini/_lettres";
const SIGNALEMENTS = "mini/_signalements";
const LETTRES_PAR_JOUR = 20;
const REPONSES_PAR_JOUR = 20;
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
  for (const nom of [`${e}-reponse.json`, `${e}.jpg`, `${e}.json`]) await depotDans(supabase, LETTRES).effacer(nom);
};
/** Ce qui ne part pas, dans un sens comme dans l'autre. */
const refus = (t: string): string => {
  if (motInterdit(t)) return "Pas ce mot-là. Trouve mieux !";
  if (joindreAilleurs(t)) return "Ni numéro, ni adresse, ni réseau social ici.";
  return ditOuLeTrouver(t) ? "On saurait où te trouver. Écris-le sans l’adresse ni le nom de l’école." : "";
};

// ─── celui qui envoie ────────────────────────────────────────────────────────────────────────────────────────────────────

const droit = (c: Carnet): DroitLettres => {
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
export async function envoyerLettre(supabase: Supabase, c: Carnet, o: { phrase: unknown; role: unknown; image: unknown }): Promise<{ jeton: string } | Refus> {
  if (droit(c) !== "oui") return { erreur: "Pas encore ouvert.", statut: 409 };
  const role = estRoleMini(o.role) ? o.role : c.role;
  const phrase = court(o.phrase, PHRASE_MAX);
  if (!c.roles[role]) return { erreur: "Ce Mini-moi est encore fermé.", statut: 400 };
  if (!phrase) return { erreur: "Il lui dit quoi ?", statut: 400 };
  const non = refus(phrase);
  if (non) return { erreur: non, statut: 400 };
  const miennes = await lireAvantDEcrire(supabase, c.id);
  if (miennes.envoyees.filter((x) => !vieille(x.le, 1)).length >= LETTRES_PAR_JOUR) return { erreur: "Il est fatigué ! Il repart demain.", statut: 429 };
  const image = await imageRecue(o.image);
  if (!image) return { erreur: "L’image n’est pas arrivée. Réessaie.", statut: 400 };
  const jeton = randomBytes(24).toString("base64url");
  const e = empreinte(jeton);
  const le = new Date().toISOString();
  if (!(await depotDans(supabase, LETTRES).ecrire(`${e}.jpg`, await sharp(image).resize(630, 788).jpeg({ quality: 80 }).toBuffer(), "image/jpeg"))) throw new Error("lettre refusée par le stockage");
  await ecrire(supabase, `${LETTRES}/${e}.json`, { version: 1, de: c.id, prenom: c.prenom, role, phrase, le, majeur: majeur(c) } satisfies Lettre);
  // (celles d'il y a plus d'une semaine, jamais répondues : elles s'effacent)
  const gardees: Envoyee[] = [];
  for (const x of miennes.envoyees) {
    if (vieille(x.le, LETTRE_JOURS) && !(await lireReponse(supabase, x.e))) await detruire(supabase, x.e);
    else gardees.push(x);
  }
  await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: [...gardees, { e, le, phrase, role }] });
  return { jeton };
}
/** 📬 Les réponses qui l'attendent, et celles qu'il a acceptées, la plus récente d'abord. */
export async function lettresPubliques(supabase: Supabase, c: Carnet): Promise<LettresPubliques> {
  if (!LETTRES_OUVERTES) return { droit: "non", reponses: [] };
  const { envoyees } = await lireMiennes(supabase, c.id);
  const reponses = await Promise.all(
    envoyees.slice(-60).map(async (x) => {
      const r = await lireReponse(supabase, x.e);
      if (!r || r.ferme || r.efface || (!x.lue && vieille(r.le, REPONSE_JOURS))) return null;
      return { id: x.e, phrase: x.phrase, role: x.role, prenom: r.prenom, le: r.le, majeur: r.majeur && !majeur(c), texte: x.lue ? r.texte : null, ami: Boolean(r.ami && r.carnet && r.carnet !== c.id && !c.amis?.some((a) => a.id === r.carnet)) };
    }),
  );
  return { droit: droit(c), reponses: reponses.filter((r) => r !== null).sort((a, b) => b.le.localeCompare(a.le)) };
}
/** ✅ Il la lit ; ou elle s'efface, et, s'il le veut, son auteur est bloqué (il n'en sait rien), ou signalé. */
export async function deciderReponse(supabase: Supabase, c: Carnet, id: unknown, quoi: unknown): Promise<{ ok: true; carnet?: Carnet } | Refus> {
  const miennes = await lireAvantDEcrire(supabase, c.id);
  const x = miennes.envoyees.find((y) => y.e === id);
  const r = x ? await lireReponse(supabase, x.e) : null;
  if (!x || !r || r.ferme || r.efface) return { erreur: "Cette réponse n’est plus là.", statut: 410 };
  if (!DECISIONS.some((d) => d === quoi)) return { erreur: "Que veux-tu en faire ?", statut: 400 };
  const decision = quoi as Decision;
  if (decision === "lire") {
    await ecrire(supabase, cheminMiennes(c.id), { ...miennes, envoyees: miennes.envoyees.map((y) => (y === x ? { ...y, lue: true } : y)) });
    return { ok: true };
  }
  if (decision === "amis") {
    // (chacun l'a voulu : lui en le proposant, elle après avoir lu sa réponse)
    if (!x.lue || !r.ami || !r.carnet || r.carnet === c.id) return { erreur: "Ce n’est pas encore possible.", statut: 409 };
    return { ok: true, carnet: await devenirAmis(supabase, c, r.carnet) };
  }
  if (decision === "signaler") await garderSignalement(supabase, { quoi: "reponse", texte: r.texte, prenom: r.prenom, auteur: r.carnet ?? r.appareil, par: c.id });
  const bloques = decision === "effacer" ? miennes.bloques : [...new Set([...miennes.bloques, r.appareil, ...(r.carnet ? [r.carnet] : [])])];
  await ecrire(supabase, cheminMiennes(c.id), { envoyees: miennes.envoyees.filter((y) => y !== x), bloques });
  await detruire(supabase, x.e);
  return { ok: true };
}
/** 🗑️ « Tout effacer » : ses envois et leurs réponses (`lettres.json` part avec son dossier). */
export async function oublierLettres(supabase: Supabase, c: Carnet): Promise<void> {
  for (const x of (await lireAvantDEcrire(supabase, c.id)).envoyees) await detruire(supabase, x.e);
}

// ─── l'ami qui ouvre le lien ─────────────────────────────────────────────────────────────────────────────────────────────

const ouverte = async (supabase: Supabase, jeton: string) => {
  const x = LETTRES_OUVERTES && JETON_MINI.test(jeton) ? await lireLettre(supabase, empreinte(jeton)) : null;
  return x && !x.fermee && !vieille(x.le, LETTRE_JOURS) ? x : null;
};
const PLUS_LA = { erreur: "Ce lien a déjà servi, ou il n’est plus là.", statut: 410 };
export async function lettrePublique(supabase: Supabase, jeton: unknown): Promise<LettrePublique | null> {
  const x = await ouverte(supabase, s(jeton));
  const c = x ? await lireCarnet(supabase, x.de) : null;
  if (!x || !c?.roles[x.role]) return null;
  const image = await signer(supabase, `${dossier(x.de)}/roles/${x.role}/mini.webp`, 86_400).catch(() => "");
  return { prenom: x.prenom, role: x.role, image, phrase: x.phrase, etat: (await lireReponse(supabase, empreinte(s(jeton)))) ? "fermee" : "ouverte" };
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
  return age < AGE_LETTRES ? { erreur: `Répondre ici, c’est à partir de ${AGE_LETTRES} ans.`, statut: 403 } : { cle };
}
/** 🗑️ Il reprend ce qu'il a écrit (lu ou pas). */
export async function effacerReponse(supabase: Supabase, jeton: unknown, cle: unknown): Promise<void> {
  if (!JETON_MINI.test(s(jeton))) return;
  const e = empreinte(s(jeton));
  const r = await lireReponse(supabase, e);
  if (!r || r.cle !== hache("reponse", s(cle))) return;
  await ecrire(supabase, `${LETTRES}/${e}-reponse.json`, { ...r, texte: "", prenom: "", efface: true } satisfies Reponse);
}
/** 🤝 Il a son Mini-moi, et propose d'être amis : l'autre décidera, une fois sa réponse lue. */
export async function proposerAmis(supabase: Supabase, jeton: unknown, cle: unknown, mini: unknown): Promise<{ ok: true } | Refus> {
  const c = await carnetDuLien(supabase, s(mini));
  const e = empreinte(s(jeton));
  const r = JETON_MINI.test(s(jeton)) ? await lireReponse(supabase, e) : null;
  if (!c || !r || r.cle !== hache("reponse", s(cle))) return PLUS_LA;
  if (!r.efface && !r.ferme) await ecrire(supabase, `${LETTRES}/${e}-reponse.json`, { ...r, carnet: c.id, ami: true } satisfies Reponse);
  return { ok: true };
}
/** 🚩 L'ami signale ce que dit ce Mini-moi : le lien se ferme, le propriétaire le relit. */
export async function signalerLettre(supabase: Supabase, jeton: unknown, ip: string): Promise<void> {
  const x = await ouverte(supabase, s(jeton));
  if (!x) return;
  await garderSignalement(supabase, { quoi: "lettre", texte: x.phrase, prenom: x.prenom, auteur: x.de, par: hache("mini-ip", ip).slice(0, 24) });
  await ecrire(supabase, `${LETTRES}/${empreinte(s(jeton))}.json`, { ...x, fermee: true } satisfies Lettre);
}

// ─── ce que le propriétaire relit ────────────────────────────────────────────────────────────────────────────────────────

async function garderSignalement(supabase: Supabase, x: Omit<Signalement, "id" | "le">): Promise<void> {
  const le = new Date().toISOString();
  const id = `${le.slice(0, 10)}-${nouvelId(10)}`;
  await ecrire(supabase, `${SIGNALEMENTS}/${id}.json`, { id, le, ...x } satisfies Signalement);
  await prevenir().catch((e) => signalerPanne("petit ClikMe · signalement", e));
}
/** (sans le contenu : il se lit dans l'admin) */
async function prevenir(): Promise<void> {
  const to = s(process.env.SITE_NOTIFY_EMAIL || process.env.ADMIN_NOTIFICATION_EMAIL);
  const key = s(process.env.RESEND_API_KEY);
  if (!to || !key) return console.warn("[mini] signalement gardé, e-mail non envoyé : réglage absent");
  const { Resend } = await import("resend");
  const { error } = await new Resend(key).emails.send({ from: s(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>"), to, subject: "🚩 Un message signalé sur ClikMe", text: `Quelqu'un a signalé un message d'un Mini-moi. À relire : ${SITE_URL}/admin/humain/signales` });
  if (error) throw new Error(error.message);
}
export async function lesSignalements(supabase: Supabase): Promise<Signalement[]> {
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(SIGNALEMENTS, { limit: 200, sortBy: { column: "name", order: "desc" } });
  if (error) throw new Error(error.message);
  const tous = await Promise.all((data ?? []).map((f) => lireJson<Signalement>(supabase, `${SIGNALEMENTS}/${f.name}`)));
  return tous.filter((x): x is Signalement => Boolean(x.id));
}
export async function classerSignalement(supabase: Supabase, id: unknown): Promise<void> {
  if (/^\d{4}-\d{2}-\d{2}-[a-z0-9]{10}$/.test(s(id))) await depotDans(supabase, SIGNALEMENTS).effacer(`${s(id)}.json`);
}
