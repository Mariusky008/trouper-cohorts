/**
 * 😆 SES GESTES FILMÉS, CÔTÉ SERVEUR (`docs/univers/album.md` § 18). Tout se lit dans les noms des fichiers de `mini/<id>/gestes/`, jamais
 * dans son carnet (que d'autres écrivent au même moment) :
 *   · `<rôle>-<geste>-1.json`, `-2.json` : une prise réservée, posée sans jamais écraser (deux touchers n'en paient qu'une) ;
 *   (`<geste>` : aussi ce qu'il reçoit, `recoit`, `tombe`, filmé quand un ami lui fait le coup)
 *   · `<rôle>-<geste>.json` : la commande en cours ; `<rôle>-<geste>.mp4` : le geste, pour toujours.
 * Chaque vidéo payée laisse aussi une ligne dans `mini/_gestes/<jour>/` : le plafond se compte là.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import sharp from "sharp";
import { baseAvecMarge } from "./ange-demon-fabrique-serveur";
import { boiteVisible, detourer } from "./detourage-vert";
import { SEAU_FIGURINES, depotDans, signer } from "./ma-figurine-serveur";
import { AMIS_EMMENES, CONSIGNES, GESTES, GESTES_DU_MOT, GESTES_DU_MOT_FILMES, GESTES_OUVERTS, JEU_DU_GESTE, PRISES, REACTIONS, REACTIONS_FILMEES, RUSH_DU_SUJET, VIDEOS_PAR_JOUR, VIDEOS_PAR_PERSONNE, rushDe, type ClipsDuMot, type Geste, type GesteDuMot, type MesGestes, type Reaction, type Rush } from "./mini-gestes";
import { ESSAYEURS } from "./mini-film";
import { TRIO, estRoleRire, type Carnet, type RoleMini } from "./mini-clikme";
import { comprendre } from "./mini-mots";
import type { Acteur, Matin, MatinPublic } from "./mini-matin";
import type { Moment, MomentPublic } from "./mini-videos";
import { dossier, ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { MARGE_AILES } from "./photo-commentee";
import { commanderUneVideoGoogle, suivreChezGoogle } from "./pieces-vivantes-serveur";
import { STYLE_VERT } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const TOURNAGE_MAX = 15 * 60_000;
/** (réservée, mais jamais partie chez Google : la fonction s'est arrêtée entre les deux) */
const COMMANDE_MAX = 2 * 60_000;
const chez = (id: string) => `${dossier(id)}/gestes`;
/** `avec` : le vol, filmé avec cet ami-là. */
export type Passager = { id: string; role: RoleMini };
const nomDe = (role: RoleMini, geste: Rush, avec?: Passager) => `${role}-${geste}${avec ? `-${avec.id}-${avec.role}` : ""}`;
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));

/** Posé une seule fois : `false`, il y était déjà. */
async function poserUneFois(supabase: Supabase, chemin: string, o: unknown): Promise<boolean> {
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(chemin, enJson(o), { contentType: "application/json", upsert: false });
  return !error;
}

// ─── à qui c'est ouvert ──────────────────────────────────────────────────────────────────────────────────────────────────

/** 💛 Offert par un avis, il rit seulement ; un seul achat (ou un code), ou le trio entier, et tout est à lui. */
export const toutFaire = (c: Pick<Carnet, "achats" | "roles">) => Boolean(c.achats?.length) || Object.values(c.roles).some((r) => r?.par === "achat") || TRIO.every((r) => c.roles[r]);
/** 🧪 `/m/<jeton>?gestes=1` : les Mini-moi du propriétaire, et leur bourse offerte ; les places sont comptées. */
export async function essayerGestes(supabase: Supabase, c: Carnet): Promise<Carnet> {
  if (c.essaiGestes) return c;
  for (let k = 1; k <= ESSAYEURS; k++) {
    if (!(await poserUneFois(supabase, `mini/_essai-gestes-${k}.json`, { qui: c.id }))) continue;
    const carnet = { ...((await lireCarnet(supabase, c.id)) ?? c), essaiGestes: true };
    await ecrireCarnet(supabase, carnet);
    return carnet;
  }
  return c;
}

// ─── filmer ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Le tiroir d'un geste, avec les noms qu'attend `suivreChezGoogle` (`video.json`, `video.mp4`). */
function tiroir(supabase: Supabase, id: string, nom: string): ReturnType<typeof depotDans> {
  const d = depotDans(supabase, chez(id));
  const vrai = (n: string) => n.replace(/^video/, nom);
  return { lister: () => d.lister(), lire: (n) => d.lire(vrai(n)), ecrire: (n, o, t) => d.ecrire(vrai(n), o, t), effacer: (n) => d.effacer(vrai(n)) };
}

const compteDuJour = (le: string) => `mini/_gestes/${le.slice(0, 10)}`;
/** 💶 Assez de vidéos pour aujourd'hui, chez tous ou chez lui ? */
async function plafond(supabase: Supabase, id: string): Promise<boolean> {
  const deja = await depotDans(supabase, compteDuJour(new Date().toISOString())).lister();
  return deja.length >= VIDEOS_PAR_JOUR || deja.filter((n) => n.startsWith(`${id}-`)).length >= VIDEOS_PAR_PERSONNE;
}

/** 🎬 Ce geste n'a jamais été filmé : on le commande (≈ 0,076 $). Déjà fait, en cours, raté deux fois, ou plafond atteint : rien. Qui en a le droit s'est décidé avant (`reagir`). */
export async function filmerGeste(supabase: Supabase, c: Carnet, role: RoleMini, geste: Rush, avec?: Passager): Promise<boolean> {
  if (!GESTES_OUVERTS || !c.roles[role]) return false;
  const nom = nomDe(role, geste, avec);
  const noms = await depotDans(supabase, chez(c.id)).lister();
  if (noms.includes(`${nom}.mp4`) || noms.includes(`${nom}.json`)) return false;
  const prise = Array.from({ length: PRISES }, (_, k) => `${nom}-${k + 1}.json`).find((n) => !noms.includes(n));
  const baseDe = (id: string, r: RoleMini) => depotDans(supabase, `${dossier(id)}/roles/${r}`).lire("base.png").catch(() => null);
  const [base, sienne] = prise ? await Promise.all([baseDe(c.id, role), avec ? baseDe(avec.id, avec.role) : null]) : [];
  if (!prise || !base || (avec && !sienne)) return false;
  const le = new Date().toISOString();
  const compte = compteDuJour(le);
  if (await plafond(supabase, c.id)) {
    console.warn("[mini] gestes : plafond atteint");
    return false;
  }
  // (réservé AVANT de payer)
  if (!(await poserUneFois(supabase, `${chez(c.id)}/${prise}`, { le }))) return false;
  const d = tiroir(supabase, c.id, nom);
  const ligne = `${c.id}-${le.replace(/\D/g, "")}-${prise}`;
  const r = await (async () => {
    if (!(await d.ecrire("video.json", enJson({ id: "", le }), "application/json")) || !(await poserUneFois(supabase, `${compte}/${ligne}`, { le }))) return { erreur: "le stockage refuse" };
    return commanderUneVideoGoogle(`${geste === "marche" || geste === "rire" || geste === "numero" || REACTIONS.some((x) => x === geste) ? STYLE_VERT : STYLE_VERT.replace("no objects, ", "")} ${geste === "marche" ? "" : JEU_DU_GESTE}\nAction: ${CONSIGNES[geste](role)}`, sienne ? await baseADeux(base, sienne) : await baseAvecMarge(base, MARGE_AILES), { resolution: "360p", secondes: 3, boucle: false });
  })().catch((e) => ({ erreur: e instanceof Error ? e.message : String(e) }));
  if ("erreur" in r) {
    console.warn("[mini] geste refusé", r.erreur);
    // (rien n'a été payé : la prise se rend)
    await Promise.all([d.effacer("video.json"), depotDans(supabase, chez(c.id)).effacer(prise), depotDans(supabase, compte).effacer(ligne)].map((x) => x.catch(() => undefined)));
    return false;
  }
  await d.ecrire("video.json", enJson({ id: r.id, le }), "application/json");
  return true;
}

/** 📺 (§ 30) Où en est cette réaction ; jamais filmée, `filmer` la commande : une fois par personne, avec un seul de ses Mini-moi, une seule prise. */
export async function reactionFilmee(supabase: Supabase, c: Carnet, o: { role: unknown; reaction: unknown }): Promise<{ clip: string; attend: boolean; filmer?: () => Promise<boolean> } | null> {
  const role = (Object.keys(c.roles) as RoleMini[]).find((r) => r === o.role && !estRoleRire(r));
  const reaction = REACTIONS.find((r) => r === o.reaction);
  if (!role || !reaction || !GESTES_OUVERTS || !REACTIONS_FILMEES) return null;
  const { clip } = await clipsDe(supabase, c.id)(role, reaction, "");
  if (clip) return { clip, attend: false };
  const noms = await depotDans(supabase, chez(c.id)).lister();
  if (noms.includes(`${nomDe(role, reaction)}.json`)) return { clip: "", attend: true };
  // (déjà prise, avec lui ou un autre des siens ; ou plus rien ne se filme aujourd'hui : son image bouge, en secours)
  if (noms.some((n) => n.endsWith(`-${reaction}-1.json`)) || (await plafond(supabase, c.id))) return { clip: "", attend: false };
  return { clip: "", attend: true, filmer: () => filmerGeste(supabase, c, role, reaction) };
}

/** 🦸 Les deux, assis côte à côte comme dans la conversation, avec de la place au-dessus pour s'envoler. */
async function baseADeux(lui: Buffer, ami: Buffer): Promise<Buffer> {
  const [L, H, PIEDS] = [720, 1280, 900];
  const decoupes = await Promise.all(
    [lui, ami].map(async (b) => {
      const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const p = new Uint8ClampedArray(data);
      detourer(p);
      const x = boiteVisible(p, info.width, info.height);
      if (!x) throw new Error("image de base vide");
      return sharp(Buffer.from(p), { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: x.g, top: x.haut, width: x.d - x.g + 1, height: x.bas - x.haut + 1 }).png().toBuffer({ resolveWithObject: true });
    }),
  );
  const parts = [1, 0.94];
  const larges = decoupes.map(({ info }, k) => (info.width / info.height) * parts[k]);
  const h = Math.min(430, 620 / (larges[0] + larges[1]));
  let left = Math.round((L - h * (larges[0] + larges[1])) / 2);
  const poses = [];
  for (const [k, { data }] of decoupes.entries()) {
    const haut = Math.round(h * parts[k]);
    poses.push({ input: await sharp(data).resize({ height: haut }).png().toBuffer(), left, top: PIEDS - haut });
    left += Math.round(h * larges[k]);
  }
  return sharp({ create: { width: L, height: H, channels: 3, background: { r: 10, g: 172, b: 66 } } }).composite(poses).png().toBuffer();
}
/** Son Héros peut-il emmener cet ami ? (cinq au plus, un même ami autant de fois qu'il veut) */
export async function peutEmmener(supabase: Supabase, id: string, ami: string): Promise<boolean> {
  const deja = new Set((await depotDans(supabase, chez(id)).lister()).flatMap((n) => n.match(/-envol-([a-z0-9]{12})-/)?.[1] ?? []));
  return deja.has(ami) || deja.size < AMIS_EMMENES;
}

/** ⏳ Une commande en cours : faite, elle se range ; ratée ou trop vieille, elle s'en va. Rend `true` si le geste est là. */
async function suivre(supabase: Supabase, id: string, nom: string): Promise<boolean> {
  const d = tiroir(supabase, id, nom);
  const x = await d
    .lire("video.json")
    .then((b) => JSON.parse(b?.toString("utf8") || "null") as { id?: string; le?: string } | null)
    .catch(() => null);
  if (!x) return false;
  const age = Date.now() - (Date.parse(x.le ?? "") || 0);
  if (!x.id) {
    if (age > COMMANDE_MAX) await d.effacer("video.json").catch(() => undefined);
    return false;
  }
  const r = await suivreChezGoogle(d, x.id, x.le ?? "");
  // (une panne d'un instant chez Google : on repassera)
  if (!("fait" in r) && age < TOURNAGE_MAX) return false;
  await d.effacer("video.json").catch(() => undefined);
  return "fait" in r;
}

// ─── ce qu'on en voit ────────────────────────────────────────────────────────────────────────────────────────────────────

const signerClip = (supabase: Supabase, id: string, nom: string) => signer(supabase, `${chez(id)}/${nom}.mp4`, 86_400).catch(() => "");
/** Où en sont les gestes de quelqu'un ; ceux qu'on demande et qui se filment avancent au passage. `depuis` : quand il l'a fait. */
export function clipsDe(supabase: Supabase, id: string) {
  const noms = depotDans(supabase, chez(id))
    .lister()
    .catch(() => [] as string[]);
  const vus = new Map<string, Promise<{ clip: string; attend: boolean }>>();
  return (role: RoleMini, geste: Rush, depuis: string, avec?: Passager) => {
    const nom = nomDe(role, geste, avec);
    const deja = vus.get(nom);
    if (deja) return deja;
    const x = (async () => {
      const la = await noms;
      if (la.includes(`${nom}.mp4`)) return { clip: await signerClip(supabase, id, nom), attend: false };
      if (la.includes(`${nom}.json`)) return (await suivre(supabase, id, nom)) ? { clip: await signerClip(supabase, id, nom), attend: false } : { clip: "", attend: true };
      // (il vient de le toucher : la commande part à l'instant)
      return { clip: "", attend: Date.now() - Date.parse(depuis) < 20_000 };
    })().catch(() => ({ clip: "", attend: true }));
    vus.set(nom, x);
    return x;
  };
}
/** 📺 (§ 30) Un moment, avec la réaction de qui l'envoie si elle est déjà filmée ; rien ne se commande. */
export async function momentPublic(supabase: Supabase, id: string, m: Moment): Promise<MomentPublic> {
  if (!GESTES_OUVERTS) return m;
  // (pas encore là : elle se filme peut-être, on va voir où elle en est)
  // (🤡 pour rire : il n'a que son numéro)
  const quoi = estRoleRire(m.role) ? "numero" : m.reaction;
  const clip = (await signerClip(supabase, id, nomDe(m.role, quoi))) || (await clipsDe(supabase, id)(m.role, quoi, "")).clip;
  return clip ? { ...m, clip } : m;
}
/**
 * 🌅 (§ 31) Une surprise du matin, avec les Mini-moi de qui l'envoie : ce qu'il sait déjà faire filmé (« numero » : les marrants), sinon
 * son image ; rien ne se commande. Un Mini-moi qu'il n'a plus : la surprise s'en passe (aucun : il ne reste que le mot).
 */
export async function matinPublic(supabase: Supabase, id: string, m: Matin): Promise<MatinPublic> {
  const acteurs = await Promise.all(
    m.roles.map(async (role): Promise<Acteur | null> => {
      const [image, numero, rire] = await Promise.all([signer(supabase, `${dossier(id)}/roles/${role}/mini.webp`, 86_400).catch(() => ""), signerClip(supabase, id, `${role}-numero`), signerClip(supabase, id, nomDe(role, "rire"))]);
      return image ? { role, image, clip: (GESTES_OUVERTS && (numero || rire)) || undefined } : null;
    }),
  );
  return { matin: m.matin, acteurs: acteurs.filter((a) => a !== null), ...(m.pour ? { pour: m.pour } : {}) };
}
/**
 * 🗣️ (§ 35) Ce que la scène peut jouer pour ce mot : les gestes déjà filmés de `role`, et celui qui se filme. `ecrit` : c'est lui qui l'a
 * écrit ; sinon, il en reçoit l'effet. Rien ne se commande ici.
 */
export async function clipsDuMot(supabase: Supabase, id: string, role: RoleMini, texte: string, ecrit: boolean): Promise<{ clips: ClipsDuMot; attend: boolean }> {
  if (!GESTES_OUVERTS) return { clips: {}, attend: false };
  const sujet = comprendre(texte);
  const joue = sujet && sujet !== "grave" ? RUSH_DU_SUJET[sujet] : undefined;
  // (toujours : de quoi rire quand on le touche, et prendre une boule de neige)
  const voulus = new Set<Rush>([...(estRoleRire(role) ? (["numero"] as const) : (["rire", "paf"] as const)), ...[ecrit ? joue?.lui : joue?.autre].flatMap((x) => (x && !estRoleRire(role) ? [x] : []))]);
  const lire = clipsDe(supabase, id);
  const la = await Promise.all([...voulus].map(async (r) => [r, await lire(role, r, "")] as const));
  return { clips: Object.fromEntries(la.filter(([, x]) => x.clip).map(([r, x]) => [r, x.clip])), attend: la.some(([, x]) => x.attend) };
}
/** 🎬 (§ 35) Le premier mot qui l'appelle filme ce geste neuf : celui qui écrit, et celui qui le reçoit. */
export function filmsDuMot(texte: string, qui: { carnet: Carnet; role: RoleMini } | null, autre: { carnet: Carnet; role: RoleMini } | null): { carnet: Carnet; role: RoleMini; rush: Rush }[] {
  const sujet = GESTES_DU_MOT_FILMES ? comprendre(texte) : null;
  const joue = sujet && sujet !== "grave" ? RUSH_DU_SUJET[sujet] : undefined;
  return ([[qui, joue?.lui], [autre, joue?.autre]] as const).flatMap(([x, rush]) => (x && rush && !estRoleRire(x.role) && GESTES_DU_MOT.some((g) => g === rush) ? [{ ...x, rush }] : []));
}
const rush = (g: Geste | Reaction | GesteDuMot): Rush => REACTIONS.find((r) => r === g) ?? GESTES_DU_MOT.find((r) => r === g) ?? rushDe(g as Geste);
export async function mesGestes(supabase: Supabase, c: Carnet): Promise<MesGestes> {
  if (!GESTES_OUVERTS) return null;
  const noms = await depotDans(supabase, chez(c.id)).lister().catch(() => [] as string[]);
  const faits = (Object.keys(c.roles) as RoleMini[]).flatMap((role) => [...GESTES.map((g) => g.cle), ...REACTIONS, ...GESTES_DU_MOT].map((geste) => ({ role, geste }))).filter((x) => noms.includes(`${nomDe(x.role, rush(x.geste))}.mp4`));
  return Promise.all(faits.map(async (x) => ({ ...x, clip: await signerClip(supabase, c.id, nomDe(x.role, rush(x.geste))) })));
}

/** 🗑️ Les vols de `id` avec cet ami (son visage y est) : ils ne sont plus amis, ou ce Mini-moi vient d'être refait. */
export async function oublierVols(supabase: Supabase, id: string, ami: string, role?: RoleMini): Promise<void> {
  const d = depotDans(supabase, chez(id));
  const noms = (await d.lister()).filter((n) => n.includes(`-envol-${ami}-${role ?? ""}`));
  await Promise.all(noms.map((n) => d.effacer(n)));
}
/** 🗑️ Ses gestes : tous, ou ceux d'un Mini-moi qui vient d'être refait (ils montraient l'ancien). */
export async function oublierGestes(supabase: Supabase, id: string, role?: RoleMini): Promise<void> {
  const d = depotDans(supabase, chez(id));
  const noms = (await d.lister()).filter((n) => !role || n.startsWith(`${role}-`));
  await Promise.all(noms.map((n) => d.effacer(n)));
}
