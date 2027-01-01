"use client";

/**
 * 🍽️ CLIKME PRO — « MON MENU DU JOUR » (`docs/univers/mes-pros.md`, maquette https://claude.ai/artifact/14Eo1eMcAahffdSEJ8gbPU) : deux
 * photos (le plat, le menu), les prix ; son plat en trois stories pour ses réseaux (`story.tsx`) ; ou à qui, et c'est envoyé sous une cloche
 * dans le Messages de ses clients. Puis qui vient, et quand.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GROUPES, PLATS_MAX, PLAT_MAX, PRIX_MAX, heureEnMots, joursPossibles, nomDuJour, prixEnMots, quandPossibles, type ClientDuPro, type MesTables, type Plat, type TableEnvoyee } from "@/lib/direct/mes-pros";
import { Trace } from "@/app/m/ecrans";
import { leSon } from "@/app/m/film";
import type { PersonnagePublic } from "@/lib/direct/serie-pro-serveur";
import { MenuDebout, MenuEnGrand, SceneTable } from "@/app/m/table";
import { reduireSelfie } from "./commun";
import { HeuresEnvoyees, PreparerHeures, Quand } from "./heures";
import { MesStories } from "./story";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<Record<string, unknown> | null>;
const VIDE: Plat = { nom: "", prix: "" };
const REPASSER_MS = 10_000;

export function TableEcran({ rdv, seul, commerce, rushes, appel, erreur, onFermer, onAvis }: { /** ⏰ un métier à rendez-vous : ses heures libres */ rdv: boolean; /** ses stories seulement : rien à envoyer (`menuAussi`) */ seul?: boolean; commerce: string; /** son Mini-moi qui bouge, pour ses stories */ rushes?: PersonnagePublic["rushes"]; appel: Appel; erreur: string; onFermer: () => void; /** personne ne lui a encore dit oui : ses avis */ onAvis: () => void }) {
  const [e, setE] = useState<MesTables | null>(null);
  const [vue, setVue] = useState<"prepare" | "stories" | "qui" | "envoyes">("prepare");
  /** celui qu'il regarde, s'il en a deux ouverts */
  const [k, setK] = useState(0);
  const [plat, setPlat] = useState("");
  const [menu, setMenu] = useState("");
  const [plats, setPlats] = useState<Plat[]>([VIDE]);
  const [photo, setPhoto] = useState("");
  const [grand, setGrand] = useState("");
  const quands = useMemo(() => quandPossibles(), []);
  const [quand, setQuand] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const jours = useMemo(() => joursPossibles(), []);
  // (demain : aujourd'hui, il est souvent trop tard)
  const [jour, setJour] = useState(1);
  const [heures, setHeures] = useState<string[]>([]);
  const nom = rdv ? "Mes heures libres" : "Mon menu du jour";

  const garderTables = useCallback((j: Record<string, unknown> | null) => {
    if (j?.tables) setE((x) => x && { ...x, tables: j.tables as TableEnvoyee[] });
  }, []);
  const lu = useRef(false);
  useEffect(() => {
    if (lu.current) return;
    lu.current = true;
    void appel("tables").then((j) => {
      const m = j?.mesTables as MesTables | undefined;
      if (!m) return;
      if (seul) return setE({ ...m, tables: [] });
      setE(m);
      if (m.tables.length) setVue("envoyes");
    });
  }, [appel, seul]);
  const suivre = vue === "envoyes";
  useEffect(() => {
    if (!suivre) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && void appel("tables-suivre").then(garderTables), REPASSER_MS);
    return () => window.clearInterval(t);
  }, [suivre, appel, garderTables]);

  const choisir = async (f: File | undefined, poser: (x: string) => void) => {
    if (!f) return;
    setPhoto("");
    try {
      poser(await reduireSelfie(f, 1600));
    } catch {
      setPhoto("Cette photo ne s’ouvre pas. Essaies-en une autre.");
    }
  };
  const retour = (faire: () => void) => (
    <button type="button" className="tb-rond tb-verre" onClick={faire} aria-label="Retour" data-retour-du-menu>
      <Trace t="retour" taille={22} />
    </button>
  );
  if (!e) return <SceneTable nom={nom} lieu={rdv ? "cabinet" : "bar"} pro="" tete={retour(onFermer)} erreur={erreur} />;

  if (vue === "stories") return <MesStories nom={commerce} quand={quands[quand].nom} plat={plat} plats={plats} rushes={rushes} image={e.pro} retour={() => setVue("prepare")} clients={seul ? undefined : () => setVue("qui")} />;

  if (vue === "qui")
    return (
      <AQui
        clients={e.clients}
        erreur={erreur}
        envoi={envoi}
        retour={() => setVue(rdv ? "prepare" : "stories")}
        avis={onAvis}
        envoyer={async (clients) => {
          setEnvoi(true);
          const j = await appel("table-envoyer", rdv ? { quand: { jour: jours[jour], heures }, clients } : { plat, menu, plats, quand: quands[quand], clients });
          setEnvoi(false);
          if (!j) return;
          garderTables(j);
          setK(0);
          [setPlat, setMenu].forEach((f) => f(""));
          setPlats([VIDE]);
          setHeures([]);
          setVue("envoyes");
        }}
      />
    );

  if (vue === "envoyes" && e.tables.length) {
    const t = e.tables[Math.min(k, e.tables.length - 1)];
    const tete = (
      <>
        {retour(onFermer)}
        {e.tables.length > 1 ? <Quand noms={e.tables.map((x) => nomDuService(x))} k={k} choisir={setK} /> : <div className="tb-nom tb-verre seul">{nomDuService(t)}</div>}
      </>
    );
    if (t.quand.heures)
      return (
        <>
          <Styles />
          <HeuresEnvoyees key={t.id} t={t} pro={e.pro} tete={tete} erreur={erreur} fermer={(heure, oui) => void appel("table-heure", { id: t.id, heure, oui }).then(garderTables)} nouvelles={() => setVue("prepare")} />
        </>
      );
    const dernier = t.viennent.at(-1);
    const servies = [...new Set(t.viennent.map((v) => v.heure))];
    return (
      <SceneTable
        key={t.id}
        nom="Mon menu du jour"
        plat={t.plat}
        pro={e.pro}
        client={dernier?.image}
        dit={dernier ? { qui: "client", texte: `J’arrive à ${heureEnMots(dernier.heure)} !` } : { qui: "pro", texte: "C’est parti !" }}
        erreur={erreur}
        pose={t.menu ? <MenuDebout src={t.menu} x={dernier ? 50 : 33} lire={() => setGrand(t.menu)} /> : null}
        tete={tete}
      >
        <div className="tb-carte releve viennent" data-qui-vient={t.viennent.length}>
          {t.viennent.length ? (
            servies.map((h) => (
              <div key={h} className="tb-ligne">
                <b>{heureEnMots(h)}</b>
                <i />
                <span>{t.viennent.filter((v) => v.heure === h).map((v) => v.prenom).join(", ")}</span>
              </div>
            ))
          ) : (
            <p className="tb-mot">Les réponses arrivent ici.</p>
          )}
          <p className="tb-petit" data-ouverts={t.ouverts}>
            {t.envoyes} envoyé{t.envoyes > 1 ? "s" : ""}, {t.ouverts} cloche{t.ouverts > 1 ? "s" : ""} levée{t.ouverts > 1 ? "s" : ""}
          </p>
        </div>
        <div className="tb-pied deux">
          <button type="button" className="tb-btn verre" aria-pressed={t.complet} onClick={() => void appel("table-complet", { id: t.id, oui: !t.complet }).then(garderTables)} data-complet>
            {t.complet ? "Rouvrir" : "C’est complet"}
          </button>
          <button type="button" className="tb-btn" onClick={() => setVue("prepare")} data-nouveau-menu>
            Nouveau menu
          </button>
        </div>
        <Styles />
        {grand ? <MenuEnGrand src={grand} fermer={() => setGrand("")} /> : null}
      </SceneTable>
    );
  }

  if (rdv)
    return (
      <PreparerHeures
        pro={e.pro}
        jours={jours}
        jour={jour}
        choisirJour={(k) => (setJour(k), setHeures([]))}
        heures={heures}
        changer={setHeures}
        erreur={erreur}
        retour={retour(e.tables.length ? () => setVue("envoyes") : onFermer)}
        suite={() => setVue("qui")}
      />
    );
  const changer = (i: number, plus: Partial<Plat>) => setPlats((l) => l.map((x, n) => (n === i ? { ...x, ...plus } : x)));
  return (
    <SceneTable
      nom="Mon menu du jour"
      lignes={plats.length}
      plat={plat}
      pro={e.pro}
      dit={plat ? { qui: "pro", texte: menu ? "Ça donne faim !" : "Et le menu du jour ?" } : null}
      erreur={erreur || photo}
      pose={
        <label className={menu ? "tb-menu tb-depot" : "tb-menu tb-depot vide"} style={{ left: "33%" }}>
          {menu ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={menu} alt="Ton menu" />
          ) : (
            <>
              <Trace t="image" taille={22} />
              Photo du menu
            </>
          )}
          <input type="file" accept="image/*" onChange={(x) => void choisir(x.target.files?.[0], setMenu)} data-photo-du-menu />
        </label>
      }
      tete={
        <>
          {retour(e.tables.length ? () => setVue("envoyes") : onFermer)}
          <Quand noms={quands.map((q) => q.nom)} k={quand} choisir={setQuand} />
        </>
      }
    >
      <label className={plat ? "tb-depot plat pose tb-verre" : "tb-depot plat vide"}>
        <Trace t="image" taille={plat ? 18 : 34} />
        {plat ? "Changer le plat" : "Photo du plat du jour"}
        <input type="file" accept="image/*" onChange={(x) => void choisir(x.target.files?.[0], setPlat)} data-photo-du-plat-du-jour />
      </label>
      <div className="tb-carte ecrire">
        {plats.map((p, i) => (
          <div key={i} className="tb-ligne">
            <input value={p.nom} onChange={(x) => changer(i, { nom: x.target.value })} placeholder={i ? "Un autre plat" : "Ton plat du jour"} maxLength={PLAT_MAX} aria-label={`Plat ${i + 1}`} data-nom-du-plat={i} />
            <input className="prix" value={p.prix} onChange={(x) => changer(i, { prix: x.target.value })} onBlur={() => changer(i, { prix: prixEnMots(p.prix) })} placeholder="Prix" inputMode="decimal" maxLength={PRIX_MAX} aria-label={`Prix du plat ${i + 1}`} data-prix-du-plat={i} />
          </div>
        ))}
        {plats.length < PLATS_MAX && plats.at(-1)?.nom ? (
          <button type="button" className="tb-ajouter" onClick={() => setPlats((l) => [...l, VIDE])} data-un-plat-de-plus>
            ＋ Un autre plat
          </button>
        ) : null}
      </div>
      <div className="tb-pied">
        <button type="button" className="tb-btn" disabled={!plat} onClick={() => (leSon(), setVue("stories"))} data-voir-mes-stories>
          Voir mes stories
        </button>
      </div>
      <Styles />
    </SceneTable>
  );
}

const nomDuService = (t: TableEnvoyee) => (t.quand.heures ? nomDuJour(t.quand.jour) : undefined) ?? quandPossibles().find((q) => q.jour === t.quand.jour && q.service === t.quand.service)?.nom ?? (t.quand.service === "midi" ? "Ce midi" : "Ce soir");

const SANS_CHERCHER = 8;
const sansAccents = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** À qui ? Un groupe d'un toucher, ou les visages un par un. */
function AQui({ clients, erreur, envoi, retour, avis, envoyer }: { clients: ClientDuPro[]; erreur: string; envoi: boolean; retour: () => void; avis: () => void; envoyer: (ids: string[]) => Promise<void> }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [cherche, setCherche] = useState("");
  const groupes = [{ cle: "tous", nom: "Tous", ids: clients.map((c) => c.id) }, ...GROUPES.map((g) => ({ ...g, ids: clients.filter((c) => c.groupes.includes(g.cle)).map((c) => c.id) }))].filter((g) => g.ids.length);
  const egal = (ids: string[]) => ids.length === sel.size && ids.every((id) => sel.has(id));
  const vus = clients.filter((c) => sansAccents(c.prenom).includes(sansAccents(cherche.trim())));
  const n = sel.size;
  return (
    <div className="tb-qui-recoit" role="region" aria-label="À qui ?">
      <Styles />
      <header>
        <button type="button" onClick={retour} aria-label="Retour" data-retour-du-menu>
          <Trace t="retour" taille={22} />
        </button>
        <h2>À qui ?</h2>
      </header>
      {clients.length ? (
        <>
          <div className="groupes">
            {groupes.map((g) => (
              <button key={g.cle} type="button" aria-pressed={egal(g.ids)} onClick={() => setSel(new Set(egal(g.ids) ? [] : g.ids))} data-groupe={g.cle}>
                {g.nom} · {g.ids.length}
              </button>
            ))}
          </div>
          {clients.length > SANS_CHERCHER ? <input type="search" value={cherche} onChange={(x) => setCherche(x.target.value)} placeholder="Chercher un client" aria-label="Chercher un client" data-chercher-un-client /> : null}
          <div className="visages">
            {vus.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={sel.has(c.id)}
                onClick={() =>
                  setSel((s) => {
                    const x = new Set(s);
                    if (!x.delete(c.id)) x.add(c.id);
                    return x;
                  })
                }
                data-client={c.id}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span>{c.image ? <img src={c.image} alt="" /> : c.prenom.slice(0, 1)}</span>
                {c.prenom}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="personne" data-aucun-client>
          <h3>Personne ne t’a encore dit oui</h3>
          <p>Tes clients te disent oui en laissant leur avis, ou plus tard dans leur messagerie.</p>
        </div>
      )}
      <footer>
        {erreur ? <p role="alert">{erreur}</p> : null}
        {clients.length ? (
          <button type="button" className="valider" disabled={!n || envoi} onClick={() => void envoyer([...sel])} data-envoyer-le-menu>
            {envoi ? "Ça part…" : n ? `Envoyer à ${n} client${n > 1 ? "s" : ""}` : "Touche tes clients"}
          </button>
        ) : (
          <button type="button" className="valider" onClick={avis} data-inviter-a-dire-oui>
            Inviter mes clients
          </button>
        )}
      </footer>
    </div>
  );
}

const Styles = () => (
  <style href="tb-pro" precedence="default">
    {STYLES}
  </style>
);
const STYLES = `
.tb-depot{position:absolute;cursor:pointer}.tb-depot input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;font-size:0}
.tb-depot.vide{border:2px dashed #ffffffa6;background:#1d1008a6;display:grid;place-content:center;justify-items:center;gap:5px;text-align:center;font-weight:800;box-shadow:none}
.tb-depot.plat{left:12%;right:12%;top:calc(74px + env(safe-area-inset-top));height:calc(var(--E) - .36*var(--H) - 74px);z-index:6;border-radius:18px;font-size:18px}
.tb-depot.plat.pose{left:50%;right:auto;translate:-50% 0;height:40px;border-radius:20px;padding:0 16px;font-weight:800;font-size:15px;display:flex;align-items:center;gap:7px;white-space:nowrap}
.tb-menu.tb-depot.vide{width:20%;border-radius:12px;font-size:14px;line-height:1.15}
.tb-nom.seul{margin-left:auto;padding:0 16px}
.tb-carte.ecrire{align-content:center;gap:4px}
.tb-ligne input{flex:1;min-width:0;height:100%;border:0;border-radius:10px;background:#ffffff17;color:#fff;padding:0 11px;font:inherit}
.tb-ligne input::placeholder{color:#f0d8aa9e}.tb-ligne input.prix{flex:none;width:84px;text-align:right}
.tb .tb-ajouter{min-height:36px;padding:0 14px;font-weight:800;font-size:15px;color:#ffe27a}
.tb-carte.viennent{align-content:center}.tb-carte.viennent .tb-ligne span{overflow:hidden;text-overflow:ellipsis;max-width:70%}
.tb-pied.deux{grid-template-columns:1fr 1fr}
.tb-qui-recoit{position:fixed;inset:0;z-index:30;margin:0 auto;max-width:max(520px,58dvh);background:radial-gradient(120% 50% at 50% 0,#5a3320,#1c110d 75%);color:#fff;display:flex;flex-direction:column;padding-top:calc(12px + env(safe-area-inset-top));font:700 15px/1.3 system-ui,sans-serif}
.tb-qui-recoit *{box-sizing:border-box}
.tb-qui-recoit button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0}
.tb-qui-recoit :focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.tb-qui-recoit header{display:flex;align-items:center;gap:10px;padding:0 12px}.tb-qui-recoit header button{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;background:#ffffff1f}
.tb-qui-recoit h2{margin:0;font-size:24px;font-weight:800}
.tb-qui-recoit .groupes{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:14px 12px 12px;flex:none}
.tb-qui-recoit .groupes button{flex:none;height:44px;border-radius:22px;padding:0 16px;background:#ffffff1f;font-weight:800;white-space:nowrap}
.tb-qui-recoit .groupes [aria-pressed=true]{background:#ffe27a;color:#1c1026}
.tb-qui-recoit input{margin:0 12px;height:48px;border-radius:17px;border:1px solid #ffffff4d;background:#ffffff14;color:#fff;padding:0 16px;font:600 16px system-ui,sans-serif;flex:none}
.tb-qui-recoit input::placeholder{color:#ffffffb8}
.tb-qui-recoit .visages{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:14px 6px;padding:16px 10px 20px;align-content:start}
.tb-qui-recoit .visages button{display:grid;justify-items:center;gap:6px;position:relative;overflow:hidden;text-overflow:ellipsis;padding-top:6px}
.tb-qui-recoit .visages span{width:66px;height:66px;border-radius:50%;overflow:hidden;display:flex;justify-content:center;align-items:center;background:linear-gradient(#8a5a3c,#d99a6a);font-size:25px;font-weight:800;opacity:.68}
.tb-qui-recoit .visages img{height:200%;max-width:none;align-self:flex-start;margin-top:4%}
.tb-qui-recoit .visages [aria-pressed=true] span{opacity:1;box-shadow:0 0 0 3px #1c110d,0 0 0 5.5px #ffe27a}
.tb-qui-recoit .visages [aria-pressed=true]:after{content:"✓";position:absolute;left:calc(50% + 14px);top:50px;width:24px;height:24px;border-radius:50%;background:#ffe27a;color:#1c1026;font:800 15px/24px system-ui;text-align:center}
.tb-qui-recoit .personne{flex:1;display:grid;place-content:center;text-align:center;padding:0 28px;gap:8px;text-wrap:balance}.tb-qui-recoit .personne h3{margin:0;font-size:22px;font-weight:800}.tb-qui-recoit .personne p{margin:0;font-size:16px;font-weight:600;color:#ffffffd9}
.tb-qui-recoit footer{padding:10px 14px calc(16px + env(safe-area-inset-bottom));flex:none}.tb-qui-recoit footer p{margin:0 0 9px;text-align:center;color:#ffc2d8}
.tb-qui-recoit .valider{width:100%;min-height:54px;border-radius:27px;background:linear-gradient(#e8278a,#c41468);font-weight:800;font-size:17px}
.tb-qui-recoit .valider:disabled{opacity:.5;cursor:default}
`;
