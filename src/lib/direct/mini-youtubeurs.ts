/**
 * ⭐ SES YOUTUBEURS PRÉFÉRÉS (`docs/univers/album.md` § 30.9, maquette https://claude.ai/artifact/4yZqhjsjcLGx5Nw5EanmVg) : trois au plus ; leurs
 * nouvelles vidéos passent en premier dans ses trois vidéos du jour. Le serveur : `mini-youtubeurs-serveur.ts` ; à l'écran :
 * `src/app/m/youtubeurs.tsx`.
 */
import type { ReactionVideo } from "./mini-videos";

export const YOUTUBEURS_MAX = 3;
type Connu = { id: string; nom: string; reaction: ReactionVideo; /** ce que dit son Mini-moi quand il le touche */ dit: string };
/** Ceux qu'on propose, huit par écran (leurs vraies chaînes, vérifiées une par une sur YouTube le 27 décembre 2026). */
export const YOUTUBEURS: readonly Connu[] = [
  { id: "UCWeg2Pkate69NFdBeuRFTAw", nom: "Squeezie", reaction: "rire", dit: "Lui, je dis toujours oui" },
  { id: "UCgvqvBoSHB1ctlyyhoHrGwQ", nom: "Amixem", reaction: "quoi", dit: "Il prépare quoi, encore ?" },
  { id: "UCL9aTJb0ur4sovxcppAopEw", nom: "Inoxtag", reaction: "quoi", dit: "Il va où, cette fois ?" },
  { id: "UCAhaFPP6v3WCfK5Tjao0B7A", nom: "Mastu", reaction: "rire", dit: "Je ris déjà" },
  { id: "UCDkl5M0WVaddTWE4rr2cSeA", nom: "Léna Situations", reaction: "adore", dit: "On met quoi aujourd’hui ?" },
  { id: "UCyWqModMQlbIo8274Wh_ZsQ", nom: "Cyprien", reaction: "rire", dit: "Un classique !" },
  { id: "UCAcAnMF0OrCtUep3Y4M-ZPw", nom: "Hugo Décrypte", reaction: "quoi", dit: "Enfin, je vais tout comprendre" },
  { id: "UC_yP2DpIgs5Y1uWC0T03Chw", nom: "Joueur du Grenier", reaction: "rire", dit: "Sors les vieux jeux !" },
  { id: "UCo3i0nUzZjjLuM7VjAVz4zA", nom: "Michou", reaction: "rire", dit: "Je me mets où pour regarder ?" },
  { id: "UCDPK_MTu3uTUFJXRVcTJcEw", nom: "McFly et Carlito", reaction: "adore", dit: "Ces deux-là, toujours" },
  { id: "UCpWaR3gNAQGsX48cIlQC0qw", nom: "Tibo InShape", reaction: "quoi", dit: "OK, je fais une pompe" },
  { id: "UCow2IGnug1l3Xazkrc5jM_Q", nom: "Joyca", reaction: "rire", dit: "Installe-toi !" },
  { id: "UCtihF1ZtlYVzoaj_bKLQZ-Q", nom: "Natoo", reaction: "rire", dit: "J’ai déjà le sourire" },
  { id: "UCCFqUJYKT97UerMmb6DM0bw", nom: "Gotaga", reaction: "adore", dit: "Manette en main !" },
  { id: "UCWnfDPdZw6A23UtuBpYBbAg", nom: "Dr Nozman", reaction: "quoi", dit: "On apprend quoi ?" },
  { id: "UCP46_MXP_WG_auH88FnfS1A", nom: "Nota Bene", reaction: "quoi", dit: "Raconte-moi l’histoire" },
  { id: "UCK3inMNRNAVUleEbpDU1k2g", nom: "Seb", reaction: "adore", dit: "Monte le son !" },
  { id: "UChzNfUfgk7sQ5VOdy2r1Jow", nom: "Maghla", reaction: "rire", dit: "On joue ensemble ?" },
  { id: "UCZ_oIYI9ZNpOfWbpZxWNuRQ", nom: "ZeratoR", reaction: "adore", dit: "Une partie de plus !" },
  { id: "UCYnvxJ-PKiGXo_tYXpWAC-w", nom: "Micode", reaction: "quoi", dit: "Comment il fait ça ?" },
  { id: "UCTafEJoRl5myC8A50plIrng", nom: "Fabien Olicard", reaction: "quoi", dit: "Il lit dans ma tête" },
  { id: "UC99LgIedzGD1GirhFGldfUQ", nom: "Enjoy Phoenix", reaction: "adore", dit: "Je prends des notes" },
  { id: "UC3TmGiSjX2Ix3qTjUnIIv4g", nom: "Théodort", reaction: "quoi", dit: "Je veux tout savoir" },
  { id: "UCRCMNm2I4tM4BTmNSboc4QA", nom: "Domingo", reaction: "rire", dit: "Ça commence !" },
];
export const youtubeurConnu = (id: string) => YOUTUBEURS.find((y) => y.id === id);
