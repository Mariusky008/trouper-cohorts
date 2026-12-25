/**
 * 🎭 LA SCÈNE DU JOUR (lot 4 du monde à deux, `docs/univers/album.md` § 23) : quand personne n'a changé leur ciel depuis un jour, et qu'aucun
 * film n'est en haut, leurs deux Mini-moi se jouent une petite scène de trois répliques. La même pour les deux, une autre chaque jour ;
 * gratuite : un fond et des gestes qui existent déjà, rien ne se génère et rien ne part dans la conversation.
 */
import type { CleFond } from "./mini-monde";

type SceneEcrite = { fond: CleFond; /** l'un, l'autre, l'un */ dits: readonly [string, string, string] };
export const SCENES_DU_JOUR: readonly SceneEcrite[] = [
  { fond: "soleil", dits: ["On ne fait rien aujourd’hui ?", "On fait déjà quelque chose, là.", "Ah oui. On brille."] },
  { fond: "lune", dits: ["C’est calme, ici.", "Y a pas de réseau.", "On rentre. Tout de suite."] },
  { fond: "pluie", dits: ["T’as pris le parapluie ?", "Je croyais que c’était toi.", "Bon. On se serre."] },
  { fond: "ville", dits: ["On voit ma maison d’ici !", "Tu n’habites pas New York.", "Laisse-moi rêver."] },
  { fond: "etoiles", dits: ["Fais un vœu.", "C’est fait.", "J’espère que je suis dedans."] },
  { fond: "volcan", dits: ["Il fait chaud, non ?", "C’est un volcan.", "Je dis juste qu’il fait chaud."] },
  { fond: "plage", dits: ["Le dernier dans l’eau paie sa glace !", "J’ai mes chaussures.", "Deux boules, merci."] },
  { fond: "neige", dits: ["Bataille de boules de neige ?", "J’ai froid aux mains.", "C’est donc que j’ai gagné."] },
  { fond: "theatre", dits: ["C’est à toi de parler.", "J’ai oublié mon texte.", "Souris. Ça marche toujours."] },
  { fond: "tokyo", dits: ["Tu sais où on va ?", "Pas du tout.", "Parfait. On y va."] },
  { fond: "arc", dits: ["Il y a un trésor au bout.", "On partage ?", "On est déjà deux dessus."] },
  { fond: "toit", dits: ["Ne regarde pas en bas.", "J’ai regardé en bas.", "Tiens-moi la main."] },
  { fond: "rue", dits: ["Je sens un mystère.", "C’est la boulangerie.", "Enquêtons. Deux croissants."] },
  { fond: "couchant", dits: ["On reste encore cinq minutes ?", "Tu as dit ça il y a une heure.", "Et j’avais raison."] },
  { fond: "espace", dits: ["Dans l’espace, personne ne t’entend.", "Quoi ?", "Rien. Je disais que je t’aime bien."] },
  { fond: "orage", dits: ["Même pas peur.", "Alors lâche mon bras.", "Dans une minute."] },
  { fond: "pont", dits: ["On saute à trois ?", "On marche, plutôt.", "Ouf. J’espérais que tu dises ça."] },
];
export type SceneDuJour = { cle: string; fond: CleFond; dits: { moi: boolean; texte: string }[] };

/** Le jour, à Paris (« 2026-12-25 »). */
export const jourDeParis = (le = new Date()) => le.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
/** Celle de ces deux-là, ce jour-là : elles passent toutes avant de revenir, et chaque duo a son ordre. */
export function sceneDuJour(moi: string, ami: string, jour: string): SceneDuJour {
  const deux = [moi, ami].sort();
  const graine = [...deux.join("")].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7);
  const n = Math.floor(Date.parse(`${jour}T00:00:00Z`) / 86_400_000);
  // (un pas de 5 : 17 scènes, nombre premier, donc aucune ne manque)
  const s = SCENES_DU_JOUR[(graine + n * 5) % SCENES_DU_JOUR.length];
  const premier = deux[(graine + n) % 2] === moi;
  return { cle: jour, fond: s.fond, dits: s.dits.map((texte, k) => ({ moi: (k % 2 === 0) === premier, texte })) };
}
