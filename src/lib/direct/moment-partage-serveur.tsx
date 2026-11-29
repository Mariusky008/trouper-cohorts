/**
 * 📸 ENVOYER LE MOMENT, CÔTÉ SERVEUR (les grands moments, lot R3 ; `moment-partage.ts` ; `docs/univers/grands-moments.md`).
 *
 * `creerMoment` : ma réaction à une seconde d'une vidéo devient une image story (1080 × 1920), fabriquée une fois et
 * gardée (`moments/<id>.jpg` ; `.png` avant le 29 novembre 2026) avec sa fiche (`moments/<id>.json`). L'image :
 * « ClikMe », la miniature officielle de la vidéo (relayée par le serveur ; sans elle, un écran sombre et ▶ — jamais une
 * fausse image), « à 2:47 », le titre, ma figurine qui fait la tête de l'émotion (la mienne seulement : le cookie
 * d'habitant), son aura, sa bulle, ce qui jaillit autour (dessiné, pas d'émoji), « Léa a réagi à 2:47 » et l'adresse du
 * moment. Vingt par jour ; trente jours.
 *
 * ⚡ (audit UX, lot 4, 29 novembre 2026 : 8,8 s d'attente, 6,9 s côté serveur réveillé) :
 * - tout ce qui ne dépend de rien part ensemble (la miniature, les polices, sa figurine, son prénom, son compte) ;
 * - la carte est dessinée sans la figurine, posée ensuite par `sharp` (beaucoup plus rapide que dans le dessin) ;
 * - l'image part en JPEG (environ 150 Ko au lieu d'un PNG de 2,2 Mo, plus de conversion WebP ni au dépôt ni à la
 *   lecture) ; les dépôts partent ensemble ;
 * - 📸 **le brouillon** : le salon le fait préparer dès ma réaction, pendant mon grand moment (`preparer`) ; « Envoyer ta
 *   réaction » le garde (`garderMoment`) en une lecture et deux écritures. Un brouillon ne compte pas dans les vingt du
 *   jour, ne se montre à personne (`lireMoment` l'ignore), n'est gardé qu'une heure, et il n'y en a qu'un par personne :
 *   le suivant efface le précédent (`moments/brouillons/<habitant>.json`). Il part avec son compte, comme ses moments.
 */
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { ImageResponse } from "next/og";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { policesClikme } from "@/lib/og/clikme-og";
import type { Habitant } from "./habitant";
import { SEAU_FIGURINES, deposer, ecrireJson, lireJson, oublierAdresse, prenomDe, telecharger } from "./ma-figurine-serveur";
import { figurineDuJourEnImage, vueDuDouble } from "./image-du-double-serveur";
import { MOMENTS, motDuMoment, type Moment } from "./grands-moments";
import { MOMENT_PARTAGE as MP, PHRASES_MOMENT as P, adresseCourte, cleMomentValide, idMomentValide, idVideoValide, minuteDuMoment, type MomentPartage } from "./moment-partage";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).replace(/\s+/g, " ").trim();

const DOSSIER = "moments";
const cheminFiche = (id: string) => `${DOSSIER}/${id}.json`;
export const cheminImageMoment = (id: string) => `${DOSSIER}/${id}.jpg`;
/** (les moments d'avant le 29 novembre 2026 : leur image en PNG) */
const cheminImageMomentPng = (id: string) => `${DOSSIER}/${id}.png`;
/** sa figurine seule (la tête de l'émotion), pour la page du moment qui la rejoue */
export const cheminFigurineMoment = (id: string) => `${DOSSIER}/${id}-figurine.png`;
/** 🎙 la même, bouche ouverte (sa tête qui parle) : dans la vidéo de sa réaction, sa bouche suit sa voix (« Dis-le ») */
export const cheminParleMoment = (id: string) => `${DOSSIER}/${id}-parle.png`;
const cheminCompte = (h: string) => `${DOSSIER}/par/${h}.json`;
/** 📸 son brouillon (un seul) et le nombre de brouillons du jour */
const cheminBrouillon = (h: string) => `${DOSSIER}/brouillons/${h}.json`;
type FicheBrouillon = { id?: string; jour?: string; n?: number };

/** La miniature officielle de la vidéo (YouTube), relayée : rien si elle ne vient pas (3 s au plus). */
async function miniature(video: string): Promise<string | null> {
  const base = s(process.env.YOUTUBE_MINIATURE_BASE) || "https://i.ytimg.com";
  try {
    const r = await fetch(`${base}/vi/${encodeURIComponent(video)}/hqdefault.jpg`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (!r.ok) return null;
    const jpg = await sharp(Buffer.from(await r.arrayBuffer()))
      .resize(MP.largeur, Math.round((MP.largeur * 9) / 16), { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

// (ce qui jaillit autour d'elle, dessiné : étoiles, cœurs, flammes, gouttes, éclairs, ampoules)
const ETOILE = "M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z";
const COEUR = "M12 21L2.5 11.5C-1 8 1.5 1.5 6.5 1.5C9 1.5 10.8 3 12 5C13.2 3 15 1.5 17.5 1.5C22.5 1.5 25 8 21.5 11.5Z";
const FLAMME = "M12 1.5C12.6 5.6 18.5 8.4 18.5 14.2A6.5 6.5 0 0 1 5.5 14.2C5.5 10.9 7.4 9 8.6 7.8C8.8 10 9.8 11.4 11 11.9C10.4 8.6 10.9 4.8 12 1.5Z";
const GOUTTE = "M12 2C12 2 5 10.5 5 15a7 7 0 0 0 14 0C19 10.5 12 2 12 2Z";
const ECLAIR = "M13 2L4 14h6l-1 8 9-12h-6z";
/** (🤔 la réflexion : l'idée qui s'allume) */
const AMPOULE = "M12 1.5A7.5 7.5 0 0 0 7.6 15.1V17.5h8.8V15.1A7.5 7.5 0 0 0 12 1.5ZM8.6 19h6.8v1.6a1.9 1.9 0 0 1-1.9 1.9h-3a1.9 1.9 0 0 1-1.9-1.9Z";
const FORME: Record<Moment["cle"], string> = { rire: ETOILE, coeur: COEUR, choc: ECLAIR, colere: FLAMME, triste: GOUTTE, bravo: ETOILE, feu: FLAMME, reflexion: AMPOULE };
const DECOR: readonly [number, number, number, number][] = [
  [120, 1010, 84, -12],
  [880, 960, 96, 14],
  [70, 1300, 64, 8],
  [940, 1270, 72, -10],
  [190, 1520, 56, 20],
  [860, 1540, 60, -18],
  [300, 930, 44, 6],
  [730, 1150, 40, -6],
];

async function imageDuMoment(o: { m: Moment; mot: string; prenom: string; video: { id: string; titre: string }; t: number; adresse: string; fig: { png: Buffer; largeur: number; hauteur: number }; mini: Promise<string | null>; polices: ReturnType<typeof policesClikme> }): Promise<Buffer> {
  const { largeur: L, hauteur: H } = MP;
  const hTele = Math.round((L * 9) / 16);
  const [mini, polices] = await Promise.all([o.mini, o.polices]);
  const minute = minuteDuMoment(o.t);
  // (sa figurine : 640 de haut au plus, posée à 1640)
  const FIG = { h: 640, lMax: 820, bas: 1640 };
  const k = Math.min(FIG.h / o.fig.hauteur, FIG.lMax / o.fig.largeur);
  const [fl, fh] = [Math.round(o.fig.largeur * k), Math.round(o.fig.hauteur * k)];
  const [fx, fy] = [Math.round((L - fl) / 2), FIG.bas - fh];
  const c = o.m.couleur;
  const longue = [...o.mot].length > 18;
  const titre = [...o.video.titre].slice(0, MP.titre).join("");
  const carte = new ImageResponse(
    (
      <div style={{ width: L, height: H, display: "flex", flexDirection: "column", position: "relative", fontFamily: "Poppins", color: "#FFF4E6", backgroundColor: "#1B0A17", backgroundImage: "linear-gradient(180deg, #2A1024 0%, #1B0A17 60%, #12060F 100%)" }}>
        {/* la marque */}
        <div style={{ position: "absolute", top: 56, left: 0, width: L, display: "flex", justifyContent: "center", fontSize: 44, fontWeight: 800 }}>
          <span>Clik</span>
          <span style={{ color: "#FF2E9A" }}>Me</span>
        </div>
        {/* la miniature officielle de la vidéo, l'heure du moment */}
        <div style={{ position: "absolute", top: 140, left: 0, width: L, height: hTele, display: "flex", backgroundColor: "#000" }}>
          {mini ? (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            <img src={mini} width={L} height={hTele} style={{ position: "absolute", left: 0, top: 0 }} />
          ) : (
            <div style={{ position: "absolute", left: L / 2 - 70, top: hTele / 2 - 70, width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(255,255,255,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg viewBox="0 0 24 24" width={70} height={70}>
                <path d="M8 4.8v14.4a1.2 1.2 0 0 0 1.8 1l11.4-7.2a1.2 1.2 0 0 0 0-2L9.8 3.8A1.2 1.2 0 0 0 8 4.8Z" fill="#FFF4E6" />
              </svg>
            </div>
          )}
          <div style={{ position: "absolute", left: 32, bottom: 28, display: "flex", padding: "10px 26px", borderRadius: 18, backgroundColor: "#FF2E9A", color: "#FFFFFF", fontSize: 46, fontWeight: 800 }}>{`à ${minute}`}</div>
        </div>
        <div style={{ position: "absolute", top: 140 + hTele + 22, left: 60, width: L - 120, display: "flex", fontSize: 36, fontWeight: 600, color: "#CFAEC4", lineHeight: 1.25 }}>{titre}</div>
        {/* son aura */}
        <div style={{ position: "absolute", left: L / 2 - 460, top: FIG.bas - 760, width: 920, height: 920, borderRadius: 460, backgroundImage: `radial-gradient(circle, ${c} 0%, ${c}88 30%, ${c}00 68%)` }} />
        {DECOR.map(([x, y, t, r], i) => (
          <svg key={i} viewBox="-2 -2 28 28" width={t} height={t} style={{ position: "absolute", left: x, top: y, transform: `rotate(${r}deg)` }}>
            <path d={FORME[o.m.cle]} fill={i % 3 === 2 ? "#FFF4E6" : c} />
          </svg>
        ))}
        {/* (sa figurine est posée après le dessin, par `sharp`, entre ce qui jaillit et sa bulle) */}
        {/* sa bulle */}
        <div style={{ position: "absolute", left: 0, width: L, top: fy - (longue ? 190 : 150), display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-3deg)" }}>
            <div style={{ display: "flex", maxWidth: 900, padding: "18px 34px 16px", borderRadius: 30, border: "6px solid #1B0A17", backgroundColor: c, color: "#1B0A17", fontSize: longue ? 54 : 74, fontWeight: 800, lineHeight: 1.05, textAlign: "center", boxShadow: "8px 10px 0 #1B0A17" }}>{o.mot}</div>
            <svg viewBox="0 0 40 30" width={52} height={38} style={{ marginTop: -6 }}>
              <path d="M2 0 L38 0 L14 30 Z" fill="#1B0A17" />
            </svg>
          </div>
        </div>
        {/* qui, et où le revoir */}
        <div style={{ position: "absolute", top: 1680, left: 0, width: L, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: 54, fontWeight: 800 }}>{P.aReagi(o.prenom, minute)}</div>
          <div style={{ fontSize: 34, fontWeight: 600, color: "#CFAEC4", marginTop: 6 }}>{P.regarde}</div>
          <div style={{ display: "flex", marginTop: 18, padding: "10px 30px", borderRadius: 999, backgroundColor: "#FFFFFF", color: "#1B0A17", fontSize: 34, fontWeight: 800 }}>{o.adresse}</div>
        </div>
      </div>
    ),
    { width: L, height: H, fonts: polices },
  );
  const [fond, figure] = await Promise.all([carte.arrayBuffer().then((b) => Buffer.from(b)), sharp(o.fig.png).resize(fl, fh, { fit: "fill" }).png().toBuffer()]);
  return sharp(fond)
    .composite([{ input: figure, left: fx, top: fy }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

type Resultat<T> = ({ error?: undefined; statut?: undefined } & T) | { error: string; statut: number };

/**
 * 📸 Mon moment devient une image : sa fiche et son image, gardées ; son adresse. `brouillon` : préparé pendant mon grand
 * moment, gardé seulement si je l'envoie (`garderMoment`).
 */
export async function creerMoment(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, origine: string, o: { brouillon?: boolean } = {}): Promise<Resultat<{ moment: MomentPartage; image: string; lien: string }>> {
  const video = s(p.video);
  const t = Number(p.t);
  if (!idVideoValide(video) || !Number.isFinite(t) || t < 0 || t > 4 * 3600) return { error: "Quelle vidéo ?", statut: 400 };
  if (!cleMomentValide(p.e)) return { error: "Quelle émotion ?", statut: 400 };
  const m = MOMENTS[p.e];
  const jour = jourParis();
  // (⚡ tout ce qui ne dépend de rien part ensemble : la miniature et les polices attendront le dessin)
  const mini = miniature(video);
  const polices = policesClikme();
  void mini.catch(() => null);
  void polices.catch(() => null);
  const [compte, brouillon, d, prenom] = await Promise.all([
    lireJson<{ jour: string; n: number }>(supabase, cheminCompte(moi.id)),
    o.brouillon ? lireJson<FicheBrouillon>(supabase, cheminBrouillon(moi.id)) : Promise.resolve({} as FicheBrouillon),
    vueDuDouble(supabase, moi.id),
    prenomDe(supabase, moi).catch(() => ""),
  ]);
  // (vingt par jour ; les brouillons ont leur propre compte)
  const n = compte.jour === jour ? Number(compte.n) || 0 : 0;
  const nB = brouillon.jour === jour ? Number(brouillon.n) || 0 : 0;
  if (o.brouillon ? nB >= MP.brouillonsParJour : n >= MP.parJour) return { error: P.trop, statut: 429 };
  // (ma figurine, la tête de l'émotion si elle est prête)
  const tete = d.tetes.some((x) => x.cle === m.tete) ? m.tete : undefined;
  const fig = await figurineDuJourEnImage(supabase, { ...d, ...(tete ? { choisie: tete } : {}) }, origine).catch(() => null);
  if (!fig) return { error: P.sansFigurine, statut: 404 };
  const id = randomBytes(5).toString("hex");
  const ecrit = s(p.mot);
  const moment: MomentPartage = {
    id,
    prenom: prenom || "Quelqu’un",
    video: { id: video, titre: [...s(p.titre)].slice(0, MP.titre).join("") },
    t: Math.round(t * 10) / 10,
    e: m.cle,
    mot: motDuMoment(m, id, ecrit || null),
    le: Date.now(),
  };
  // (🎙 sa figurine bouche ouverte, s'il a sa tête qui parle : la vidéo de sa réaction la fait parler avec sa voix)
  const [image, parle] = await Promise.all([
    imageDuMoment({ m, mot: moment.mot, prenom: moment.prenom, video: moment.video, t: moment.t, adresse: adresseCourte(origine, id), fig, mini, polices }).catch(() => null),
    d.corps && d.parle ? figurineDuJourEnImage(supabase, d, origine, { tete: d.parle }).catch(() => null) : Promise.resolve(null),
  ]);
  if (!image) return { error: P.rate, statut: 502 };
  // (⚡ les dépôts partent ensemble)
  const deposes = await Promise.all([
    deposer(supabase, cheminImageMoment(id), image, "image/jpeg"),
    deposer(supabase, cheminFigurineMoment(id), fig.png, "image/png"),
    parle ? deposer(supabase, cheminParleMoment(id), parle.png, "image/png") : Promise.resolve(true),
    ecrireJson(supabase, cheminFiche(id), { ...moment, h: moi.id, ...(o.brouillon ? { brouillon: true } : {}) }),
  ]);
  if (deposes.some((x) => !x)) return { error: P.rate, statut: 502 };
  if (o.brouillon) {
    // (un seul brouillon : le précédent, s'il n'a pas été envoyé, s'efface)
    await ecrireJson(supabase, cheminBrouillon(moi.id), { id, jour, n: nB + 1 });
    if (brouillon.id && idMomentValide(brouillon.id) && brouillon.id !== id) await effacerBrouillon(supabase, moi.id, brouillon.id);
  } else await ecrireJson(supabase, cheminCompte(moi.id), { jour, n: n + 1 });
  return { moment, image: `/api/direct/moment/${id}/image`, lien: `${origine}/moment/${id}` };
}

/** (un brouillon qui n'a pas été envoyé : ses fichiers s'en vont — jamais un moment envoyé) */
async function effacerBrouillon(supabase: Supabase, h: string, id: string): Promise<void> {
  const f = await lireJson<{ h?: string; brouillon?: boolean }>(supabase, cheminFiche(id)).catch(() => ({}) as { h?: string; brouillon?: boolean });
  if (f.h !== h || !f.brouillon) return;
  const chemins = [cheminFiche(id), cheminImageMoment(id), cheminFigurineMoment(id), cheminParleMoment(id)];
  for (const c of chemins) oublierAdresse(c);
  await Promise.resolve(supabase.storage.from(SEAU_FIGURINES).remove(chemins)).catch(() => undefined);
}

/**
 * 📸 « Envoyer ta réaction » : mon brouillon devient un moment (compté dans les vingt du jour, montré par son adresse).
 * Rien : il n'est plus là (remplacé, plus d'une heure) — le téléphone le fait alors comme avant.
 */
export async function garderMoment(supabase: Supabase, moi: Habitant, id: unknown, origine: string): Promise<Resultat<{ moment: MomentPartage; image: string; lien: string }>> {
  if (!idMomentValide(id)) return { error: P.plusPret, statut: 404 };
  const jour = jourParis();
  const [f, compte, brouillon] = await Promise.all([
    lireJson<MomentPartage & { h?: string; brouillon?: boolean }>(supabase, cheminFiche(id)),
    lireJson<{ jour: string; n: number }>(supabase, cheminCompte(moi.id)),
    lireJson<FicheBrouillon>(supabase, cheminBrouillon(moi.id)),
  ]);
  if (f.id !== id || f.h !== moi.id || !f.brouillon || !f.le || Date.now() - f.le > MP.brouillonMs || !cleMomentValide(f.e)) return { error: P.plusPret, statut: 404 };
  const n = compte.jour === jour ? Number(compte.n) || 0 : 0;
  if (n >= MP.parJour) return { error: P.trop, statut: 429 };
  const { brouillon: _b, ...gardee } = f;
  void _b;
  if (!(await ecrireJson(supabase, cheminFiche(id), gardee))) return { error: P.rate, statut: 502 };
  await Promise.all([ecrireJson(supabase, cheminCompte(moi.id), { jour, n: n + 1 }), brouillon.id === id ? ecrireJson(supabase, cheminBrouillon(moi.id), { ...brouillon, id: "" }) : Promise.resolve(true)]);
  const moment: MomentPartage = { id, prenom: s(f.prenom), video: { id: s(f.video?.id), titre: s(f.video?.titre) }, t: Number(f.t) || 0, e: f.e, mot: s(f.mot), le: f.le };
  return { moment, image: `/api/direct/moment/${id}/image`, lien: `${origine}/moment/${id}` };
}

/** Un moment envoyé (rien : inconnu, ou de plus de trente jours). */
export async function lireMoment(supabase: Supabase, id: unknown): Promise<MomentPartage | null> {
  return (await lireMomentEtAuteur(supabase, id))?.moment ?? null;
}

/**
 * (📸 « Mon Moment », lot M2) Le même, et qui l'a envoyé — jamais montré : pour le prévenir quand on y répond, et
 * reconnaître sa propre page.
 */
export async function lireMomentEtAuteur(supabase: Supabase, id: unknown): Promise<{ moment: MomentPartage; h: string } | null> {
  if (!idMomentValide(id)) return null;
  const f = await lireJson<MomentPartage & { h: string; brouillon?: boolean }>(supabase, cheminFiche(id));
  // (📸 un brouillon ne se montre à personne)
  if (f.id !== id || f.brouillon || !f.video || !cleMomentValide(f.e) || !f.le || Date.now() - f.le > MP.jours * 86_400_000) return null;
  return { moment: { id, prenom: s(f.prenom), video: { id: s(f.video.id), titre: s(f.video.titre) }, t: Number(f.t) || 0, e: f.e, mot: s(f.mot), le: f.le }, h: s(f.h) };
}

/**
 * (📸 M2) Les réponses à un moment : `moments/<id>-reponses.json`, à côté de sa fiche — elles partent avec elle quand
 * son auteur supprime son compte (le balayage emporte `moments/<id>-…`). Pas de `h` en haut de ce fichier : le
 * balayage y lit `h` pour reconnaître une fiche.
 */
export const cheminReponsesMoment = (id: string) => `${DOSSIER}/${id}-reponses.json`;

/**
 * Son image story (JPEG ; PNG avant le 29 novembre 2026), sa figurine seule, ou 🎙 sa figurine bouche ouverte (rien :
 * inconnu, effacé, ou pas de tête qui parle).
 */
export async function imageDeMoment(supabase: Supabase, id: unknown, quoi: "image" | "figurine" | "parle" = "image"): Promise<Buffer | null> {
  if (!(await lireMoment(supabase, id))) return null;
  if (quoi === "image") return (await telecharger(supabase, cheminImageMoment(String(id))).catch(() => null)) ?? (await telecharger(supabase, cheminImageMomentPng(String(id))).catch(() => null));
  const chemin = quoi === "figurine" ? cheminFigurineMoment(String(id)) : cheminParleMoment(String(id));
  return telecharger(supabase, chemin).catch(() => null);
}

/**
 * 🔗 L'aperçu du lien (WhatsApp, Messenger, iMessage…) : 1200 × 630 en JPEG, moins de 300 Ko. WhatsApp n'affiche pas
 * l'image story (1080 × 1920, plus d'un mégaoctet) : il ne gardait que le texte. Ici, l'image story entière au centre,
 * sur elle-même agrandie et floutée.
 */
export async function apercuDeMoment(supabase: Supabase, id: unknown): Promise<Buffer | null> {
  const png = await imageDeMoment(supabase, id);
  if (!png) return null;
  const [L, H] = [APERCU.largeur, APERCU.hauteur];
  const fond = await sharp(png).resize(L, H, { fit: "cover" }).blur(28).modulate({ brightness: 0.55 }).toBuffer();
  const story = await sharp(png).resize({ height: H - 40 }).toBuffer();
  return sharp(fond)
    .composite([{ input: story, gravity: "center" }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}
export const APERCU = { largeur: 1200, hauteur: 630 } as const;

/** 🎬 (lot R5) La miniature de sa vidéo, relayée (pour la dessiner sur le téléphone) ; rien : inconnu, ou pas de miniature. */
export async function miniatureDeMoment(supabase: Supabase, id: unknown): Promise<Buffer | null> {
  const m = await lireMoment(supabase, id);
  const d = m ? await miniature(m.video.id) : null;
  return d ? Buffer.from(d.slice(d.indexOf(",") + 1), "base64") : null;
}
