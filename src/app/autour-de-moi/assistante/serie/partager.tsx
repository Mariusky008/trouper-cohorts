"use client";

/**
 * 🎬 CLIKME PRO — PARTAGER, ENREGISTRER (lot P4, `docs/univers/clikme-pro.md` § 11.3). Le pro décide quand et où il
 * publie : on lui donne la vidéo (la feuille du téléphone pour Instagram, TikTok…), WhatsApp, Facebook, le lien copié, et
 * « ⬇️ Enregistrer ». On note seulement où il l'a fait, pour « ✓ Partagé ».
 */
import { useState } from "react";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;
/** Ce qu'on partage : un épisode (n = 1 à 4), ou une annonce (n = 0, son id). */
type Partageable = { n: number; titre: string; video?: string; id?: string };
const estAnnonce = (e: Partageable) => e.n === 0 && Boolean(e.id);

const nomDeFichier = (commerce: string, e: Partageable, type: string) =>
  `${
    commerce
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "ma-serie"
  }-${estAnnonce(e) ? "annonce" : `episode-${e.n}`}.${type.includes("mp4") ? "mp4" : "webm"}`;

async function laVideo(e: Partageable, commerce: string): Promise<File | null> {
  if (!e.video) return null;
  const r = await fetch(e.video).catch(() => null);
  if (!r?.ok) return null;
  const b = await r.blob();
  const type = b.type || (e.video.includes(".mp4") ? "video/mp4" : "video/webm");
  return new File([b], nomDeFichier(commerce, e, type), { type });
}

/** ⬇️ Enregistrer : la vidéo dans le téléphone (ou l'ordinateur). */
export async function enregistrer(e: Partageable, commerce: string): Promise<boolean> {
  const f = await laVideo(e, commerce);
  if (!f) return false;
  const url = URL.createObjectURL(f);
  const a = document.createElement("a");
  a.href = url;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export function Partager({ e, commerce, appel, petit }: { e: Partageable; commerce: string; appel: Appel; petit?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const [lien, setLien] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [mot, setMot] = useState("");
  const annonce = estAnnonce(e);
  const noter = (ou: string) => void (annonce ? appel("annonce-partage", { id: e.id, ou }) : appel("partage", { n: e.n, ou }));
  const texte = annonce ? `${commerce} · ${e.titre}` : `${commerce} · Épisode ${e.n} : ${e.titre}`;

  // la feuille s'ouvre : on prépare le lien et la vidéo (le partage du téléphone doit partir tout de suite au toucher)
  const ouvrir = async () => {
    setOuvert(true);
    setMot("");
    const [j, f] = await Promise.all([annonce ? appel("annonce-lien", { id: e.id }) : appel("lien-episode", { n: e.n }), laVideo(e, commerce)]);
    if (j?.lien) setLien(`${window.location.origin}${String(j.lien)}`);
    setVideo(f);
  };
  const peutEnvoyer = Boolean(video && typeof navigator !== "undefined" && navigator.canShare?.({ files: [video] }));

  const sauver = async () => {
    setMot("");
    if (await enregistrer(e, commerce)) {
      noter("enregistre");
      setMot("Vidéo enregistrée.");
    } else setMot("La vidéo n’a pas pu s’enregistrer. Réessaie.");
  };

  return (
    <div data-partage={annonce ? e.id : e.n}>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className={`btn${petit ? " petit" : ""}`} style={{ flex: 1 }} onClick={() => (ouvert ? setOuvert(false) : void ouvrir())} data-partager>
          📤 Partager
        </button>
        <button type="button" className={`btn gris${petit ? " petit" : ""}`} style={{ flex: 1 }} onClick={() => void sauver()} data-enregistrer>
          ⬇️ Enregistrer
        </button>
      </div>
      {ouvert && (
        <div className="puces" style={{ marginTop: 8 }} data-feuille-partage>
          {peutEnvoyer && (
            <button
              type="button"
              className="puce"
              onClick={() => {
                if (!video) return;
                void navigator
                  .share({ files: [video], title: texte })
                  .then(() => noter("telephone"))
                  .catch(() => undefined);
              }}
              data-envoyer-video
            >
              📲 Instagram, TikTok…
            </button>
          )}
          <button
            type="button"
            className="puce"
            disabled={!lien}
            onClick={() => {
              window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${lien}`)}`, "_blank", "noopener");
              noter("whatsapp");
            }}
            data-whatsapp
          >
            WhatsApp
          </button>
          <button
            type="button"
            className="puce"
            disabled={!lien}
            onClick={() => {
              window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(lien)}`, "_blank", "noopener");
              noter("facebook");
            }}
            data-facebook
          >
            Facebook
          </button>
          <button
            type="button"
            className="puce"
            disabled={!lien}
            onClick={() =>
              void navigator.clipboard
                ?.writeText(lien)
                .then(() => {
                  noter("lien");
                  setMot("Lien copié.");
                })
                .catch(() => setMot(lien))
            }
            data-copier
          >
            🔗 Copier le lien
          </button>
          {!peutEnvoyer && video && <small className="sous">Pour Instagram ou TikTok : Enregistrer, puis publie la vidéo depuis l’appli.</small>}
        </div>
      )}
      {mot && (
        <small className="sous" style={{ display: "block", marginTop: 6 }} data-partage-mot>
          {mot}
        </small>
      )}
    </div>
  );
}

/** 🔔 Le rappel pour publier, dans l'agenda du téléphone : lundi, mercredi, vendredi et dimanche, à son heure. */
export function fichierRappels(commerce: string, heure: number, adresse: string): File {
  const d = new Date();
  // le lundi de cette semaine, à son heure (heure locale du téléphone)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const deux = (x: number) => String(x).padStart(2, "0");
  const debut = `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(heure)}0000`;
  const maintenant = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const echapper = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ClikMe//Ma serie//FR",
    "BEGIN:VEVENT",
    `UID:ma-serie-${Date.now().toString(36)}@clikme.fr`,
    `DTSTAMP:${maintenant}`,
    `DTSTART:${debut}`,
    "DURATION:PT10M",
    "RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SU",
    `SUMMARY:${echapper(`🎬 Publie l’épisode du jour de ${commerce}`)}`,
    `DESCRIPTION:${echapper(`Ton épisode est prêt dans Ma série : ${adresse}`)}`,
    `URL:${adresse}`,
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Publie ton épisode",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new File([lignes.join("\r\n")], "rappels-ma-serie.ics", { type: "text/calendar" });
}
