/**
 * 🧰 CLIKME PRO — TOUS LES MÉTIERS, PAS SEULEMENT LES COMMERCES (le propriétaire, 23 décembre 2026 : « il n'y a pas mon
 * métier : hypnothérapeute, et il manque tout un tas de métiers autres que commerçant »).
 *
 * Le métier reste un texte libre : il part tel quel à chaque consigne de l'IA (tenues, histoires, avis, annonces). Ici :
 * les métiers proposés d'un toucher, rangés par famille ; la famille devinée depuis le texte écrit ; et ce que chaque
 * famille change dans les consignes : ce qu'on voit sur la photo, et, pour la santé et le bien-être, deux règles fermes
 * (aucune promesse de résultat ou de guérison ; jamais un mot sur la raison pour laquelle un client consulte).
 */

export type Famille = "commerce" | "sante" | "artisan" | "service" | "sport";

export const FAMILLES: readonly { cle: Famille; nom: string; metiers: readonly string[] }[] = [
  { cle: "commerce", nom: "Commerce et restauration", metiers: ["Boulangerie", "Café", "Restaurant", "Boutique", "Coiffure", "Fleuriste"] },
  { cle: "sante", nom: "Bien-être et santé", metiers: ["Hypnothérapeute", "Sophrologue", "Ostéopathe", "Naturopathe", "Masseur", "Esthéticienne"] },
  { cle: "artisan", nom: "Artisans", metiers: ["Plombier", "Électricien", "Menuisier", "Garage", "Peintre", "Paysagiste"] },
  { cle: "service", nom: "Services et conseil", metiers: ["Agence immobilière", "Photographe", "Auto-école", "Comptable", "Avocat", "Consultant"] },
  { cle: "sport", nom: "Sport et loisirs", metiers: ["Coach sportif", "Salle de sport", "Professeur de yoga", "École de danse", "Club de sport", "Moniteur"] },
];

const sansAccents = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Des débuts de mots qui suffisent à reconnaître la famille d'un métier écrit à la main. */
const INDICES: readonly [Famille, RegExp][] = [
  ["sante", /\b(hypno|sophro|osteo|naturo|kine|psy|therap|massa|masseu|reflexo|acupunct|medecin|dentist|infirm|sage-femme|orthophon|podolog|dieteti|nutrition|coach de vie|bien-etre|bienetre|spa\b|estheti|institut|magneti|energeti|reiki|chiropra|pharmac|opticien|audioprothes)/],
  ["sport", /\b(sport|coach|yoga|pilates|danse|fitness|muscu|crossfit|boxe|arts? martia|karate|judo|club|moniteur|escalade|equitation|natation|tennis|golf|surf)/],
  ["artisan", /\b(plomb|electric|menuis|charpent|macon|peintre|carrel|couvreur|chauffag|serrur|garage|mecani|carross|paysag|jardin|ebenist|vitrier|plaquist|artisan|batiment|renovation|demenag|nettoyage)/],
  ["service", /\b(agence|immobili|notaire|avocat|compta|expert|conseil|consult|assur|banque|courtier|photograph|auto-ecole|autoecole|formation|formateur|cours|ecole|architect|decorat|graphiste|developpeur|informati|traduct|secretar|evenement|wedding|mariage|taxi|vtc|pressing|cordonn)/],
];

/** La famille d'un métier (écrit à la main ou choisi) ; « commerce » quand rien ne la dit. */
export function familleDuMetier(metier: string): Famille {
  const t = sansAccents(metier ?? "");
  for (const f of FAMILLES) if (f.metiers.some((m) => sansAccents(m) === t)) return f.cle;
  for (const [f, re] of INDICES) if (re.test(t)) return f;
  return "commerce";
}

/** Ce que la photo de la semaine peut montrer, selon la famille. */
const PHOTO: Record<Famille, string> = {
  commerce: "un produit, un objet, le lieu",
  sante: "le cabinet, un fauteuil, un objet du métier, l'ambiance du lieu",
  artisan: "un chantier, un outil, une réalisation, le camion, l'atelier",
  service: "le bureau, un objet du métier, une réalisation, l'équipe au travail",
  sport: "la salle, un équipement, une séance, l'équipe",
};
export const photoDuMetier = (metier: string) => PHOTO[familleDuMetier(metier)];

/** Le lieu, en un mot, pour les consignes (« une photo du cabinet »). */
const LIEU: Record<Famille, string> = { commerce: "du commerce", sante: "du cabinet", artisan: "de l'entreprise", service: "de l'entreprise", sport: "de la salle" };
export const lieuDuMetier = (metier: string) => LIEU[familleDuMetier(metier)];

/**
 * 🛡️ Les règles en plus, selon la famille (à ajouter aux RÈGLES de chaque consigne). Santé et bien-être : rien qui
 * ressemble à une promesse de soin, et le secret de ceux qui consultent.
 */
export function reglesDuMetier(metier: string): string {
  if (familleDuMetier(metier) !== "sante") return "";
  return [
    "- MÉTIER DE BIEN-ÊTRE OU DE SANTÉ : aucune promesse de résultat, de guérison ou d'efficacité, aucun conseil médical, aucun symptôme, aucune maladie, aucun traitement ; on ne se moque jamais d'une difficulté que quelqu'un vient régler.",
    "- LE SECRET : jamais un mot sur la raison pour laquelle un client ou un patient consulte (ni deviner, ni suggérer, ni plaisanter dessus). Un client joué ne parle jamais de son problème.",
  ].join("\n");
}
