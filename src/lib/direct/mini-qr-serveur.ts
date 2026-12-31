/**
 * 🔳 AJOUTER UN AMI PAR QR CODE, CÔTÉ SERVEUR (`docs/univers/album.md` § 38, protections du § 6.2).
 *
 * Le code ne s'écrit nulle part : son adresse dit de qui il vient et quand il s'est affiché, et elle est signée. Il sert un quart d'heure,
 * à qui l'a sous les yeux. Celui qui le scanne a un Mini-moi : il demande à être ami, l'autre dit oui. Il n'en a pas : il arrive dans une
 * conversation avec lui (une lettre, `mini-lettres-serveur.ts`), et y répond sans compte.
 *   · `mini/<celui qui montre le code>/qr/<celui qui l'a scanné>.json` : sa demande (`non` : refusée, il n'en sait rien).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, ecrireJson, lireJson, signer } from "./ma-figurine-serveur";
import { devenirAmis, sontAmis } from "./mini-amis-serveur";
import { ID_MINI, type Carnet, type EtatQr, type QrPublic, type RoleMini, type VeutEtreAmi } from "./mini-clikme";
import { dossier, lireCarnet } from "./mini-clikme-serveur";
import { ageDuMois } from "./mini-lettres";
import { droitLettres, estBloque, lettreDuQr, reprendreSaLettre } from "./mini-lettres-serveur";
import { apres, prevenirMini } from "./mini-notif-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
type Demande = { le: string; non?: string };

const BON_MS = 15 * 60_000;
const DEMANDES_MAX = 40;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const PERIME = { erreur: "Ce code a changé. Demande à ton ami de rouvrir le sien.", statut: 410 };
const majeur = (c: Carnet) => (ageDuMois(c.naissance) ?? 0) >= 18;
const sceau = (x: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "essai").update(`clikme-qr:${x}`).digest("base64url").slice(0, 22);
const dossierQr = (id: string) => `${dossier(id)}/qr`;
/** L'image de celui qui joue son rôle. */
const imageDe = (supabase: Supabase, c: Carnet, role: RoleMini) => (c.roles[role] ? signer(supabase, `${dossier(c.id)}/roles/${role}/mini.webp`, 86_400).catch(() => "") : Promise.resolve(""));

/** 🔳 L'adresse que montre son QR code, neuve à chaque fois. */
export function monQr(c: Carnet): { qr: string } | Refus {
  if (droitLettres(c) !== "oui") return { erreur: "Pas encore ouvert.", statut: 409 };
  const x = `${c.id}-${Date.now().toString(36)}`;
  return { qr: `${x}-${sceau(x)}` };
}
/** De qui il vient, et depuis quand il s'affiche ; `null` : personne ne l'a signé. */
function lireQr(qr: unknown): { id: string; le: number; bon: boolean } | null {
  const [, x, id, t, sig] = /^(([a-z0-9]{12})-([0-9a-z]{8,9}))-([\w-]{22})$/.exec(s(qr)) ?? [];
  if (!x || !ID_MINI.test(id) || !timingSafeEqual(Buffer.from(sceau(x)), Buffer.from(sig))) return null;
  const le = parseInt(t, 36);
  return { id, le, bon: Date.now() - le < BON_MS };
}
const celuiQuiMontre = async (supabase: Supabase, qr: unknown) => {
  const x = lireQr(qr);
  const c = x ? await lireCarnet(supabase, x.id) : null;
  return x && c && droitLettres(c) === "oui" ? { ...x, c } : null;
};
/** Ce que voit celui qui le scanne. */
export async function qrPublic(supabase: Supabase, qr: unknown): Promise<QrPublic | null> {
  const x = await celuiQuiMontre(supabase, qr);
  return x ? { qui: sceau(`qui:${x.id}`), prenom: x.c.prenom, role: x.c.role, image: await imageDe(supabase, x.c, x.c.role), bon: x.bon } : null;
}
/** 💌 Il n'a pas de Mini-moi : une conversation l'attend, à lui seul. */
export async function ouvrirParQr(supabase: Supabase, qr: unknown): Promise<{ jeton: string } | Refus> {
  const x = await celuiQuiMontre(supabase, qr);
  return x?.bon ? lettreDuQr(supabase, x.c) : PERIME;
}
/** 🤝 Il a son Mini-moi : il demande à être ami. Redemandé sans arrêt par sa page, qui attend le oui : ça n'écrit qu'une fois. */
export async function demanderParQr(supabase: Supabase, c: Carnet, qr: unknown, confirme: boolean): Promise<{ etat: EtatQr; ami?: string } | Refus> {
  const x = await celuiQuiMontre(supabase, qr);
  if (!x) return PERIME;
  if (x.id === c.id) return { etat: "moi" };
  if (sontAmis(c, x.id)) return { etat: "amis", ami: x.id };
  const deja = await lireJson<Demande>(supabase, `${dossierQr(x.id)}/${c.id}.json`);
  // (refusé : il n'en sait rien ; si l'autre lui remontre un code, il peut redemander)
  if (deja.le && (!deja.non || x.le < Date.parse(deja.non))) return { etat: "demande" };
  if (!x.bon) return PERIME;
  const droit = droitLettres(c);
  if (droit !== "oui") return { etat: droit === "demander" ? "age" : "jeune" };
  if (majeur(x.c) && !majeur(c) && !confirme) return { etat: "adulte" };
  const le = new Date().toISOString();
  const bloque = await estBloque(supabase, x.id, c.id);
  if (!bloque && (await depotDans(supabase, dossierQr(x.id)).lister()).length >= DEMANDES_MAX) await oublierRefus(supabase, x.id);
  if (!(await ecrireJson(supabase, `${dossierQr(x.id)}/${c.id}.json`, { le, ...(bloque ? { non: le } : {}) } satisfies Demande))) throw new Error("demande refusée par le stockage");
  if (!bloque) apres(() => prevenirMini(supabase, x.id, { titre: `${c.prenom} veut t’ajouter`, corps: "Touche pour lui répondre.", url: "/m#amis-qr", tag: `qr-${c.id}`, prenom: c.prenom }));
  return { etat: "demande" };
}
/** (trop de vieux refus : ils s'effacent) */
async function oublierRefus(supabase: Supabase, id: string) {
  const d = depotDans(supabase, dossierQr(id));
  for (const f of await d.lister()) if ((await lireJson<Demande>(supabase, `${dossierQr(id)}/${f}`)).non) await d.effacer(f);
}
/** 📬 Ceux qui attendent son oui. (🎂 un adulte se dit à qui n'a pas dit avoir 18 ans, jamais l'inverse) */
export async function quiVeut(supabase: Supabase, c: Carnet): Promise<VeutEtreAmi[]> {
  const fichiers = await depotDans(supabase, dossierQr(c.id)).lister();
  const tous = await Promise.all(
    fichiers.map(async (f): Promise<(VeutEtreAmi & { le: string }) | null> => {
      const id = f.replace(".json", "");
      const [d, x] = await Promise.all([lireJson<Demande>(supabase, `${dossierQr(c.id)}/${f}`), lireCarnet(supabase, id)]);
      if (!d.le || d.non || !x || sontAmis(c, id)) return null;
      return { id, prenom: x.prenom, image: await imageDe(supabase, x, x.role), majeur: majeur(x) && !majeur(c), le: d.le };
    }),
  );
  return tous.filter((x) => x !== null).sort((a, b) => a.le.localeCompare(b.le)).map(({ id, prenom, image, majeur }) => ({ id, prenom, image, majeur }));
}
/** ✅ Oui : les voilà amis, et ce qu'ils s'étaient écrit avant par un lien les suit. Non : il n'en saura rien. */
export async function repondreQr(supabase: Supabase, c: Carnet, id: unknown, oui: boolean): Promise<{ carnet: Carnet } | Refus> {
  const nom = `${s(id)}.json`;
  const d = ID_MINI.test(s(id)) ? await lireJson<Demande>(supabase, `${dossierQr(c.id)}/${nom}`) : {};
  if (!d.le || d.non) return { erreur: "Cette demande n’est plus là.", statut: 410 };
  if (!oui) {
    if (!(await ecrireJson(supabase, `${dossierQr(c.id)}/${nom}`, { le: d.le, non: new Date().toISOString() } satisfies Demande))) throw new Error("refus non gardé");
    return { carnet: c };
  }
  const carnet = (await reprendreSaLettre(supabase, c, s(id))) ?? (await devenirAmis(supabase, c, s(id)));
  if (!sontAmis(carnet, s(id))) return { erreur: "Ton ami n’est plus là.", statut: 410 };
  await depotDans(supabase, dossierQr(c.id)).effacer(nom);
  return { carnet };
}
