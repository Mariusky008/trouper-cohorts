"use client";

import { useCallback, useEffect, useState } from "react";
import {
  THEMES_DECOUVRIR,
  type IdTheme,
  type SelectionDuJour,
} from "@/lib/direct/decouvrir";
import { PASSION_PERSO } from "@/lib/direct/passion-perso";
import { surYouTube, vignetteYouTube } from "@/lib/direct/tele";

const ROUTE = "/api/admin/direct/decouvrir";
type ChaineAdmin = {
  id: string;
  nom: string;
  image?: string;
  abonnes: number;
  videos: number;
  le: string;
  erreur?: string;
  retiree?: true;
};
type PassionAdmin = {
  cle: string;
  jeunes: boolean;
  mots: string;
  gens: number;
  videos: number;
  cherche: string;
  erreur?: string;
  refusee?: true;
};
type Etat = {
  branche: boolean;
  jour: string;
  themes: {
    theme: IdTheme;
    adultes: SelectionDuJour | null;
    jeunes: SelectionDuJour | null;
  }[];
  chaines?: ChaineAdmin[];
  perso?: {
    passions: PassionAdmin[];
    budget: { jour: string; nuit: number; journee: number };
  } | null;
};
const minutes = (s: number) =>
  `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`;

export function SelectionDecouvrir() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [erreur, setErreur] = useState("");
  const [note, setNote] = useState("");
  const [occupe, setOccupe] = useState("");
  const [vue, setVue] = useState<Record<string, "adultes" | "jeunes">>({});
  const [liens, setLiens] = useState<Record<string, string>>({});

  const charger = useCallback(async () => {
    const r = await fetch(ROUTE, { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => ({}))) as Etat & { error?: string };
    if (!r?.ok) return setErreur(j?.error || "La page ne répond pas.");
    setEtat(j);
  }, []);
  useEffect(() => {
    void Promise.resolve().then(charger);
  }, [charger]);

  const agir = async (
    corps: Record<string, unknown>,
    quoi: string,
    fait: string,
  ) => {
    setOccupe(quoi);
    setErreur("");
    setNote("");
    const r = await fetch(ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
    }).catch(() => null);
    const j = (await r?.json().catch(() => ({}))) as { error?: string };
    setOccupe("");
    if (!r?.ok) return setErreur(j?.error || "Ça n’a pas marché.");
    setNote(fait);
    await charger();
  };

  if (!etat) return <p style={{ marginTop: 18 }}>{erreur || "Chargement…"}</p>;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        marginTop: 16,
      }}
    >
      {!etat.branche && (
        <p
          data-pas-branche
          style={{
            margin: 0,
            padding: 12,
            borderRadius: 12,
            background: "#fff4e5",
            border: "1px solid #f3c27a",
            lineHeight: 1.5,
          }}
        >
          ⚠️ La clé YouTube n’est pas encore branchée. Il faut la créer dans
          Google Cloud (l’API « YouTube Data API v3 » activée, la clé restreinte
          à elle), puis la ranger dans Vercel sous le nom{" "}
          <code>YOUTUBE_API_KEY</code>. Ensuite, la sélection se fait chaque
          nuit, ou tout de suite avec « Refaire tous les thèmes ».
        </p>
      )}
      <div
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <b>Aujourd’hui : {etat.jour}</b>
        <button
          type="button"
          data-refaire-tout
          disabled={!!occupe || !etat.branche}
          onClick={() =>
            agir(
              { action: "refaire" },
              "tout",
              "La sélection du jour est refaite.",
            )
          }
        >
          {occupe === "tout"
            ? "Ça cherche… (une minute)"
            : "↻ Refaire tous les thèmes"}
        </button>
        <small style={{ color: "#666" }}>
          (environ 6 900 des 10 000 unités YouTube du jour)
        </small>
      </div>
      {(erreur || note) && (
        <p
          data-note
          style={{
            margin: 0,
            padding: 10,
            borderRadius: 10,
            background: erreur ? "#fde8e8" : "#e8f7ee",
            color: erreur ? "#a11" : "#14532d",
          }}
        >
          {erreur || note}
        </p>
      )}
      {etat.themes.map(({ theme, adultes, jeunes }) => {
        const t = THEMES_DECOUVRIR.find((x) => x.id === theme)!;
        const cote = vue[theme] ?? "adultes";
        const sel = cote === "jeunes" ? jeunes : adultes;
        return (
          <section
            key={theme}
            data-theme={theme}
            style={{
              border: "1px solid #e4e4e7",
              borderRadius: 14,
              padding: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>
                {t.e} {t.nom}
              </h2>
              <span style={{ color: "#666" }}>
                {adultes?.videos.length ?? 0} vidéos
                {t.adultes
                  ? " · adultes seulement"
                  : ` · ${jeunes?.videos.length ?? 0} pour les 15-17 ans`}
              </span>
              <span style={{ flex: 1 }} />
              {!t.adultes && (
                <span style={{ display: "flex", gap: 4 }}>
                  {(["adultes", "jeunes"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      data-cote={c}
                      aria-pressed={cote === c}
                      onClick={() => setVue((v) => ({ ...v, [theme]: c }))}
                      style={{ fontWeight: cote === c ? 700 : 400 }}
                    >
                      {c === "adultes" ? "Adultes" : "15-17 ans"}
                    </button>
                  ))}
                </span>
              )}
              <button
                type="button"
                data-refaire
                disabled={!!occupe || !etat.branche}
                onClick={() =>
                  agir(
                    { action: "refaire", theme },
                    theme,
                    `${t.nom} : refait.`,
                  )
                }
              >
                {occupe === theme ? "Ça cherche…" : "↻ Refaire"}
              </button>
            </div>
            {sel?.erreur && (
              <p style={{ margin: "8px 0 0", color: "#a11" }}>
                ⚠️ La dernière recherche a échoué : {sel.erreur}
              </p>
            )}
            {!sel?.videos.length ? (
              <p style={{ margin: "8px 0 0", color: "#666" }}>
                Pas encore de sélection aujourd’hui.
              </p>
            ) : (
              <ol
                style={{
                  listStyle: "none",
                  margin: "10px 0 0",
                  padding: 0,
                  display: "grid",
                  gap: 8,
                }}
              >
                {sel.videos.map((v) => (
                  <li
                    key={v.id}
                    data-video={v.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "120px minmax(0,1fr) auto",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={vignetteYouTube(v.id)}
                      alt=""
                      referrerPolicy="no-referrer"
                      style={{
                        width: 120,
                        aspectRatio: "16/9",
                        objectFit: "cover",
                        borderRadius: 8,
                        background: "#eee",
                      }}
                    />
                    <span style={{ minWidth: 0 }}>
                      <a
                        href={surYouTube(v.id)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontWeight: 600 }}
                      >
                        {v.titre}
                      </a>
                      <br />
                      <small style={{ color: "#666" }}>
                        {v.chaine} · {minutes(v.duree)}
                        {v.ajoutee ? " · ajoutée à la main" : ""}
                      </small>
                    </span>
                    <button
                      type="button"
                      data-retirer
                      disabled={!!occupe}
                      onClick={() =>
                        agir(
                          { action: "retirer", theme, id: v.id },
                          v.id,
                          "Retirée de toutes les télés.",
                        )
                      }
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <form
              style={{ display: "flex", gap: 8, marginTop: 10 }}
              onSubmit={(e) => {
                e.preventDefault();
                void agir(
                  { action: "ajouter", theme, lien: liens[theme] ?? "" },
                  `+${theme}`,
                  "Ajoutée en tête du thème.",
                ).then(() => setLiens((l) => ({ ...l, [theme]: "" })));
              }}
            >
              <input
                data-lien
                placeholder="Ajouter une vidéo : son lien YouTube"
                value={liens[theme] ?? ""}
                onChange={(e) =>
                  setLiens((l) => ({ ...l, [theme]: e.target.value }))
                }
                style={{ flex: 1, minWidth: 0, padding: 8 }}
              />
              <button
                type="submit"
                data-ajouter
                disabled={!!occupe || !(liens[theme] ?? "").trim()}
              >
                Ajouter
              </button>
            </form>
          </section>
        );
      })}
      {/* (📺 le lot D8 : les chaînes que les gens suivent — leurs nouvelles vidéos arrivent en tête de leur télé) */}
      <section
        data-chaines
        style={{ border: "1px solid #e3e3e3", borderRadius: 14, padding: 12 }}
      >
        <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>
          📺 Les chaînes suivies
        </h2>
        <p style={{ margin: "0 0 8px", color: "#666", fontSize: 14 }}>
          Chacun peut suivre jusqu’à 10 chaînes YouTube : leurs nouvelles vidéos
          (de 60 s à 60 min, de moins de sept jours) arrivent en tête de sa
          télé. Une chaîne retirée ne peut plus être suivie, et ses vidéos
          disparaissent de toutes les télés.
        </p>
        {!etat.chaines?.length ? (
          <p style={{ margin: 0, color: "#666" }}>
            Personne ne suit encore de chaîne.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {etat.chaines.map((c) => (
              <li
                key={c.id}
                data-chaine={c.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  opacity: c.retiree ? 0.5 : 1,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image ? (
                  <img
                    src={c.image}
                    alt=""
                    width={32}
                    height={32}
                    style={{ borderRadius: "50%" }}
                  />
                ) : (
                  <span style={{ width: 32 }} />
                )}
                <a
                  href={`https://www.youtube.com/channel/${c.id}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ flex: 1, minWidth: 0 }}
                >
                  {c.nom}
                </a>
                <small style={{ color: "#666" }}>
                  {c.abonnes} abonné{c.abonnes > 1 ? "s" : ""} · {c.videos}{" "}
                  vidéo{c.videos > 1 ? "s" : ""}
                  {c.erreur ? " · ⚠️ YouTube n’a pas répondu" : ""}
                </small>
                {c.retiree ? (
                  <small>Retirée</small>
                ) : (
                  <button
                    type="button"
                    data-retirer-chaine
                    disabled={!!occupe}
                    onClick={() =>
                      agir(
                        { action: "retirer-chaine", id: c.id },
                        c.id,
                        "Chaîne retirée de toutes les télés.",
                      )
                    }
                  >
                    Retirer
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {/* (✨ le lot D9 : les passions écrites librement — une par personne, cherchées dans un budget) */}
      <section
        data-passions-perso
        style={{ border: "1px solid #e3e3e3", borderRadius: 14, padding: 12 }}
      >
        <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>
          ✨ Les passions à soi
        </h2>
        <p style={{ margin: "0 0 8px", color: "#666", fontSize: 14 }}>
          Chacun peut écrire une passion qui n’est pas dans la liste. Ceux qui
          écrivent la même chose la partagent. Elle est cherchée sur YouTube
          tout de suite (10 recherches par jour), puis tous les trois jours la
          nuit ({PASSION_PERSO.budgetNuit} par nuit, les plus suivies d’abord).
          Aujourd’hui :{" "}
          <b data-budget>
            {etat.perso?.budget.nuit ?? 0}/{PASSION_PERSO.budgetNuit} la nuit,{" "}
            {etat.perso?.budget.journee ?? 0}/10 dans la journée
          </b>
          . Si c’est souvent plein, il faut demander à Google plus de quota (un
          formulaire, gratuit). Des mots refusés disparaissent pour tout le
          monde.
        </p>
        {!etat.perso?.passions.length ? (
          <p style={{ margin: 0, color: "#666" }}>
            Personne n’a encore écrit sa passion.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {etat.perso.passions.map((x) => (
              <li
                key={`${x.cle}-${x.jeunes}`}
                data-passion-perso={x.cle}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  opacity: x.refusee ? 0.5 : 1,
                }}
              >
                <b style={{ flex: 1, minWidth: 0 }}>
                  {x.mots}{" "}
                  {x.jeunes && (
                    <small style={{ color: "#666" }}>(15-17 ans)</small>
                  )}
                </b>
                <small style={{ color: "#666" }}>
                  {x.gens} personne{x.gens > 1 ? "s" : ""} · {x.videos} vidéo
                  {x.videos > 1 ? "s" : ""} ·{" "}
                  {x.cherche
                    ? `cherchée le ${new Date(x.cherche).toLocaleDateString("fr-FR")}`
                    : "pas encore cherchée"}
                  {x.erreur ? " · ⚠️ YouTube n’a pas répondu" : ""}
                </small>
                {x.refusee ? (
                  <small>Refusée</small>
                ) : (
                  <button
                    type="button"
                    data-refuser-passion
                    disabled={!!occupe}
                    onClick={() =>
                      agir(
                        { action: "refuser-passion", cle: x.cle },
                        x.cle,
                        "Passion refusée : elle disparaît pour tout le monde.",
                      )
                    }
                  >
                    Refuser
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
