"use client";

/**
 * 💬 LE SALON DE LA BANDE (lot L5 ; `docs/univers/suite.md`, section 0.1 ; la planche « Chat » de la maquette
 * https://claude.ai/artifact/Wy6hjyqGX2Hsjh5t3Qx7xz). Le salon du duo élargi à cinq.
 *
 * Deux parties (décidé par le propriétaire le 5 décembre 2026 : « si une figurine arrive une heure après, il faut bien
 * qu'elle voie ce qui s'est dit ») :
 *   · en haut, le salon : les cinq figurines assises, celles qui sont là en couleur, les absentes pâles ; les bulles
 *     au-dessus des têtes pour ce qui se dit en direct (le dernier écrit, un geste qui s'envole) ;
 *   · en dessous, tout l'historique, qu'on fait défiler (la tête, le prénom, l'heure) ; pour qui arrive plus tard, un
 *     bandeau et le repère « Nouveau depuis ton passage » ;
 *   · les messages se replient (« ▾ Replier ») : le salon prend tout l'écran, les figurines grandissent, la barre garde le
 *     dernier message (« ▴ Déplier ») ;
 *   · en bas : 🙌 Geste et « Écris à ta bande… » ; « ⋯ » pour quitter la bande.
 * 🎬 Le générique (lot L6, `generique-bande.tsx`) : il se joue tout seul à ma première entrée (puis l'entrée seule de qui
 * arrive après), et à la demande (« 🎬 Le générique ») ; « 🏷️ Mon étiquette » à côté.
 * On y entre par la carte « 🔥 Ta bande » de Mes groupes, et par l'onglet Messages.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BULLE_DIRECT_MS, GESTES_BANDE, type LigneBande, PHRASES_SALON_BANDE as PS, PHRASES_BANDE, ligneMessageBande, type BandeVue, type GesteBande, type MessageBande, type SalonBandeVue, type TeleBande } from "@/lib/direct/bande";
import { BoutonMicro, type FinMicro } from "@/app/salon/micro";
import { niveauxEnTexte } from "@/lib/direct/vocal";
import { vignetteYouTube } from "@/lib/direct/tele";
import { BulleVocal, CarteMeme, CarteTele, CarteVideo, EnGrand, FeuilleMeme, FeuilleTele, FeuilleVideo, STYLES_SALON_BANDE_OUTILS } from "./salon-bande-outils";
import { PHRASES_GENERIQUE as PG, etiquetteMontree, generiqueEntier, passionDuGenerique, planDuGenerique, vusDuGenerique, type PlanGenerique } from "@/lib/direct/generique-bande";
import { FeuilleEtiquette, GeneriqueBande, STYLES_GENERIQUE, retenirVus, vusSurCeTelephone } from "./generique-bande";

const ROUTE = "/api/direct/mes-groupes";
const RELIRE_MS = 4000;
const COULEURS = ["#ff8a1f", "#16b37a", "#FF2E9A", "#2f6bff", "#a142ff"] as const;
/** (l'heure de maintenant, hors du rendu : pour les gestes du doigt) */
const horloge = () => Date.now();
const heure = (ms: number) => new Date(ms).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).replace(":", " h ");

/** Ce qu'on envoie à sa bande (un seul à la fois). */
type Corps = { texte?: string; geste?: GesteBande; son?: string; duree?: number; niveaux?: string; meme?: { texte: string; tete: string }; video?: string; tele?: { id?: string; lien?: string; titre: string } };
/** ce qui s'envole au-dessus de la tête (le direct), pour ce qui n'est pas un écrit */
const ENVOL: Partial<Record<MessageBande["sorte"], string>> = { vocal: "🎙", meme: "🖼️", video: "🎭", tele: "📺", arrivee: "🎬" };
type Feuille = "gestes" | "meme" | "video" | "tele" | "etiquette" | null;
/** 🎬 Ce qui se joue tout seul à l'entrée (d'après ce que ce téléphone a déjà vu). */
const generiqueALEntree = (b: BandeVue): PlanGenerique | null => {
  const vus = vusSurCeTelephone(b.id);
  return vus === undefined ? null : planDuGenerique(b.membres, vus);
};
const lireEnDataUrl = (blob: Blob) =>
  new Promise<string>((ok) => {
    const l = new FileReader();
    l.onload = () => ok(String(l.result));
    l.onerror = () => ok("");
    l.readAsDataURL(blob);
  });

/** 👀 L'aperçu (`?apercu-bande=4`) : un salon qui vit sans serveur. */
function salonApercu(bande: BandeVue): SalonBandeVue {
  const t = Date.now();
  const [a, b, , c, d] = bande.membres;
  const moi = bande.membres.find((m) => m.moi)!;
  const m = (q: string, min: number, x: Partial<MessageBande>): MessageBande => ({ id: `${t - min * 60_000}-${q}-000000`, q, sorte: "texte", le: t - min * 60_000, ...x });
  return {
    bande,
    ici: [a.q, b.q, moi.q],
    passage: t - 70 * 60_000,
    tele: { id: "7CGKeID7nRc", titre: "Le clip du jour", q: a.q, le: t - 30 * 60_000 },
    maintenant: t,
    messages: [
      m(c.q, 72, { texte: "Café samedi ? ☕" }),
      m(b.q, 71, { sorte: "geste", geste: "🙌" }),
      m(d.q, 69, { texte: "Grave !! Samedi 15 h ?" }),
      m(c.q, 68, { texte: "Au café de la place, celui avec la terrasse ☕" }),
      m(a.q, 66, { sorte: "meme", meme: { texte: "J’avais raison pour le stade 😏", tete: "grimace" } }),
      m(d.q, 64, { sorte: "vocal", voix: { url: "", duree: 6.4, niveaux: "3579bdb97546789abcba9876543579bcdcb97" } }),
      m(b.q, 5, { texte: "Moi je peux qu’après 16 h 😅" }),
      m(a.q, 0.3, { texte: "16 h c’est parfait 👌" }),
    ],
  };
}

export function SalonBande({ bande: b0, onFermer, onQuitter, apercu }: { bande: BandeVue; onFermer: () => void; onQuitter?: () => void; apercu?: boolean }) {
  const [salon, setSalon] = useState<SalonBandeVue | null>(() => (apercu ? salonApercu(b0) : null));
  // 🎬 (le générique : décidé une fois, à l'arrivée)
  const [generique, setGenerique] = useState<PlanGenerique | null>(() => (apercu ? generiqueALEntree(b0) : null));
  const generiqueDecide = useRef(Boolean(apercu));
  const [toast, setToast] = useState("");
  const [ouvert, setOuvert] = useState(true);
  const [texte, setTexte] = useState("");
  const [feuille, setFeuille] = useState<Feuille>(null);
  const [grand, setGrand] = useState<{ video?: NonNullable<MessageBande["video"]>; tele?: TeleBande } | null>(null);
  const [joue, setJoue] = useState<string | null>(null);
  const lecteur = useRef<HTMLAudioElement | null>(null);
  const [menu, setMenu] = useState(false);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  // (le repère : mon passage d'avant, gardé tel qu'il était à l'arrivée)
  const [passage, setPassage] = useState<number | null>(() => (apercu ? (salon?.passage ?? 0) : null));
  const fil = useRef<HTMLDivElement>(null);
  const repere = useRef<HTMLDivElement>(null);
  const premier = useRef(true);
  const bande = salon?.bande ?? b0;

  const relire = async () => {
    if (apercu) return;
    const apres = salon?.messages.at(-1)?.id ?? "";
    const r = await fetch(`${ROUTE}?salon-bande=${encodeURIComponent(b0.id)}&lu=1${apres ? `&apres=${encodeURIComponent(apres)}` : ""}`, { cache: "no-store" }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { salon?: SalonBandeVue; error?: string };
    if (!r?.ok || !j.salon) return setErreur(j.error || "Pas de réseau : réessaie dans un instant.");
    setErreur("");
    if (!generiqueDecide.current) {
      generiqueDecide.current = true;
      setGenerique(generiqueALEntree(j.salon.bande));
    }
    setPassage((x) => (x === null ? (j.salon!.passage ?? 0) : x));
    setSalon((x) => {
      const deja = new Set((x?.messages ?? []).map((m) => m.id));
      return { ...j.salon!, messages: [...(x?.messages ?? []), ...j.salon!.messages.filter((m) => !deja.has(m.id))] };
    });
  };

  const relireRef = useRef(relire);
  useEffect(() => {
    relireRef.current = relire;
  });
  useEffect(() => {
    if (apercu) return;
    void relireRef.current();
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") void relireRef.current();
      setMaintenant(Date.now());
    }, RELIRE_MS);
    return () => window.clearInterval(t);
    // (une seule fois, à l'arrivée : la relecture suit `relireRef`)
  }, [apercu]);

  // (à l'arrivée : au repère s'il y a du nouveau, sinon tout en bas ; ensuite, en bas à chaque message)
  const n = salon?.messages.length ?? 0;
  useEffect(() => {
    if (!fil.current || !n) return;
    if (premier.current && repere.current) fil.current.scrollTop = repere.current.offsetTop - fil.current.offsetTop - 40;
    else fil.current.scrollTop = fil.current.scrollHeight;
    premier.current = false;
  }, [n, ouvert]);

  const membres = bande.membres.filter((m) => !m.parti);
  const parQ = useMemo(() => new Map(bande.membres.map((m, i) => [m.q, { ...m, coul: m.moi ? "#FF2E9A" : COULEURS[i % COULEURS.length] }])), [bande.membres]);
  const ici = new Set(salon?.ici ?? []);
  const autresIci = membres.filter((m) => !m.moi && ici.has(m.q)).map((m) => m.prenom);
  const messages = salon?.messages ?? [];
  const pas = passage ?? 0;
  const premierNouveau = pas ? messages.find((m) => m.le > pas && !parQ.get(m.q)?.moi)?.id : undefined;
  const dernier = messages.at(-1);
  // (le direct : la dernière chose dite par chacun, il y a moins de 45 s)
  const bulles = new Map<string, MessageBande>();
  for (const m of messages) if (maintenant - m.le < BULLE_DIRECT_MS) bulles.set(m.q, m);

  async function envoyer(corps: Corps) {
    if (envoi) return;
    setFeuille(null);
    if (apercu) {
      const moi = bande.membres.find((m) => m.moi)!;
      const t = horloge();
      const base = { id: `${t}-${moi.q}-000000`, q: moi.q, le: t };
      const msg: MessageBande | null = corps.geste
        ? { ...base, sorte: "geste", geste: corps.geste }
        : corps.meme
          ? { ...base, sorte: "meme", meme: corps.meme }
          : corps.tele?.id
            ? { ...base, sorte: "tele", tele: { id: corps.tele.id, titre: corps.tele.titre } }
            : corps.texte
              ? { ...base, sorte: "texte", texte: corps.texte }
              : null;
      if (!msg) return setErreur("Dans l’aperçu, rien ne part vraiment.");
      setSalon((x) => (x ? { ...x, messages: [...x.messages, msg], ...(msg.tele ? { tele: { ...msg.tele, q: moi.q, le: t } } : {}) } : x));
      setMaintenant(t);
      setTexte("");
      return;
    }
    setEnvoi(true);
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "bande-ecrire", bande: bande.id, ...corps }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { message?: MessageBande; error?: string };
    setEnvoi(false);
    if (!r?.ok || !j.message) return setErreur(j.error || "Pas de réseau : réessaie dans un instant.");
    setErreur("");
    if (corps.texte) setTexte("");
    setMaintenant(horloge());
    const m = j.message;
    setSalon((x) => (x && !x.messages.some((y) => y.id === m.id) ? { ...x, messages: [...x.messages, m], ...(m.tele ? { tele: { ...m.tele, q: m.q, le: m.le } } : {}) } : x));
  }

  /** 🎙 Le micro relâché : sa voix part (une minute au plus). */
  async function finMicro(f: FinMicro) {
    if ("court" in f) return setErreur(PS.talkieAide);
    if ("erreur" in f) return setErreur(f.erreur);
    if (!("vocal" in f)) return;
    if (apercu) return setErreur("Dans l’aperçu, rien ne part vraiment.");
    const son = await lireEnDataUrl(f.vocal.blob);
    if (!son) return setErreur("Ce son ne passe pas. Réessaie.");
    await envoyer({ son, duree: Math.round(f.vocal.duree * 100) / 100, niveaux: niveauxEnTexte(f.vocal.niveaux) });
  }

  /** ▶ Un vocal : un seul lecteur pour tout le salon. */
  function jouer(m: MessageBande) {
    const a = lecteur.current ?? new Audio();
    lecteur.current = a;
    if (joue === m.id) {
      a.pause();
      return setJoue(null);
    }
    if (!m.voix?.url) return;
    a.src = m.voix.url;
    a.onended = a.onpause = () => setJoue((x) => (x === m.id ? null : x));
    setJoue(m.id);
    void a.play().catch(() => setJoue(null));
  }
  useEffect(() => () => lecteur.current?.pause(), []);

  /** 🎬 Le générique fini (ou passé) : ce téléphone retient qui y était. */
  function finGenerique() {
    retenirVus(bande.id, vusDuGenerique(bande.membres));
    setGenerique(null);
  }
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  /** 🏷️ Changer mon étiquette : elle compte au prochain générique. */
  async function changerEtiquette(e: string) {
    if (envoi) return;
    if (apercu) {
      setSalon((x) => (x ? { ...x, bande: { ...x.bande, etiquette: e, membres: x.bande.membres.map((m) => (m.moi ? { ...m, etiquette: e } : m)) } } : x));
      setFeuille(null);
      return setToast(PG.auProchain(e));
    }
    setEnvoi(true);
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "bande", bande: bande.id, reponse: "etiquette", etiquette: e }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { bande?: BandeVue | null; error?: string };
    setEnvoi(false);
    if (!r?.ok || !j.bande) return setErreur(j.error || "Pas de réseau : réessaie dans un instant.");
    setErreur("");
    const b = j.bande;
    setSalon((x) => (x ? { ...x, bande: b } : x));
    setFeuille(null);
    setToast(PG.auProchain(e));
  }

  const lisible = (m: MessageBande) => ligneMessageBande(m);
  const tele = salon?.tele;
  const dernierMeme = [...messages].reverse().find((m) => m.sorte === "meme");
  const derniereVideo = [...messages].reverse().find((m) => m.sorte === "video");
  const qui = (q: string) => parQ.get(q);
  const d = ouvert ? 50 : 68;

  return (
    <div className="sbd" role="dialog" aria-modal="true" aria-label={PS.titre} data-salon-bande>
      <header className="sbd-tete">
        <button type="button" className="sbd-retour" onClick={onFermer} aria-label={PS.retour}>
          ‹
        </button>
        <span className="sbd-pile" aria-hidden="true">
          {membres.map((m) =>
            m.figurine ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={m.q} src={m.figurine} alt="" />
            ) : (
              <i key={m.q} />
            ),
          )}
        </span>
        <span className="sbd-titre">
          <b>{PS.titre}</b>
          <span>{autresIci.length ? PS.sontLa(autresIci) : PS.personne}</span>
        </span>
        <button type="button" className="sbd-plus" aria-label={PS.options} aria-expanded={menu} onClick={() => setMenu((x) => !x)}>
          ⋯
        </button>
        {menu && onQuitter && (
          <div className="sbd-menu">
            <button type="button" onClick={onQuitter}>
              {PHRASES_BANDE.quitter}
            </button>
          </div>
        )}
      </header>
      <div className="sbd-gen">
        <button type="button" onClick={() => setGenerique(generiqueEntier(bande.membres))} data-revoir-generique>
          {PG.revoir}
        </button>
        <button type="button" onClick={() => setFeuille((x) => (x === "etiquette" ? null : "etiquette"))} aria-expanded={feuille === "etiquette"} data-mon-etiquette>
          {PG.monEtiquette}
        </button>
      </div>

      <div className={`sbd-salon${ouvert ? "" : " grand"}`}>
        {!ouvert && dernierMeme?.meme && (
          <span className="sbd-mur g">
            <CarteMeme meme={dernierMeme.meme} figurine={qui(dernierMeme.q)?.figurine ?? null} grand />
          </span>
        )}
        {!ouvert && derniereVideo?.video && (
          <span className="sbd-mur d">
            <CarteVideo video={derniereVideo.video} figurine={qui(derniereVideo.q)?.figurine ?? null} onOuvrir={() => setGrand({ video: derniereVideo.video })} />
          </span>
        )}
        <button
          type="button"
          className={`sbd-tele${tele ? " allumee" : ""}`}
          style={tele ? { backgroundImage: `url(${JSON.stringify(vignetteYouTube(tele.id))})` } : undefined}
          onClick={() => (tele ? setGrand({ tele }) : setFeuille("tele"))}
          aria-label={tele ? `${PS.teleRegarder} : ${tele.titre}` : PS.teleEteinte}
          data-tele-bande
        >
          {tele && <i aria-hidden="true">▶</i>}
        </button>
        {membres.map((m, i) => {
          const x = ((i + 0.5) / membres.length) * 100;
          const la = ici.has(m.q) || m.moi;
          const coul = qui(m.q)?.coul ?? "#888";
          const bulle = bulles.get(m.q);
          return (
            <span key={m.q} className={`sbd-assis${la ? "" : " absent"}`} style={{ left: `${x}%`, animationDelay: `${-i * 0.6}s` }}>
              {bulle && (
                <span key={bulle.id} className={bulle.sorte !== "texte" ? "sbd-envol" : `sbd-bulle${i === 0 ? " g" : i === membres.length - 1 ? " d" : ""}`}>
                  {bulle.sorte === "texte" ? bulle.texte : (ENVOL[bulle.sorte] ?? bulle.geste)}
                </span>
              )}
              <span className="sbd-rond" style={{ width: d, height: d, boxShadow: `0 0 0 2.5px ${coul}, 0 6px 14px rgba(0,0,0,.5)` }}>
                {m.figurine ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.figurine} alt={m.prenom} />
                ) : (
                  <i aria-label={m.prenom} />
                )}
              </span>
              <span className="sbd-corps" style={{ width: ouvert ? 46 : 56, height: ouvert ? 36 : 46, background: coul }} />
              <span className="sbd-pouf" />
              <span className="sbd-nom">{m.moi ? PS.toi : m.prenom}</span>
            </span>
          );
        })}
      </div>

      <button type="button" className="sbd-barre" onClick={() => setOuvert((x) => !x)} aria-expanded={ouvert}>
        <span>{ouvert || !dernier ? PS.messages : `💬 ${qui(dernier.q)?.moi ? PS.toi : (qui(dernier.q)?.prenom ?? "")} · ${lisible(dernier)}`}</span>
        <b>{ouvert ? PS.replier : PS.deplier}</b>
      </button>

      {ouvert && (
        <div className="sbd-fil" ref={fil} aria-live="polite">
          {premierNouveau && <div className="sbd-absence">{PS.absence}</div>}
          {salon && !messages.length && <div className="sbd-vide">{PS.vide}</div>}
          {messages.map((m) => {
            const p = qui(m.q);
            const mien = Boolean(p?.moi);
            return (
              <div key={m.id}>
                {m.id === premierNouveau && (
                  <div className="sbd-nouveau" ref={repere}>
                    <span />
                    {PS.nouveau}
                    <span />
                  </div>
                )}
                {m.sorte === "arrivee" ? (
                  <div className="sbd-arrivee" data-arrivee-bande>
                    {mien ? PG.tuRejoins(etiquetteMontree(p?.etiquette)) : PG.rejoint(p?.prenom ?? "", etiquetteMontree(p?.etiquette))}
                  </div>
                ) : (
                  <div className={`sbd-msg${mien ? " mien" : ""}`}>
                    {p?.figurine ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.figurine} alt="" style={{ boxShadow: `0 0 0 2px ${p.coul}` }} />
                    ) : (
                      <i />
                    )}
                    <div>
                      <span className="sbd-qui">
                        <b style={{ color: p?.coul }}>{mien ? PS.toi : (p?.prenom ?? "")}</b> · {heure(m.le)}
                      </span>
                      {m.sorte === "geste" ? (
                        <span className="sbd-geste">
                          {m.geste} <small>{PS.unGeste}</small>
                        </span>
                      ) : m.sorte === "vocal" && m.voix ? (
                        <BulleVocal voix={m.voix} joue={joue === m.id} onJouer={() => jouer(m)} />
                      ) : m.sorte === "meme" && m.meme ? (
                        <CarteMeme meme={m.meme} figurine={p?.figurine ?? null} />
                      ) : m.sorte === "video" && m.video ? (
                        <CarteVideo video={m.video} figurine={p?.figurine ?? null} onOuvrir={() => setGrand({ video: m.video })} />
                      ) : m.sorte === "tele" && m.tele ? (
                        <CarteTele tele={m.tele} onOuvrir={() => setGrand({ tele: m.tele })} />
                      ) : (
                        <span className="sbd-texte">{m.texte}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="sbd-bas">
        {feuille === "gestes" && (
          <div className="sbd-gestes">
            {GESTES_BANDE.map((g) => (
              <button key={g} type="button" onClick={() => void envoyer({ geste: g })}>
                {g}
              </button>
            ))}
          </div>
        )}
        {feuille === "meme" && <FeuilleMeme figurine={bande.membres.find((m) => m.moi)?.figurine ?? null} onFermer={() => setFeuille(null)} onEnvoyer={(meme) => void envoyer({ meme })} />}
        {feuille === "video" && <FeuilleVideo bande={bande.id} apercu={apercu} onFermer={() => setFeuille(null)} onEnvoyer={(video) => void envoyer({ video })} />}
        {feuille === "tele" && <FeuilleTele apercu={apercu} onFermer={() => setFeuille(null)} onMettre={(t) => void envoyer({ tele: t })} />}
        {feuille === "etiquette" && <FeuilleEtiquette actuelle={bande.etiquette} occupe={envoi} onChoisir={(e) => void changerEtiquette(e)} />}
        {erreur && (
          <p className="sbd-erreur" role="alert">
            {erreur}
          </p>
        )}
        <div className="sbd-outils">
          <span className="sbd-outil sbd-talkie">
            <BoutonMicro prenom="ta bande" desactive={envoi} onDebut={() => setErreur("")} onNiveau={() => undefined} onFin={(f) => void finMicro(f)} />
            <span aria-hidden="true">{PS.talkie}</span>
          </span>
          {(
            [
              ["video", "🎭", PS.video],
              ["gestes", "🙌", PS.geste],
              ["meme", "🖼️", PS.meme],
              ["tele", "📺", PS.tele],
            ] as const
          ).map(([k, e, nom]) => (
            <button key={k} type="button" className={`sbd-outil${feuille === k ? " actif" : ""}`} onClick={() => setFeuille((x) => (x === k ? null : k))} aria-expanded={feuille === k}>
              <span aria-hidden="true">{e}</span>
              {nom}
            </button>
          ))}
        </div>
        <form
          className="sbd-ecrire"
          onSubmit={(e) => {
            e.preventDefault();
            if (texte.trim()) void envoyer({ texte: texte.trim() });
          }}
        >
          <label htmlFor="sbd-champ" className="sbd-cache">
            {PS.ecrire}
          </label>
          <input id="sbd-champ" value={texte} maxLength={90} onChange={(e) => setTexte(e.target.value)} onFocus={() => setFeuille(null)} placeholder={PS.ecrire} enterKeyHint="send" autoComplete="off" />
          <button type="submit" className="sbd-envoyer" aria-label={PS.envoyer} disabled={envoi || !texte.trim()}>
            ➤
          </button>
        </form>
      </div>
      {grand && <EnGrand video={grand.video} tele={grand.tele} onFermer={() => setGrand(null)} />}
      {toast && (
        <span className="gbd-toast" role="status">
          {toast}
        </span>
      )}
      {generique && <GeneriqueBande plan={generique} passion={passionDuGenerique(bande.passion)} onFin={finGenerique} />}
      <style>{STYLES_SALON_BANDE + STYLES_SALON_BANDE_OUTILS + STYLES_GENERIQUE}</style>
    </div>
  );
}

/**
 * 🔥 Ma bande dans la liste de Messages (« la bande est une conversation comme les autres ») : ses têtes, son dernier
 * message, ce que je n'ai pas lu ; un toucher ouvre son salon. Rien tant que je n'ai pas dit oui à une bande.
 */
export function LigneBandeMessages({ visible }: { visible: boolean }) {
  const [l, setL] = useState<LigneBande | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const charger = useCallback(() => {
    void fetch(`${ROUTE}?ligne-bande=1`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { ligne?: LigneBande | null } | null) => {
        if (j) setL(j.ligne ?? null);
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (visible && !ouvert) charger();
  }, [visible, ouvert, charger]);
  if (!l) return null;
  const autres = l.bande.membres.filter((m) => !m.moi && !m.parti);
  return (
    <li data-ligne-bande>
      <button type="button" className={`cm-ligne${l.nonLus ? " chaud" : ""}`} onClick={() => setOuvert(true)} aria-label={PS.titre}>
        <span className="sbd-avatar" aria-hidden="true">
          {autres.slice(0, 4).map((m) =>
            m.figurine ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={m.q} src={m.figurine} alt="" />
            ) : (
              <i key={m.q} />
            ),
          )}
        </span>
        <span className="cm-texte">
          <b>{PS.dansMessages}</b>
          <span>{l.dernier ? `${l.dernier.prenom} : ${l.dernier.texte}` : autres.map((m) => m.prenom).join(", ")}</span>
        </span>
        <span className="cm-cote">
          {l.dernier && <time dateTime={new Date(l.dernier.le).toISOString()}>{heure(l.dernier.le)}</time>}
          {l.nonLus > 0 && <i className="cm-non-lus">{l.nonLus > 9 ? "9+" : l.nonLus}</i>}
        </span>
      </button>
      {ouvert && (
        <SalonBande
          bande={l.bande}
          onFermer={() => setOuvert(false)}
          onQuitter={() => {
            void fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "bande", bande: l.bande.id, reponse: "quitter" }) }).catch(() => null);
            setOuvert(false);
            setL(null);
          }}
        />
      )}
      <style>{STYLES_LIGNE_BANDE}</style>
    </li>
  );
}

export const STYLES_LIGNE_BANDE = `
.sbd-avatar{position:relative;display:grid;grid-template-columns:1fr 1fr;width:56px;height:56px;border-radius:50%;overflow:hidden;background:#3a2430;box-shadow:0 0 0 2px #ff2e5a,0 0 14px rgba(255,46,90,.5)}
.sbd-avatar img,.sbd-avatar i{width:100%;height:100%;object-fit:cover;object-position:50% 14%;background:#3a2430}
`;

export const STYLES_SALON_BANDE = `
.sbd{position:fixed;inset:0;z-index:61;display:flex;flex-direction:column;background:#120a0c;color:#fff}
.sbd-tete{position:relative;flex:none;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 10px;background:rgba(20,10,14,.96);border-bottom:1px solid rgba(255,255,255,.08)}
.sbd-retour{width:40px;height:44px;border:0;background:none;color:#fff;font-size:28px;cursor:pointer}
.sbd-pile{display:flex;flex:none}
.sbd-pile img,.sbd-pile i{width:24px;height:24px;margin-left:-9px;border:2px solid #140a0e;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a2430}
.sbd-pile img:first-child,.sbd-pile i:first-child{margin-left:0}
.sbd-titre{flex:1;min-width:0}
.sbd-titre b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbd-titre span{display:block;color:#c9b8bd;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbd-plus{flex:none;width:40px;height:40px;border:0;border-radius:20px;background:rgba(255,255,255,.08);color:#fff;font-size:18px;font-weight:900;cursor:pointer}
.sbd-menu{position:absolute;right:12px;top:calc(100% - 4px);z-index:2;padding:6px;border:1px solid rgba(255,255,255,.14);border-radius:14px;background:#24141a;box-shadow:0 12px 30px rgba(0,0,0,.5)}
.sbd-menu button{min-height:44px;padding:0 14px;border:0;background:none;color:#ffb3c4;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.sbd-salon{position:relative;flex:none;height:196px;overflow:hidden;background:linear-gradient(180deg,#3b2230 0%,#2c1822 58%,#4a2a1c 58%,#3a1f14 100%);transition:height .45s ease}
.sbd-salon.grand{flex:1;height:auto}
.sbd-tele{position:absolute;left:50%;top:12px;width:90px;height:54px;margin-left:-45px;padding:0;border:4px solid #5a3442;border-radius:8px;background:linear-gradient(180deg,#ffcf8a,#ff8f6b 70%,#b85a6a) center/cover no-repeat;box-shadow:0 0 30px rgba(255,180,110,.4);cursor:pointer}
.sbd-tele.allumee{box-shadow:0 0 34px rgba(140,190,255,.55)}
.sbd-tele i{display:grid;place-items:center;width:100%;height:100%;font-style:normal;font-size:14px;text-shadow:0 1px 4px #000}
.sbd-salon.grand .sbd-tele{width:150px;height:88px;margin-left:-75px;top:18px}
.sbd-mur{position:absolute;top:120px;z-index:1}
.sbd-mur.g{left:12px}
.sbd-mur.d{right:12px;transform:rotate(-2deg)}
.sbd-assis{position:absolute;bottom:8px;width:70px;margin-left:-35px;display:flex;flex-direction:column;align-items:center;animation:sbd-respire 3s ease-in-out infinite;transition:opacity .6s}
.sbd-assis.absent{opacity:.45;filter:grayscale(.6)}
.sbd-rond{position:relative;z-index:2;border-radius:50%;overflow:hidden;background:#3a2430;transition:width .45s,height .45s}
.sbd-rond img{width:100%;height:100%;object-fit:cover;object-position:50% 14%;transform:scale(1.14)}
.sbd-rond i{display:block;width:100%;height:100%}
.sbd-corps{margin-top:-6px;border-radius:18px 18px 6px 6px;transition:width .45s,height .45s}
.sbd-pouf{width:64px;height:20px;margin-top:-10px;border-radius:10px;background:#6b2a3c}
.sbd-nom{margin-top:2px;font-size:11px;font-weight:800;text-shadow:0 1px 3px #000;white-space:nowrap}
.sbd-bulle{position:absolute;bottom:calc(100% + 4px);left:50%;z-index:3;max-width:150px;padding:6px 10px;border-radius:14px 14px 14px 4px;background:#fff;color:#1a0d12;font-size:12.5px;font-weight:700;line-height:1.25;transform:translateX(-30%);box-shadow:0 6px 16px rgba(0,0,0,.4);animation:sbd-bulle .4s ease-out,sbd-penche 2.6s ease-in-out .4s infinite;width:max-content;overflow-wrap:anywhere}
.sbd-bulle.g{transform:translateX(-20%)}
.sbd-bulle.d{transform:translateX(-80%);border-radius:14px 14px 4px 14px}
.sbd-envol{position:absolute;bottom:100%;left:50%;z-index:3;margin-left:-14px;font-size:28px;animation:sbd-envol 2.2s ease-out infinite}
.sbd-barre{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:0;border-top:1px solid rgba(255,255,255,.1);background:#1c1015;color:#fff;font:inherit;font-size:12.5px;font-weight:700;text-align:left;cursor:pointer}
.sbd-barre span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sbd-barre b{flex:none;color:#ff7aa8}
.sbd-fil{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:8px 12px 10px;background:#160c10}
.sbd-absence{align-self:center;margin:2px 0;padding:7px 12px;border:1px solid rgba(255,138,61,.45);border-radius:14px;background:rgba(255,138,61,.14);color:#ffd2b0;font-size:12px;font-weight:700}
.sbd-vide{margin:auto;padding:20px;text-align:center;color:#c9b8bd;font-size:13px}
.sbd-nouveau{display:flex;align-items:center;gap:8px;margin:4px 0 8px;color:#ff7aa8;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;scroll-margin-top:8px}
.sbd-nouveau span{flex:1;height:1px;background:rgba(255,122,168,.5)}
.sbd-msg{display:flex;align-items:flex-end;gap:8px}
.sbd-msg.mien{flex-direction:row-reverse}
.sbd-msg > img,.sbd-msg > i{flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a2430}
.sbd-msg > div{display:flex;flex-direction:column;align-items:flex-start;max-width:min(262px,72vw)}
.sbd-msg.mien > div{align-items:flex-end}
.sbd-qui{margin:0 6px 2px;color:#a8959b;font-size:10.5px}
.sbd-texte{padding:8px 12px;border-radius:16px 16px 16px 4px;background:rgba(255,255,255,.09);font-size:13.5px;line-height:1.35;overflow-wrap:anywhere}
.sbd-msg.mien .sbd-texte{border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#FF2E9A,#c2207a)}
.sbd-geste{padding:4px 12px;border-radius:16px;background:rgba(255,255,255,.06);font-size:28px;line-height:1.2}
.sbd-geste small{color:#c9b8bd;font-size:11px;vertical-align:middle}
.sbd-bas{position:relative;flex:none;padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.08);background:#120a0c}
.sbd-gestes{display:flex;justify-content:space-between;gap:6px;margin-bottom:8px}
.sbd-gestes button{flex:1;min-height:46px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.06);font-size:22px;cursor:pointer}
.sbd-erreur{margin:0 0 6px;text-align:center;color:#ffb3c4;font-size:12.5px}
.sbd-outils{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:8px}
.sbd-ecrire{position:relative;display:flex;align-items:center;gap:8px}
.sbd-talkie{position:relative;padding:0;overflow:visible}
.sbd-talkie .sd-micro{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;border-radius:12px;background:transparent;display:grid;place-items:start center;padding-top:5px;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;transition:transform .15s,background .15s}
.sbd-talkie .sd-micro svg{width:18px;height:18px}
.sbd-talkie .sd-micro.actif{transform:scale(1.15);background:#ff3b5c;box-shadow:0 0 0 8px rgba(255,59,92,.2)}
.sbd-outil.sbd-talkie > span{position:absolute;left:0;right:0;bottom:5px;text-align:center;font-size:10.5px;pointer-events:none}
.sbd-bas .sd-enreg{position:absolute;left:10px;right:10px;bottom:calc(100% + 6px);z-index:3;height:44px;box-sizing:border-box;border-radius:22px;background:#170816;display:flex;align-items:center;gap:9px;padding:0 14px;box-shadow:inset 0 0 0 1.5px rgba(255,90,110,.7);transform:translateX(var(--dx,0px))}
.sbd-bas .sd-pt-rouge{width:10px;height:10px;border-radius:50%;background:#ff3b5c;flex:none;animation:sbd-clignote 1s steps(2) infinite}
.sbd-bas .sd-enreg b{flex:none;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.sbd-bas .sd-enreg canvas{flex:1;min-width:0;height:26px}
.sbd-bas .sd-glisse{flex:none;color:#c08fb0;font-size:11px;font-weight:600;white-space:nowrap}
@keyframes sbd-clignote{50%{opacity:0}}
.sbd-outil{display:grid;place-items:center;align-content:center;height:46px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:10.5px;font-weight:700;cursor:pointer}
.sbd-outil span{font-size:16px}
.sbd-outil.actif{border-color:#FF2E9A;background:rgba(255,46,154,.16)}
.sbd-ecrire input{flex:1;min-width:0;height:44px;box-sizing:border-box;padding:0 16px;border:1px solid rgba(255,255,255,.15);border-radius:22px;background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:16px}
.sbd-envoyer{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:linear-gradient(140deg,#FF2E9A,#ff8a3d);color:#fff;font-size:17px;font-weight:900;cursor:pointer}
.sbd-envoyer:disabled{opacity:.5;cursor:default}
.sbd-cache{position:absolute;left:-9999px}
@keyframes sbd-envol{0%{transform:translateY(8px) scale(.6);opacity:0}20%{opacity:1;transform:translateY(0) scale(1.1)}100%{transform:translateY(-30px) scale(1);opacity:0}}
@keyframes sbd-bulle{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
@keyframes sbd-penche{0%,100%{rotate:-2deg}50%{rotate:2deg}}
@keyframes sbd-respire{0%,100%{translate:0 0}50%{translate:0 -2px}}
@media (prefers-reduced-motion:reduce){.sbd *{animation:none!important}}
`;
