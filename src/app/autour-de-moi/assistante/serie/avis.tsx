"use client";

/**
 * ⭐ CLIKME PRO — L'OPTION AVIS, CÔTÉ PRO (maquette https://claude.ai/artifact/EmRFP67BAtkrKZin9DyMAY, validée le
 * 22 décembre 2026 ; `serie-pro-avis.ts`). L'option (un pack de 30 clients, 9,90 €) → son invitation en 4 étapes (la photo, qui
 * parle, le scénario, la phrase) → l'aperçu monté dans le téléphone, la place vide entre ses Mini-moi → ✓ Garder → la
 * diffuser (story avec le lien, WhatsApp, QR au comptoir). Puis « Mes avis » : tous, et les vidéos-messages.
 */
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CADEAUX_MESSAGE,
  MINI_MOI_PAR_INVITATION,
  PROMO_MAX,
  SCENARIOS_AVIS,
  etoiles,
  type CadeauMessage,
  type ScenarioAvis,
} from "@/lib/direct/serie-pro-avis";
import type {
  AvisPublic,
  InvitationPublique,
  MessagePublicPro,
} from "@/lib/direct/serie-pro-avis-serveur";
import type { PlacesDuPro } from "@/lib/direct/mini-places-serveur";
import { TesClientsAmenent } from "./amis-des-clients";
import { CodePro } from "./code-pro";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import { CLE_RETOUR } from "@/app/serie-pro/paye/retour";
import { montageInvitation, montageMessage } from "./avis-montage";
import { Rond, reduireSelfie } from "./commun";
import { formatEpisode, monterEpisode } from "./montage-episode";
import { enregistrer } from "./partager";
import { deposer } from "./semaine";

type Appel = (
  action: string,
  plus?: Record<string, unknown>,
  mot?: string,
) => Promise<Record<string, unknown> | null>;
type Option = {
  active: boolean;
  miniMoiRestants: number;
  parPack: number;
  prix: number;
};
type EtatAvis = {
  option: Option;
  invitation: InvitationPublique | null;
  avis: AvisPublic[];
  /** 💺 le petit ClikMe (`docs/univers/mini-clikme.md`) : les amis que ses clients lui amènent, et le QR de son comptoir */
  places: PlacesDuPro | null;
};
/** Au retour du paiement, Ma série rouvre cet écran. */
export const CLE_OUVRIR_AVIS = "serie-pro-ouvrir-avis";

const euros = (c: number) => `${(c / 100).toFixed(2).replace(".", ",")} € HT`;
const date = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        timeZone: "Europe/Paris",
      })
    : "";
const lienPublic = (jeton: string) =>
  `${window.location.origin}/serie-pro/avis/${jeton}`;

export function AvisEcran({
  serie,
  appel,
  onFermer,
  depart,
}: {
  serie: SeriePublique;
  appel: Appel;
  onFermer: () => void;
  depart?: "avis";
}) {
  const [e, setE] = useState<EtatAvis | null>(null);
  const [vue, setVue] = useState<
    "accueil" | "nouvelle" | "phrase" | "apercu" | "avis" | "message"
  >(depart === "avis" ? "avis" : "accueil");
  const garder = (j: Record<string, unknown> | null) => {
    if (j && "option" in j)
      setE({
        option: j.option as Option,
        invitation: (j.invitation as InvitationPublique | null) ?? null,
        avis: (j.avis as AvisPublic[]) ?? [],
        places: (j.places as PlacesDuPro | null) ?? null,
      });
  };
  const appelA = useCallback(
    async (action: string, plus: Record<string, unknown> = {}, mot = "") => {
      const j = await appel(action, plus, mot);
      garder(j);
      return j;
    },
    [appel],
  );
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("avis").then(garder);
  }, [appel]);

  if (!e) return <div className="corps" />;
  const entete = (titre: string, retour: () => void) => (
    <div className="haut">
      <button
        type="button"
        className="ret"
        onClick={retour}
        aria-label="Retour"
      >
        ‹
      </button>
      <h2>{titre}</h2>
    </div>
  );
  if (vue === "nouvelle")
    return (
      <Nouvelle
        serie={serie}
        appel={appelA}
        entete={entete("⭐ Mon invitation", () => setVue("accueil"))}
        onOk={() => setVue("phrase")}
      />
    );
  if (vue === "phrase" && e.invitation)
    return (
      <Phrase
        serie={serie}
        i={e.invitation}
        appel={appelA}
        entete={entete("⭐ La phrase", () => setVue("nouvelle"))}
        onOk={() => setVue("apercu")}
      />
    );
  if (vue === "apercu" && e.invitation)
    return (
      <Apercu
        serie={serie}
        i={e.invitation}
        appel={appelA}
        entete={entete("⭐ L’aperçu", () => setVue("phrase"))}
        onOk={() => setVue("accueil")}
      />
    );
  if (vue === "avis")
    return (
      <MesAvis
        serie={serie}
        e={e}
        appel={appelA}
        entete={entete("⭐ Mes avis", () => setVue("accueil"))}
      />
    );

  const { option, invitation } = e;
  return (
    <>
      {entete("⭐ Les avis", onFermer)}
      <div className="corps">
        <div className="ligne" style={{ display: "block" }} data-option-avis={option.active ? "active" : "inactive"} data-restants={option.miniMoiRestants}>
          <b>{option.active ? `⭐ ${option.miniMoiRestants} Mini-moi de clients restants` : "⭐ L’option avis"}</b>
          {!option.active && (
            <small style={{ display: "block", marginTop: 6, lineHeight: 1.45 }}>
              Une vidéo où tes Mini-moi invitent tes clients à s’asseoir entre eux. Chacun fait son Mini-moi d’un selfie, donne son avis et ses étoiles, et tes Mini-moi le couvrent de compliments. Il repart avec sa vidéo, toi avec son avis.
            </small>
          )}
          <small style={{ display: "block", marginTop: 6 }}>
            Un pack : <b style={{ display: "inline" }}>{euros(option.prix)}</b> pour {option.parPack} clients avec leur Mini-moi, sans date limite. Pack vide : ils donnent quand même leur avis, en silhouette.
          </small>
          {(!option.active || option.miniMoiRestants <= 5) && (
            <button
              type="button"
              className={option.active ? "btn gris petit" : "btn"}
              style={{ marginTop: 12 }}
              onClick={async () => {
                const k = (await appelA("avis-acheter", {}, "On ouvre le paiement…")) as { url?: string } | null;
                if (!k?.url) return;
                try {
                  window.sessionStorage.setItem(CLE_RETOUR, `${window.location.pathname}${window.location.search}`);
                  window.sessionStorage.setItem(CLE_OUVRIR_AVIS, "1");
                } catch {
                  /* (la page de retour propose de revenir par son lien) */
                }
                window.location.assign(k.url);
              }}
              data-activer-avis
            >
              💳 {option.active ? "Reprendre un pack" : "Prendre un pack"} · {euros(option.prix)}
            </button>
          )}
          <CodePro appel={appel} apres={() => void appelA("avis")} />
        </div>
        {option.active && (
          <>
            <div className="lab">Mon invitation</div>
            {invitation?.video ? (
              <>
                <div
                  style={{
                    width: "100%",
                    maxWidth: 260,
                    margin: "0 auto",
                    aspectRatio: "9/16",
                    borderRadius: 18,
                    overflow: "hidden",
                    background: "#000",
                  }}
                >
                  <video
                    src={invitation.video}
                    controls
                    playsInline
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                    data-invitation-video
                  />
                </div>
                {invitation.lien && (
                  <Diffuser
                    commerce={serie.commerce.nom}
                    video={invitation.video}
                    jeton={invitation.lien}
                    sansQr={Boolean(e.places)}
                  />
                )}
                <button
                  type="button"
                  className="btn gris petit"
                  onClick={() => setVue("nouvelle")}
                  data-refaire-invitation
                >
                  ↻ Refaire mon invitation
                </button>
              </>
            ) : (
              <button
                type="button"
                className="c"
                onClick={() =>
                  setVue(
                    invitation?.repliques.length
                      ? "apercu"
                      : invitation
                        ? "phrase"
                        : "nouvelle",
                  )
                }
                data-faire-invitation
              >
                <span className="ic">🎬</span>
                <span>
                  <b>
                    {invitation
                      ? "Finir mon invitation"
                      : "Faire mon invitation"}
                  </b>
                  <small>
                    Ta photo, tes Mini-moi, une place libre entre eux.
                  </small>
                </span>
                <span className="prix">›</span>
              </button>
            )}
          </>
        )}
        {e.places && <TesClientsAmenent avis={e.avis.length} places={e.places} commerce={serie.commerce.nom} />}
        <div className="lab">Mes avis</div>
        <button
          type="button"
          className="c"
          onClick={() => setVue("avis")}
          data-mes-avis={e.avis.length}
        >
          <span className="ic">💬</span>
          <span>
            <b>
              {e.avis.length} avis
              {e.avis.length
                ? ` · ${(e.avis.reduce((x, a) => x + a.note, 0) / e.avis.length).toFixed(1).replace(".", ",")} ★`
                : ""}
            </b>
            <small>Tous tes avis, et les vidéos-messages à tes clients.</small>
          </span>
          <span className="prix">›</span>
        </button>
      </div>
    </>
  );
}

// ─── 1. la photo, qui parle, le scénario ─────────────────────────────────────────────────────────────────────────────────

function Nouvelle({
  serie,
  appel,
  entete,
  onOk,
}: {
  serie: SeriePublique;
  appel: Appel;
  entete: React.ReactNode;
  onOk: () => void;
}) {
  const prets = serie.personnages.filter(
    (p) =>
      p.fabrication === "pret" && (!p.reel || (p.accord && !p.accord.retire)),
  );
  const [qui, setQui] = useState<string[]>(
    prets.filter((p) => p.role === "patron").map((p) => p.id),
  );
  const [scenario, setScenario] = useState<ScenarioAvis>("verdict");
  const [photo, setPhoto] = useState("");
  const [photoSemaine, setPhotoSemaine] = useState<string | null | undefined>(
    undefined,
  );
  const entree = useRef<HTMLInputElement>(null);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("semaine").then((j) =>
      setPhotoSemaine(
        ((j?.semaine as { photoUrl?: string } | null | undefined)?.photoUrl as
          | string
          | undefined) ?? null,
      ),
    );
  }, [appel]);
  const toucher = (id: string) =>
    setQui((q) =>
      q.includes(id)
        ? q.filter((x) => x !== id)
        : [...q, id].slice(-MINI_MOI_PAR_INVITATION),
    );
  const fond = photo || photoSemaine || "";
  return (
    <>
      {entete}
      <div className="corps">
        <div className="lab">1. La photo à mettre en avant</div>
        <input
          ref={entree}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (ev) => {
            const f = ev.target.files?.[0];
            if (f) setPhoto(await reduireSelfie(f).catch(() => ""));
          }}
          data-photo-avis
        />
        {fond ? (
          <div className="ligne">
            <span
              style={{
                width: 54,
                height: 54,
                borderRadius: 12,
                background: `#000 url(${fond}) center/cover`,
                flex: "none",
              }}
            />
            <div style={{ flex: 1 }}>
              <b>{photo ? "Ta photo" : "La photo de la semaine"}</b>
            </div>
            <button
              type="button"
              className="puce"
              onClick={() => entree.current?.click()}
            >
              📸 Une autre
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="c"
            onClick={() => entree.current?.click()}
          >
            <span className="ic">📸</span>
            <span>
              <b>Prendre une photo</b>
              <small>Ton lieu, ce que tu fais de mieux, ton équipe…</small>
            </span>
          </button>
        )}
        <div className="lab">
          2. Qui parle ({qui.length} / {MINI_MOI_PAR_INVITATION})
        </div>
        <div className="choix-mm">
          {prets.map((p) => (
            <button
              type="button"
              key={p.id}
              className={qui.includes(p.id) ? "on" : ""}
              onClick={() => toucher(p.id)}
              data-qui-avis={p.role}
            >
              <Rond p={p} />
              {p.nom}
            </button>
          ))}
        </div>
        <small className="sous">La place du client est entre eux.</small>
        <div className="lab">3. Le scénario</div>
        <div className="cartes">
          {SCENARIOS_AVIS.map((x) => (
            <button
              type="button"
              key={x.cle}
              className={`c${scenario === x.cle ? " on" : ""}`}
              onClick={() => setScenario(x.cle)}
              data-scenario={x.cle}
            >
              <span>
                <b>{x.nom}</b>
                <small>{x.dit}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="bas">
        <button
          type="button"
          className="btn"
          disabled={!qui.length || !fond}
          onClick={async () =>
            (await appel(
              "avis-invitation",
              { qui, scenario, ...(photo ? { photo } : {}) },
              "On prépare ton invitation…",
            )) && onOk()
          }
          data-continuer-avis
        >
          Continuer
        </button>
      </div>
    </>
  );
}

// ─── 2. la phrase ────────────────────────────────────────────────────────────────────────────────────────────────────────

function Phrase({
  serie,
  i,
  appel,
  entete,
  onOk,
}: {
  serie: SeriePublique;
  i: InvitationPublique;
  appel: Appel;
  entete: React.ReactNode;
  onOk: () => void;
}) {
  const nom = (id: string) =>
    serie.personnages.find((p) => p.id === id)?.nom ?? "?";
  const [k, setK] = useState(0);
  const [moi, setMoi] = useState(false);
  const [lignes, setLignes] = useState<Record<string, string>>({});
  const demande = useRef(false);
  useEffect(() => {
    if (demande.current || i.propositions?.length) return;
    demande.current = true;
    void appel("avis-proposer", {}, "Tes Mini-moi cherchent comment le dire…");
  }, [appel, i.propositions?.length]);
  const props = i.propositions ?? [];
  const pr = props[k % Math.max(1, props.length)];
  return (
    <>
      {entete}
      <div className="corps">
        <div className="lab">4. La phrase · {i.scenarioNom}</div>
        {!moi ? (
          <>
            {pr ? (
              <div
                className="ligne"
                style={{ display: "block" }}
                data-proposition-avis={k % props.length}
              >
                {pr.map((r, j) => (
                  <small
                    key={j}
                    style={{
                      display: "block",
                      margin: "4px 0",
                      color: "var(--txt)",
                    }}
                  >
                    <b style={{ display: "inline", fontSize: 13 }}>
                      {nom(r.qui)}
                    </b>{" "}
                    : {r.texte}
                  </small>
                ))}
              </div>
            ) : (
              <i className="charge" />
            )}
            <div className="puces">
              <button
                type="button"
                className="puce"
                disabled={props.length < 2}
                onClick={() => setK((x) => x + 1)}
                data-une-autre
              >
                ↻ Une autre
              </button>
              <button
                type="button"
                className="puce"
                onClick={() => setMoi(true)}
                data-j-ecris-avis
              >
                ✎ J’écris moi-même
              </button>
            </div>
            <small className="sous">
              Jamais de prix, de cadeau ou de « mets 5 étoiles » : son avis est
              libre.
            </small>
          </>
        ) : (
          i.qui.map((id) => (
            <div key={id}>
              <div className="lab">{nom(id)}</div>
              <input
                className="champ"
                maxLength={110}
                value={lignes[id] ?? ""}
                onChange={(ev) =>
                  setLignes({ ...lignes, [id]: ev.target.value })
                }
                aria-label={`Ce que dit ${nom(id)}`}
                data-ligne-avis={id}
              />
            </div>
          ))
        )}
      </div>
      <div className="bas">
        {moi ? (
          <button
            type="button"
            className="btn"
            disabled={!i.qui.some((id) => lignes[id]?.trim())}
            onClick={async () =>
              (await appel(
                "avis-texte",
                {
                  lignes: i.qui
                    .filter((id) => lignes[id]?.trim())
                    .map((id) => ({ qui: id, texte: lignes[id] })),
                },
                "On garde ton texte…",
              )) && onOk()
            }
            data-garder-phrase
          >
            C’est ça
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={!pr}
            onClick={async () =>
              (await appel(
                "avis-texte",
                { k: k % props.length },
                "On garde cette phrase…",
              )) && onOk()
            }
            data-choisir-phrase
          >
            Celle-là
          </button>
        )}
      </div>
    </>
  );
}

// ─── 3. l'aperçu, garder ─────────────────────────────────────────────────────────────────────────────────────────────────

function Apercu({
  serie,
  i,
  appel,
  entete,
  onOk,
}: {
  serie: SeriePublique;
  i: InvitationPublique;
  appel: Appel;
  entete: React.ReactNode;
  onOk: () => void;
}) {
  const toile = useRef<HTMLCanvasElement>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const [joue, setJoue] = useState(false);
  const [temps, setTemps] = useState(0);
  const [mot, setMot] = useState("");
  const monter = async () => {
    let ici = i;
    if (ici.repliques.some((r) => !r.son)) {
      const j = await appel(
        "avis-voix",
        {},
        "Tes Mini-moi enregistrent leurs voix…",
      );
      if (!j?.invitation) return;
      ici = j.invitation as InvitationPublique;
    }
    if (!toile.current) return;
    setJoue(true);
    setFichier(null);
    setMot("");
    const f = await monterEpisode(
      toile.current,
      montageInvitation({
        commerce: serie.commerce.nom,
        persos: serie.personnages,
        invitation: ici,
      }),
      { filmer: true, onTemps: setTemps },
    ).catch(() => null);
    setJoue(false);
    setFichier(f);
    if (!f)
      setMot(
        formatEpisode()
          ? "Le film n’a pas pu se faire. Rejoue-le."
          : "Ce téléphone ne sait pas filmer la vidéo.",
      );
  };
  const garder = async () => {
    if (!fichier) return;
    const d = await appel(
      "avis-depot",
      { type: fichier.type },
      "On garde ton invitation…",
    );
    if (!d?.jeton) return;
    if (
      !(await deposer(
        String(d.seau),
        String(d.chemin),
        String(d.jeton),
        fichier,
      ))
    )
      return setMot("La vidéo n’a pas pu partir. Réessaie.");
    if (
      await appel(
        "avis-garder",
        { fichier: d.fichier },
        "On garde ton invitation…",
      )
    )
      onOk();
  };
  return (
    <>
      {entete}
      <div className="corps">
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
          <canvas
            ref={toile}
            width={720}
            height={1280}
            style={{ width: "100%", height: "100%" }}
            data-montage-avis
          />
          {joue && (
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
          )}
        </div>
        {!joue && !fichier && (
          <div style={{ marginTop: 12 }}>
            {i.repliques.map((r, k) => (
              <p
                key={k}
                className="sous"
                style={{ margin: "6px 0", color: "var(--txt)" }}
              >
                <b>{serie.personnages.find((p) => p.id === r.qui)?.nom}</b> :{" "}
                {r.texte}
              </p>
            ))}
          </div>
        )}
        {mot && <div className="erreur">{mot}</div>}
      </div>
      <div className="bas">
        {fichier ? (
          <>
            <button
              type="button"
              className="btn"
              onClick={() => void garder()}
              data-garder-invitation
            >
              ✓ Garder
            </button>
            <button
              type="button"
              className="btn gris petit"
              onClick={() => void monter()}
            >
              ▶ Rejouer
            </button>
          </>
        ) : (
          !joue && (
            <button
              type="button"
              className="btn"
              onClick={() => void monter()}
              data-voir-invitation
            >
              ▶ Voir l’invitation
            </button>
          )
        )}
      </div>
    </>
  );
}

// ─── la diffuser : story avec le lien, WhatsApp, QR ──────────────────────────────────────────────────────────────────────

function Diffuser({
  commerce,
  video,
  jeton,
  sansQr,
}: {
  commerce: string;
  video: string;
  jeton: string;
  /** (le petit ClikMe a son QR du comptoir, qui mène aussi ici : un seul QR à imprimer) */
  sansQr: boolean;
}) {
  const [qr, setQr] = useState("");
  const [copie, setCopie] = useState(false);
  const [mot, setMot] = useState("");
  const lien = lienPublic(jeton);
  useEffect(() => {
    void QRCode.toString(lien, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
    })
      .then((svg) =>
        setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`),
      )
      .catch(() => setQr(""));
  }, [lien]);
  const texte = `${commerce} : viens t’asseoir avec nous et donne ton avis ⭐`;
  const story = async () => {
    setMot("");
    const r = await fetch(video).catch(() => null);
    const b = r?.ok ? await r.blob() : null;
    const f = b
      ? new File(
          [b],
          `invitation-avis.${b.type.includes("mp4") ? "mp4" : "webm"}`,
          { type: b.type || "video/mp4" },
        )
      : null;
    try {
      await navigator.clipboard?.writeText(lien);
    } catch {
      /* (le lien reste affiché) */
    }
    if (f && navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], text: texte }).catch(() => undefined);
      setMot("Lien copié : colle-le dans l’autocollant « Lien » de ta story.");
    } else if (
      await enregistrer({ n: 0, titre: "invitation-avis", video }, commerce)
    )
      setMot(
        "Vidéo enregistrée, lien copié : publie-la en story avec l’autocollant « Lien ».",
      );
  };
  return (
    <div
      className="ligne"
      style={{ display: "block", marginTop: 10 }}
      data-diffuser-avis
    >
      <b>📣 La diffuser</b>
      <div className="puces" style={{ marginTop: 8 }}>
        <button
          type="button"
          className="puce"
          onClick={() => void story()}
          data-story
        >
          📱 Story + lien
        </button>
        <a
          className="puce"
          href={`https://wa.me/?text=${encodeURIComponent(`${texte} ${lien}`)}`}
          target="_blank"
          rel="noreferrer"
          data-whatsapp-avis
        >
          💬 WhatsApp
        </a>
        <button
          type="button"
          className="puce"
          onClick={() =>
            void navigator.clipboard?.writeText(lien).then(
              () => setCopie(true),
              () => {},
            )
          }
          data-copier-lien-avis
        >
          {copie ? "✓ Copié" : "🔗 Copier le lien"}
        </button>
      </div>
      {qr && !sansQr && (
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            marginTop: 10,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qr}
            alt="QR de ton invitation"
            style={{
              width: 96,
              height: 96,
              background: "#fff",
              borderRadius: 10,
              padding: 4,
            }}
            data-qr-avis
          />
          <small>
            Le QR, à poser à ton accueil : imprime-le ou montre ton écran.
          </small>
        </div>
      )}
      {mot && <small style={{ display: "block", marginTop: 6 }}>{mot}</small>}
    </div>
  );
}

// ─── 4. Mes avis, les vidéos-messages ────────────────────────────────────────────────────────────────────────────────────

function MesAvis({
  serie,
  e,
  appel,
  entete,
}: {
  serie: SeriePublique;
  e: EtatAvis;
  appel: Appel;
  entete: React.ReactNode;
}) {
  const joignables = e.avis.filter((a) => a.contact?.cadeaux && !a.stop);
  const [choix, setChoix] = useState<string[]>([]);
  const [message, setMessage] = useState(false);
  if (message)
    return (
      <Message
        serie={serie}
        e={e}
        clients={choix}
        appel={appel}
        onRetour={() => setMessage(false)}
      />
    );
  return (
    <>
      {entete}
      <div className="corps">
        {!e.avis.length && (
          <p className="sous">Pas encore d’avis. Diffuse ton invitation !</p>
        )}
        {joignables.length > 0 && (
          <div className="puces">
            <button
              type="button"
              className="puce"
              onClick={() =>
                setChoix(
                  choix.length === joignables.length
                    ? []
                    : joignables.map((a) => a.id),
                )
              }
              data-tous-avis
            >
              {choix.length === joignables.length
                ? "Aucun"
                : `Tous (${joignables.length})`}
            </button>
          </div>
        )}
        {e.avis.map((a) => {
          const ok = Boolean(a.contact?.cadeaux && !a.stop);
          return (
            <div
              key={a.id}
              className="ligne"
              style={{ alignItems: "flex-start" }}
              data-avis-client={a.id}
            >
              {ok ? (
                <input
                  type="checkbox"
                  checked={choix.includes(a.id)}
                  onChange={() =>
                    setChoix((c) =>
                      c.includes(a.id)
                        ? c.filter((x) => x !== a.id)
                        : [...c, a.id],
                    )
                  }
                  style={{
                    width: 22,
                    height: 22,
                    margin: "14px 0 0",
                    flex: "none",
                    accentColor: "#ff3d8b",
                  }}
                  aria-label={`Choisir ${a.prenom}`}
                  data-choisir-client={a.id}
                />
              ) : (
                <span style={{ width: 22, flex: "none" }} />
              )}
              <span
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  flex: "none",
                  background: a.image
                    ? `#2a2150 url(${a.image}) 50% 12%/cover`
                    : "#2a2150",
                  border: a.image ? "none" : "2px dashed var(--or)",
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>
                  {a.prenom || "Sans prénom"}{" "}
                  <span style={{ color: "var(--or)" }}>{etoiles(a.note)}</span>
                </b>
                {a.texte && (
                  <small style={{ display: "block", color: "var(--txt)" }}>
                    « {a.texte} »
                  </small>
                )}
                <small style={{ display: "block" }}>
                  {date(a.cree)}
                  {a.video ? " · 🎬 sa vidéo" : ""}
                  {ok
                    ? " · 🎁 oui aux cadeaux"
                    : a.stop
                      ? " · ne veut plus rien recevoir"
                      : ""}
                  {a.envois?.length
                    ? ` · 💌 ${a.envois.length} envoi${a.envois.length > 1 ? "s" : ""}`
                    : ""}
                </small>
                {a.video && (
                  <a
                    href={a.video}
                    target="_blank"
                    rel="noreferrer"
                    className="puce"
                    style={{ display: "inline-block", marginTop: 6 }}
                  >
                    ▶ Voir
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {joignables.length > 0 && (
        <div className="bas">
          <button
            type="button"
            className="btn"
            disabled={!choix.length}
            onClick={() => setMessage(true)}
            data-envoyer-message
          >
            💌 Leur envoyer une vidéo-message ({choix.length})
          </button>
        </div>
      )}
    </>
  );
}

function Message({
  serie,
  e,
  clients,
  appel,
  onRetour,
}: {
  serie: SeriePublique;
  e: EtatAvis;
  clients: string[];
  appel: Appel;
  onRetour: () => void;
}) {
  const [cadeau, setCadeau] = useState<CadeauMessage>("video");
  const [promo, setPromo] = useState("");
  const [m, setM] = useState<MessagePublicPro | null>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const [joue, setJoue] = useState(false);
  const [mot, setMot] = useState("");
  const choisis = e.avis.filter((a) => clients.includes(a.id));
  const preparer = async () => {
    setMot("");
    const j = await appel(
      "avis-message",
      { clients, cadeau, promo },
      "Ton Mini-moi enregistre son message…",
    );
    const msg = (j?.message as MessagePublicPro | undefined) ?? null;
    if (!msg || !toile.current) return;
    setM(msg);
    setJoue(true);
    const qui = msg.repliques[0]?.qui;
    const f = await monterEpisode(
      toile.current,
      montageMessage({
        commerce: serie.commerce.nom,
        photo: e.invitation?.photoUrl ?? "",
        persos: serie.personnages.filter((p) => p.id === qui),
        repliques: msg.repliques,
      }),
      { filmer: true },
    ).catch(() => null);
    setJoue(false);
    if (!f)
      return setMot(
        formatEpisode()
          ? "Le film n’a pas pu se faire. Réessaie."
          : "Ce téléphone ne sait pas filmer la vidéo.",
      );
    const d = await appel(
      "avis-message-depot",
      { id: msg.id, type: f.type },
      "On garde ta vidéo-message…",
    );
    if (!d?.jeton) return;
    if (!(await deposer(String(d.seau), String(d.chemin), String(d.jeton), f)))
      return setMot("La vidéo n’a pas pu partir. Réessaie.");
    const g = await appel(
      "avis-message-garder",
      { id: msg.id, fichier: d.fichier },
      "On prépare les liens…",
    );
    if (g?.message) setM(g.message as MessagePublicPro);
  };
  const pret = m?.video && m.pour.some((x) => x.lien);
  return (
    <>
      <div className="haut">
        <button
          type="button"
          className="ret"
          onClick={onRetour}
          aria-label="Retour"
        >
          ‹
        </button>
        <h2>💌 Vidéo-message</h2>
      </div>
      <div className="corps">
        {!pret ? (
          <>
            <p className="sous" style={{ marginTop: 0 }}>
              Pour {choisis.map((a) => a.prenom || "un client").join(", ")}.
              Chacun reçoit sa page, avec son prénom.
            </p>
            <div className="lab">Le cadeau</div>
            <div className="puces">
              {CADEAUX_MESSAGE.map((c) => (
                <button
                  type="button"
                  key={c.cle}
                  className={`puce${cadeau === c.cle ? " on" : ""}`}
                  onClick={() => setCadeau(c.cle)}
                  data-cadeau={c.cle}
                >
                  {c.cle === "mini" ? "🧸" : c.cle === "video" ? "🎬" : "🏷️"}{" "}
                  {c.nom}
                </button>
              ))}
            </div>
            {cadeau === "promo" && (
              <input
                className="champ"
                maxLength={PROMO_MAX}
                value={promo}
                onChange={(ev) => setPromo(ev.target.value)}
                placeholder="Ta promo, avec tes mots (un café offert…)"
                aria-label="Ta promo"
                data-promo
              />
            )}
            <div
              style={{
                position: "relative",
                width: "100%",
                maxWidth: 220,
                margin: "14px auto 0",
                aspectRatio: "9/16",
                borderRadius: 16,
                overflow: "hidden",
                background: "#000",
                display: joue ? "block" : "none",
              }}
            >
              <canvas
                ref={toile}
                width={720}
                height={1280}
                style={{ width: "100%", height: "100%" }}
                data-montage-message
              />
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                width: "100%",
                maxWidth: 220,
                margin: "0 auto",
                aspectRatio: "9/16",
                borderRadius: 16,
                overflow: "hidden",
                background: "#000",
              }}
            >
              <video
                src={m.video}
                controls
                playsInline
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
            <div className="lab">Envoie-la à chacun</div>
            {m.pour.map((x) => {
              const lien = x.lien ? `${window.location.origin}${x.lien}` : "";
              const texte = `${x.prenom ? `${x.prenom}, ` : ""}${serie.commerce.nom} a un message pour toi 💌 ${lien}`;
              return (
                <div
                  key={x.client}
                  className="ligne"
                  data-destinataire={x.client}
                >
                  <div style={{ flex: 1 }}>
                    <b>{x.prenom || "Un client"}</b>
                  </div>
                  {x.tel && (
                    <a
                      className="puce"
                      href={`https://wa.me/${x.tel}?text=${encodeURIComponent(texte)}`}
                      target="_blank"
                      rel="noreferrer"
                      data-wa-client
                    >
                      💬 WhatsApp
                    </a>
                  )}
                  {x.email && (
                    <a
                      className="puce"
                      href={`mailto:${x.email}?subject=${encodeURIComponent(`${serie.commerce.nom} : un message pour toi`)}&body=${encodeURIComponent(texte)}`}
                      data-mail-client
                    >
                      ✉️ E-mail
                    </a>
                  )}
                </div>
              );
            })}
          </>
        )}
        {mot && <div className="erreur">{mot}</div>}
      </div>
      {!pret && !joue && (
        <div className="bas">
          <button
            type="button"
            className="btn"
            disabled={cadeau === "promo" && promo.trim().length < 3}
            onClick={() => void preparer()}
            data-preparer-message
          >
            🎬 Préparer la vidéo-message
          </button>
        </div>
      )}
    </>
  );
}
