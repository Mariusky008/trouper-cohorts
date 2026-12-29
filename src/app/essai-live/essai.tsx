"use client";

/**
 * 🎙️ L'ESSAI DU LIVE, L'ÉCRAN : choisir son Mini-moi, envoyer le lien, se parler. La bouche de chacun est lue DANS LE SON QU'ON
 * ENTEND, sur le téléphone qui l'entend : si le réseau retarde la voix, la bouche est retardée avec elle.
 */
import { useEffect, useState } from "react";
import { Copy, Gauge, Mic, MicOff, PhoneOff, Share2 } from "lucide-react";
import type { EtatLiaison } from "./liaison";
import { MiniMoiLive, PERSOS, estPerso, type Perso } from "./mini-moi-live";
import { useTelephone } from "./telephone";

const nouveauCode = () => {
  const lettres = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(10))].map((n) => lettres[n % lettres.length]).join("");
};
const DIT: Record<EtatLiaison, string> = {
  attend: "On attend l’autre…",
  relie: "On vous relie…",
  "en-direct": "En direct",
  coupe: "Ça coupe, on vous relie de nouveau…",
  bloque: "Vos deux réseaux refusent la liaison directe. Essayez tous les deux en wifi.",
  plein: "Vous êtes déjà deux dans ce live.",
};

export function EssaiLive({ code: codeRecu }: { code: string | null }) {
  const [perso, setPerso] = useState<Perso>(codeRecu ? "elodie-ange" : "kilian-ange");
  const [autre, setAutre] = useState<Perso | null>(null);
  const [voirMesures, setVoirMesures] = useState(false);
  const [mot, setMot] = useState<string | null>(null);
  const tel = useTelephone({ perso: (p) => estPerso(p) && setAutre(p), parti: () => setAutre(null) });
  const { code, etat, etatAutre, muet, souci, ouvre, mesures, sonBloque, lecteur, boucheMoi, boucheAutre, taire } = tel;
  const raccrocher = () => {
    tel.raccrocher();
    setAutre(null);
  };
  const entrer = () => tel.entrer(() => codeRecu ?? nouveauCode(), perso);
  useEffect(() => {
    if (!mot) return;
    const t = window.setTimeout(() => setMot(null), 3500);
    return () => window.clearTimeout(t);
  }, [mot]);

  const lien = code ? `${window.location.origin}/essai-live?s=${code}` : "";
  const copier = async (texte: string, dit: string) => {
    try {
      await navigator.clipboard.writeText(texte);
      setMot(dit);
    } catch {
      setMot("La copie n’a pas marché. Garde le doigt appuyé sur le lien pour le copier.");
    }
  };
  const envoyer = async () => {
    if (!navigator.share) return copier(lien, "Lien copié. Ouvre-le sur l’autre téléphone.");
    try {
      await navigator.share({ text: "On se parle en Mini-moi ?", url: lien });
    } catch {
      // (le partage refermé : rien à dire)
    }
  };
  const lignes: [string, string][] = [
    ["Mise en relation", mesures?.miseEnRelation !== undefined ? `${(mesures.miseEnRelation / 1000).toFixed(1)} s`.replace(".", ",") : "…"],
    ["Aller-retour du réseau", mesures?.allerRetour !== undefined ? `${mesures.allerRetour} ms` : "…"],
    ["Attente avant d’entendre", mesures?.tampon !== undefined ? `${mesures.tampon} ms` : "…"],
    ["Voix perdue", mesures?.perdus !== undefined ? `${String(mesures.perdus).replace(".", ",")} %` : "…"],
    ["Chemin", mesures?.chemin ?? "…"],
    ["Coupures", String(mesures?.coupures ?? 0)],
  ];

  if (!code)
    return (
      <main className="flex min-h-dvh flex-col items-center bg-[#0d1020] px-5 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-[calc(env(safe-area-inset-top)+1.75rem)] text-white">
        <h1 className="max-w-md text-balance text-center text-2xl font-extrabold leading-tight">{codeRecu ? "Quelqu’un t’attend. Tu viens en qui ?" : "Choisis ton Mini-moi, et parle"}</h1>
        <p className="mt-2 max-w-sm text-pretty text-center text-[15px] leading-snug text-white/75">Tu parles, il parle. L’autre entend ta vraie voix et ne voit que ton Mini-moi.</p>
        <div role="radiogroup" aria-label="Ton Mini-moi" className="mt-5 grid w-full max-w-md grid-cols-2 gap-3">
          {PERSOS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={perso === p.id} onClick={() => setPerso(p.id)} className={`relative aspect-[1/1.05] overflow-hidden rounded-3xl outline-offset-2 transition-shadow ${perso === p.id ? "shadow-[0_0_0_3px_#ffd166]" : "shadow-[0_0_0_1px_rgba(255,255,255,.16)]"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/essai-live/${p.id}.jpg`} alt="" className="h-full w-full object-cover object-[50%_30%]" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2.5 pt-8 text-left text-[15px] font-bold">{p.nom}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 max-w-sm text-pretty text-center text-[13px] leading-snug text-white/65">Dans la même pièce, mettez des écouteurs : sinon chaque téléphone entend l’autre.</p>
        <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-[#0d1020] via-[#0d1020] to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-8">
          {souci && <p role="alert" className="mx-auto mb-3 max-w-md text-center text-[14px] font-medium text-[#ffb4a8]">{souci}</p>}
          <button type="button" onClick={() => void entrer()} disabled={ouvre} className="mx-auto block w-full max-w-md rounded-full bg-[#ffd166] py-4 text-[17px] font-extrabold text-[#1b1530] disabled:opacity-60">
            {ouvre ? "On ouvre le micro…" : codeRecu ? "Rejoindre le live" : "Lancer le live"}
          </button>
        </div>
      </main>
    );

  const nomDe = (p: Perso) => PERSOS.find((x) => x.id === p)?.nom ?? "";
  return (
    <main className="fixed inset-0 flex flex-col gap-1 bg-[#0d1020] text-white lg:flex-row" data-etat={etat}>
      <audio ref={lecteur} autoPlay playsInline />
      <section className="relative min-h-0 flex-1 overflow-hidden" aria-label="L’autre">
        {autre ? (
          <>
            <MiniMoiLive perso={autre} nom={nomDe(autre)} bouche={boucheAutre} />
            {(etat !== "en-direct" || etatAutre.cache || etatAutre.muet) && (
              <p role="status" className="absolute inset-x-6 bottom-4 mx-auto w-fit max-w-sm rounded-2xl bg-black/65 px-4 py-2 text-center text-[14px] font-semibold">
                {etat !== "en-direct" ? DIT[etat] : etatAutre.cache ? "L’autre a quitté l’écran." : "L’autre a coupé son micro."}
              </p>
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-7 pt-[env(safe-area-inset-top)] text-center">
            <p className="text-balance text-xl font-extrabold leading-tight">{etat === "plein" ? DIT.plein : codeRecu ? DIT.attend : "Ouvre ce lien sur l’autre téléphone"}</p>
            {etat !== "plein" && !codeRecu && (
              <>
                <p className="select-all break-all text-[14px] text-white/75">{lien.replace(/^https?:\/\//, "")}</p>
                <div className="flex gap-2.5">
                  <button type="button" onClick={() => void envoyer()} className="flex items-center gap-2 rounded-full bg-[#ffd166] px-5 py-3 text-[15px] font-extrabold text-[#1b1530]">
                    <Share2 size={18} aria-hidden /> Envoyer le lien
                  </button>
                  <button type="button" onClick={() => void copier(lien, "Lien copié.")} aria-label="Copier le lien" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12">
                    <Copy size={18} aria-hidden />
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        {sonBloque && (
          <button type="button" onClick={tel.debloquer} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffd166] px-6 py-3.5 font-extrabold text-[#1b1530]">
            Touche pour entendre
          </button>
        )}
      </section>

      <section className="relative min-h-0 flex-1 overflow-hidden" aria-label="Toi">
        <MiniMoiLive perso={perso} nom={nomDe(perso)} bouche={boucheMoi} />
        {!autre && <p className="absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-black/60 px-4 py-1.5 text-[14px] font-semibold">Parle : ton Mini-moi te suit déjà</p>}
        {voirMesures && (
          <div className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+6rem)] mx-auto max-w-sm rounded-2xl bg-black/80 p-4">
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-[14px]">
              {lignes.map(([a, b]) => (
                <div key={a} className="contents">
                  <dt className="text-white/75">{a}</dt>
                  <dd className="text-right font-semibold tabular-nums">{b}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => void copier(lignes.map((l) => l.join(" : ")).join("\n") + `\n${navigator.userAgent}`, "Mesures copiées.")} className="mt-3 w-full rounded-full bg-white/15 py-2.5 text-[14px] font-bold">
              Copier les mesures
            </button>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 bg-gradient-to-t from-black/70 to-transparent pb-[calc(env(safe-area-inset-bottom)+1.1rem)] pt-10">
          <button type="button" onClick={taire} aria-pressed={muet} aria-label={muet ? "Rallumer mon micro" : "Couper mon micro"} className={`flex h-14 w-14 items-center justify-center rounded-full ${muet ? "bg-white text-[#1b1530]" : "bg-white/20"}`}>
            {muet ? <MicOff size={22} aria-hidden /> : <Mic size={22} aria-hidden />}
          </button>
          <button type="button" onClick={raccrocher} aria-label="Quitter le live" className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e5383b]">
            <PhoneOff size={25} aria-hidden />
          </button>
          <button type="button" onClick={() => setVoirMesures((v) => !v)} aria-expanded={voirMesures} aria-label="Voir les mesures" className={`flex h-14 w-14 items-center justify-center rounded-full ${voirMesures ? "bg-white text-[#1b1530]" : "bg-white/20"}`}>
            <Gauge size={22} aria-hidden />
          </button>
        </div>
      </section>
      {mot && <p role="status" className="pointer-events-none absolute inset-x-6 top-[calc(env(safe-area-inset-top)+1rem)] mx-auto w-fit max-w-sm rounded-2xl bg-black/80 px-4 py-2.5 text-center text-[14px] font-semibold">{mot}</p>}
    </main>
  );
}
