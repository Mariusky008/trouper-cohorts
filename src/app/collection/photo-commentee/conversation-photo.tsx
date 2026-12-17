"use client";

/**
 * 💬 MESSAGES AU FORMAT PHOTO (lot PC10 ; `docs/univers/figurines-photo.md` § 11, écrans 14 et 15 de la maquette validée).
 *
 * Vous deux assis sur le bord bas de VOTRE photo ; la dernière phrase de chacun en bulle au-dessus de sa figurine ; les
 * messages écrits restent en dessous pour s'y retrouver. Outils allégés : 😂 Réagir (mon attitude), 💌 Un geste, 🎙️ Ma voix
 * (le talkie de la pièce), 🖼️ Notre photo. La pièce en 3D reste derrière un bouton : rien n'est effacé.
 * Les messages sont ceux de la conversation (`/api/direct/proches`) ; la photo et les figurines viennent de `?duo=`.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Fil, MessageFil, ProcheVivant } from "@/lib/direct/talkie";
import { ATTITUDES, BONUS_JOURS, FACE_A_FACE_MESSAGES, FONDS_DUO, FOND_BONUS, FONDS_SANS, GESTES_DUO, PHRASES_DUO as D, REAGIR, fondDuoCss, joursSurSept, type FondDuoChoisi, type NotreDuo, type Rush, type Souvenirs } from "@/lib/direct/photo-commentee";
import { GESTES } from "@/lib/direct/salon";
import { Feuille } from "../ma-figurine";
import { FigurineAuBord, appeler, photoReduite } from "./fil-photos";

const PROCHES = "/api/direct/proches";
const ATTITUDE_MS = 4500;

async function poster<T>(corps: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const r = await fetch(PROCHES, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? j : ({ ...j, error: j.error || "Ça n’a pas marché : réessaie." } as T & { error?: string });
  } catch {
    return { error: "Pas de réseau : réessaie dans un instant." } as T & { error?: string };
  }
}

/** Ce qu'on lit d'un message dans la liste : son texte, ou ce qu'il est (un vocal, une photo…). */
export function texteDuMessage(m: MessageFil): string {
  if (m.genre === "ecrit") return m.texte ?? "";
  if (m.genre === "photo") return D.photoMsg;
  if (m.genre === "video") return D.videoMsg;
  if (m.genre === "fichier") return D.fichierMsg;
  if (m.genre === "meme") return D.memeMsg;
  const dit = m.repliques?.map((r) => r.texte).filter(Boolean).join(" ");
  return dit ? `🎙️ « ${dit} »` : D.vocal(m.duree);
}

type Ligne = { id: string; moi: boolean; texte: string; geste?: boolean };

export function ConversationPhoto({ cle, onFermer, onPiece }: { cle: string; onFermer: () => void; onPiece: (parler: boolean) => void }) {
  const [fil, setFil] = useState<Fil | null>(null);
  const [duo, setDuo] = useState<NotreDuo | null>(null);
  const [erreur, setErreur] = useState("");
  const [texte, setTexte] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [plateau, setPlateau] = useState<"" | "reagir" | "geste">("");
  const [attitude, setAttitude] = useState<{ cle: string; rush: Rush } | null>(null);
  const [locales, setLocales] = useState<Ligne[]>([]);
  const [tout, setTout] = useState(false);
  const [photoOuverte, setPhotoOuverte] = useState(false);
  const [souvenirsOuverts, setSouvenirsOuverts] = useState(false);
  const [choisie, setChoisie] = useState("");
  const [tour, setTour] = useState(0);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bas = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let fini = false;
    void Promise.all([
      fetch(`${PROCHES}?fil=${encodeURIComponent(cle)}`, { cache: "no-store" }).then((r) => r.json().catch(() => ({}))) as Promise<{ fil?: Fil; error?: string }>,
      fetch(`/api/direct/photo-commentee?duo=${encodeURIComponent(cle)}`, { cache: "no-store" }).then((r) => r.json().catch(() => ({}))) as Promise<{ duo?: NotreDuo; error?: string }>,
    ])
      .then(([f, d]) => {
        if (fini) return;
        if (!f.fil) return setErreur(f.error || "Cette conversation ne s’ouvre pas. Réessaie.");
        setFil(f.fil);
        setDuo(d.duo ?? null);
      })
      .catch(() => !fini && setErreur("Cette conversation ne s’ouvre pas. Réessaie."));
    return () => {
      fini = true;
    };
  }, [cle, tour]);
  useEffect(() => () => { if (minuterie.current) clearTimeout(minuterie.current); }, []);
  useEffect(() => {
    bas.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [fil?.messages.length, locales.length, tout]);

  const messages = fil?.messages ?? [];
  const lignes: Ligne[] = [...messages.map((m) => ({ id: m.id, moi: m.moi, texte: texteDuMessage(m) })), ...locales];
  const visibles = tout ? lignes : lignes.slice(-6);
  const dernier = (moi: boolean) => [...messages].reverse().find((m) => m.moi === moi);
  const sonMot = dernier(false);
  const monMot = dernier(true);
  const prenom = duo?.prenom || fil?.lui.prenom || "";
  const flamme = joursSurSept(messages);
  // 👥 (lot PC9) au deuxième échange, face à face : chacun au bout de la photo, de profil, tourné vers l'autre (si nos deux
  // rushes de profil sont tournés ; ils sont demandés à ce moment-là, et on reste côte à côte en attendant)
  const echange = messages.filter((m) => m.moi).length >= FACE_A_FACE_MESSAGES && messages.filter((m) => !m.moi).length >= FACE_A_FACE_MESSAGES;
  const faceAFace = echange && Boolean(duo?.profil?.lui && duo?.profil?.moi);
  const profilDemande = useRef(false);
  useEffect(() => {
    if (!echange || !duo || !fil || profilDemande.current || (duo.profil?.lui && duo.profil?.moi)) return;
    profilDemande.current = true;
    void appeler({ action: "face-a-face", cle: fil.cle }).catch(() => undefined);
  }, [echange, duo, fil]);

  const envoyer = async () => {
    const t = texte.trim();
    if (!t || occupe || !fil) return;
    setOccupe(true);
    setErreur("");
    const r = await poster<{ message?: MessageFil }>({ action: "ecrire", cle: fil.cle, texte: t });
    setOccupe(false);
    if (!r.message) return setErreur(r.error || "Le message n’est pas parti.");
    setTexte("");
    setFil((f) => (f ? { ...f, messages: [...f.messages, r.message as MessageFil] } : f));
  };
  const reagir = async (a: { cle: string; rush: Rush }) => {
    setPlateau("");
    setAttitude(a);
    if (minuterie.current) clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => setAttitude(null), ATTITUDE_MS);
    const nom = ATTITUDES.find((x) => x.cle === a.cle)?.nom ?? a.cle;
    if (!sonMot || !fil) return;
    const r = await poster<{ geste?: unknown }>({ action: "geste", cle: fil.cle, type: "reaction", quoi: REAGIR[a.cle] ?? "applaudir", message: sonMot.id });
    if (r.error) return setErreur(r.error);
    setLocales((l) => [...l, { id: `r${Date.now()}`, moi: true, texte: `${ATTITUDES.find((x) => x.cle === a.cle)?.e ?? ""} ${D.reactionPartie(nom)}`, geste: true }]);
  };
  const geste = async (g: (typeof GESTES)[number]) => {
    setPlateau("");
    if (!fil) return;
    const r = await poster<{ geste?: unknown }>({ action: "geste", cle: fil.cle, type: "geste", quoi: g.cle });
    if (r.error) return setErreur(r.error);
    setLocales((l) => [...l, { id: `g${Date.now()}`, moi: true, texte: `${g.e} ${D.gesteParti}`, geste: true }]);
  };
  const recharger = useCallback(() => setTour((t) => t + 1), []);
  // 📌 (lot PC10c) épingler un message dans nos souvenirs
  const epingles = new Set((duo?.souvenirs.epingles ?? []).map((e) => e.id));
  const epingler = async (id: string, oui: boolean) => {
    setChoisie("");
    const r = await appeler<{ ok?: true }>({ action: "epingler", cle, message: id, oui });
    if (!r.ok) return setErreur(r.error || "Ça n'a pas marché : réessaie.");
    recharger();
  };
  const ecrits = new Set(messages.map((m) => m.id));

  const gestes = GESTES.filter((g) => (GESTES_DUO as readonly string[]).includes(g.cle));
  const aChange = duo?.change && !duo.change.moi && duo.change.recent;

  return (
    <div className="dpc" role="dialog" aria-modal="true" aria-label={prenom ? D.titre(prenom) : "Ta conversation"}>
      <header className="dpc-haut">
        <button type="button" className="dpc-rond" onClick={onFermer} aria-label="Retour">
          ‹
        </button>
        <div className="dpc-qui">
          <b>{prenom}</b>
          {flamme > 0 && <small>{D.flamme(flamme)}</small>}
        </div>
        <button type="button" className="dpc-discret" onClick={() => onPiece(false)}>
          {D.piece}
        </button>
      </header>
      {aChange && duo?.change && <p className="dpc-info">🖼️ {D.aChange(duo.change.prenom)}</p>}
      {!fil && !erreur && <p className="dpc-info">…</p>}
      {fil && (
        <>
          <div className={`dpc-photo${duo?.photo ? "" : " sans"}`}>
            {duo?.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="dpc-img" src={duo.photo} alt={`Votre photo, à ${prenom} et toi`} />
            ) : duo?.fond ? (
              <FondDuo f={duo.fond} />
            ) : (
              <button type="button" className="dpc-sans" onClick={() => setPhotoOuverte(true)}>
                {D.sansPhoto}
              </button>
            )}
            {duo?.ici && <span className="dpc-ici">{duo.ici.moi ? D.iciMoi : D.iciPris(duo.ici.prenom)}</span>}
            {sonMot && <p className="dpc-bulle lui">{texteDuMessage(sonMot)}</p>}
            {monMot && !attitude && <p className="dpc-bulle moi">{texteDuMessage(monMot)}</p>}
            {duo && (faceAFace ? <FigurineAuBord f={duo.lui} cote="gauche" largeur="32%" rush={duo.profil.lui} pose="profil" /> : <FigurineAuBord f={duo.lui} cote="gauche" largeur="32%" />)}
            {duo && (
              <FigurineAuBord
                key={attitude?.cle ?? (faceAFace ? "profil" : "assis")}
                f={duo.moi}
                cote="droite"
                largeur="32%"
                rush={attitude?.rush ?? (faceAFace ? duo.profil.moi : null)}
                pose={attitude ? "debout" : faceAFace ? "profil" : "debout"}
              />
            )}
          </div>
          <ol className="dpc-liste" ref={bas} aria-label="Vos messages">
            {!lignes.length && <li className="dpc-geste">{D.vide(prenom)}</li>}
            {visibles.map((l) => {
              const epinglable = !l.geste && ecrits.has(l.id);
              return (
                <li key={l.id} className={l.geste ? "dpc-geste" : l.moi ? "dpc-moi" : "dpc-lui"}>
                  {epinglable ? (
                    <button type="button" className="dpc-ligne" onClick={() => setChoisie(choisie === l.id ? "" : l.id)} aria-expanded={choisie === l.id}>
                      {epingles.has(l.id) && <span aria-label={D.epingle}>📌 </span>}
                      {l.texte}
                    </button>
                  ) : (
                    l.texte
                  )}
                  {choisie === l.id && (
                    <button type="button" className="dpc-epingler" onClick={() => void epingler(l.id, !epingles.has(l.id))}>
                      {epingles.has(l.id) ? D.desepingler : D.epingler}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          {plateau === "reagir" && (
            <div className="dpc-plateau" role="group" aria-label="Réagir">
              {duo?.attitudes.length ? (
                duo.attitudes.map((a) => {
                  const x = ATTITUDES.find((y) => y.cle === a.cle);
                  return (
                    <button key={a.cle} type="button" className="dpc-puce" onClick={() => void reagir(a)}>
                      {x?.e} {x?.nom}
                    </button>
                  );
                })
              ) : (
                <p className="dpc-info">{D.pasDAttitude}</p>
              )}
            </div>
          )}
          {plateau === "geste" && (
            <div className="dpc-plateau" role="group" aria-label="Un geste">
              {gestes.map((g) => (
                <button key={g.cle} type="button" className="dpc-puce" onClick={() => void geste(g)}>
                  {g.e} {g.nom}
                </button>
              ))}
            </div>
          )}
          <div className="dpc-outils">
            <button type="button" className={plateau === "reagir" ? "on" : ""} onClick={() => setPlateau(plateau === "reagir" ? "" : "reagir")}>
              {D.reagir}
            </button>
            <button type="button" className={plateau === "geste" ? "on" : ""} onClick={() => setPlateau(plateau === "geste" ? "" : "geste")}>
              {D.geste}
            </button>
            <button type="button" onClick={() => onPiece(true)}>
              {D.voix}
            </button>
            <button type="button" onClick={() => setPhotoOuverte(true)}>
              {D.notrePhoto}
            </button>
          </div>
          <form
            className="dpc-ecrire"
            onSubmit={(e) => {
              e.preventDefault();
              void envoyer();
            }}
          >
            <input value={texte} onChange={(e) => setTexte(e.target.value.slice(0, 1000))} placeholder={D.ecrire(prenom)} aria-label={D.ecrire(prenom)} enterKeyHint="send" />
            <button type="submit" disabled={!texte.trim() || occupe} aria-label={D.envoyer}>
              ➤
            </button>
          </form>
          <div className="dpc-bas">
            {lignes.length > 6 && (
              <button type="button" className="dpc-discret" onClick={() => setTout(!tout)}>
                {tout ? "Moins" : D.toute}
              </button>
            )}
            <button type="button" className="dpc-discret" onClick={() => setSouvenirsOuverts(true)}>
              {D.souvenirs}
            </button>
          </div>
        </>
      )}
      {erreur && (
        <p className="dpc-erreur" role="alert">
          {erreur}
        </p>
      )}
      <NotrePhoto ouverte={photoOuverte} cle={cle} prenom={prenom} choix={duo?.choix ?? []} bonus={duo?.bonus ?? false} flamme={flamme} onFermer={() => setPhotoOuverte(false)} onChangee={recharger} />
      <NosSouvenirs ouverte={souvenirsOuverts} cle={cle} prenom={prenom} souvenirs={duo?.souvenirs ?? null} onFermer={() => setSouvenirsOuverts(false)} onChangee={recharger} onRetirer={(id) => void epingler(id, false)} />
    </div>
  );
}

/** (écran 15) Changer votre photo : une de vos photos commentées, ou une nouvelle. */
function NotrePhoto({ ouverte, cle, prenom, choix, bonus, flamme, onFermer, onChangee }: { ouverte: boolean; cle: string; prenom: string; choix: { id: string; url: string }[]; bonus: boolean; flamme: number; onFermer: () => void; onChangee: () => void }) {
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const fichier = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const fonds: FondDuoChoisi[] = [...FONDS_DUO, ...(bonus ? [FOND_BONUS] : [])].map((fond) => ({ fond, variante: 0 }));
  // (🎲 un tirage qui change à chaque fois : une autre famille, une autre variante)
  const [tirage, setTirage] = useState(1);
  const auHasard = () => {
    const f = fonds[(tirage * 3) % fonds.length];
    setTirage(tirage + 1);
    void changer({ fond: f.fond, variante: ((tirage * 7) % 19) + 1 });
  };
  const prendre = async (f: File | undefined, ici: boolean) => {
    if (!f) return;
    const url = await photoReduite(f);
    if (!url) return setErreur("Cette photo ne passe pas. Choisis-en une autre.");
    await changer({ photo: url, ...(ici ? { ici: true } : {}) });
  };
  const changer = async (corps: Record<string, unknown>) => {
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ ok?: true }>({ action: "notre-photo", cle, ...corps });
    setOccupe(false);
    if (!r.ok) return setErreur(r.error || "La photo n'est pas partie.");
    onChangee();
    onFermer();
  };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={D.photoTitre(prenom)} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{D.photoTitre(prenom)}</h3>
      <p className="dpc-sous">{D.vosPhotos}</p>
      <p className="pcm-aide">{choix.length ? D.vosPhotosAide : D.pasDePhotos}</p>
      {choix.length > 0 && (
        <div className="dpc-choix">
          {choix.map((c) => (
            <button key={c.id} type="button" disabled={occupe} onClick={() => void changer({ id: c.id })} aria-label="Prendre cette photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt="" />
            </button>
          ))}
        </div>
      )}
      <button type="button" className="pcm-asseoir fort dpc-nouvelle" disabled={occupe} onClick={() => camera.current?.click()}>
        {D.ici}
      </button>
      <button type="button" className="pcm-asseoir dpc-nouvelle" disabled={occupe} onClick={() => fichier.current?.click()}>
        {D.nouvelle}
      </button>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          void prendre(f, true);
        }}
      />
      <input
        ref={fichier}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          void prendre(f, false);
        }}
      />
      <p className="dpc-sous">{D.unFond}</p>
      <div className="dpc-fonds">
        {fonds.map((f) => (
          <button key={f.fond} type="button" disabled={occupe} onClick={() => void changer({ fond: f.fond, variante: 0 })} aria-label={FONDS_SANS.find((x) => x.cle === f.fond)?.nom ?? f.fond}>
            <FondDuo f={f} />
          </button>
        ))}
        <button type="button" className="dpc-de" disabled={occupe} onClick={auHasard} aria-label={D.fondAuHasard}>
          🎲
        </button>
      </div>
      <div className={`dpc-bonus${bonus ? " ouvert" : ""}`}>
        <b>{D.bonusTitre}</b>
        <span>{bonus ? D.bonusOuvert : D.bonusFerme(Math.min(flamme, BONUS_JOURS - 1))}</span>
      </div>
      <p className="pcm-aide">{D.chacun(prenom)}</p>
      {erreur && (
        <p className="dpc-erreur" role="alert">
          {erreur}
        </p>
      )}
    </Feuille>
  );
}

/** 🎨 (lot PC10c) Notre fond, à la place de la photo (l'animé glisse doucement). */
function FondDuo({ f }: { f: FondDuoChoisi }) {
  return <span className={`dpc-fond${f.fond === FOND_BONUS ? " anime" : ""}`} style={fondDuoCss(f)} aria-hidden />;
}

/** 📌 (lot PC10c) Nos souvenirs : les messages épinglés, et nos photos d'avant (on peut en reprendre une). */
function NosSouvenirs({ ouverte, cle, prenom, souvenirs, onFermer, onChangee, onRetirer }: { ouverte: boolean; cle: string; prenom: string; souvenirs: Souvenirs | null; onFermer: () => void; onChangee: () => void; onRetirer: (id: string) => void }) {
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const reprendre = async (id: string) => {
    setOccupe(true);
    setErreur("");
    const r = await appeler<{ ok?: true }>({ action: "notre-photo", cle, avant: id });
    setOccupe(false);
    if (!r.ok) return setErreur(r.error || "La photo n'est pas revenue.");
    onChangee();
    onFermer();
  };
  const epingles = souvenirs?.epingles ?? [];
  const photos = souvenirs?.photos ?? [];
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={D.souvenirsTitre(prenom)} className="pcm-feuille">
      <h3 className="tf-feuille-titre">{D.souvenirsTitre(prenom)}</h3>
      <p className="dpc-sous">{D.epingles}</p>
      {!epingles.length && <p className="pcm-aide">{D.epinglesVide}</p>}
      <ul className="dpc-souvenirs">
        {epingles.map((e) => (
          <li key={e.id} className={e.moi ? "moi" : ""}>
            <small>{e.moi ? "Toi" : e.prenom || prenom}</small>
            <span>{e.texte}</span>
            <button type="button" className="pcm-lien" onClick={() => onRetirer(e.id)}>
              {D.desepingler}
            </button>
          </li>
        ))}
      </ul>
      <p className="dpc-sous">{D.photosDAvant}</p>
      {!photos.length && <p className="pcm-aide">{D.photosDAvantVide}</p>}
      {photos.length > 0 && (
        <div className="dpc-choix">
          {photos.map((x) => (
            <button key={x.id} type="button" disabled={occupe} onClick={() => void reprendre(x.id)} aria-label={D.reprendre}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.url} alt="" />
            </button>
          ))}
        </div>
      )}
      {erreur && (
        <p className="dpc-erreur" role="alert">
          {erreur}
        </p>
      )}
    </Feuille>
  );
}

/** (lot PC10b, écran 13) Vos conversations : chacune en vignette, vous deux assis sur votre photo, son dernier message. */
export function ConversationsEnVignettes({ proches, ligne, onOuvrir }: { proches: ProcheVivant[]; ligne: (p: ProcheVivant) => string; onOuvrir: (cle: string) => void }) {
  const [photos, setPhotos] = useState<{ moi: string; photos: Record<string, string> } | null>(null);
  const cles = proches.map((p) => p.cle).join(",");
  useEffect(() => {
    if (!cles) return;
    let fini = false;
    fetch(`/api/direct/photo-commentee?duos=${encodeURIComponent(cles)}`, { cache: "no-store" })
      .then((r) => r.json().catch(() => ({})))
      .then((j: { moi?: string; photos?: Record<string, string> }) => !fini && setPhotos({ moi: j.moi ?? "", photos: j.photos ?? {} }))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [cles]);
  return (
    <section className="dpv" aria-label={D.vosConversations}>
      <h2 className="dpv-titre">{D.vosConversations}</h2>
      <p className="dpv-aide">{D.vosConversationsAide}</p>
      <ul className="dpv-liste">
        {proches.map((p) => {
          const photo = photos?.photos[p.cle];
          return (
            <li key={p.cle}>
              <button type="button" className={`dpv-ligne${p.nonLus ? " chaud" : ""}`} onClick={() => onOuvrir(p.cle)} aria-label={D.titre(p.prenom)}>
                <span className={`dpv-vignette${photo ? "" : " sans"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photo && <img className="dpv-photo" src={photo} alt="" />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="dpv-fig lui" src={p.imageHumeur || p.image} alt="" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photos?.moi && <img className="dpv-fig moi" src={photos.moi} alt="" />}
                </span>
                <span className="dpv-texte">
                  <b>
                    {p.prenom}
                    {p.la && <i className="dpv-la"> ● là maintenant</i>}
                  </b>
                  <small>{ligne(p)}</small>
                </span>
                {p.nonLus > 0 && <span className="dpv-pastille">{p.nonLus}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export const STYLES_CONVERSATION_PHOTO = `
.dpv{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}
.dpv-titre{margin:0;font-size:20px;font-weight:900;letter-spacing:-.02em}
.dpv-aide{margin:0;font-size:13px;color:#cdb8a4}
.dpv-liste{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.dpv-ligne{display:flex;align-items:center;gap:12px;width:100%;min-height:84px;padding:8px;border:1px solid rgba(255,196,140,.14);border-radius:18px;background:#1c1411;color:#fff4e6;text-align:left;font:inherit}
.dpv-ligne.chaud{border-color:#ff2e9a}
.dpv-vignette{position:relative;flex:none;width:96px;height:72px;border-radius:12px;overflow:hidden;background:linear-gradient(160deg,#3a2418,#1c1411 60%,#2a1830)}
.dpv-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dpv-fig{position:absolute;bottom:-4px;height:62px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))}
.dpv-fig.lui{left:4px}
.dpv-fig.moi{right:4px}
.dpv-texte{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.dpv-texte b{font-size:16px}
.dpv-la{font-style:normal;font-size:12px;color:#6be38a;font-weight:700}
.dpv-texte small{font-size:13px;color:#cdb8a4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpv-pastille{flex:none;min-width:24px;height:24px;padding:0 6px;border-radius:999px;background:#ff2e9a;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center}
.dpc{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom));background:#120c09;color:#fff4e6;overflow-y:auto}
.dpc-haut{display:flex;align-items:center;gap:10px}
.dpc-rond{width:44px;height:44px;flex:none;border:0;border-radius:50%;background:#1c1411;color:#fff4e6;font-size:22px}
.dpc-qui{display:flex;flex-direction:column;line-height:1.2;min-width:0}
.dpc-qui b{font-size:19px;font-weight:900;letter-spacing:-.02em}
.dpc-qui small{font-size:12.5px;color:#f5a23a;font-weight:700}
.dpc-discret{margin-left:auto;min-height:44px;padding:0 12px;border:1px solid rgba(255,196,140,.14);border-radius:999px;background:none;color:#cdb8a4;font-size:13px;font-weight:700}
.dpc-info{margin:0;font-size:13px;color:#cdb8a4}
.dpc-photo{position:relative;flex:none;border-radius:18px;margin-bottom:calc(32% * 16 / 9 * .28);background:linear-gradient(160deg,#3a2418,#1c1411 60%,#2a1830)}
.dpc-img{display:block;width:100%;aspect-ratio:4 / 3;object-fit:cover;border-radius:18px}
.dpc-photo.sans{aspect-ratio:4 / 3}
.dpc-sans{position:absolute;left:12%;right:12%;top:18%;min-height:44px;padding:10px 14px;border:2px dashed rgba(255,244,230,.4);border-radius:14px;background:rgba(18,12,9,.5);color:#fff4e6;font-size:14px;font-weight:700}
.dpc-bulle{position:absolute;bottom:48%;max-width:46%;margin:0;padding:8px 11px;border-radius:16px;background:#fff;color:#151515;font-size:14px;line-height:1.25;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.dpc-bulle.lui{left:4%;border-bottom-left-radius:4px}
.dpc-bulle.moi{right:4%;background:#ff2e9a;color:#fff;border-bottom-right-radius:4px}
.dpc-liste{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:34vh;overflow-y:auto}
.dpc-liste li{max-width:80%;padding:8px 12px;border-radius:16px;font-size:14.5px;line-height:1.3;overflow-wrap:anywhere}
.dpc-lui{align-self:flex-start;background:#261b16}
.dpc-moi{align-self:flex-end;background:#ff2e9a;color:#fff}
.dpc-geste{align-self:center;background:none;color:#cdb8a4;font-style:italic}
.dpc-outils{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.dpc-outils button{min-height:44px;padding:4px;border:1px solid rgba(255,196,140,.14);border-radius:14px;background:#1c1411;color:#fff4e6;font-size:12.5px;font-weight:700}
.dpc-outils button.on{border-color:#ff2e9a}
.dpc-plateau{display:flex;flex-wrap:wrap;gap:6px}
.dpc-puce{min-height:40px;padding:0 12px;border:1px solid rgba(255,196,140,.2);border-radius:999px;background:#261b16;color:#fff4e6;font-size:14px;font-weight:700}
.dpc-ecrire{display:flex;gap:8px}
.dpc-ecrire input{flex:1;min-width:0;height:48px;padding:0 14px;border:1px solid rgba(255,196,140,.2);border-radius:999px;background:#1c1411;color:#fff4e6;font-size:16px}
.dpc-ecrire button{width:48px;height:48px;border:0;border-radius:50%;background:#ff2e9a;color:#fff;font-size:18px}
.dpc-ecrire button:disabled{opacity:.45}
.dpc-bas{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
.dpc-bas .dpc-discret{margin:0}
.dpc-fond{position:absolute;inset:0;display:block;border-radius:inherit;background-size:300% 300%}
.dpc-photo>.dpc-fond{border-radius:18px}
.dpc-fond.anime{animation:psp-glisse 12s ease-in-out infinite alternate}
.dpc-ici{position:absolute;left:0;right:0;top:10px;margin:auto;width:max-content;max-width:90%;padding:4px 11px;border-radius:999px;background:rgba(18,12,9,.85);font-size:12px;font-weight:800;z-index:3}
.dpc-ligne{all:unset;cursor:pointer;display:block}
.dpc-epingler{display:block;margin-top:6px;min-height:36px;padding:0 12px;border:0;border-radius:999px;background:rgba(18,12,9,.55);color:#fff4e6;font-size:13px;font-weight:700}
.dpc-fonds{display:flex;gap:6px;margin:8px 0}
.dpc-fonds button{position:relative;flex:1;height:48px;padding:0;border:0;border-radius:12px;overflow:hidden;background:#261b16}
.dpc-de{background:conic-gradient(from 200deg,#ff2e9a,#f5a23a,#3de2a6,#6b5bff,#ff2e9a) !important;font-size:20px}
.dpc-bonus{display:flex;flex-direction:column;gap:4px;margin:8px 0;padding:12px;border-radius:16px;background:#1c1411;border:1px solid rgba(255,196,140,.14)}
.dpc-bonus b{font-size:13.5px;color:#f5a23a}
.dpc-bonus span{font-size:12.5px;color:#cdb8a4;line-height:1.4}
.dpc-bonus.ouvert{border-color:#f5a23a}
.dpc-souvenirs{list-style:none;margin:8px 0;padding:0;display:flex;flex-direction:column;gap:8px}
.dpc-souvenirs li{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:14px;background:#261b16}
.dpc-souvenirs li.moi{background:rgba(255,46,154,.18)}
.dpc-souvenirs small{font-size:12px;color:#cdb8a4;font-weight:700}
.dpc-souvenirs span{font-size:14.5px;line-height:1.3;overflow-wrap:anywhere}
.dpc-souvenirs .pcm-lien{align-self:flex-start;min-height:32px}
@media (prefers-reduced-motion:reduce){.dpc-fond.anime{animation:none}}
.dpc-erreur{margin:0;color:#ff8f8f;font-size:13.5px}
.dpc-sous{margin:6px 0 0;font-weight:800}
.dpc-choix{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.dpc-choix button{padding:0;border:0;border-radius:12px;overflow:hidden;background:#261b16;aspect-ratio:1}
.dpc-choix img{width:100%;height:100%;object-fit:cover;display:block}
.dpc-nouvelle{width:100%;margin:8px 0}
@media (min-width:700px){.dpc{left:50%;width:480px;transform:translateX(-50%)}}
`;
