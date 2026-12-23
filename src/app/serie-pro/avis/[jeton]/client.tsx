"use client";

/**
 * ⭐ CLIKME PRO — LE CLIENT ENTRE DANS LA SCÈNE (maquette https://claude.ai/artifact/EmRFP67BAtkrKZin9DyMAY, écrans 2 à 6) :
 * l'invitation du commerce → « ✨ Faire mon Mini-moi » (son selfie, son accord) → il s'assoit entre les Mini-moi du pro,
 * met ses étoiles et dit ce qu'il a à dire → ils le couvrent de compliments, sa vidéo se monte dans son téléphone → il la
 * garde, la partage, et peut recevoir les cadeaux du commerce (son accord, à part). Sans compte : son téléphone garde son
 * avis (`localStorage`). Le serveur : `/api/serie-pro/avis`.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  STYLES_SERIE,
  reduireSelfie,
} from "@/app/autour-de-moi/assistante/serie/commun";
import {
  montageClient,
  montageInvitation,
} from "@/app/autour-de-moi/assistante/serie/avis-montage";
import {
  formatEpisode,
  monterEpisode,
} from "@/app/autour-de-moi/assistante/serie/montage-episode";
import { deposer } from "@/app/autour-de-moi/assistante/serie/semaine";
import { TEXTE_AVIS_MAX, etoiles } from "@/lib/direct/serie-pro-avis";
import type {
  AvisPublic,
  ScenePublique,
} from "@/lib/direct/serie-pro-avis-serveur";

import {
  ChoixRole,
  GarderMiniMoi,
  QuestionFigurant,
  garderSurLeTelephone,
  miniDuTelephone,
  type FormulaireGarder,
} from "@/app/m/ecrans";
import { costume, estRoleMini, type RoleMini } from "@/lib/direct/mini-clikme";

type Moi = { id: string; cle: string };
const cleLocale = (jeton: string) => `clikme-avis-${jeton}`;

export function ClientAvis({ jeton }: { jeton: string }) {
  const [scene, setScene] = useState<ScenePublique | null | undefined>(
    undefined,
  );
  const [a, setA] = useState<AvisPublic | null>(null);
  const [moi, setMoi] = useState<Moi | null>(null);
  const [vue, setVue] = useState<
    | "invitation"
    | "role"
    | "selfie"
    | "avis"
    | "film"
    | "fin"
    | "garder"
    | "figurant"
  >("invitation");
  const [erreur, setErreur] = useState("");
  const [attente, setAttente] = useState("");
  const [photo, setPhoto] = useState("");
  const [prenom, setPrenom] = useState("");
  const [accord, setAccord] = useState(false);
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState("");
  const [email, setEmail] = useState("");
  const [tel, setTel] = useState("");
  const [cadeaux, setCadeaux] = useState(false);
  const [temps, setTemps] = useState(0);
  // 🎭 le petit ClikMe (`docs/univers/mini-clikme.md`) : son rôle, puis le lien où il gardera son Mini-moi
  const [role, setRole] = useState<RoleMini>("normal");
  const [mini, setMini] = useState({ jeton: "", ville: "" });
  const toile = useRef<HTMLCanvasElement>(null);
  const entree = useRef<HTMLInputElement>(null);

  const appel = useCallback(
    async (
      action: string,
      plus: Record<string, unknown> = {},
      mot = "",
      qui: Moi | null = null,
    ) => {
      setErreur("");
      if (mot) setAttente(mot);
      try {
        const m = qui ?? moi;
        const r = await fetch("/api/serie-pro/avis", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            jeton,
            action,
            ...(m ? { id: m.id, cle: m.cle } : {}),
            ...plus,
          }),
        });
        const j = (await r.json().catch(() => ({}))) as {
          scene?: ScenePublique;
          avis?: AvisPublic | null;
          id?: string;
          cle?: string;
          error?: string;
          seau?: string;
          chemin?: string;
          jeton?: string;
          fichier?: string;
          mini?: string;
        };
        if (r.status === 404 && !j.scene) {
          if (action === "etat") setScene(null);
          else setErreur(j.error || "Ce lien n’est plus valable.");
          return null;
        }
        if (!r.ok) {
          setErreur(j.error || "Ça n’a pas marché. Réessaie.");
          return null;
        }
        if (j.scene) setScene(j.scene);
        if ("avis" in j) setA(j.avis ?? null);
        if (j.id && j.cle) {
          const nouveau = { id: j.id, cle: j.cle };
          setMoi(nouveau);
          try {
            window.localStorage.setItem(
              cleLocale(jeton),
              JSON.stringify(nouveau),
            );
          } catch {
            /* (sans mémoire : son avis reste, mais ce téléphone ne le retrouvera pas) */
          }
        }
        return j;
      } catch {
        setErreur("Pas de réseau. Réessaie.");
        return null;
      } finally {
        if (mot) setAttente("");
      }
    },
    [jeton, moi],
  );

  // au départ : son avis, s'il en a commencé un sur ce téléphone
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    let m: Moi | null = null;
    try {
      const o = JSON.parse(
        window.localStorage.getItem(cleLocale(jeton)) || "null",
      ) as Moi | null;
      if (o?.id && o?.cle) m = o;
    } catch {
      m = null;
    }
    if (m) setMoi(m);
    void appel("etat", {}, "", m).then((j) => {
      const x = j?.avis as AvisPublic | null | undefined;
      if (!x) return;
      setPrenom(x.prenom);
      if (x.note) setNote(x.note);
      if (x.texte) setTexte(x.texte);
      if (estRoleMini(x.role)) setRole(x.role);
      if (x.contact) {
        setEmail(x.contact.email);
        setTel(x.contact.tel);
        setCadeaux(x.contact.cadeaux);
      }
      setVue(x.video ? "fin" : "avis");
    });
  }, [appel, jeton]);

  // ⏳ son rush clin d'œil se fabrique : on repasse toutes les 5 s
  useEffect(() => {
    if (a?.mini !== "fabrique") return;
    const t = window.setInterval(() => void appel("suivre"), 5_000);
    return () => window.clearInterval(t);
  }, [a?.mini, appel]);

  // l'invitation qui joue (sa vidéo, sinon montée ici)
  const joueInvitation = useRef(false);
  useEffect(() => {
    if (
      vue !== "invitation" ||
      !scene ||
      scene.invitation.video ||
      joueInvitation.current ||
      !toile.current
    )
      return;
    joueInvitation.current = true;
    void monterEpisode(
      toile.current,
      montageInvitation({
        commerce: scene.commerce,
        persos: scene.persos,
        invitation: scene.invitation,
      }),
      { filmer: false },
    ).catch(() => null);
  }, [scene, vue]);

  const entrer = async (avecSelfie: boolean) => {
    const j = await appel(
      "entrer",
      { prenom, role, ...(avecSelfie ? { selfie: photo } : {}) },
      avecSelfie ? "On fabrique ton Mini-moi… (une minute)" : "",
    );
    if (j) setVue("avis");
  };

  const valider = async () => {
    const j = await appel(
      "avis",
      { prenom, note, texte, accord: true },
      "Ils écoutent ton avis…",
    );
    const x = j?.avis as AvisPublic | undefined;
    if (!x || !scene) return;
    setVue("film");
    await new Promise((r) => window.setTimeout(r, 50));
    if (!toile.current) return;
    const f = await monterEpisode(
      toile.current,
      montageClient({
        commerce: scene.commerce,
        persos: scene.persos,
        invitation: scene.invitation,
        avis: x,
      }),
      { filmer: true, onTemps: setTemps },
    ).catch(() => null);
    if (!f) {
      setVue("fin");
      if (!formatEpisode())
        setErreur(
          "Ton avis est enregistré. Ce téléphone ne sait pas filmer ta vidéo.",
        );
      return;
    }
    const d = await appel("depot", { type: f.type }, "On garde ta vidéo…");
    if (
      d?.jeton &&
      (await deposer(String(d.seau), String(d.chemin), String(d.jeton), f))
    )
      await appel("garder", { fichier: d.fichier }, "On garde ta vidéo…");
    else
      setErreur("Ta vidéo n’a pas pu partir. Ton avis, lui, est enregistré.");
    setVue("fin");
  };

  /** 💛 Son Mini-moi devient le sien : son petit ClikMe s'ouvre (ou le nouveau rôle rejoint celui qu'il a déjà). */
  const garder = async (f?: FormulaireGarder) => {
    const deja = miniDuTelephone();
    const j = await appel(
      "garder-mini",
      { ...(f ?? {}), ...(deja ? { mini: deja } : {}) },
      "On te le garde…",
    );
    if (!j?.mini) {
      // (son lien d'avant n'est plus bon : on lui demande son prénom et sa ville)
      if (!f) {
        setErreur("");
        setVue("garder");
      }
      return;
    }
    garderSurLeTelephone(j.mini);
    if (!f) return window.location.assign(`/m/${j.mini}`);
    setMini({ jeton: j.mini, ville: f.ville.trim() });
    setVue("figurant");
  };
  const repondreFigurant = async (oui: boolean) => {
    setAttente("On ouvre ton ClikMe…");
    await fetch("/api/mini", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jeton: mini.jeton, action: "figurant", oui }),
    }).catch(() => null);
    window.location.assign(`/m/${mini.jeton}#inviter`);
  };

  const partager = async () => {
    if (!a?.video) return;
    const r = await fetch(a.video).catch(() => null);
    const b = r?.ok ? await r.blob() : null;
    const f = b
      ? new File([b], `mon-avis.${b.type.includes("mp4") ? "mp4" : "webm"}`, {
          type: b.type || "video/mp4",
        })
      : null;
    if (f && navigator.canShare?.({ files: [f] }))
      await navigator
        .share({
          files: [f],
          text: `Mon avis chez ${scene?.commerce ?? ""} ⭐`,
        })
        .catch(() => undefined);
    else window.open(a.video, "_blank");
  };

  const voile = attente && (
    <div className="gen" role="status">
      <i className="charge" />
      {attente}
    </div>
  );
  const ecran = (enfants: React.ReactNode, bas?: React.ReactNode) => (
    <div className="sp">
      <style>{STYLES_SERIE}</style>
      {voile}
      <div className="corps" style={{ paddingTop: 18 }}>
        {enfants}
        {erreur && <div className="erreur">{erreur}</div>}
      </div>
      {bas && <div className="bas">{bas}</div>}
    </div>
  );
  if (scene === undefined) return ecran(<i className="charge" />);
  if (scene === null)
    return ecran(
      <div
        className="titre-grand"
        style={{ textAlign: "center", paddingTop: 60 }}
      >
        Ce lien n’est plus valable.
      </div>,
    );

  const cadre = (enfant: React.ReactNode) => (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 300,
        margin: "0 auto",
        aspectRatio: "9/16",
        borderRadius: 18,
        overflow: "hidden",
        background: "#000",
      }}
    >
      {enfant}
    </div>
  );

  // ─── 1. l'invitation ───
  if (vue === "invitation")
    return ecran(
      <>
        {cadre(
          scene.invitation.video ? (
            <video
              src={scene.invitation.video}
              autoPlay
              playsInline
              controls
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              data-invitation-client
            />
          ) : (
            <canvas
              ref={toile}
              width={720}
              height={1280}
              style={{ width: "100%", height: "100%" }}
            />
          ),
        )}
        <div
          className="titre-grand"
          style={{ textAlign: "center", marginTop: 14 }}
        >
          {scene.commerce} te garde une place
        </div>
        <p className="sous" style={{ textAlign: "center" }}>
          Assieds-toi entre eux et donne ton avis. Sans compte.
        </p>
      </>,
      <>
        <button
          type="button"
          className="btn"
          onClick={() =>
            setVue(scene.petitClikme && scene.miniMoi ? "role" : "selfie")
          }
          data-faire-mon-mini-moi
          style={{ background: "#7ef0a8", color: "#0d2b17" }}
        >
          ✨ Faire mon Mini-moi
        </button>
        <button
          type="button"
          className="btn gris petit"
          onClick={() => void entrer(false)}
          data-sans-selfie
        >
          Donner mon avis sans selfie
        </button>
      </>,
    );

  // ─── 2. son rôle, avant le selfie (🎭 le petit ClikMe) ───
  if (vue === "role")
    return (
      <ChoixRole
        commerce={scene.commerce}
        role={role}
        onRole={setRole}
        suite={() => setVue("selfie")}
        retour={() => setVue("invitation")}
      />
    );
  if (vue === "garder" && a)
    return (
      <GarderMiniMoi
        commerce={scene.commerce}
        image={a.image || costume(role)}
        prenom={a.prenom}
        attente={attente}
        erreur={erreur}
        retour={() => setVue("fin")}
        garder={(f) => void garder(f)}
      />
    );
  if (vue === "figurant" && a)
    return (
      <QuestionFigurant
        commerce={scene.commerce}
        image={a.image || costume(role)}
        ville={mini.ville}
        attente={attente}
        erreur={erreur}
        repondre={(oui) => void repondreFigurant(oui)}
      />
    );

  // ─── 2 bis. le selfie ───
  if (vue === "selfie")
    return ecran(
      <>
        <div className="titre-grand" style={{ textAlign: "center" }}>
          Ton Mini-moi
        </div>
        {scene.petitClikme && scene.miniMoi && !photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={costume(role)}
            alt=""
            style={{ height: 180, display: "block", margin: "10px auto 14px" }}
            data-costume={role}
          />
        )}
        {!scene.miniMoi && (
          <div className="note" data-plus-de-mini-moi>
            Plus de Mini-moi disponibles pour l’instant : tu t’assois en
            silhouette, ton avis compte pareil.
          </div>
        )}
        <input
          className="champ"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
          placeholder="Ton prénom"
          maxLength={30}
          aria-label="Ton prénom"
          data-prenom-client
        />
        {scene.miniMoi && (
          <>
            <input
              ref={entree}
              type="file"
              accept="image/*"
              capture="user"
              hidden
              onChange={async (e) =>
                setPhoto(
                  await reduireSelfie(e.target.files?.[0] as File).catch(
                    () => "",
                  ),
                )
              }
              data-selfie-client
            />
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt="Ton selfie"
                style={{
                  width: 140,
                  height: 180,
                  objectFit: "cover",
                  borderRadius: 16,
                  margin: "14px auto 0",
                  display: "block",
                }}
              />
            ) : null}
            <button
              type="button"
              className="btn gris"
              onClick={() => entree.current?.click()}
            >
              🤳 {photo ? "Reprendre mon selfie" : "Prendre mon selfie"}
            </button>
            <label
              style={{
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
                textAlign: "left",
                fontSize: 14,
                marginTop: 14,
                lineHeight: 1.4,
              }}
            >
              <input
                type="checkbox"
                checked={accord}
                onChange={(e) => setAccord(e.target.checked)}
                style={{
                  width: 22,
                  height: 22,
                  margin: 0,
                  flex: "none",
                  accentColor: "#ff3d8b",
                }}
                data-accord-client
              />
              J’accepte que mon selfie devienne mon Mini-moi, assis dans ma
              vidéo d’avis que {scene.commerce} pourra voir. Je peux tout
              effacer quand je veux.
            </label>
          </>
        )}
      </>,
      scene.miniMoi ? (
        <>
          <button
            type="button"
            className="btn"
            disabled={!photo || !accord}
            onClick={() => void entrer(true)}
            data-creer-mini-moi
          >
            Créer mon Mini-moi
          </button>
          <button
            type="button"
            className="btn gris petit"
            onClick={() => void entrer(false)}
          >
            Sans selfie
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn"
          onClick={() => void entrer(false)}
          data-s-asseoir
        >
          M’asseoir
        </button>
      ),
    );

  // ─── 4. le film qui se monte (les compliments) ───
  if (vue === "film")
    return ecran(
      <>
        {cadre(
          <>
            <canvas
              ref={toile}
              width={720}
              height={1280}
              style={{ width: "100%", height: "100%" }}
              data-montage-client
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                height: 4,
                width: `${temps * 100}%`,
                background: "var(--rose)",
              }}
            />
          </>,
        )}
        <p className="sous" style={{ textAlign: "center" }}>
          Ta vidéo se monte…
        </p>
      </>,
    );

  // ─── 5. la fin : sa vidéo, la recevoir, les cadeaux ───
  const peutGarder = scene.petitClikme && a?.mini === "pret";
  if (vue === "fin" && a)
    return ecran(
      <>
        {a.video
          ? cadre(
              <video
                src={a.video}
                controls
                playsInline
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                data-video-client
              />,
            )
          : null}
        <div
          className="titre-grand"
          style={{ textAlign: "center", marginTop: 12 }}
        >
          Merci{a.prenom ? `, ${a.prenom}` : ""} !{" "}
          <span style={{ color: "var(--or)" }}>{etoiles(a.note)}</span>
        </div>
        {a.video && (
          <div className="puces" style={{ justifyContent: "center" }}>
            <button
              type="button"
              className="puce"
              onClick={() => void partager()}
              data-partager-client
            >
              📤 Partager ma vidéo
            </button>
          </div>
        )}
        {peutGarder ? (
          <button
            type="button"
            className="btn"
            style={{ background: "#7ef0a8", color: "#0d2b17", marginTop: 14 }}
            onClick={() =>
              miniDuTelephone() ? void garder() : setVue("garder")
            }
            data-garder-mon-mini-moi
          >
            {a.garde ? "Jouer avec mon Mini-moi" : "Garder mon Mini-moi"}
          </button>
        ) : null}
        {peutGarder ? null : <div className="lab">Recevoir ma vidéo</div>}
        {peutGarder ? null : a.contact ? (
          <div className="note" data-contact-ok>
            C’est noté
            {a.contact.cadeaux
              ? ` : ${scene.commerce} pourra t’envoyer ses cadeaux.`
              : "."}{" "}
            Ta vidéo reste aussi sur ce lien.
          </div>
        ) : (
          <>
            <input
              className="champ"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ton e-mail"
              aria-label="Ton e-mail"
              data-email-client
            />
            <input
              className="champ"
              type="tel"
              value={tel}
              onChange={(e) => setTel(e.target.value)}
              placeholder="Ou ton téléphone (WhatsApp)"
              aria-label="Ton téléphone"
              data-tel-client
            />
            <label
              style={{
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
                fontSize: 14,
                marginTop: 10,
                lineHeight: 1.4,
              }}
            >
              <input
                type="checkbox"
                checked={cadeaux}
                onChange={(e) => setCadeaux(e.target.checked)}
                style={{
                  width: 22,
                  height: 22,
                  margin: 0,
                  flex: "none",
                  accentColor: "#ff3d8b",
                }}
                data-cadeaux-client
              />
              J’accepte de recevoir les cadeaux et les vidéos-messages de{" "}
              {scene.commerce}. Je peux arrêter quand je veux.
            </label>
            <button
              type="button"
              className="btn"
              style={{ background: "#7ef0a8", color: "#0d2b17" }}
              disabled={!email.trim() && !tel.trim()}
              onClick={() =>
                void appel("contact", { email, tel, cadeaux }, "On note…")
              }
              data-recevoir
            >
              {cadeaux
                ? `Recevoir ma vidéo et les cadeaux de ${scene.commerce}`
                : "Recevoir ma vidéo"}
            </button>
          </>
        )}
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button
            type="button"
            onClick={async () => {
              if (
                !window.confirm(
                  "Tout effacer ? Ton Mini-moi, ton avis et ta vidéo.",
                )
              )
                return;
              if (await appel("retirer", {}, "On efface…")) {
                try {
                  window.localStorage.removeItem(cleLocale(jeton));
                } catch {
                  /* rien */
                }
                setMoi(null);
                setVue("invitation");
              }
            }}
            style={{
              background: "none",
              border: "none",
              color: "var(--gris, #a79fc4)",
              textDecoration: "underline",
              fontSize: 13,
              cursor: "pointer",
            }}
            data-tout-effacer
          >
            Tout effacer
          </button>
        </div>
      </>,
    );

  // ─── 3. son avis ───
  const fabrique = a?.mini === "fabrique";
  return ecran(
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-end",
          gap: 4,
          marginBottom: 6,
        }}
      >
        {scene.persos.slice(0, 1).map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.id}
            src={p.image}
            alt=""
            style={{
              width: 84,
              height: 84,
              borderRadius: "50%",
              objectFit: "cover",
              objectPosition: "50% 10%",
              background: "#2a2150",
            }}
          />
        ))}
        {a?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={a.image}
            alt="Ton Mini-moi"
            style={{
              width: 100,
              height: 100,
              borderRadius: "50%",
              objectFit: "cover",
              objectPosition: "50% 10%",
              background: "#2a2150",
              border: "3px solid #7ef0a8",
            }}
            data-mini-moi-client
          />
        ) : (
          <div
            style={{
              width: 100,
              height: 100,
              borderRadius: "50%",
              border: "3px dashed var(--or)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--or)",
              fontWeight: 800,
            }}
          >
            Toi
          </div>
        )}
        {scene.persos.slice(1, 2).map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.id}
            src={p.image}
            alt=""
            style={{
              width: 84,
              height: 84,
              borderRadius: "50%",
              objectFit: "cover",
              objectPosition: "50% 10%",
              background: "#2a2150",
            }}
          />
        ))}
      </div>
      {fabrique && (
        <p
          className="sous"
          style={{ textAlign: "center" }}
          data-mini-moi-se-prepare
        >
          <i className="charge" /> Ton Mini-moi s’installe… écris ton avis en
          attendant.
        </p>
      )}
      <div className="titre-grand" style={{ textAlign: "center" }}>
        Ton avis sur {scene.commerce}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 6,
          margin: "10px 0",
        }}
        role="radiogroup"
        aria-label="Ta note"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            role="radio"
            aria-checked={note === n}
            aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
            onClick={() => setNote(n)}
            style={{
              background: "none",
              border: "none",
              fontSize: 40,
              lineHeight: 1,
              cursor: "pointer",
              color: n <= note ? "#ffc83d" : "#4a4170",
              padding: 2,
            }}
            data-etoile={n}
          >
            ★
          </button>
        ))}
      </div>
      {!a?.prenom && (
        <input
          className="champ"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
          placeholder="Ton prénom"
          maxLength={30}
          aria-label="Ton prénom"
        />
      )}
      <textarea
        className="champ"
        rows={3}
        maxLength={TEXTE_AVIS_MAX}
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        placeholder="Ce que tu as à dire (ce que tu as aimé, ou pas)"
        aria-label="Ton avis"
        data-texte-client
      />
    </>,
    <button
      type="button"
      className="btn"
      disabled={!note || fabrique || !a}
      onClick={() => void valider()}
      data-valider-avis
    >
      {fabrique ? "Ton Mini-moi arrive…" : "Valider mon avis"}
    </button>,
  );
}
