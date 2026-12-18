/**
 * 📸 ENVOYER LE MOMENT (les grands moments, lot R3 ; `docs/univers/grands-moments.md`) : ce qui ne dépend pas du serveur.
 *
 * Juste après mon grand moment, une carte sous ma figurine (« Ta réaction à 2:17 est prête », « Envoyer à un ami » ; maquette validée le 27/11) : le serveur fabrique une image au format story (1080 × 1920) —
 * la miniature officielle de la vidéo (on ne peut pas copier l'image du lecteur YouTube : il est fermé aux autres sites),
 * l'heure exacte (« à 2:47 »), ma figurine qui fait la tête de l'émotion, sa bulle, et l'adresse du moment
 * (`clikme.fr/moment/<id>`). Le téléphone l'envoie (WhatsApp, Instagram, TikTok… par sa feuille de partage), sinon on
 * l'enregistre et on copie le lien. Seulement ses propres réactions.
 *
 * FICHIER PARTAGÉ (l'écran, le serveur, les essais).
 */
import { MOMENTS, type CleMoment } from "./grands-moments";
import { minuteVideo } from "./salons-ouverts";

export const MOMENT_PARTAGE = {
  /** l'image story */
  largeur: 1080,
  hauteur: 1920,
  /** le titre de la vidéo, sur l'image : 90 signes au plus */
  titre: 90,
  /** la page du moment repart quatre secondes avant (trois avant le 29 novembre 2026 : « Mon Moment », lot M1) */
  avant: 4,
  /** 📸 (M1) … et s'arrête quatre secondes après sa seconde : « ↻ Revoir », puis « Et toi ? » */
  apres: 4,
  /** un moment s'efface au bout de trente jours */
  jours: 30,
  /** vingt images par jour et par personne */
  parJour: 20,
  /** (27 novembre 2026, le propriétaire : « je ne vois même pas ma réaction ») la pastille attend la fin de mon grand
   *  moment, puis reste 6 s */
  pastille: 6000,
  /** 📸 (audit UX, lot 4) l'image se prépare pendant mon grand moment : quarante brouillons par jour au plus (au-delà,
   *  elle se fait au toucher, comme avant), gardés une heure */
  brouillonsParJour: 40,
  brouillonMs: 3600_000,
  /** (touchée encore, ×2 ×3 : la même émotion à moins de huit secondes, le même brouillon) */
  memeMomentS: 8,
} as const;

/** Un moment envoyé : qui, quelle vidéo, à quelle seconde, quelle émotion, le mot de sa bulle. */
export type MomentPartage = { id: string; prenom: string; video: { id: string; titre: string }; t: number; e: CleMoment; mot: string; le: number };

export const idMomentValide = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9]{10}$/.test(x);
export const idVideoValide = (x: unknown): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{11}$/.test(x);
export const cleMomentValide = (x: unknown): x is CleMoment => typeof x === "string" && x in MOMENTS;

/** Le moment, sur YouTube : la vidéo, quatre secondes avant. */
export const lienYouTubeDuMoment = (video: string, t: number) => `https://www.youtube.com/watch?v=${encodeURIComponent(video)}&t=${Math.max(0, Math.floor(t) - MOMENT_PARTAGE.avant)}s`;
/** Sa page sur ClikMe. */
export const cheminDuMoment = (id: string) => `/moment/${id}`;
/** L'adresse courte, écrite sur l'image (Instagram et TikTok gardent l'image, pas le lien). */
export const adresseCourte = (origine: string, id: string) => `${origine.replace(/^https?:\/\/(www\.)?/, "")}${cheminDuMoment(id)}`;

/**
 * 🎙 « DIS-LE » (la vidéo de ma réaction, V2 ; validé par le propriétaire le 28 novembre 2026) : trois secondes de ma
 * vraie voix, au micro, posées au moment du flash. Rien ne part au serveur : le téléphone fait la vidéo.
 */
export const VOIX_MOMENT = {
  /** trois secondes au plus */
  max: 3,
  /** en dessous, c'est un toucher sans rien dire : on recommence */
  min: 0.5,
} as const;

export const PHRASES_MOMENT = {
  /** la carte sous ma figurine (maquette « Envoyer ma réaction », validée le 27/11) */
  prete: (minute: string) => `Ta réaction à ${minute} est prête`,
  /** (maquette « Salon et réactions », validée le 27/11) la petite pastille d'une ligne, après mon grand moment */
  envoyerTa: "Envoyer ta réaction",
  aLaMinute: (minute: string) => `à ${minute}`,
  envoyerAmi: "Envoyer à un ami",
  titre: "Envoie ta réaction",
  sousTitre: (minute: string) => `Ton ami revoit le moment avec ton Mini-moi à ${minute}, puis te dit comment il aurait réagi.`,
  image: "Image",
  videoCourte: "Vidéo",
  prepare: "Je prépare ton image…",
  rate: "L’image n’a pas pu se faire. Réessaie.",
  whatsapp: "WhatsApp",
  story: "Story",
  tiktok: "TikTok",
  autre: "Autre",
  enregistrer: "Enregistrer",
  copier: "Copier le lien",
  /** sans feuille de partage (un ordinateur) : le fichier s'enregistre, et on dit quoi en faire */
  enregistreImage: "Image enregistrée : ajoute-la à ta story depuis l’appli.",
  enregistreVideo: "Vidéo enregistrée : ajoute-la depuis l’appli.",
  copie: "Lien copié ✓",
  /** la vidéo de 4 secondes (lot R5) */
  videoPrepare: "Je fais ta vidéo…",
  /** le texte qui part avec l'image ; 📸 (M3) il pose la question */
  texte: (minute: string, e: string) => `J’ai réagi à ${minute} ${e} Et toi, tu aurais réagi comment ? 👉`,
  /** sur l'image et sur la page */
  aReagi: (prenom: string, minute: string) => `${prenom} a réagi à ${minute}`,
  /** 📸 (M3) la fin de la vidéo de ma réaction : « ET TOI ? », la question, les cinq réactions, puis la fin */
  etToiCourt: "Et toi ?",
  commentToi: "Tu aurais réagi comment ?",
  decouvre: "Découvre sa réaction. Donne la tienne.",
  saReaction: (prenom: string, minute: string) => `${prenom} · sa réaction à ${minute}`,
  /** 📸 (M3) l'aperçu du lien (WhatsApp, iMessage…) : il annonce « Et toi ? » */
  etToiLien: "Et toi, tu aurais réagi comment ?",
  titreLien: (e: string, prenom: string, minute: string) => `${e} ${prenom} a réagi à ${minute}. Et toi ?`,
  descriptionLien: "Regarde le moment, puis dis comment tu aurais réagi : pas besoin de compte.",
  regarde: "Regarde le moment avec ton Mini-moi",
  voirYouTube: (minute: string) => `▶ Voir à ${minute} sur YouTube`,
  /** 📸 (M1) la vidéo s'est arrêtée quatre secondes après sa réaction */
  revoirEncore: "↻ Revoir",
  /** (30 novembre 2026) partie seule, la vidéo est muette : un toucher remet le son */
  leSon: "🔊 Le son",
  reagis: "✨ Réagis avec ton Mini-moi",
  efface: "Ce moment s’est effacé (au bout de trente jours).",
  /** 📸 (M3) WhatsApp envoie le lien (son aperçu annonce « Et toi ? ») ; Story et TikTok, le fichier */
  aide: "WhatsApp envoie le lien : ton ami revoit le moment et te répond. Story et TikTok : l’adresse est écrite dessus.",
  trop: "Vingt images par jour : reviens demain 🙂",
  sansFigurine: "Il faut d’abord ton Mini-moi.",
  /** (📸 le brouillon n'est plus là : le téléphone refait l'image) */
  plusPret: "Ce moment n’est plus prêt.",
  /** 🎙 « Dis-le » (V2) : sa voix dans la vidéo */
  disLe: "🎙 Dis-le",
  disLeSous: "3 s de ta voix, au moment où ton Mini-moi explose",
  parle: "Parle !",
  cestDit: "■ C’est dit",
  voixPrepare: "Ta voix entre dans la vidéo…",
  avecTaVoix: "Avec ta voix ✓",
  reecouter: "▶ Réécouter",
  recommencer: "↺ Recommencer",
  sansVoix: "Sans ma voix",
  voixRefus: "Le micro n’a pas répondu : autorise-le pour dire ta réaction.",
  voixCourte: "Je n’ai rien entendu : recommence, et parle tout de suite.",
  voixMuette: "Ton téléphone ne sait pas mettre le son dans la vidéo : elle reste muette.",
} as const;

export const minuteDuMoment = (t: number) => minuteVideo(t);
