/**
 * 🔔 LE PETIT CLIKME — PRÉVENIR QUAND ON LUI ÉCRIT (`docs/univers/album.md` § 19, décidé le 24 décembre 2026).
 *
 * Une vraie notification sur chacun de ses téléphones qui l'ont demandée. Aucun ne l'a eue ? L'e-mail, en secours, s'il l'a donné :
 * un seul tant qu'il n'est pas revenu, et aucun pendant qu'il est là.
 *
 * `mini/_notif/<son carnet>.json`, ou `lettre-<empreinte>.json` pour l'ami sans compte qui a répondu à un lien (pas d'e-mail pour lui).
 * L'envoi (clés, chiffrement) est celui de l'ancienne appli, `appli-collection-serveur.ts`.
 */
import { after } from "next/server";
import type { createAdminClient } from "@/lib/supabase/admin";
import { signaler as signalerPanne } from "@/lib/signaler";
import { SITE_URL } from "@/lib/site-url";
import { abonnementLisible, envoyer, vapid, type Abonnement, type Notif } from "./appli-collection-serveur";
import { depotDans, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { lireCarnet } from "./mini-clikme-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
/** `mail` : l'e-mail de secours est parti, il n'est pas encore revenu ; `la` : la dernière fois qu'on l'a vu ici. */
type Fiche = { abonnements?: Abonnement[]; mail?: string; la?: string };
const DOSSIER = "mini/_notif";
const TELEPHONES_MAX = 5;
const TROIS_JOURS = 3 * 86_400;
const PRESENT_MS = 2 * 60_000;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const chemin = (id: string) => `${DOSSIER}/${id}.json`;
const lire = (supabase: Supabase, id: string) => lireJson<Fiche>(supabase, chemin(id));
const sesTelephones = (f: Partial<Fiche>) => (f.abonnements ?? []).map(abonnementLisible).filter((x): x is Abonnement => x !== null);

export const abonneDeLaLettre = (e: string) => `lettre-${e}`;
export const corpsDuMot = (texte: string) => (texte.length > 140 ? `${texte.slice(0, 139)}…` : texte);
const ENVOIS: Record<string, [fait: string, geste: string]> = {
  photo: ["t’a envoyé une photo", "Touche pour la voir."],
  video: ["t’a envoyé une vidéo", "Touche pour la voir."],
  vocal: ["t’a laissé un message vocal", "Touche pour l’écouter."],
  joue: ["t’a envoyé une scène", "Touche pour la voir."],
  moment: ["te montre une vidéo", "Touche pour la voir."],
  matin: ["t’a envoyé une surprise", "Touche pour l’ouvrir."],
};
export const pieceEnMots = (prenom: string, quoi: string): { titre: string; corps: string } => {
  const [fait, geste] = ENVOIS[quoi] ?? ["t’a écrit", "Touche pour lire."];
  return { titre: `${prenom} ${fait}`, corps: geste };
};

/** Une fois la réponse partie : prévenir ne ralentit jamais celui qui écrit, et une panne ne lui coûte pas son message. */
export function apres(faire: () => Promise<void>): void {
  after(() => faire().catch((e) => signalerPanne("petit ClikMe · prévenir", e)));
}

/** Il veut être prévenu sur ce téléphone. `signe` : « C'est réglé » arrive tout de suite. */
export async function abonnerMini(supabase: Supabase, id: string, a: unknown, signe: boolean): Promise<{ ok: true } | { erreur: string; statut: number }> {
  const ab = abonnementLisible(a);
  if (!ab) return { erreur: "Ton téléphone n’a pas voulu. Réessaie dans un instant.", statut: 400 };
  if (!vapid()) return { erreur: "Les notifications ne sont pas encore prêtes.", statut: 503 };
  const f = await lire(supabase, id);
  if (!(await ecrireJson(supabase, chemin(id), { ...f, abonnements: [ab, ...sesTelephones(f).filter((x) => x.endpoint !== ab.endpoint)].slice(0, TELEPHONES_MAX) } satisfies Fiche))) return { erreur: "Ça n’a pas marché. Réessaie.", statut: 502 };
  if (signe) apres(async () => void (await envoyer(ab, { titre: "C’est réglé", corps: "Je te préviens ici dès qu’on t’écrit.", url: "/m#messages", tag: "bienvenue" })));
  return { ok: true };
}
/** Il coupe, sur ce téléphone. */
export async function couperMini(supabase: Supabase, id: string, endpoint: unknown): Promise<void> {
  const f = await lire(supabase, id);
  await ecrireJson(supabase, chemin(id), { ...f, abonnements: sesTelephones(f).filter((x) => x.endpoint !== s(endpoint)) } satisfies Fiche);
}
export async function oublierNotif(supabase: Supabase, id: string): Promise<void> {
  await depotDans(supabase, DOSSIER)
    .effacer(`${id}.json`)
    .catch(() => undefined);
}

/** 🔔 On lui a écrit. `prenom` : qui, pour l'e-mail de secours (sans lui, pas d'e-mail). */
export async function prevenirMini(supabase: Supabase, id: string, { prenom, ...n }: Pick<Notif, "titre" | "corps" | "url" | "tag" | "ttl"> & { prenom?: string }): Promise<void> {
  const f = await lire(supabase, id);
  const telephones = sesTelephones(f);
  const envois = await Promise.all(telephones.map((ab) => envoyer(ab, { ttl: TROIS_JOURS, ...n, urgente: true })));
  const morts = telephones.filter((_, i) => envois[i] === "mort").map((x) => x.endpoint);
  if (morts.length) await retirer(supabase, id, morts);
  if (envois.includes("ok") || !prenom) return;
  if (f.mail || (f.la && Date.now() - Date.parse(f.la) < PRESENT_MS)) return;
  const to = (await lireCarnet(supabase, id))?.email;
  const cle = s(process.env.RESEND_API_KEY);
  if (!to || !cle) return;
  // (noté avant de partir : dix messages d'affilée, un seul e-mail)
  await ecrireJson(supabase, chemin(id), { ...(await lire(supabase, id)), mail: new Date().toISOString() } satisfies Fiche);
  const { Resend } = await import("resend");
  const { error } = await new Resend(cle).emails.send({
    from: s(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>"),
    to,
    subject: `${prenom} t’a écrit sur ClikMe`,
    text: `${prenom} a écrit à ton Mini-moi.\n\nPour lire et répondre : ${SITE_URL}/m#messages\n\nC’est le seul e-mail jusqu’à ce que tu reviennes. Pour être prévenu directement sur ton téléphone : Moi, Mon compte, « Me prévenir ».\n\nSur un autre téléphone, retrouve d’abord ton Mini-moi : ${SITE_URL}/m/retrouver`,
  });
  if (error) throw new Error(error.message);
}
async function retirer(supabase: Supabase, id: string, morts: string[]): Promise<void> {
  const f = await lire(supabase, id);
  await ecrireJson(supabase, chemin(id), { ...f, abonnements: sesTelephones(f).filter((x) => !morts.includes(x.endpoint)) } satisfies Fiche);
}
/** 👋 Il est là (seulement pour qui a donné son e-mail) : noté une fois par minute au plus. */
export async function estRevenu(supabase: Supabase, id: string): Promise<void> {
  const f = await lire(supabase, id);
  const recent = f.la && Date.now() - Date.parse(f.la) < 60_000;
  if (!f.mail && (recent || sesTelephones(f).length)) return;
  const { abonnements } = f;
  await ecrireJson(supabase, chemin(id), { ...(abonnements ? { abonnements } : {}), la: new Date().toISOString() } satisfies Fiche);
}
