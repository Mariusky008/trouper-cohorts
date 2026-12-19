"use client";

/**
 * 📤 PARTAGER MON POST HORS DE CLIKME (lot AM6, `docs/univers/inviter-ajouter-partager.md`, maquette validée le 17 décembre
 * 2026, écran 7). Seulement MES posts avec une photo, avec MA phrase : les réponses des autres restent dans ClikMe.
 *
 * La feuille garde le partage (`POST /api/direct/partage-post` : le lien `/post/<id>`), fabrique pendant qu'on regarde la
 * vidéo de 8 s (`video-du-post.ts`, sur le téléphone), puis : WhatsApp (le lien : son aperçu est ma photo, ma figurine et
 * « TA PLACE ? »), 📲 Story (la vidéo, par la feuille de partage du téléphone), ⬇︎ Garder (la vidéo enregistrée), 🔗 Copier.
 * 💬 (lot F5, 19 décembre 2026) « Avec la conversation » : les réponses publiques entrent dans la vidéo et la page, avec le
 * prénom de qui a dit oui, une silhouette sans texte pour les autres ; rien de privé, jamais un 15-17 ans.
 */
import { useEffect, useState } from "react";
import { PHRASES_PARTAGE as P, lienPartage, type MessagePartage } from "@/lib/direct/amis";
import { lienWhatsApp } from "@/lib/direct/carnet-proches";
import type { PhotoVue } from "@/lib/direct/photo-commentee";
import { Feuille } from "../ma-figurine";
import { fabriquerVideoDuPost, formatVideoPost } from "./video-du-post";

const POLICE = `Bangers,"Comic Neue",system-ui,sans-serif`;

/** Ce post se partage-t-il hors de ClikMe ? (le serveur vérifie aussi) */
export const postPartageable = (p: PhotoVue) => p.moi && Boolean(p.photo) && !p.sans && !p.extrait && Boolean(p.texte.trim()) && !p.commentaires.some((c) => c.mise);

type Video = "prepare" | "impossible" | { fichier: File; url: string };

export function PartagerPost({ p, onFermer }: { p: PhotoVue | null; onFermer: () => void }) {
  return (
    <Feuille ouverte={Boolean(p)} onFermer={onFermer} titre={P.titre} className="pcm-feuille">
      {p && <Contenu key={p.id} p={p} />}
    </Feuille>
  );
}

function Contenu({ p }: { p: PhotoVue }) {
  const [id, setId] = useState("");
  const [erreur, setErreur] = useState("");
  const [video, setVideo] = useState<Video>("prepare");
  const [note, setNote] = useState("");
  // 💬 (F5) avec la conversation : seulement s'il y a des réponses publiques des autres
  const aUneConversation = p.commentaires.some((c) => !c.moi && !c.prive && !c.mise);
  const [avec, setAvec] = useState(false);
  const [conversation, setConversation] = useState<MessagePartage[]>([]);
  const [change, setChange] = useState(false);
  async function basculer(oui: boolean) {
    if (!id || change) return;
    setChange(true);
    setNote("");
    const r = await fetch("/api/direct/partage-post", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, conversation: oui }) }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { conversation?: MessagePartage[]; error?: string };
    setChange(false);
    if (!r?.ok) return setNote(j.error || P.reseau);
    setAvec(oui);
    setVideo("prepare");
    setConversation(oui ? (j.conversation ?? []) : []);
  }

  // le partage gardé (une seule fois par ouverture)
  useEffect(() => {
    let fini = false;
    void (async () => {
      const r = await fetch("/api/direct/partage-post", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: p.id }) }).catch(() => null);
      const j = ((await r?.json().catch(() => null)) ?? {}) as { id?: string; error?: string };
      if (fini) return;
      if (!r?.ok || !j.id) return setErreur(j.error || P.reseau);
      setId(j.id);
    })();
    return () => {
      fini = true;
    };
  }, [p.id]);

  // la vidéo de 8 s, faite sur le téléphone pendant qu'on regarde
  useEffect(() => {
    if (!id) return;
    let fini = false;
    let url = "";
    void (async () => {
      const f = formatVideoPost() ? await fabriquerVideoDuPost({ id, texte: p.texte, police: POLICE, conversation }).catch(() => null) : null;
      if (fini) return;
      if (!f) return setVideo("impossible");
      url = URL.createObjectURL(f);
      setVideo({ fichier: f, url });
    })();
    return () => {
      fini = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, p.texte, conversation]);

  const lien = id && typeof window !== "undefined" ? lienPartage(window.location.origin, id) : "";
  const texte = P.texte(p.prenom);
  const pret = typeof video === "object" ? video : null;

  const garder = (f: { fichier: File; url: string }) => {
    const a = document.createElement("a");
    a.href = f.url;
    a.download = f.fichier.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  async function story() {
    if (!pret) return;
    try {
      if (navigator.canShare?.({ files: [pret.fichier] })) return void (await navigator.share({ files: [pret.fichier], text: `${texte} ${lien}` }));
    } catch {
      return; /* (la feuille fermée sans rien choisir) */
    }
    garder(pret);
    setNote("Ta vidéo est enregistrée : ajoute-la à ta story depuis tes fichiers.");
  }
  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      setNote(P.copie);
    } catch {
      setNote(lien);
    }
  }

  return (
    <div className="pst-feuille" data-partager-post>
      <h3 className="tf-feuille-titre">{P.titre}</h3>
      <p className="pcm-aide">{avec ? P.chapoConversation : P.chapo}</p>
      {aUneConversation && (
        <label className="pst-conversation" data-avec-conversation>
          <input type="checkbox" checked={avec} disabled={!id || change} onChange={(e) => void basculer(e.target.checked)} />
          <span>
            <b>{P.avecConversation}</b>
            <small>{P.avecConversationDit}</small>
          </span>
        </label>
      )}
      <div className="pst-apercu">
        {pret ? (
          <video src={pret.url} autoPlay muted loop playsInline data-video-prete />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.photo} alt="" />
        )}
      </div>
      {erreur ? (
        <p className="pcm-erreur" role="alert">
          {erreur}
        </p>
      ) : (
        <>
          <p className="pcm-aide" data-etat-video>
            {!id || video === "prepare" ? P.prepare : video === "impossible" ? P.sansVideo : P.prete}
          </p>
          <div className="pst-boutons">
            <a className={`pst-bouton wa${lien ? "" : " off"}`} href={lien ? lienWhatsApp(texte, lien) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!lien} data-whatsapp>
              {P.whatsapp}
            </a>
            <button type="button" className="pst-bouton" onClick={() => void story()} disabled={!pret} data-story>
              {P.story}
            </button>
            <button type="button" className="pst-bouton" onClick={() => pret && garder(pret)} disabled={!pret} data-garder>
              {P.garder}
            </button>
            <button type="button" className="pst-bouton" onClick={() => void copier()} disabled={!lien} data-copier>
              {P.copier}
            </button>
          </div>
          {note && (
            <p className="pcm-aide" role="status">
              {note}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export const CSS_PARTAGER_POST = `
.pst-feuille{display:flex;flex-direction:column;gap:10px}
.pst-apercu{align-self:center;width:min(220px,60vw);aspect-ratio:9/16;border-radius:18px;overflow:hidden;background:#000;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.pst-apercu video,.pst-apercu img{display:block;width:100%;height:100%;object-fit:cover}
.pst-conversation{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.07);cursor:pointer}
.pst-conversation input{width:22px;height:22px;margin:2px 0 0;accent-color:#ff2e9a;flex:none}
.pst-conversation span{display:flex;flex-direction:column;gap:2px}
.pst-conversation small{opacity:.75;font-size:12.5px;line-height:1.35}
.pst-boutons{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pst-bouton{display:flex;align-items:center;justify-content:center;min-height:48px;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-weight:800;text-decoration:none;cursor:pointer}
.pst-bouton.wa{background:#25D366;color:#06210f}
.pst-bouton:disabled,.pst-bouton.off{opacity:.45;pointer-events:none}
.pst-bouton:focus-visible{outline:3px solid #fff;outline-offset:2px}
`;
