/**
 * 🎬 CLIKME PRO — LA DÉMO DEVANT UN PRO (27 décembre 2026, maquette validée https://claude.ai/artifact/D7vrBxwMMzwtunPLyxKdDN ;
 * `docs/univers/clikme-pro.md` § 12.16).
 *
 * Le propriétaire, sur place, avec son téléphone : le prénom du pro, son métier, son selfie, une photo de chez lui. On crée
 * une vraie série (sa page, son jeton, sa troupe : lui, son Ange, son Démon ; le client fidèle viendra s'il la garde), on
 * monte l'épisode 1 dans le téléphone, il s'arrête sur « La suite lundi… », et on l'envoie sur le WhatsApp du pro. Sur la
 * page de l'épisode, « Je veux la suite » lui donne la série : un NOUVEAU jeton (celui du téléphone du propriétaire ne
 * marche plus), sa semaine gratuite qui commence à ce moment-là, et le client fidèle à fabriquer.
 *
 * Coût d'une démo (calculé avec `COUTS` et `COUTS_SEMAINE`) : 3 images (0,05 $) + 6 rushes (0,076 $) + l'écriture et les voix
 * (≈ 0,01 $) ≈ 0,62 $. Pas de scène animée.
 */
import { createHash, randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/popey-marketplace";
import { resolveMetier } from "@/lib/site-internet/metier-profiles";
import { nomPropre } from "@/lib/site-internet/nom-propre";
import { nouveauPersonnage, type Serie } from "./serie-pro";
import { commencerSerie, ecrireSerie, lireSerie, nouvelId } from "./serie-pro-serveur";
import { lienPrive } from "./serie-pro-lien-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

/** Le jeton de la démo, celui de « Je veux la suite » (pas le jeton pro). */
export const JETON_DEMO = /^[A-Za-z0-9_-]{24}$/;

/** Sa page, son jeton pro de 12 caractères (sans fiche Google : rien n'est lu, rien n'est payé). */
export async function insererSitePro(
  supabase: Supabase,
  o: { nom: string; metier: string; ville: string; metadata: Record<string, unknown> },
): Promise<{ siteId: string; slug: string; token: string } | null> {
  const slug = `${slugify(o.nom).slice(0, 50) || "serie"}-${slugify(crypto.randomUUID()).slice(0, 6)}`.slice(0, 80);
  const token = randomBytes(9).toString("base64url");
  const maintenant = new Date().toISOString();
  const { data, error } = await supabase
    .from("human_vitrine_sites")
    .insert({
      slug,
      channel: "letter",
      business_name: nomPropre(o.nom),
      city: o.ville,
      activite: o.metier,
      address: "",
      source_website: "",
      variant: "A",
      google_rating: null,
      google_reviews: null,
      google_place_id: null,
      diagnostic: { source: "sans_fiche", places_found: false, sans_fiche: true, profil: resolveMetier(o.metier).profil, photos: [], reviews_top: [], horaires: [], phone: "", ran_at: maintenant },
      letter_status: "draft",
      pro_token: token,
      metadata: { serie_pro: true, serie_pro_at: maintenant, ...o.metadata },
    })
    .select("id")
    .single();
  const siteId = String((data as Record<string, unknown> | null)?.id ?? "");
  return error || !siteId ? null : { siteId, slug, token };
}

/**
 * 🎬 Une démo : « Chez <prénom> », le patron porte son prénom ; la troupe = lui, son Ange, son Démon (le client fidèle
 * attend « Je veux la suite », pour ne pas le payer si le pro ne la garde pas).
 */
export async function creerDemo(supabase: Supabase, o: { prenom: string; metier: string; par: string }): Promise<{ slug: string; token: string; jeton: string } | null> {
  const nom = `Chez ${nomPropre(o.prenom)}`;
  const jeton = randomBytes(18).toString("base64url");
  const site = await insererSitePro(supabase, {
    nom,
    metier: o.metier,
    ville: "",
    metadata: { serie_pro_demo: jeton, serie_pro_demo_par: createHash("sha256").update(`popey:${o.par}`).digest("hex").slice(0, 16) },
  });
  if (!site) return null;
  const debut = await commencerSerie(supabase, site.siteId, { nom, metier: o.metier });
  const serie: Serie = {
    ...debut,
    personnages: debut.personnages.filter((p) => p.role !== "client").map((p) => (p.role === "patron" ? { ...p, nom: nomPropre(o.prenom) } : p)),
    demo: { le: new Date().toISOString(), reclamee: null },
  };
  await ecrireSerie(supabase, site.siteId, serie);
  return { slug: site.slug, token: site.token, jeton };
}

/** La série d'une démo, par son jeton (rien si le jeton est faux). */
export async function siteDeLaDemo(supabase: Supabase, jeton: string): Promise<{ siteId: string; serie: Serie } | null> {
  if (!JETON_DEMO.test(jeton)) return null;
  const { data } = await supabase.from("human_vitrine_sites").select("id").eq("metadata->>serie_pro_demo", jeton).maybeSingle();
  const siteId = String((data as { id?: string } | null)?.id ?? "");
  const serie = siteId ? await lireSerie(supabase, siteId).catch(() => null) : null;
  return serie?.demo ? { siteId, serie } : null;
}

/**
 * ✋ « Je veux la suite » : la série passe au pro. Un nouveau jeton pro (le téléphone du propriétaire n'y entre plus), sa
 * semaine gratuite commence maintenant, le client fidèle rejoint la troupe (fabriqué à sa première visite). Une seule fois.
 */
export async function reclamerDemo(supabase: Supabase, jeton: string): Promise<{ lien: string } | { erreur: string; statut: number }> {
  const d = await siteDeLaDemo(supabase, jeton);
  if (!d) return { erreur: "Ce lien ne mène à aucune série.", statut: 404 };
  if (d.serie.demo?.reclamee) return { erreur: "Cette série a déjà été récupérée : ouvre ton lien privé.", statut: 409 };
  const token = randomBytes(9).toString("base64url");
  const { data: avant } = await supabase.from("human_vitrine_sites").select("metadata").eq("id", d.siteId).maybeSingle();
  const metadata = { ...(((avant as { metadata?: Record<string, unknown> } | null)?.metadata ?? {}) as Record<string, unknown>), serie_pro_demo_reclamee: new Date().toISOString() };
  const { error } = await supabase.from("human_vitrine_sites").update({ pro_token: token, metadata }).eq("id", d.siteId);
  if (error) return { erreur: "Ça n’a pas marché. Réessaie dans un instant.", statut: 500 };
  const maintenant = new Date().toISOString();
  const aClient = d.serie.personnages.some((p) => p.role === "client");
  const serie: Serie = {
    ...d.serie,
    lancee: maintenant,
    demo: { ...d.serie.demo!, reclamee: maintenant },
    personnages: aClient ? d.serie.personnages : [...d.serie.personnages, nouveauPersonnage({ id: nouvelId(), role: "client", reel: false, compris: true, ton: d.serie.ton })],
  };
  await ecrireSerie(supabase, d.siteId, serie);
  return { lien: lienPrive(token) };
}
