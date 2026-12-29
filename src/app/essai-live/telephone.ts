"use client";

/**
 * 📞 LE TÉLÉPHONE D'UN LIVE, sans aucun écran : son micro, la voix de l'autre, la bouche des deux (lue dans le son, `live-bouche.ts`),
 * l'écran qui reste allumé, et le retour après un appel ou un verrouillage. L'essai (`essai.tsx`) et la messagerie (`/m`, `live.tsx`)
 * s'en servent tous les deux.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { FERMEE, LecteurDeBouche, type Bouche } from "@/lib/direct/live-bouche";
import { Liaison, type EtatAutre, type EtatLiaison, type Mesures } from "./liaison";

const MICRO: MediaStreamConstraints = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
const LA: EtatAutre = { cache: false, muet: false };
type Temoin = { bouche: () => Bouche; fermer: () => void };

/** Lit la bouche dans un flux ; `retard()` : le temps que met le haut-parleur à sortir le son (la bouche l'attend). */
function ecouter(ctx: AudioContext, flux: MediaStream, retard: () => number, secours?: () => number): Temoin {
  const source = ctx.createMediaStreamSource(flux);
  const a = ctx.createAnalyser();
  a.fftSize = 1024; // (21 ms de son)
  a.smoothingTimeConstant = 0;
  source.connect(a);
  const onde = new Float32Array(a.fftSize);
  const spectre = new Float32Array(a.frequencyBinCount);
  const lecteur = new LecteurDeBouche();
  const file: { t: number; b: Bouche }[] = [];
  let calcule = 0;
  let muet = 0;
  return {
    bouche: () => {
      const t = performance.now();
      if (t - calcule > 7) {
        calcule = t;
        a.getFloatTimeDomainData(onde);
        a.getFloatFrequencyData(spectre);
        let b = lecteur.lire(onde, spectre, ctx.sampleRate, t);
        // (un vieux Safari rend parfois du silence pour une voix qu'on entend : on suit alors le niveau annoncé)
        const annonce = secours?.() ?? 0;
        if (annonce > 0.02 && onde.every((x) => x === 0)) muet++;
        else if (muet && !onde.every((x) => x === 0)) muet = 0;
        if (muet > 20) b = { ouverture: Math.min(1, annonce * 3), forme: 0 };
        file.push({ t, b: { ...b } });
      }
      const voulu = t - retard();
      while (file.length > 1 && file[1].t <= voulu) file.shift();
      return file[0]?.b ?? FERMEE;
    },
    fermer: () => source.disconnect(),
  };
}

export function useTelephone(dit?: { /** celui qu'il joue (l'essai) */ perso?: (p: string) => void; /** il a raccroché */ parti?: () => void }) {
  /** l'adresse de la rencontre ; vide : le téléphone est raccroché */
  const [code, setCode] = useState("");
  const [etat, setEtat] = useState<EtatLiaison>("attend");
  const [etatAutre, setEtatAutre] = useState<EtatAutre>(LA);
  const [muet, setMuet] = useState(false);
  const [souci, setSouci] = useState("");
  const [ouvre, setOuvre] = useState(false);
  const [mesures, setMesures] = useState<Mesures | null>(null);
  const [sonBloque, setSonBloque] = useState(false);
  const dire = useRef(dit);
  useEffect(() => void (dire.current = dit));

  const ctx = useRef<AudioContext | null>(null);
  const micro = useRef<MediaStream | null>(null);
  const liaison = useRef<Liaison | null>(null);
  const temoinMoi = useRef<Temoin | null>(null);
  const temoinAutre = useRef<Temoin | null>(null);
  const lecteur = useRef<HTMLAudioElement>(null);
  const veille = useRef<WakeLockSentinel | null>(null);
  const muetRef = useRef(false);

  const boucheMoi = useCallback(() => (muetRef.current ? FERMEE : (temoinMoi.current?.bouche() ?? FERMEE)), []);
  const boucheAutre = useCallback(() => temoinAutre.current?.bouche() ?? FERMEE, []);

  const garderAllume = useCallback(async () => {
    try {
      veille.current = (await navigator.wakeLock?.request("screen")) ?? null;
    } catch {
      // (pas permis sur ce téléphone : l'écran s'éteindra comme d'habitude)
    }
  }, []);

  const raccrocher = useCallback(() => {
    liaison.current?.fermer();
    liaison.current = null;
    temoinMoi.current?.fermer();
    temoinAutre.current?.fermer();
    temoinMoi.current = temoinAutre.current = null;
    micro.current?.getTracks().forEach((t) => t.stop());
    micro.current = null;
    if (lecteur.current) lecteur.current.srcObject = null;
    void ctx.current?.close().catch(() => undefined);
    ctx.current = null;
    void veille.current?.release().catch(() => undefined);
    veille.current = null;
    muetRef.current = false;
    setMuet(false);
    setCode("");
    setEtat("attend");
    setMesures(null);
    setEtatAutre(LA);
  }, []);

  /** À appeler dans un toucher. `ou` : l'adresse de la rencontre, demandée une fois le micro ouvert (`""` : finalement, non). */
  const entrer = async (ou: () => string | Promise<string>, perso = "", etat: Partial<EtatAutre> = {}): Promise<boolean> => {
    setSouci("");
    setOuvre(true);
    try {
      // (dans le toucher : sur iPhone, le son ne s'ouvre qu'ici)
      const c = new AudioContext({ latencyHint: "interactive" });
      ctx.current = c;
      void c.resume();
      const flux = await navigator.mediaDevices.getUserMedia(MICRO);
      if (ctx.current !== c) {
        flux.getTracks().forEach((t) => t.stop());
        return false;
      }
      micro.current = flux;
      temoinMoi.current = ecouter(c, flux, () => 0);
      const k = await ou();
      if (!k || ctx.current !== c) {
        if (ctx.current === c) raccrocher();
        return false;
      }
      const l: Liaison = new Liaison(k, perso, flux, {
        etat: (e) => {
          setEtat(e);
          if (e === "attend") {
            temoinAutre.current?.fermer();
            temoinAutre.current = null;
          }
        },
        perso: (p) => dire.current?.perso?.(p),
        parti: () => dire.current?.parti?.(),
        autre: setEtatAutre,
        voix: (s) => {
          const a = lecteur.current;
          if (a) {
            a.srcObject = s;
            void a.play().then(() => setSonBloque(false), () => setSonBloque(true));
          }
          temoinAutre.current?.fermer();
          const dehors = c as AudioContext & { outputLatency?: number };
          temoinAutre.current = ecouter(c, s, () => Math.min(300, (dehors.outputLatency ?? c.baseLatency ?? 0) * 1000), () => l.niveauAnnonce());
        },
      });
      liaison.current = l;
      l.direEtat(etat);
      setCode(k);
      void garderAllume();
      await l.ouvrir();
      return true;
    } catch (e) {
      raccrocher();
      const nom = e instanceof Error ? e.name : "";
      setSouci(nom === "NotAllowedError" ? "Il faut autoriser le micro pour parler. Regarde dans les réglages de ton navigateur, puis réessaie." : nom === "NotFoundError" ? "Aucun micro trouvé sur cet appareil." : "Le micro n’a pas pu s’ouvrir. Ferme les autres applis qui s’en servent, puis réessaie.");
      return false;
    } finally {
      setOuvre(false);
    }
  };

  // l'écran qui se verrouille, l'appli qu'on quitte, le réseau qui change
  useEffect(() => {
    if (!code) return;
    const vu = async () => {
      const cache = document.visibilityState === "hidden";
      liaison.current?.direEtat({ cache });
      if (cache) return;
      void garderAllume();
      void ctx.current?.resume().catch(() => undefined);
      void lecteur.current?.play().catch(() => undefined);
      const piste = micro.current?.getAudioTracks()[0];
      if (piste?.readyState === "ended" && ctx.current) {
        try {
          const flux = await navigator.mediaDevices.getUserMedia(MICRO);
          flux.getAudioTracks().forEach((t) => (t.enabled = !muetRef.current));
          micro.current = flux;
          temoinMoi.current?.fermer();
          temoinMoi.current = ecouter(ctx.current, flux, () => 0);
          await liaison.current?.changerMicro(flux);
        } catch {
          setSouci("Ton micro ne revient pas. Quitte le live, puis reviens.");
        }
      }
      liaison.current?.reveiller();
    };
    const retour = () => window.setTimeout(() => liaison.current?.reveiller(), 800);
    const part = () => liaison.current?.fermer();
    const revenu = (e: PageTransitionEvent) => e.persisted && raccrocher();
    const surVu = () => void vu();
    document.addEventListener("visibilitychange", surVu);
    window.addEventListener("online", retour);
    window.addEventListener("pagehide", part);
    window.addEventListener("pageshow", revenu);
    const m = window.setInterval(() => void liaison.current?.mesurer().then(setMesures), 1000);
    return () => {
      document.removeEventListener("visibilitychange", surVu);
      window.removeEventListener("online", retour);
      window.removeEventListener("pagehide", part);
      window.removeEventListener("pageshow", revenu);
      window.clearInterval(m);
    };
  }, [code, garderAllume, raccrocher]);
  useEffect(() => raccrocher, [raccrocher]);

  const taire = () => {
    const m = !muet;
    setMuet(m);
    muetRef.current = m;
    micro.current?.getAudioTracks().forEach((t) => (t.enabled = !m));
    liaison.current?.direEtat({ muet: m });
  };
  const debloquer = () => void lecteur.current?.play().then(() => setSonBloque(false), () => undefined);
  const direEtat = useCallback((e: Partial<EtatAutre>) => liaison.current?.direEtat(e), []);
  return { code, etat, etatAutre, muet, souci, ouvre, mesures, sonBloque, lecteur, boucheMoi, boucheAutre, entrer, raccrocher, taire, debloquer, direEtat };
}
