// 🎭 L'ÉCRAN DE CLIKME (`clikme.fr/collection`) : sa figurine qui parle et ses mèmes, ses rencontres (`ma-collection.tsx`).
//
// Resserré sur le mème le 7 novembre 2026 : l'album des commerçants et « Ce mois-ci » sont partis (les cartes de fidélité
// commencées restent sur la page de chaque commerçant, `/f/<slug>`). Ici, côté serveur, il ne reste que les villes où
// ClikMe a des commerces : « Crée ta figurine » en demande une à qui n'a pas encore de compte. Voir `docs/figurines.md` (9.0).
import { createHash } from "node:crypto";
import type { Metadata, Viewport } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { villeSlug } from "@/lib/direct/ville";
import { habitantCourant } from "@/lib/direct/habitant";
import { jetonValide } from "@/lib/direct/appli-collection-serveur";
import { universPourTous } from "@/lib/direct/univers-pour-tous";
import { maisonPourTous, photosPourTous, salonPourTous } from "@/lib/direct/interrupteurs-serveur";
import { lirePremiersPas, premiersPasPourTous } from "@/lib/direct/premiers-pas-serveur";
import type { EtatPremiersPas } from "@/lib/direct/premiers-pas";
import { MaCollection } from "./ma-collection";
import { OuvertureCollection } from "./ouverture";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

/**
 * 📲 SON PROPRE MANIFESTE (le lot 3) : posée sur l'écran d'accueil, l'appli s'ouvre ici, pas sur clikme.fr. Avec
 * `?appli=<jeton>` (juste avant d'installer, sur iPhone), le manifeste ouvrira cette adresse : à la première ouverture,
 * le jeton y pose le cookie de SA figurine (`lib/direct/appli-collection-serveur.ts`). `appleWebApp` : le nom sous
 * l'icône, et l'appli sans la barre de Safari.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const jeton = (await searchParams).appli;
  return {
    title: "Ton Mini-moi qui parle",
    description: "Crée ton Mini-moi, fais-le parler, envoie ton mème ; regarde ce qu’il devient.",
    robots: { index: false },
    manifest: typeof jeton === "string" && jetonValide(jeton) ? `/collection/manifest.webmanifest?appli=${jeton}` : "/collection/manifest.webmanifest",
    appleWebApp: { capable: true, title: "ClikMe", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#12060F" };

type Ligne = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));

/**
 * ⚡ (15 novembre 2026, « quand j'ouvre l'app c'est très très long à charger ») les commerces ClikMe changent rarement :
 * gardés dix minutes par le serveur, au lieu d'être redemandés à chaque ouverture avant d'envoyer la page.
 */
const DIX_MINUTES = 10 * 60_000;
let commercesGardes: { le: number; lignes: Ligne[] } | null = null;
async function commercesClikMe(supabase: ReturnType<typeof createAdminClient>): Promise<Ligne[]> {
  if (commercesGardes && Date.now() - commercesGardes.le < DIX_MINUTES) return commercesGardes.lignes;
  const { data } = await supabase.from("human_vitrine_sites").select("slug, business_name, city").eq("est_client", true).limit(300);
  const lignes = (Array.isArray(data) ? data : []) as Ligne[];
  if (lignes.length) commercesGardes = { le: Date.now(), lignes };
  return lignes;
}

/**
 * Les villes des commerces ClikMe (la sienne d'abord, puis les plus fournies) ; et ⚡ l'empreinte de son compte (21
 * novembre 2026) : ce que ce téléphone garde de ses écrans est rangé sous elle (`memoire-locale.ts`) — un autre compte sur
 * le même téléphone ne voit jamais ce que voyait le premier.
 */
async function villesClikMe(): Promise<{ villes: { slug: string; nom: string }[]; qui: string; premiersPas: EtatPremiersPas | null }> {
  try {
    const supabase = createAdminClient();
    const [data, moi] = await Promise.all([commercesClikMe(supabase), habitantCourant(supabase).catch(() => null)]);
    // (👣 les premiers pas : son jour dans l'appli, lu en même temps que ses villes — `premiers-pas-serveur.ts`)
    const premiersPas = await lirePremiersPas(supabase, moi?.id).catch(() => null);
    const qui = moi?.id ? createHash("sha256").update(`clikme-memoire:${moi.id}`).digest("hex").slice(0, 16) : "";
    const lignes = data.filter((x) => /^[a-z0-9-]{2,120}$/i.test(s(x.slug)) && s(x.business_name).trim());
    const ville = (x: Ligne) => s(x.city).replace(/\b\d{5}\b/g, " ").replace(/\s+/g, " ").trim();
    const parVille = new Map<string, number>();
    for (const x of lignes) parVille.set(villeSlug(ville(x)), (parVille.get(villeSlug(ville(x))) ?? 0) + 1);
    const chezMoi = moi?.villeSlug || "";
    const villes = [...new Map(lignes.map((x) => [villeSlug(ville(x)), ville(x)])).entries()]
      .filter(([slug, nom]) => slug && nom)
      .sort((a, b) => Number(b[0] === chezMoi) - Number(a[0] === chezMoi) || (parVille.get(b[0]) ?? 0) - (parVille.get(a[0]) ?? 0) || a[1].localeCompare(b[1], "fr"))
      .map(([slug, nom]) => ({ slug, nom }));
    return { villes, qui, premiersPas };
  } catch {
    return { villes: [], qui: "", premiersPas: null }; // base indisponible : la page s'ouvre quand même
  }
}

/**
 * ⏳ (4 décembre 2026, « une page blanche pendant 4 ou 5 secondes ») l'ouverture animée part tout de suite ; l'appli la
 * remplace dès que le serveur a lu ses villes et son compte (`ouverture.tsx`).
 */
export default function PageCollection() {
  return (
    <Suspense fallback={<OuvertureCollection />}>
      <Collection />
    </Suspense>
  );
}

async function Collection() {
  // (🔀 les interrupteurs, côté serveur : il peut les freiner sans déployer — `interrupteurs-serveur.ts`)
  const { villes, qui, premiersPas } = await villesClikMe();
  return <MaCollection villes={villes} qui={qui} premiersPas={premiersPas} premiersPasAllume={premiersPasPourTous()} univers={universPourTous()} maison={maisonPourTous()} salon={salonPourTous()} photos={photosPourTous()} />;
}
