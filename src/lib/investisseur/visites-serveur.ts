/**
 * 💼 LES VISITES DES INVESTISSEURS (docs/page-investisseur.md) : qui a ouvert son lien, et jusqu'où.
 *
 * Seulement pour les liens dont la fiche (`public/investisseur/invites/<code>/fiche.json`) porte `"suivi": true` : le
 * propriétaire a prévenu la personne. On ne garde ni adresse IP, ni modèle de téléphone.
 *
 * Dans le seau privé, un petit fichier par fait (`investisseurs/<code>/<fait>.json`, avec son heure) : deux étapes reçues en
 * même temps ne s'effacent jamais l'une l'autre, et le nombre de fichiers par personne reste borné.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, ecrireJson, lireJson } from "@/lib/direct/ma-figurine-serveur";
import { SITE_URL } from "@/lib/site-url";

type Supabase = ReturnType<typeof createAdminClient>;

const RACINE = "investisseurs";
const TROIS_MOIS = 90 * 24 * 3600 * 1000;
const CODE = /^[a-z0-9-]{3,40}$/;
export const ETAPES = ["ouverture", "1", "2", "3", "4", "5", "6", "7", "8", "9", "video", "contact"] as const;
export type Etape = (typeof ETAPES)[number];

export const codeValide = (x: unknown) => (typeof x === "string" && CODE.test(x.toLowerCase()) ? x.toLowerCase() : null);
export const etapeValide = (x: unknown) => ETAPES.find((e) => e === String(x)) ?? null;

/** Sa fiche, la même que celle que lit la page. Rien si le code est inconnu ou si le suivi n'est pas permis. */
export async function ficheSuivie(code: string): Promise<{ nom: string } | null> {
  // (les essais lisent les fiches sur leur propre serveur, jamais sur le vrai site)
  const base = process.env.INVESTISSEUR_FICHES || SITE_URL;
  const r = await fetch(`${base}/investisseur/invites/${code}/fiche.json`, { cache: "no-store" }).catch(() => null);
  if (!r?.ok) return null;
  const f = (await r.json().catch(() => null)) as { nom?: unknown; suivi?: unknown } | null;
  return f?.suivi === true ? { nom: String(f.nom ?? "").trim().slice(0, 60) || code } : null;
}

const chemin = (code: string, fait: string) => `${RACINE}/${code}/${fait}.json`;
/** La dernière visite de chacun, dans un même dossier : c'est aussi la liste des personnes venues. */
const DERNIERES = `${RACINE}/_dernieres`;
const derniere = (code: string) => `${DERNIERES}/${code}.json`;
const lister = async (supabase: Supabase, dossier: string) => {
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: 1000 });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { name?: string }[]).map((f) => String(f.name ?? "")).filter(Boolean);
};
const heureDe = async (supabase: Supabase, c: string) => Number((await lireJson<{ le: number }>(supabase, c)).le) || 0;

/** Le jour à Paris, « 2026-12-22 ». */
const jourParis = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** Note l'étape. Répond `true` s'il faut prévenir : une fois par jour au plus pour l'ouverture, et pour le contact. */
export async function noterVisite(supabase: Supabase, code: string, nom: string, etape: Etape, maintenant = new Date()): Promise<boolean> {
  const le = maintenant.getTime();
  await ecrireJson(supabase, chemin(code, etape), { le });
  await ecrireJson(supabase, derniere(code), { le, nom });
  if (etape !== "ouverture" && etape !== "contact") return false;
  const alerte = chemin(code, `alerte-${etape}`);
  const avant = await heureDe(supabase, alerte);
  if (avant && jourParis(new Date(avant)) === jourParis(maintenant)) return false;
  await ecrireJson(supabase, alerte, { le });
  return true;
}

export async function effacerVisites(supabase: Supabase, code: string): Promise<void> {
  const noms = await lister(supabase, `${RACINE}/${code}`);
  const { error } = await supabase.storage.from(SEAU_FIGURINES).remove([derniere(code), ...noms.map((n) => `${RACINE}/${code}/${n}`)]);
  if (error) throw new Error(error.message);
}

export type Visite = { code: string; nom: string; derniere: number; loin: number; video: boolean; contact: boolean };

export async function lesVisites(supabase: Supabase): Promise<Visite[]> {
  const codes = (await lister(supabase, DERNIERES)).map((n) => n.replace(/\.json$/, "")).filter((c) => CODE.test(c));
  const l = await Promise.all(
    codes.map(async (code): Promise<Visite> => {
      const faits = new Set((await lister(supabase, `${RACINE}/${code}`)).map((n) => n.replace(/\.json$/, "")));
      const d = await lireJson<{ le: number; nom: string }>(supabase, derniere(code));
      return {
        code,
        nom: d.nom || code,
        derniere: Number(d.le) || 0,
        loin: Math.max(0, ...[...faits].filter((f) => /^[1-9]$/.test(f)).map(Number)),
        video: faits.has("video"),
        contact: faits.has("contact"),
      };
    }),
  );
  return l.sort((a, b) => b.derniere - a.derniere);
}

export async function effacerLesVieillesVisites(supabase: Supabase, maintenant = Date.now()): Promise<number> {
  const vieilles = (await lesVisites(supabase)).filter((v) => v.derniere && maintenant - v.derniere > TROIS_MOIS);
  for (const v of vieilles) await effacerVisites(supabase, v.code);
  return vieilles.length;
}

/** L'alerte au propriétaire (Resend, comme les autres alertes du site). Sans réglage, rien ne part. */
export async function prevenir(nom: string, etape: "ouverture" | "contact"): Promise<void> {
  const to = String(process.env.SITE_NOTIFY_EMAIL || process.env.ADMIN_NOTIFICATION_EMAIL || "").trim();
  const key = String(process.env.RESEND_API_KEY || "").trim();
  const from = String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim();
  if (!to || !key) return console.warn("[investisseur] alerte non envoyée : réglage e-mail absent");
  const { Resend } = await import("resend");
  const { error } = await new Resend(key).emails.send({
    from,
    to,
    subject: etape === "contact" ? `💬 ${nom} veut te parler` : `👀 ${nom} regarde ta page investisseur`,
    text:
      (etape === "contact" ? `${nom} vient de toucher « Appeler » ou « WhatsApp » sur la page investisseur.` : `${nom} vient d'ouvrir son lien.`) +
      `\n\nJusqu'où : ${SITE_URL}/admin/humain/investisseurs`,
  });
  if (error) console.error("[investisseur] alerte refusée", error.message);
}
