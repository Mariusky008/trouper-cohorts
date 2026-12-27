/**
 * 🗣️ CE QUE CHAQUE PHRASE VEUT DIRE (`docs/univers/album.md` § 35) : dans une conversation, la scène du haut joue ce qui s'écrit. Aucune
 * IA, rien ne part nulle part : des expressions, comparées sur le téléphone, sans accents, avec les abréviations et les petites fautes.
 * Un mot suivi de * accepte toutes ses fins (« vomi* » : vomir, vomissais).
 *
 * ⚠️ Ce qui est grave passe avant tout le reste : « grave », et la scène ne fait rien.
 */
const EXPRESSIONS = {
  rire: "mdr|mdrr|mdrrr|lol|ptdr|xptdr|haha|hihi|hahaha|mort de rire|morte de rire|mortes de rire|trop drole|tu me fais rire|je rigole|je rigolais|c est drole|je pleure de rire|explose de rire|xd|je suis plie|c est marrant|hilarant|😂|🤣|😆|😹",
  fatigue: "fatigue|creve|je suis creve|je suis mort|je suis morte|mort de fatigue|epuise|claque|je suis claque|lessive|naze|je suis naze|ko|hs|je suis hs|a plat|au bout de ma vie|au bout du rouleau|j en peux plus|je tiens plus debout|j ai pas dormi|mal dormi|pas ferme l oeil|nuit blanche|insomnie|sommeil|j ai sommeil|somnole|bailler|je baille|la flemme|flemme|coup de barre|coup de pompe|envie de dormir|je m endors|je pique du nez|sieste|decalque|rince|vanne|exteneu*|dur de se lever|mal reveille|🥱|😪|😮‍💨|😵",
  malade: "gripe|malade|je suis malade|la creve|j ai la creve|chope la creve|attrape la creve|chope la mort|attrape la mort|choper la mort|attraper la mort|un truc qui traine|rhume|enrhume|grippe|la grippe|gastro|covid|angine|fievre|de la fievre|mal a la gorge|mal a la tete|mal au ventre|mal au crane|mal partout|nez qui coule|nez bouche|je tousse|tousse|toux|eternue*|atchoum|patraque|barbouille|nausee|je vomis|vomi*|migraine|microbe*|sous la couette|medecin|docteur|pharmacie|doliprane|antibio*|🤒|🤧|🤢|🤮|😷|🦠",
  retard: "en retard|je suis en retard|a la bourre|je suis a la bourre|super retard|j ai du retard|pas a l heure|rate mon bus|rate le bus|rate mon train|rate le train|rate mon metro|loupe mon bus|loupe mon train|pas entendu le reveil|panne de reveil|reveil a pas sonne|reveil n a pas sonne|je suis pas pret|pas prete|embouteillage*|bouchon*|coince dans les bouchons|vite vite|je me depeche|je speede|je cours|je suis charrette|⏰|⌚|🏃",
  arrive: "j arrive|jarrive|je suis la|me voila|je suis arrive|bien arrive|je debarque|j suis en route|je suis en route|en chemin|sur la route|je pars de chez moi|deux minutes|2 minutes|2 min|cinq minutes|5 minutes|5 min|10 min|dix minutes|bientot la|presque la|je suis devant|en bas de chez toi|ouvre moi|ouvre la porte|je rentre|je suis rentre|je suis de retour|je reviens|a tout de suite|j accours|on se rejoint|je te rejoins|je passe te voir|je passe te prendre",
  pars: "je file|on y va|je pars|je m en vais|je dois y aller|je dois filer|faut que j y aille|j y vais|je bouge|je te laisse|a plus|a plus tard|a pluss|a toute|a tout a l heure|a demain|a bientot|ciao|tchao|salut a plus|bye|bye bye|je decolle|je me casse|je me sauve|je me tire|au revoir|bisous a plus|👋",
  faim: "j ai faim|faim|la dalle|j ai la dalle|creve de faim|creve la dalle|mort de faim|meurs de faim|les crocs|grave faim|on mange|on mange quoi|manger|a table|miam|resto|restaurant|pizza|burger|kebab|raclette|croissant*|gateau*|chocolat|petit dej|petit dejeuner|dejeuner|diner|gouter|apero dinatoire|bon appetit|bon app|affame|grignot*|cuisine|crepe*|sushi*|frite*|🍕|🍔|🥐|🍟|🍰|🤤|😋",
  danse: "danse|danser|on danse|on sort|on sort ce soir|soiree|boite|en boite|teuf|faire la fete|on fait la fete|musique|concert|dj|chanson|son du moment|j ai ce son|ca bouge|ambiance|samedi soir|vendredi soir|c est le week end|enfin le week end|enfin week end|enfin en week end|je suis en forme|trop en forme|je peche|la patate|j ai la patate|la peche|💃|🕺|🎶|🎵|🪩|🎧",
  colere: "ca m enerve|je suis enerve|enerve|vener|je suis vener|veneree|ca me saoule|ca me soule|ca me gave|j en ai marre|marre|ras le bol|plein le dos|je suis furieux|furieuse|fache|je suis fache|je boude|je te parle plus|je te fais la tete|en colere|la rage|j ai la rage|la haine|je deteste|insupportable|j ai le seum|le seum|seum|degoute|c est abuse|abuse|scandale|n importe quoi|patron me saoule|mon boss|ca me rend fou|ca me rend folle|je craque|relou|😡|😤|🤬|😠|💢",
  peur: "j ai peur|peur|flippe|je flippe|ca fait flipper|stresse|je stresse|je suis stresse|stress|angoisse|je panique|panique|au secours|a l aide|help|aaah|film d horreur|araignee*|cauchemar|je tremble|exam|examen|entretien|oral|le trac|j ai le trac|partiel*|j ai pas revise|😱|😨|😰|🕷",
  ennui: "je m ennuie|ennui|je me fais chier|on se fait chier|je m emmerde|rien a faire|je fais rien|je glande|je sais pas quoi faire|c est long|trop long|reunion|en reunion|en cours|cours de maths|c est nul ici|😑|🫠",
  fete: "j ai eu le poste|eu le poste|eu le job|j ai le poste|j ai le job|je suis pris|je suis prise|j ai ete pris|ils m ont pris|embauche|j ai signe|c est signe|cdi|promotion|augmentation|j ai reussi|reussi|j ai gagne|on a gagne|gagne|j ai mon permis|j ai eu mon permis|eu mon bac|j ai eu mon bac|j ai eu mon|mon diplome|diplome|enceinte|je suis enceinte|on se marie|je me marie|il m a demande|bonne nouvelle|bonnes nouvelles|grande nouvelle|c est bon|ca y est|youpi|yes|ouiii|victoire|champion*|but|buuut|trop content|trop contente|je suis heureux|je suis heureuse|le plus beau jour|en vacances|enfin en vacances|je suis en vacances|🎉|🥳|🏆|🍾|🎊|🙌",
  bravo: "bravo|felicitation*|bien joue|je suis fier de toi|fiere de toi|t es la meilleure|t es au top|tu dechires|trop forte|joyeux anniversaire|bon anniversaire|bon anniv|joyeux anniv|anniversaire|bonne annee|joyeux noel|bonne fete|chapeau|respect|merci|merci beaucoup|mille merci|merci pour tout|t es un ange|🎂|👏|🎁|🙏|🎄",
  bisou: "je t aime|jtm|je t adore|je t aime fort|love|love you|tu me manques|tu m as manque|bisou|bisous|gros bisous|je t embrasse|mon coeur|mon amour|ma cherie|ma belle|t es belle|t es trop belle|tu es belle|t es mignonne|calin|un calin|dans mes bras|je pense a toi|hate de te voir|on se voit quand|envie de te voir|amoureux|amoureuse|❤|😘|🥰|😍|💋|♥|💕|💖|🫶|🤗",
  ou: "t es ou|tu es ou|ou es tu|ou t es|vous etes ou|t es la|tu es la|tu fais quoi|tu fous quoi|qu est ce que tu fais|kestufe|allo|allooo|reponds|tu reponds pas|tu me reponds|pourquoi tu reponds pas|tu m as oublie|tu m oublies|y a quelqu un|tu dors|t etais ou|avec qui|c est qui|c est louche|louche|bizarre|suspect|tu me caches|tu mens|j enquete|prouve le|👀|🔍|🧐|🤨",
  pousse: "pousse toi|degage|casse toi|laisse moi|laisse moi tranquille|va t en|du vent|hors de ma vue|ouste|barre toi|file de la|fous le camp|lache moi|fiche moi la paix|ta gueule|tais toi",
  tomate: "t es nulle|t es nul|tu es nulle|nulle|t es bete|t es moche|menteuse|tricheuse|tu triches|traitre|vengeance|tu vas voir|tu vas le payer|je vais me venger|bien fait|t abuses|tu abuses|t es relou|t es relouuu|t es chiante|peste|chipie|perdu|t as perdu|looseuse|je t ai eue|prends ca|tiens|tomate|bagarre|baston|on se bat|la guerre|🍅|👊|😈|😝",
  honte: "desole|je suis desole|pardon|excuse moi|excuse|mes excuses|oups|oupsi|la honte|j ai honte|trop la honte|honte|gene|je suis gene|genant|c est genant|malaise|j ai oublie|j avais oublie|oublie|zut|mince|ma faute|c est ma faute|je me suis plante|j ai fait une betise|la boulette|boulette|je suis nul|je suis bete|quel idiot|🙈|😳|😬|🤦|🫣",
  secret: "devine|devine quoi|un secret|secret|repete pas|le repete pas|entre nous|faut que je te dise|faut que je te raconte|j ai un truc a te dire|un truc a te raconter|tu sais pas la derniere|tu sais pas quoi|la derniere|ragot*|potin*|commere*|j ai une idee|une idee|j ai un plan|un plan|surprise|une surprise|chut|dis rien|🤫|😏|💡",
  quoi: "serieux|serieusement|quoi|non|c est pas vrai|pas vrai|incroyable|j y crois pas|je te crois pas|omg|oh la la|oh mon dieu|wtf|hein|comment ca|t es serieuse|sans blague|la folie|c est fou|c est dingue|dingue|hallucinant|ouah|wow|waouh|j hallucine|je suis choque|choque|tu rigoles|tu plaisantes|😮|🤯|😲|😯|⁉",
  nuit: "bonne nuit|bn|dors bien|fais de beaux reves|beaux reves|douce nuit|au lit|je vais au lit|je vais me coucher|me coucher|je vais dormir|dodo|au dodo|je dors|il fait nuit|la lune|clair de lune|pleine lune|etoile*|🌙|🌛|😴|💤|🌜|⭐|✨",
  matin: "bonjour|bjr|salut|slt|coucou|cc|cou cou|hello|hey|hola|yo|wesh|bien dormi|bon matin|debout|reveille toi|je me reveille|je me leve|reveil|bonne journee|un cafe|il fait beau|grand soleil|du soleil|soleil|☀|🌞|🌅|☕",
  soir: "bonsoir|bsr|bonne soiree|coucher de soleil|le soleil se couche|apero|l apero|un verre|on boit un verre|trinque|sante|une biere|🌇|🍻|🥂|🍷",
  pluie: "il pleut|pleut|pleuvait|va pleuvoir|pleuvoir|pluie|trempe|je suis trempe|mouille|parapluie|des cordes|sale temps|temps pourri|temps de merde|il fait moche|il fait gris|gris|🌧|☔|🌦",
  orage: "orage|un orage|tonnerre|eclair*|foudre|tempete|⛈|🌩|⚡",
  arc: "arc en ciel|🌈",
  froid: "il neige|neige|de la neige|j ai froid|froid|il fait froid|je me caille|on se caille|ca caille|gele|je suis gele|il gele|glacial|frigorifie|ski|au ski|bonhomme de neige|boule de neige|bataille de boules|mes gants|❄|⛄|🥶|🎿",
  chaud: "il fait chaud|j ai chaud|trop chaud|canicule|je transpire|je fonds|je creve de chaud|mort de chaud|clim|🥵|🔥",
  voyage: "on part|on part ou|on se tire|on se casse|on s en va|partir loin|loin d ici|vacances|week end|weekend|un week end|voyage|avion|billet*|a la mer|la mer|la plage|plage|baignade|tokyo|japon|sur la lune|dans l espace|fusee|viens on part|road trip|valise*|✈|🏖|🏝|🚀|🧳",
  photo: "photo|une photo|selfie|un selfie|souris|cheese|on prend une photo|envoie une photo|t es en photo|📸|🤳",
} as const;
export type Sujet = keyof typeof EXPRESSIONS;
export const SUJETS = Object.keys(EXPRESSIONS) as Sujet[];

const GRAVES = [
  /\b(est|sont) (mort|morte|morts|decede|decedee|parti pour toujours)\b/,
  /\b(deces|enterrement|obseques|cancer|tumeur|suicide|en finir|envie de mourir|accident|aux urgences|les urgences|hopital|hospitalise|reanimation|agress\w*|harcel\w*|viols?|violee?s?|violer|violeurs?|violen\w*)\b/,
  /\b(il|elle) m a (quitte|quittee|trompe|trompee|largue|larguee|frappe|frappee)\b/,
  /\b(rupture|on s est separe\w*|on a rompu|divorce|je divorce)\b/,
  /\bpas (eu|obtenu) (le|mon|ma|la|l) ?\w*/,
  /\b(j ai )?(pas reussi|pas ete pris\w*|rate mon \w+|echoue|perdu mon (travail|job|chien|chat|pere|grand)\w*|vire|viree|licencie\w*)\b/,
  /\bje (suis|me sens) (triste|seul|seule|deprime\w*|mal|vide|au plus bas)\b/,
  /\b(triste|deprim\w*|je pleure|j ai pleure|ca va pas|ca va plus|pas le moral|pas bien|moral a zero|coeur brise)\b/,
  /\b(mon|ma|mes) \w+( \w+)? (est|sont) (malade\w*|hospitalise\w*|tres mal)\b/,
  /😢|😭|💔|😞|😔|🥺|⚰/u,
];
/** (« je pleure de rire », « j'ai raté mon bus » : rien de grave) */
const SAUF_GRAVE = /je pleure de rire|rate mon (bus|train|metro|reveil|avion)/;
/** Les abréviations ; vide : un mot qui ne change pas le sens. */
const ABREVIATIONS: Record<string, string> = {"jsuis":"je suis","jsui":"je suis","chui":"je suis","chuis":"je suis","chu":"je suis","jai":"j ai","jme":"je me","jte":"je te","jvais":"je vais","jvai":"je vais","jpeux":"je peux","jen":"j en","tes":"t es","tas":"t as","cest":"c est","ct":"c etait","pr":"pour","ds":"dans","tt":"tout","tjrs":"toujours","bcp":"beaucoup","ms":"mais","pk":"pourquoi","pq":"pourquoi","qd":"quand","auj":"aujourd hui","ajd":"aujourd hui","ya":"y a","keske":"qu est ce que","koi":"quoi","kwa":"quoi","biz":"bisous","bizz":"bisous","bisouu":"bisous","dsl":"desole","ptn":"","putain":"","grave":"","trop":"","super":"","hyper":"","vraiment":"","tellement":"","carrement":"","completement":"","totalement":"","wknd":"week end","we":"week end","rdv":"rendez vous","tqt":"t inquiete","tkt":"t inquiete","mrc":"merci","mci":"merci","stp":"","svp":"","frr":"","frere":"","meuf":"","mec":"","gros":""};
const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;
const NEGATIONS = new Set(["pas", "plus", "jamais", "aucun", "aucune", "sans"]);
/** (seuls, ils disent quelque chose ; au milieu d'une phrase, non) */
const SEULS = new Set(["non", "quoi", "but", "tiens", "ko", "hs", "cours", "hein", "yes", "yo"]);

export const sansAccents = (t: string) =>
  t
    .toLowerCase()
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function enMots(t: string, brut = false): string[] {
  const l = sansAccents(t)
    .replace(EMOJI, (m) => ` ${m.replace(/\uFE0F/g, "")} `)
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  return brut ? l : l.flatMap((m) => (Object.hasOwn(ABREVIATIONS, m) ? ABREVIATIONS[m].split(" ").filter(Boolean) : [m]));
}
/** (de vrais mots, à une lettre d'une expression : « dans » n'est pas « danse », « chaque » n'est pas « claque ») */
const FAUX_AMIS = new Set("dans soir soirs danger concept concepts partie partis parties chaque soumis soucis chateau chateaux traite traiter traites traitee chimie boston foutre chute chutes surpris devint abus trompe trompee trompes manager cheque cheques partiellement respecte cousine cousines cousin boit medecine sourit souri sourds rhum pharmacien grimpe grappe trousse gerant malaisie minces fus rebonds ebauche concret concerto danseur ambiante divine devise bastion chameau berger manier ennuis entretient fondre fourre fourres tempere eclaire eclairer eclairee eclaires eclairage eclaircir flamme flammes vannes clique briller bailleur craque pleurait croque deroute degout sant partiel partielle partielles orale orales courses".split(" "));
const racine = (m: string) => (m.length > 4 ? m.replace(/(ees|ee|es|s|e)$/, "") : m);
/** Le même mot, à un accord près, ou à une lettre près quand il est assez long. */
function presque(a: string, b: string): boolean {
  if (a === b) return true;
  if (FAUX_AMIS.has(a)) return false;
  if (racine(a) === racine(b) && racine(a).length > 2) return true;
  if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let [i, j, fautes] = [0, 0, 0];
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++fautes > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      // (deux lettres échangées, ou une lettre pour une autre)
      const pas = a[i] === b[j + 1] && a[i + 1] === b[j] ? 2 : 1;
      i += pas;
      j += pas;
    }
  }
  return fautes + (a.length - i) + (b.length - j) <= 1;
}

const PHRASES = SUJETS.flatMap((sujet) => EXPRESSIONS[sujet].split("|").map((p) => ({ sujet, mots: p.split(" ") })));
export const NOMBRE_D_EXPRESSIONS = PHRASES.length;
function dit(mot: string, voulu: string, seul: boolean): boolean {
  if (voulu.endsWith("*")) return mot.startsWith(voulu.slice(0, -1));
  return !seul && voulu.length < 4 ? voulu === mot || (!FAUX_AMIS.has(mot) && racine(mot) === voulu) : presque(mot, voulu);
}
/** De quoi parle ce message ? `null` : de rien que la scène sache jouer. La plus longue expression l'emporte. */
export function comprendre(texte: string): Sujet | "grave" | null {
  const l = enMots(texte);
  const phrase = l.join(" ");
  const brute = enMots(texte, true).join(" ");
  if (!SAUF_GRAVE.test(phrase) && GRAVES.some((g) => g.test(phrase) || g.test(brute))) return "grave";
  let mieux: Sujet | null = null;
  let note = 0;
  for (const { sujet, mots } of PHRASES) {
    const n = mots.length;
    if (n === 1 && l.length > 1 && SEULS.has(mots[0])) continue;
    const nie = !mots.some((m) => NEGATIONS.has(m));
    // (« creve de faim » : la faim, pas la fatigue)
    const vaut = mots.join("").length + n * 2 + (n > 2 && /^(mort|creve|meur)/.test(mots[0]) ? 6 : 0);
    if (vaut <= note) continue;
    for (let i = 0; i + n <= l.length; i++) {
      if (!mots.every((m, k) => dit(l[i + k], m, n === 1))) continue;
      if (nie && (NEGATIONS.has(l[i - 1]) || NEGATIONS.has(l[i - 2]))) continue;
      note = vaut;
      mieux = sujet;
      break;
    }
  }
  return mieux;
}
