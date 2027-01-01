"use client";

/**
 * 📲 CLIKME PRO — « MON PLAT EN STORY » (`docs/univers/mes-pros.md` § 9, maquette https://claude.ai/artifact/CmukGequWKarhsJ4EqT4oA) : son plat,
 * en trois stories de 9 secondes ; il choisit, il partage. Aucune réservation, aucun serveur, aucune génération : 0 €.
 *
 * Le dessin : `story-scene.ts`. Ici, la story se joue et se filme en même temps, la première fois qu'on la regarde : quand il touche
 * « Mettre en story », la vidéo est déjà là (un téléphone ne partage un fichier que tout de suite après le toucher).
 */
import { useEffect, useRef, useState } from "react";
import { Caveat_Brush } from "next/font/google";
import { prixEnMots, type Plat } from "@/lib/direct/mes-pros";
import { detourer } from "@/lib/direct/detourage-vert";
import type { PersonnagePublic } from "@/lib/direct/serie-pro-serveur";
import { Trace } from "@/app/m/ecrans";
import { formatDuClip, leSon } from "@/app/m/film";
import { bd, carte, texte } from "@/app/m/table";
import { DUREE_STORY, STORIES, chargerImage, dessinerStory, preparerStories, type CleStory, type DansLaStory, type Mini } from "./story-scene";

const craie = Caveat_Brush({ subsets: ["latin"], weight: "400", display: "swap" });
/** En dessous, la vidéo saccade : on la refait en 720 points. */
const IMAGES_PAR_SECONDE_MIN = 18;

type Rushes = PersonnagePublic["rushes"];
const videoDe = (src: string) =>
  new Promise<HTMLVideoElement | null>((ok) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, crossOrigin: "anonymous", preload: "auto" });
    const t = window.setTimeout(() => ok(null), 8000);
    const fini = (x: HTMLVideoElement | null) => {
      window.clearTimeout(t);
      ok(x);
    };
    v.oncanplay = () => {
      void v.play().catch(() => undefined);
      fini(v.videoWidth ? v : null);
    };
    v.onerror = () => fini(null);
    v.src = src;
    v.load();
  });
/** Un rush sur fond vert, détouré une fois par image de la vidéo. Sa taille se mesure sur sa première image (chaque rush a son cadre). */
function detoure(v: HTMLVideoElement): () => Mini | null {
  const toile = document.createElement("canvas");
  const [l, h] = [v.videoWidth, v.videoHeight];
  Object.assign(toile, { width: l, height: h });
  const c = toile.getContext("2d", { willReadFrequently: true });
  let vue = -1;
  let cadre: { haut: number; part: number } | null = null;
  return () => {
    if (!c) return null;
    if (v.readyState >= 2 && v.currentTime !== vue) {
      vue = v.currentTime;
      c.drawImage(v, 0, 0);
      const px = c.getImageData(0, 0, l, h);
      detourer(px.data);
      c.putImageData(px, 0, 0);
      cadre ??= mesurer(px.data, l, h);
    }
    return cadre && { image: toile, ...cadre };
  };
}
/** De la tête aux pieds, en parts de la hauteur de l'image. */
function mesurer(p: Uint8ClampedArray, l: number, h: number): { haut: number; part: number } | null {
  const pleine = (y: number) => {
    let n = 0;
    for (let x = 0; x < l; x++) if (p[(y * l + x) * 4 + 3] > 200) n++;
    return n > l * 0.02;
  };
  let haut = 0;
  let bas = h - 1;
  while (haut < h && !pleine(haut)) haut++;
  while (bas > haut && !pleine(bas)) bas--;
  return bas - haut > h * 0.2 ? { haut: haut / h, part: (bas - haut + 1) / h } : null;
}
/** Lui : ses deux rushes s'ils sont tournés, sinon son image. */
async function lui(rushes: Rushes | undefined, image: string): Promise<{ mini: DansLaStory["mini"]; fermer: () => void }> {
  const [calme, parle, fixe] = await Promise.all([rushes?.calme ? videoDe(rushes.calme.video) : null, rushes?.parle ? videoDe(rushes.parle.video) : null, image ? chargerImage(image).catch(() => null) : null]);
  const deCalme = calme && detoure(calme);
  const deParle = parle && detoure(parle);
  return {
    mini: (il) => (il ? (deParle ?? deCalme) : (deCalme ?? deParle))?.() ?? (fixe ? { image: fixe, haut: 0, part: 1, fixe: true } : null),
    fermer: () =>
      [calme, parle].forEach((v) => {
        v?.pause();
        v?.removeAttribute("src");
        v?.load();
      }),
  };
}
const sonDe = async (cle: CleStory): Promise<AudioBuffer | null> => {
  try {
    return await leSon().decodeAudioData(await (await fetch(`/mini/story/${cle}.mp3`)).arrayBuffer());
  } catch {
    return null;
  }
};
const nomDeFichier = (commerce: string) =>
  `${
    commerce
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "mon-plat"
  }-story`;

type Pret = { d: DansLaStory; sons: Record<CleStory, AudioBuffer | null> };

export function MesStories({ nom, quand, plat, plats, rushes, image, retour, clients }: { nom: string; quand: string; plat: string; plats: Plat[]; rushes?: Rushes; image: string; retour: () => void; /** à ses clients ClikMe, sous la cloche */ clients?: () => void }) {
  const [pret, setPret] = useState<Pret | null>(null);
  const [style, setStyle] = useState<CleStory>("cloche");
  const [films, setFilms] = useState<Partial<Record<CleStory, File>>>({});
  const [son, setSon] = useState(false);
  const [mot, setMot] = useState("");
  const [format] = useState(formatDuClip);
  const toile = useRef<HTMLCanvasElement>(null);
  const avance = useRef<HTMLElement>(null);
  const haut = useRef<GainNode | null>(null);
  const faits = useRef(films);
  const petite = useRef(false);

  // ce qu'il faut pour dessiner, une fois
  useEffect(() => {
    let la = true;
    let fermer = () => {};
    void (async () => {
      try {
        const [, photo, qui, ...sons] = await Promise.all([preparerStories({ serif: carte.style.fontFamily, bd: bd.style.fontFamily, main: craie.style.fontFamily }), chargerImage(plat), lui(rushes, image), ...STORIES.map((s) => sonDe(s.cle))]);
        fermer = qui.fermer;
        if (!la) return fermer();
        const lignes = plats.filter((p) => p.nom.trim()).map((p): [string, string] => [p.nom.trim(), prixEnMots(p.prix)]);
        setPret({ d: { nom, quand, plat: photo, lignes, mini: qui.mini }, sons: Object.fromEntries(STORIES.map((s, i) => [s.cle, sons[i]])) as Pret["sons"] });
      } catch {
        if (la) setMot("Le décor n’est pas arrivé. Reviens en arrière, puis réessaie.");
      }
    })();
    return () => {
      la = false;
      fermer();
    };
    // (ce qu'il a écrit ne change pas pendant qu'il regarde)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // elle se joue, en boucle ; et se filme tant qu'elle ne l'est pas
  useEffect(() => {
    const t = toile.current;
    const c = t?.getContext("2d");
    if (!pret || !t || !c) return;
    const audio = leSon();
    const gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(audio.destination);
    haut.current = gain;
    let boucle = 0;
    let arreter = () => {};
    const jouer = () => {
      const filme = Boolean(format) && !faits.current[style];
      if (filme) Object.assign(t, petite.current ? { width: 720, height: 1280 } : { width: 1080, height: 1920 });
      dessinerStory(c, 0, pret.d, style);
      const source = pret.sons[style] ? audio.createBufferSource() : null;
      let appareil: MediaRecorder | null = null;
      const morceaux: Blob[] = [];
      let garder = false;
      let images = 0;
      if (source) {
        source.buffer = pret.sons[style];
        source.connect(gain);
      }
      if (filme) {
        const sortie = audio.createMediaStreamDestination();
        source?.connect(sortie);
        const flux = t.captureStream(30);
        for (const piste of sortie.stream.getAudioTracks()) flux.addTrack(piste);
        appareil = new MediaRecorder(flux, { mimeType: format, videoBitsPerSecond: petite.current ? 6_000_000 : 10_000_000 });
        appareil.ondataavailable = (e) => void (e.data.size && morceaux.push(e.data));
        appareil.onstop = () => {
          flux.getTracks().forEach((x) => x.stop());
          if (!garder) return;
          const type = format.split(";")[0];
          const f = new File(morceaux, `${nomDeFichier(nom)}.${type.endsWith("mp4") ? "mp4" : "webm"}`, { type });
          faits.current = { ...faits.current, [style]: f };
          setFilms(faits.current);
        };
        appareil.start(500);
      }
      source?.start();
      const debut = performance.now();
      arreter = () => {
        cancelAnimationFrame(boucle);
        source?.stop();
        source?.disconnect();
        if (appareil && appareil.state !== "inactive") appareil.stop();
      };
      const image = () => {
        const s = (performance.now() - debut) / 1000;
        images += 1;
        if (s < DUREE_STORY) {
          dessinerStory(c, s, pret.d, style);
          if (avance.current) avance.current.style.width = `${(s / DUREE_STORY) * 100}%`;
          boucle = requestAnimationFrame(image);
          return;
        }
        // (un téléphone trop lent : on la refait plus petite, une seule fois)
        const lente = filme && images < DUREE_STORY * IMAGES_PAR_SECONDE_MIN && !petite.current;
        garder = filme && !lente;
        if (lente) petite.current = true;
        const fini = appareil;
        if (fini && garder) fini.addEventListener("stop", () => la && jouer(), { once: true });
        arreter();
        if (!fini || !garder) jouer();
      };
      boucle = requestAnimationFrame(image);
    };
    let la = true;
    // (cachée, une page ne dessine plus : sa vidéo serait figée)
    const visible = () => {
      arreter();
      if (document.visibilityState === "visible") jouer();
    };
    document.addEventListener("visibilitychange", visible);
    jouer();
    return () => {
      la = false;
      document.removeEventListener("visibilitychange", visible);
      arreter();
      gain.disconnect();
    };
  }, [pret, style, format, nom]);
  useEffect(() => {
    if (haut.current) haut.current.gain.value = son ? 1 : 0;
  }, [son, style, pret]);

  const film = films[style];
  const partageable = Boolean(film && navigator.canShare?.({ files: [film] }));
  const enregistrer = () => {
    if (!film) return;
    const url = URL.createObjectURL(film);
    const a = document.createElement("a");
    a.href = url;
    a.download = film.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setMot("Ta vidéo est enregistrée.");
  };
  const partager = () => {
    if (!film) return;
    setMot("");
    navigator.share({ files: [film] }).then(
      () => setMot("C’est parti !"),
      (x: unknown) => (x as { name?: string })?.name !== "AbortError" && setMot("Le partage ne s’est pas ouvert. Enregistre ta vidéo, puis ajoute-la à ta story."),
    );
  };

  return (
    <div className={`sy ${bd.variable} ${texte.variable} ${carte.variable}`} role="region" aria-label="Ta story">
      <style href="sy-story" precedence="default">
        {STYLES}
      </style>
      <div className="sy-tel">
        <header>
          <button type="button" className="sy-rond" onClick={retour} aria-label="Retour" data-retour-du-menu>
            <Trace t="retour" taille={22} />
          </button>
          <h2>Choisis ta story</h2>
          <button type="button" className="sy-rond" onClick={() => setSon((x) => !x)} aria-pressed={son} aria-label="Le son" data-le-son>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d={son ? "M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" : "M5 9.5v5h3.5l4.5 4v-13l-4.5 4zM17 9.5l4 5M21 9.5l-4 5"} />
            </svg>
          </button>
        </header>
        <div className="sy-scene">
          <div className="sy-grand">
            <canvas ref={toile} width={1080} height={1920} role="img" aria-label={`Ta story : ${STORIES.find((s) => s.cle === style)!.nom}`} data-story={style} data-filmee={film ? film.size : undefined} />
            {pret ? null : <p>{mot ? "" : "On dresse la table…"}</p>}
          </div>
          <div className="sy-choix">
            {STORIES.map((s) => (
              <button key={s.cle} type="button" aria-pressed={s.cle === style} onClick={() => (setMot(""), setStyle(s.cle))} data-choisir-story={s.cle}>
                <Vignette cle={s.cle} vue={s.vue} d={pret?.d} />
                {s.nom}
              </button>
            ))}
          </div>
        </div>
        <footer>
          {mot ? (
            <p role="status" data-mot-story>
              {mot}
            </p>
          ) : null}
          {film || !format ? (
            <button type="button" className="sy-btn" disabled={!film} onClick={partageable ? partager : enregistrer} data-mettre-en-story>
              {film ? (partageable ? "Mettre en story" : "Enregistrer la vidéo") : "Ce téléphone ne sait pas filmer"}
            </button>
          ) : (
            <div className="sy-btn attente" data-se-filme>
              <i ref={avance} />
              <span>Ta vidéo se prépare…</span>
            </div>
          )}
          <div className="sy-deux">
            {partageable ? (
              <button type="button" onClick={enregistrer} data-enregistrer-story>
                Enregistrer
              </button>
            ) : null}
            {clients ? (
              <button type="button" onClick={clients} data-choisir-mes-clients>
                Envoyer à mes clients
              </button>
            ) : null}
          </div>
        </footer>
      </div>
    </div>
  );
}

/** La story en petit, à son plus bel instant. */
function Vignette({ cle, vue, d }: { cle: CleStory; vue: number; d?: DansLaStory }) {
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = toile.current?.getContext("2d");
    if (c && d) dessinerStory(c, vue, d, cle);
  }, [cle, vue, d]);
  return <canvas ref={toile} width={198} height={352} aria-hidden="true" />;
}

const STYLES = `
.sy{position:fixed;inset:0;z-index:30;background:#120a08;color:#fff;font:600 16px/1.35 var(--tb-texte),system-ui,sans-serif;display:flex;justify-content:center}
.sy *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.sy button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
.sy :focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.sy-tel{width:100%;max-width:max(430px,62dvh);height:100%;display:flex;flex-direction:column;gap:12px;padding:calc(14px + env(safe-area-inset-top)) 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#1c110d80,#1c110d 82%),url(/mini/table/bar.webp) 50% 0/auto 75%}
.sy header{display:flex;align-items:center;gap:10px;flex:none}.sy h2{flex:1;margin:0;font-size:22px;font-weight:800}
.sy .sy-rond{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#2a1a30b3;box-shadow:inset 0 0 0 1px #ffffff33;flex:none}
.sy-rond svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sy-scene{flex:1;min-height:0;display:flex;gap:12px;justify-content:center;align-items:center;container-type:size}
.sy-grand{position:relative;height:min(100cqh,calc((100cqw - 86px)*16/9));aspect-ratio:9/16;border-radius:24px;overflow:hidden;background:#160d0a;box-shadow:0 18px 50px #000a;flex:none}
.sy-grand canvas{width:100%;height:100%;display:block}.sy-grand p{position:absolute;inset:0;margin:0;display:grid;place-items:center;text-align:center;font-weight:800;font-size:18px;padding:0 20px}
.sy-choix{display:grid;gap:clamp(7px,2.4cqh,14px);flex:none}
.sy-choix button{display:grid;justify-items:center;gap:5px;width:74px;font-weight:800;font-size:14px;line-height:1.15;color:#ffffffd0;white-space:nowrap}
.sy-choix canvas{height:min(117px,calc((100cqh - 100px)/3));aspect-ratio:9/16;border-radius:14px;display:block;opacity:.72;background:#160d0a}
.sy-choix [aria-pressed=true]{color:#fff}.sy-choix [aria-pressed=true] canvas{opacity:1;box-shadow:0 0 0 3px #1c110d,0 0 0 6px #ffe27a}
.sy footer{flex:none;display:grid;gap:4px}.sy footer p{margin:0 0 5px;text-align:center;font-weight:700;text-wrap:balance}
.sy .sy-btn{position:relative;width:100%;min-height:54px;border-radius:27px;background:#ffe27a;color:#1c1026;font-weight:800;font-size:18px;display:grid;place-items:center;overflow:hidden}
.sy .sy-btn:disabled{opacity:.5;cursor:default}
.sy .sy-btn.attente{background:#ffffff24;color:#fff}.sy-btn.attente i{position:absolute;left:0;top:0;bottom:0;width:0;background:#ffe27a59}.sy-btn.attente span{position:relative}
.sy-deux{display:flex;justify-content:center;gap:26px}.sy-deux button{min-height:44px;font-weight:800;font-size:16px;color:#ffe9c8}
`;
