/**
 * 🪑 LA TABLE D'UNE BANDE (Mes bandes, 8 décembre 2026 ; la maquette https://claude.ai/artifact/4kCg88EYbREGS3D6WeG3wY) :
 * une table ronde sous une lampe, cinq places. Les figurines assises y sont en grand ; une place libre est une chaise
 * qui respire doucement ; un ami qui arrive fait flasher sa chaise, et sa figurine s'assoit.
 *
 * Dessinée seulement (pas d'état) : la carte « Ta bande de potes », la feuille d'invitation et la page de l'invité
 * (`/bande/<id>`) s'en servent. Avec aussi le cadre commun des trois grandes cartes de Mes bandes (`.mb-carte`).
 */

export type PlaceTable = { cle: string; prenom: string; figurine: string | null } | null;

/** l'ordre des places autour de la table : le centre d'abord, puis de part et d'autre */
const ORDRE = [2, 1, 3, 0, 4];
const X = [13, 31, 50, 69, 87];

/** Cinq places : `centre` au milieu, les autres autour dans l'ordre d'arrivée, puis les chaises libres. */
export function placesAutour(centre: PlaceTable, autres: PlaceTable[], total = 5): PlaceTable[] {
  const suite = [centre, ...autres].slice(0, total);
  const l: PlaceTable[] = Array.from({ length: total }, () => null);
  suite.forEach((p, i) => (l[ORDRE[i]] = p));
  return l;
}

export function TableBande({ places, arrive, petite, onLibre }: { places: PlaceTable[]; arrive?: readonly string[]; petite?: boolean; onLibre?: () => void }) {
  return (
    <div className={`tb${petite ? " tb-petite" : ""}`} aria-hidden={onLibre ? undefined : true}>
      <span className="tb-lampe" />
      {places.map((p, i) =>
        p ? (
          <span key={p.cle} className={`tb-place${arrive?.includes(p.cle) ? " tb-arrive" : ""}`} style={{ left: `${X[i]}%` }}>
            <span className="tb-chaise" />
            {p.figurine ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.figurine} alt="" draggable={false} />
            ) : (
              <i className="tb-sil" />
            )}
            <b>{p.prenom}</b>
            {arrive?.includes(p.cle) ? (
              <span className="tb-etoiles">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <i key={k} style={{ ["--a" as string]: `${k * 60}deg` }} />
                ))}
              </span>
            ) : null}
          </span>
        ) : onLibre ? (
          <button key={`l${i}`} type="button" className="tb-place tb-libre" style={{ left: `${X[i]}%` }} onClick={onLibre} aria-label="Inviter un ami à cette place">
            <span className="tb-chaise" />
          </button>
        ) : (
          <span key={`l${i}`} className="tb-place tb-libre" style={{ left: `${X[i]}%` }}>
            <span className="tb-chaise" />
          </span>
        ),
      )}
      <span className="tb-table" />
      <style>{STYLES_TABLE}</style>
    </div>
  );
}

export const STYLES_TABLE = `
.tb{position:relative;height:250px;background:radial-gradient(220px 140px at 50% 18%,rgba(255,207,138,.2),transparent 70%),radial-gradient(320px 130px at 50% 100%,rgba(255,61,139,.13),transparent 70%);overflow:hidden}
.tb-petite{height:200px}
.tb-petite .tb-lampe{height:12px}
.tb-petite .tb-lampe::after{top:10px;width:40px;height:14px}
.tb-lampe{position:absolute;left:50%;top:0;width:2px;height:34px;background:rgba(255,255,255,.2);transform:translateX(-50%)}
.tb-lampe::after{content:"";position:absolute;left:50%;top:32px;width:46px;height:18px;transform:translateX(-50%);border-radius:24px 24px 6px 6px;background:#ffcf8a;box-shadow:0 0 40px 12px rgba(255,207,138,.33)}
.tb-place{position:absolute;bottom:58px;width:70px;height:120px;transform:translateX(-50%);padding:0;border:0;background:none;color:inherit;font:inherit}
.tb-petite .tb-place{bottom:46px;width:60px;height:100px}
.tb-chaise{position:absolute;left:6px;right:6px;bottom:0;height:86px;border-radius:24px 24px 10px 10px;background:linear-gradient(rgba(255,255,255,.13),rgba(255,255,255,.03));border:1.5px solid rgba(255,255,255,.16)}
.tb-petite .tb-chaise{height:72px}
.tb-libre{cursor:pointer}
.tb-libre .tb-chaise{border-color:rgba(255,179,71,.6);background:linear-gradient(rgba(255,179,71,.19),rgba(255,179,71,.04));animation:tb-sallume 2.4s ease-in-out infinite}
.tb-libre .tb-chaise::after{content:"+";position:absolute;inset:0;display:grid;place-items:center;font-size:30px;font-weight:300;color:#ffd9a0}
.tb-libre:focus-visible{outline:3px solid #fff;outline-offset:2px;border-radius:24px}
.tb-place img{position:absolute;left:50%;bottom:4px;height:106px;max-width:none;transform:translateX(-50%);filter:drop-shadow(0 8px 10px rgba(0,0,0,.5));-webkit-mask-image:linear-gradient(#000 78%,transparent);mask-image:linear-gradient(#000 78%,transparent)}
.tb-petite .tb-place img{height:88px}
.tb-sil{position:absolute;left:50%;bottom:6px;width:58px;height:80px;transform:translateX(-50%);background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.35) 0 22%,transparent 23%),radial-gradient(ellipse at 50% 100%,rgba(255,255,255,.3) 0 45%,transparent 46%)}
.tb-place b{position:absolute;left:50%;top:-14px;transform:translateX(-50%);max-width:92px;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:700;white-space:nowrap;z-index:3;background:rgba(12,10,24,.8);padding:1px 8px;border-radius:99px}
.tb-arrive img,.tb-arrive .tb-sil{animation:tb-arrive .9s cubic-bezier(.3,1.6,.5,1) both}
.tb-arrive .tb-chaise{animation:tb-flash 1.1s ease-out}
.tb-etoiles{position:absolute;left:50%;top:40%;width:0;height:0;z-index:4}
.tb-etoiles i{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffd9a0;opacity:0;animation:tb-etoile 1s ease-out .25s;transform:rotate(var(--a)) translateY(0)}
.tb-table{position:absolute;left:50%;bottom:16px;width:310px;max-width:96%;height:78px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#3a2f63,#1a1530 70%);box-shadow:0 18px 30px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.13);z-index:2}
.tb-petite .tb-table{height:64px;bottom:12px}
@keyframes tb-sallume{50%{box-shadow:0 0 26px 4px rgba(255,179,71,.4);border-color:#ffd9a0}}
@keyframes tb-arrive{0%{transform:translate(-50%,40px) scale(.4);opacity:0}100%{transform:translate(-50%,0) scale(1);opacity:1}}
@keyframes tb-flash{0%{box-shadow:0 0 60px 20px #ffd9a0}}
@keyframes tb-etoile{0%{opacity:1;transform:rotate(var(--a)) translateY(0)}100%{opacity:0;transform:rotate(var(--a)) translateY(-60px)}}
@media (prefers-reduced-motion:reduce){.tb *{animation:none!important}}
`;

/** Le cadre des trois grandes cartes de Mes bandes. */
export const STYLES_CARTES = `
.mb-carte{position:relative;margin:0 16px 16px;border-radius:26px;overflow:hidden;border:1px solid rgba(255,255,255,.08);background:#1b1734;color:#f3f0ff}
.mb-carte-tete{display:flex;align-items:center;gap:10px;padding:16px 18px 0}
.mb-carte-tete h2{margin:0;font-size:22px;font-weight:800;line-height:1.1}
.mb-puce{font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;background:rgba(111,139,255,.2);color:#c5d0ff;white-space:nowrap}
.mb-puce.amis{background:rgba(61,220,151,.16);color:#9ff0c9}
.mb-carte-sous{margin:2px 0 0;padding:0 18px;color:#b4acd6;font-size:14.5px;line-height:1.4}
.mb-pied{padding:0 16px 16px}
.mb-bouton{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border:0;border-radius:16px;padding:0 18px;font:inherit;font-size:16px;font-weight:700;color:#fff;cursor:pointer;text-decoration:none}
.mb-bouton:focus-visible{outline:3px solid #fff;outline-offset:2px}
.mb-bouton.ia{background:#3c4bb8}
.mb-bouton.rose{background:#ff3d8b;box-shadow:0 8px 24px rgba(255,61,139,.33)}
.mb-bouton.fant{background:rgba(255,255,255,.07);color:#f3f0ff}
.mb-bouton+.mb-bouton{margin-top:8px}
`;
