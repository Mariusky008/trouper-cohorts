/**
 * 🏅 « TES CAMPS » : TON SPORT, TES IDOLES, TON SON (`docs/univers/choisir-ses-themes.md`, lot T3 ; 4 décembre 2026).
 *
 * Juste après ses trois thèmes : son sport (n'importe lequel ; deux au plus), puis son équipe ou son joueur ; « ⭐ Qui tu
 * suis ? » (créateurs, artistes, sportifs) ; son style de musique. Une équipe, un joueur, une personnalité : on suit sa
 * chaîne YouTube officielle (« Mes chaînes », le lot D8, `chaines.ts` : 10 au plus) ; un nom écrit à la main est cherché
 * sur YouTube. Le sport et le style sont rangés avec ses passions (`<h>/passions.json`).
 *
 * Les chaînes proposées ont été relevées sur YouTube le 4 décembre 2026 (chaînes certifiées, identifiant `UC…`), jamais
 * devinées. FICHIER PARTAGÉ (l'écran et le serveur).
 */

export type Idole = { nom: string; chaine: string };
export type SportDuChoix = {
  cle: string;
  e: string;
  nom: string;
  idoles: readonly Idole[];
};

export const SPORTS: readonly SportDuChoix[] = [
  {
    cle: "foot",
    e: "⚽",
    nom: "Foot",
    idoles: [
      { nom: "PSG", chaine: "UCt9a_qP9CqHCNwilf-iULag" },
      { nom: "OM", chaine: "UCoKweTwEeA-D9vuSVw_Z_DQ" },
      { nom: "OL", chaine: "UCzHCZXmqIdjqRnpdp0l_T6g" },
      { nom: "RC Lens", chaine: "UCE-f1Taamum6q2S-Ve4koSw" },
      { nom: "LOSC", chaine: "UCae9u1pNGzaklyZC8OKkeCQ" },
      { nom: "AS Monaco", chaine: "UCHy548EHHX9f-ETJlm18Jiw" },
      { nom: "Real Madrid", chaine: "UCWV3obpZVGgJ3j9FVhEjF2Q" },
      { nom: "FC Barcelone", chaine: "UC14UlmYlSNiQCBe9Eookf_A" },
      { nom: "Équipe de France", chaine: "UCeJlXGyEl7kBgQJKADAHM3A" },
      { nom: "Ligue 1", chaine: "UCQsH5XtIc9hONE1BQjucM0g" },
      { nom: "Kylian Mbappé", chaine: "UCTiJGWJiDJYlMQYUchNrHkA" },
    ],
  },
  {
    cle: "basket",
    e: "🏀",
    nom: "Basket",
    idoles: [
      { nom: "NBA", chaine: "UCWJ2lWNubArHWmf3FIHbfcQ" },
      { nom: "San Antonio Spurs", chaine: "UCEZHE-0CoHqeL1LGFa2EmQw" },
      { nom: "FFBB", chaine: "UCiVpag6u4Eh5JNY2xrMdbQg" },
      { nom: "LDLC ASVEL", chaine: "UCI1Q8wU2aWLmy0yaPWwx48w" },
    ],
  },
  {
    cle: "rugby",
    e: "🏉",
    nom: "Rugby",
    idoles: [
      { nom: "XV de France", chaine: "UCnH0bSmQqDBfNj9kZzCaINw" },
      { nom: "TOP 14", chaine: "UCWrD2VhZdO-_W8QDBxiXmeg" },
      { nom: "Stade Toulousain", chaine: "UCzL8dJN5xCC-_OxRuWhBBrg" },
    ],
  },
  {
    cle: "tennis",
    e: "🎾",
    nom: "Tennis",
    idoles: [
      { nom: "Roland-Garros", chaine: "UCF3K1Jf8hjFW8qliei8fQ3A" },
      { nom: "ATP Tour", chaine: "UCY_5h5zaSwN7Or4kIJDYNXA" },
      { nom: "Tennis TV", chaine: "UCbcxFkd6B9xUU54InHv4Tig" },
    ],
  },
  {
    cle: "ping-pong",
    e: "🏓",
    nom: "Ping-pong",
    idoles: [{ nom: "France Tennis de Table", chaine: "UC6hHKx0z0enl5RnKnrOrmfw" }],
  },
  {
    cle: "f1",
    e: "🏎️",
    nom: "F1",
    idoles: [{ nom: "Formula 1", chaine: "UCB_qr75-ydFVKSF9Dmo6izg" }],
  },
  {
    cle: "combat",
    e: "🥊",
    nom: "Boxe et MMA",
    idoles: [{ nom: "UFC", chaine: "UCvgfXK4nTYKudb0rFR6noLA" }],
  },
  {
    cle: "handball",
    e: "🤾",
    nom: "Handball",
    idoles: [
      { nom: "Équipe de France", chaine: "UCyqFSLKC-MPi30X0YS3r3bg" },
      { nom: "LNH", chaine: "UCyUFNfWWyfJgnG6j0rWbxMQ" },
      { nom: "PSG Handball", chaine: "UCyLVUccyk1hh2dcijD6pQzw" },
    ],
  },
  {
    cle: "cyclisme",
    e: "🚴",
    nom: "Cyclisme",
    idoles: [{ nom: "Tour de France", chaine: "UCSpycUnuU0IVF7gGIhGojhg" }],
  },
  {
    cle: "natation",
    e: "🏊",
    nom: "Natation",
    idoles: [{ nom: "Fédération de natation", chaine: "UC5CfuljS6XHTsa_O_4uDbkw" }],
  },
];

export const STYLES = ["Rap FR", "Pop", "R’n’B", "Afro", "Électro", "Rock", "Variété"] as const;
export type StyleMusique = (typeof STYLES)[number];

export type FamilleIdoles = "Créateurs" | "Artistes" | "Sportifs";
export const FAMILLES: readonly FamilleIdoles[] = ["Créateurs", "Artistes", "Sportifs"];

/** « ⭐ Qui tu suis ? » ; `styles` : les artistes de ce style passent devant. */
export const PERSONNALITES: Record<FamilleIdoles, readonly (Idole & { styles?: readonly StyleMusique[] })[]> = {
  Créateurs: [
    { nom: "Squeezie", chaine: "UCWeg2Pkate69NFdBeuRFTAw" },
    { nom: "Inoxtag", chaine: "UCL9aTJb0ur4sovxcppAopEw" },
    { nom: "Lena Situations", chaine: "UCDkl5M0WVaddTWE4rr2cSeA" },
    { nom: "Michou", chaine: "UCo3i0nUzZjjLuM7VjAVz4zA" },
    { nom: "Amixem", chaine: "UCgvqvBoSHB1ctlyyhoHrGwQ" },
    { nom: "Tibo InShape", chaine: "UCpWaR3gNAQGsX48cIlQC0qw" },
    { nom: "McFly et Carlito", chaine: "UCDPK_MTu3uTUFJXRVcTJcEw" },
    { nom: "Cyprien", chaine: "UCyWqModMQlbIo8274Wh_ZsQ" },
    { nom: "Joyca", chaine: "UCow2IGnug1l3Xazkrc5jM_Q" },
  ],
  Artistes: [
    {
      nom: "Aya Nakamura",
      chaine: "UC-69vhXlCa3XHbF8JHCQHfg",
      styles: ["Afro", "Pop", "R’n’B"],
    },
    { nom: "JuL", chaine: "UC7ZuMv7r60Cwn7mRNlPC0LA", styles: ["Rap FR"] },
    { nom: "Ninho", chaine: "UCXdHJabqwLJ3NvPfx6XmS5Q", styles: ["Rap FR"] },
    { nom: "Angèle", chaine: "UCiP2tOO8zRo47GFd5rc8rkA", styles: ["Pop"] },
    {
      nom: "Tiakola",
      chaine: "UC5M-zwNtSM_M2-J-wyRgl4g",
      styles: ["Rap FR", "Afro"],
    },
    { nom: "SDM", chaine: "UC3nGUU-1Vmx17Oh7vVhC4Lg", styles: ["Rap FR"] },
    {
      nom: "GIMS",
      chaine: "UCCB1Byx5yTbLpQaV-rlfmtA",
      styles: ["Pop", "Rap FR"],
    },
    { nom: "Orelsan", chaine: "UCEnFzIYw3BrndPCddyQ6c5A", styles: ["Rap FR"] },
    { nom: "PNL", chaine: "UCtBjt766LG9EDVKZx4Q4IHw", styles: ["Rap FR"] },
    { nom: "Damso", chaine: "UCxsYR3_7CKZeRfdJpqGxmdw", styles: ["Rap FR"] },
    { nom: "Werenoi", chaine: "UCIA9xFRtkDVBGH_BHvmDK6g", styles: ["Rap FR"] },
  ],
  Sportifs: [
    { nom: "Kylian Mbappé", chaine: "UCTiJGWJiDJYlMQYUchNrHkA" },
    { nom: "NBA", chaine: "UCWJ2lWNubArHWmf3FIHbfcQ" },
    { nom: "UFC", chaine: "UCvgfXK4nTYKudb0rFR6noLA" },
    { nom: "Formula 1", chaine: "UCB_qr75-ydFVKSF9Dmo6izg" },
  ],
};

export const SPORTS_MAX = 2;

/** 🏅 (lot T4) Le thème d'une chaîne proposée (ses camps, au fil) : le sport, la musique, les influenceurs ; sinon `null`. */
export function themeDeLaChaine(id: string): "foot" | "musique" | "influ" | null {
  if (SPORTS.some((s) => s.idoles.some((i) => i.chaine === id)) || PERSONNALITES.Sportifs.some((i) => i.chaine === id)) return "foot";
  if (PERSONNALITES.Artistes.some((i) => i.chaine === id)) return "musique";
  if (PERSONNALITES.Créateurs.some((i) => i.chaine === id)) return "influ";
  return null;
}
export const sportDe = (cle: unknown) => SPORTS.find((s) => s.cle === cle);

/** Les artistes, ceux de ses styles d'abord (l'ordre de la liste sinon). */
export function artistesPour(styles: readonly string[]) {
  const l = PERSONNALITES.Artistes.map((a, i) => ({
    a,
    i,
    n: (a.styles ?? []).filter((s) => styles.includes(s)).length,
  }));
  return l.sort((x, y) => y.n - x.n || x.i - y.i).map((x) => x.a);
}

/** Ses sports (2 au plus, connus ou écrits : 30 signes) et ses styles (connus) ; sinon ce qui ne va pas. */
export function equipesValides(x: { sports?: unknown; styles?: unknown }): { sports: string[]; styles: StyleMusique[] } | { error: string } {
  const sports = Array.isArray(x.sports) ? [...new Set(x.sports.map((s) => String(s ?? "").trim()).filter(Boolean))] : [];
  const styles = Array.isArray(x.styles) ? [...new Set(x.styles.map(String))] : [];
  if (sports.length > SPORTS_MAX) return { error: `${SPORTS_MAX} sports au plus.` };
  if (sports.some((s) => !sportDe(s) && (s.length > 30 || !/^[\p{L}\p{N}' ’-]+$/u.test(s)))) return { error: "Ce sport ne se lit pas." };
  if (styles.some((s) => !(STYLES as readonly string[]).includes(s))) return { error: "Ce style n’existe pas." };
  return { sports, styles: styles as StyleMusique[] };
}

/** Les initiales d'un nom (le rond, tant que la photo de la chaîne n'est pas là). */
export const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const PHRASES_EQUIPES = {
  titre: "Ton sport, tes idoles",
  bonjour: "Maintenant, ton camp. Qui tu soutiens ?",
  sport: "🏅 Ton sport",
  autreSport: "＋ Un autre sport",
  champSport: "Écris-le : padel, judo…",
  equipe: (sport: string) => `${sport} : ton équipe ou ton joueur`,
  quiTuSuis: "⭐ Qui tu suis ?",
  son: "🎵 Ton son",
  ecrisUnNom: "Écris un nom",
  champNom: "Son nom, son @nom ou le lien de sa chaîne",
  suivre: "Suivre",
  mesCamps: "Mes camps",
  noteChaines: "Leurs vidéos t’arrivent de temps en temps, en plus du fil.",
  go: "C’est mon équipe",
  passer: "Passer",
  reactionSport: (nom: string) => `${nom} ! Tu soutiens qui ?`,
  reactionSuivi: (nom: string) => `Noté : ${nom}. Je te garderai ses vidéos.`,
  reactionRetire: "Ok, on le retire.",
  reactionStyle: (s: string) => `${s} ? Je monte le son.`,
  max: "Tu suis déjà le maximum de chaînes : retire-en une d’abord.",
  erreur: "Ça n’a pas marché : réessaie.",
} as const;
