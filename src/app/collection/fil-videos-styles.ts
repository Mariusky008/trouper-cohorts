/**
 * 🎨 LES STYLES DU FIL DES VIDÉOS (et de ses cartes), à part du code (audit du 18 décembre 2026, la performance).
 *
 * Ils restent posés pour toute l'appli (`ma-collection.tsx`), comme avant, mais le code du fil, lui, n'est téléchargé
 * qu'à l'ouverture de Découvrir (`fil-videos-paresseux.tsx`). Repris tels quels de `fil-figurines.tsx`,
 * `commentaire-moment.tsx`, `carte-moment-commente.tsx` et `fil-videos.tsx`, qui les ré-exportent.
 */

// ── `fil-figurines.tsx` ──
export const STYLES_FIL_FIGURINES = `
.fv-creer{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#FF2E9A;color:#fff;font-size:13.5px;font-weight:900;text-decoration:none;white-space:nowrap}
.fv.fv-figurines{scroll-snap-type:y mandatory}
.fv.fv-figurines .fv-carte{scroll-snap-align:start;scroll-margin-top:56px}
.ff-sur{position:absolute;inset:0;pointer-events:none;z-index:3}
.ff-sur a,.ff-sur button{pointer-events:auto}
.ff-qui{display:flex;align-items:center;gap:8px;font-size:16px}
.ff-qui small{color:rgba(251,243,234,.75);font-size:13px}
.ff-tete{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:top;background:#2b1327;border:2px solid #fff;flex:none}
.ff-tete-vide{display:grid;place-items:center;font-size:18px}
.ff-question{margin:0;font-size:15px;font-weight:700;line-height:1.3}
.ff-ligne{position:absolute;left:10px;right:74px;bottom:44px;display:flex;flex-wrap:wrap;gap:6px}
.ff-glissee .ff-ligne{position:static}
.ff-petit{min-height:34px;padding:0 12px;border:0;border-radius:999px;background:rgba(0,0,0,.5);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer;backdrop-filter:blur(6px)}
.ff-traits{position:absolute;top:8px;left:12px;right:12px;display:flex;gap:4px}
.ff-traits i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35)}
.ff-traits i.vu,.ff-traits i.la{background:#fff}
.ff-col{position:absolute;right:8px;bottom:96px;display:flex;flex-direction:column;align-items:center;gap:8px}
.ff-rond{display:flex;flex-direction:column;align-items:center;gap:2px;padding:0;border:0;background:none;color:#fff;font:inherit;font-size:11px;font-weight:700;text-decoration:none;text-shadow:0 1px 3px rgba(0,0,0,.6);cursor:pointer}
.ff-rond i{font-style:normal;font-size:20px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.5)}
.ff-facons{position:absolute;inset:0;z-index:6;pointer-events:auto}
.ff-facons-fond{position:absolute;inset:0;border:0;background:rgba(0,0,0,.35);cursor:pointer}
.ff-facons-feuille{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:4px;padding:16px 14px 18px;border-radius:22px 22px 0 0;background:#1f1714;color:#FFF4E6}
.ff-facons-feuille b{font-size:16px}
.ff-facons-feuille small{font-size:12.5px;color:#CDB8A4}
.ff-facons-choix{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.ff-facons-choix a{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border-radius:16px;background:#2a1f1b;border:1.5px solid rgba(255,196,140,.16);color:#FFF4E6;font-size:13px;font-weight:800;text-decoration:none}
.ff-facons-choix a i{font-style:normal;font-size:24px}
.ff-glissee{position:relative;margin:0 12px 12px;height:min(440px,70dvh);border-radius:22px;overflow:hidden;background:#000}
.ff-glissee-image{position:absolute;inset:0;padding:0;border:0;background:none;cursor:pointer}
.ff-glissee-image img{width:100%;height:100%;object-fit:cover;display:block}
.ff-etiquette{position:absolute;left:10px;top:10px;background:#F2C46B;color:#1a0812;font-size:12px;font-weight:900;border-radius:999px;padding:4px 10px;pointer-events:none}
.ff-glissee-bas{position:absolute;left:0;right:0;bottom:0;padding:48px 14px 14px;display:flex;flex-direction:column;gap:8px;background:linear-gradient(transparent,rgba(0,0,0,.85));pointer-events:none}
.ff-glissee-bas button{pointer-events:auto}
.ff-voir{padding:0 18px}
.ff-info{display:inline-flex;align-items:center}
.ff-fin{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 16px 8px;text-align:center;color:#C9AFC0}
.ff-fin p{margin:0;font-weight:800}
.ff-bulle-creer{position:relative;display:flex;align-items:center;gap:10px;align-self:flex-start;max-width:min(320px,calc(100% - 24px));margin:2px 12px 6px;padding:10px 12px;border:0;border-radius:6px 16px 16px 16px;background:#FFF4E6;color:#120c09;font:inherit;font-weight:800;font-size:13.5px;line-height:1.3;text-align:left;box-shadow:0 10px 26px rgba(0,0,0,.4);cursor:pointer;animation:ff-bulle .35s cubic-bezier(.2,1.4,.4,1) both}
.ff-bulle-creer::before{content:"";position:absolute;left:18px;top:-7px;border:7px solid transparent;border-top:0;border-bottom-color:#FFF4E6}
.ff-bulle-creer small{flex:none;color:#FF2E9A;font-weight:900;font-size:12px}
@keyframes ff-bulle{from{opacity:0;transform:translateY(-6px) scale(.9)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ff-bulle-creer{animation:none}}
.ff-carte-creer{display:flex;flex-direction:column;gap:4px;margin:0 12px 14px;padding:0 0 12px;border-radius:22px;overflow:hidden;background:#1f1714;border:1.5px solid #FF2E9A;color:#FFF4E6}
.ff-carte-creer-decor{position:relative;height:min(240px,40dvh);display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(40% 30% at 75% 22%,rgba(255,220,150,.55),transparent 70%),linear-gradient(180deg,#5a3a2a 0%,#8a5a3a 45%,#c98a5a 46%,#6a4430 47%,#3a261c 100%);margin-bottom:8px}
.ff-carte-creer-decor img{height:88%;max-width:70%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5));animation:ff-respire 2.4s ease-in-out infinite alternate}
.ff-carte-creer-decor span{font-size:64px;align-self:center}
@keyframes ff-respire{to{transform:translateY(-4px) rotate(1deg)}}
@media (prefers-reduced-motion:reduce){.ff-carte-creer-decor img{animation:none}}
.ff-carte-creer>b{padding:0 14px;font-size:18px;font-weight:900;line-height:1.2}
.ff-carte-creer>small{padding:0 14px;font-size:13px;color:#CDB8A4}
.ff-carte-creer .ff-facons-choix{padding:0 12px}
.ff-carte-creer-passer{text-align:center;font-size:12px;color:#CDB8A4;margin-top:6px}
.ff-creer-grand{display:inline-flex;align-items:center;justify-content:center;padding:0 20px;text-decoration:none}
`;

// ── `commentaire-moment.tsx` ──
export const STYLES_COMMENTAIRE = `
.cm{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,6,4,.22);animation:cm-entre .3s ease-out both;pointer-events:auto}
.cm-scene{position:relative;width:min(94%,560px);height:80%;display:flex;align-items:flex-end;justify-content:flex-start}
.cm-figurine{position:relative;margin-left:8%;height:96%;aspect-ratio:3/5;display:flex;align-items:flex-end;justify-content:center;animation:cm-surgit .45s cubic-bezier(.3,1.6,.5,1) both}
.cm-figurine>img{height:100%;width:100%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.cm-figurine b{font-size:96px}
.cm-figurine.danse>img,.cm-figurine.danse .cm-vivante{animation:cm-danse .3s ease-in-out infinite alternate}
.cm-figurine.saute>img,.cm-figurine.saute .cm-vivante{animation:cm-saute .5s ease-in-out infinite}
.cm-figurine.fond>img,.cm-figurine.fond .cm-vivante{animation:cm-fond 2s ease-in-out both}
.cm-gag{position:absolute;transform:translate(-50%,-50%);font-style:normal;line-height:1;animation:cm-tombe .5s cubic-bezier(.3,1.5,.5,1) both}
.cm-autour{position:absolute;font-style:normal;font-size:44px;line-height:1;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) both,cm-flotte 1.4s ease-in-out .4s infinite alternate}
.cm-pensee{position:absolute;left:40%;top:2%;max-width:52%;box-sizing:border-box;margin:0;padding:12px 18px;border-radius:50%/46%;background:#fffdf7;color:#1b0a17;border:3px solid #1b0a17;box-shadow:0 8px 20px rgba(0,0,0,.4);font:800 clamp(13px,3.6vw,21px)/1.2 "Chalkboard SE","Comic Sans MS","Marker Felt",system-ui,sans-serif;text-align:center;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) .15s both}
.cm-pensee span{display:block;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.cm-rond{position:absolute;border-radius:50%;background:#fffdf7;border:3px solid #1b0a17;box-shadow:0 4px 10px rgba(0,0,0,.35)}
.cm-rond.r1{width:18px;height:18px;left:4%;bottom:-16px}
.cm-rond.r2{width:12px;height:12px;left:-6%;bottom:-32px}
.cm-rond.r3{width:8px;height:8px;left:-14%;bottom:-44px}
.cm-aura{position:absolute;left:-40%;right:-40%;top:-10%;bottom:-6%;animation:cm-aura 1.2s ease-in-out infinite alternate;pointer-events:none}
.cm-vivante{position:relative;display:flex;justify-content:center;align-items:flex-end;height:100%;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.cm-eclats{position:absolute;inset:0;pointer-events:none}
.cm-eclats i{position:absolute;transform:translate(-50%,-50%);font-style:normal;font-size:clamp(18px,5vw,30px);line-height:1;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) both,cm-flotte 1.2s ease-in-out .4s infinite alternate}
.cm-bulle{position:absolute;right:1%;top:6%;width:56%;box-sizing:border-box;margin:0;padding:12px 14px;border-radius:18px 18px 18px 4px;background:#FFF4E6;color:#120c09;font-size:clamp(13px,3.8vw,19px);font-weight:800;line-height:1.3;box-shadow:0 10px 26px rgba(0,0,0,.45);animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) .15s both}
.cm-voix{display:flex;gap:10px;align-items:center}
.cm-onde{display:inline-flex;gap:3px;align-items:center;flex:none}
.cm-onde i{width:4px;height:16px;border-radius:2px;background:#FF2E9A;animation:cm-onde .5s ease-in-out infinite alternate}
.cm-onde i:nth-child(2){animation-delay:.12s}.cm-onde i:nth-child(3){animation-delay:.24s}.cm-onde i:nth-child(4){animation-delay:.36s}
.cm-sons{position:absolute;right:1%;bottom:4px;white-space:nowrap;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;font-weight:800}
.cm-qui{display:flex;gap:8px;align-items:center;margin-top:10px;padding:4px 12px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12.5px;font-weight:800}
.cm-qui button{border:0;background:none;color:#FFC23D;font:inherit;font-size:12px;cursor:pointer;padding:4px}
.cm-confettis{position:absolute;inset:-10% 0 0;overflow:hidden;pointer-events:none}
.cm-confettis i{position:absolute;top:-20px;width:8px;height:14px;border-radius:2px;animation:cm-confetti 1.8s ease-in forwards}
@keyframes cm-entre{from{opacity:0}to{opacity:1}}
@keyframes cm-aura{from{opacity:.65;scale:.96}to{opacity:1;scale:1.04}}
@keyframes cm-surgit{from{transform:scale(.3) translateY(30%);opacity:0}to{transform:none;opacity:1}}
@keyframes cm-pop{from{scale:.3;opacity:0}to{scale:1;opacity:1}}
@keyframes cm-tombe{from{transform:translate(-50%,-400%)}to{transform:translate(-50%,-50%)}}
@keyframes cm-flotte{to{translate:0 -10px}}
@keyframes cm-danse{from{transform:rotate(-8deg) translateX(-6px)}to{transform:rotate(8deg) translate(6px,-10px)}}
@keyframes cm-saute{50%{transform:translateY(-22%)}}
@keyframes cm-fond{50%{transform:scaleY(.6) scaleX(1.2);transform-origin:bottom}}
@keyframes cm-onde{from{height:6px}to{height:20px}}
@keyframes cm-confetti{to{transform:translateY(120vh) rotate(540deg)}}
@media (prefers-reduced-motion:reduce){.cm,.cm *{animation:none!important}}
`;

// ── `carte-moment-commente.tsx` ──
export const STYLES_MOMENT_COMMENTE = `
.mcm{margin:12px 10px;border-radius:20px;overflow:hidden;background:#24180f;border:2px solid #FFC23D;box-shadow:0 12px 30px rgba(255,194,61,.16);color:#FFF4E6}
.mcm-qui{margin:0;padding:10px 12px;display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;color:#FFC23D}
.mcm-initiale{flex:none;width:26px;height:26px;border-radius:50%;background:#FFC23D;color:#120c09;display:grid;place-items:center;font-size:13px;font-weight:900}
.mcm-scene{position:relative;display:block;width:100%;aspect-ratio:4/3;max-height:340px;padding:0;border:0;background:#120c09;cursor:pointer;overflow:hidden;font:inherit;color:inherit;text-align:left}
.mcm-fond{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.62)}
.mcm-fige{position:absolute;top:10px;left:10px;padding:4px 9px;border-radius:999px;background:rgba(0,0,0,.62);font-size:12px;font-weight:800}
.mcm-figurine{position:absolute;left:6%;bottom:0;height:78%;width:auto;max-width:44%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.mcm-sans{display:grid;place-items:end center;font-size:72px;width:40%}
.mcm-reaction{position:absolute;left:30%;top:22%;font-size:34px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.mcm-bulle{position:absolute;left:46%;right:12px;top:24%;padding:11px 13px;border-radius:22px 22px 22px 6px;background:#FFF4E6;color:#1b0a17;font-weight:900;font-size:16px;line-height:1.25;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.mcm-gags{position:absolute;right:14px;bottom:12px;font-size:22px;letter-spacing:4px}
.mcm-titre{margin:10px 12px 2px;font-size:14px;font-weight:800;line-height:1.3}
.mcm-boutons{display:flex;gap:8px;padding:8px 12px 12px}
.mcm-voir{flex:1;min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:15px;cursor:pointer}
.mcm-reagir{min-height:46px;padding:0 16px;border:0;border-radius:999px;background:#2c1f15;color:#FFF4E6;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.mcm-voir:active,.mcm-reagir:active,.mcm-scene:active{transform:scale(.97)}
`;

// ── `fil-videos.tsx` ──
export const STYLES_FIL_VIDEOS = STYLES_FIL_FIGURINES + STYLES_COMMENTAIRE + STYLES_MOMENT_COMMENTE + `
.fv-fiche-duel{display:block;width:100%;min-height:46px;margin:8px 0 2px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.fv-fiche-duel:disabled{opacity:.6}
/* ⚖️ (4 décembre 2026) le camp demandé en partant : une petite carte au-dessus du menu */
.fv-camp-partant{position:fixed;left:10px;right:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:40;max-width:460px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:12px 12px 14px;border-radius:22px;background:rgba(24,10,20,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 44px -14px rgba(0,0,0,.85);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;animation:fv-camp-partant .18s ease-out both}
@keyframes fv-camp-partant{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.fv-camp-partant-fermer{position:absolute;right:8px;top:8px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-size:14px;cursor:pointer}
.fv-camp-partant-tete{display:flex;align-items:center;gap:10px;padding-right:38px}
.fv-camp-partant-tete img{flex:none;width:54px;height:34px;border-radius:8px;object-fit:cover}
.fv-camp-partant-tete span{display:flex;flex-direction:column;min-width:0}
.fv-camp-partant-tete small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:#D9C3CB}
.fv-camp-partant-tete b{font-size:18px;line-height:1.15;font-weight:900}
.fv-camp-partant-cotes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fv-camp-partant-cotes button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:84px;padding:8px 6px;border:2px solid rgba(255,255,255,.14);border-radius:18px;background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:15px;font-weight:900;cursor:pointer;transition:transform .12s,opacity .2s;touch-action:manipulation}
.fv-camp-partant-cotes button:active{transform:scale(.95)}
.fv-camp-partant-cotes button em{font-style:normal;font-size:34px;line-height:1.1}
.fv-camp-partant-cotes button.mien{border-color:#FF2E9A;background:rgba(255,46,154,.2)}
.fv-camp-partant-cotes button.autre{opacity:.5}
.fv-camp-partant-fait{margin:0;font-size:13.5px;font-weight:800;color:#8FE3B0}
.fv-camp-partant-duel{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 8px 22px rgba(255,46,154,.45);animation:fv-camp-partant .2s ease-out both}
.fv-camp-partant-note{margin:0;font-size:13px;color:#FFB4A0}
.fv{position:fixed;inset:0;z-index:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;background:#0B0409;color:#FBF3EA;
  padding:calc(60px + env(safe-area-inset-top)) 0 calc(112px + env(safe-area-inset-bottom));box-sizing:border-box}
.fv::-webkit-scrollbar{display:none}
/* 👯 (« Mes groupes », 30 novembre 2026) le fil d'un proche : par-dessus tout, son en-tête et le retour */
.fv.fv-proche{z-index:45;padding-top:calc(66px + env(safe-area-inset-top));padding-bottom:calc(24px + env(safe-area-inset-bottom))}
.fv.fv-proche .fv-masque{display:none}
.fv-proche-tete{position:fixed;left:0;right:0;top:0;z-index:7;display:flex;align-items:center;gap:10px;box-sizing:border-box;height:calc(58px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 12px 0;background:#0B0409;border-bottom:1px solid rgba(255,255,255,.08)}
.fv-proche-tete>span{display:flex;flex-direction:column;min-width:0}
.fv-proche-tete b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv-proche-tete small{font-size:12px;color:#C9AFC0}
.fv-proche-retour{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:20px;cursor:pointer}
/* (le haut de l'écran, sous la barre de l'appli, reste sombre : rien n'y passe en glissant ; la barre des thèmes colle
   juste dessous, « Quoi de neuf ? » au-dessus d'elle s'en va en glissant) */
.fv-masque{position:sticky;top:calc(-60px - env(safe-area-inset-top));z-index:6;height:calc(60px + env(safe-area-inset-top));margin-top:calc(-60px - env(safe-area-inset-top));background:#0B0409;pointer-events:none}
.fv-filtres{position:sticky;top:0;z-index:5;display:flex;gap:8px;padding:8px 16px 10px;overflow-x:auto;scrollbar-width:none;background:linear-gradient(#0B0409 85%,rgba(11,4,9,0))}
.fv .qn{padding:6px 0 14px;scroll-snap-align:none}
.fv-filtres::-webkit-scrollbar{display:none}
.fv-filtres button{flex:none;min-height:36px;padding:0 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);color:#FBF3EA;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;white-space:nowrap}
.fv-filtres button[aria-pressed="true"]{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.fv-attente{display:flex;flex-direction:column;align-items:center;gap:20px;padding:56px 16px 24px;text-align:center}
.fv-attente-tele{position:relative;width:min(240px,64vw);aspect-ratio:16/10;border:6px solid #3a1530;border-radius:20px;background:#120610;overflow:hidden;box-shadow:0 0 44px rgba(255,46,154,.28)}
.fv-attente-tele::before{content:"";position:absolute;inset:-10px;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 2px,transparent 2px 5px);animation:fv-neige .45s steps(3) infinite}
.fv-attente-tele::after{content:"";position:absolute;left:50%;bottom:-6px;width:70px;height:6px;margin-left:-35px;border-radius:3px;background:#3a1530}
.fv-attente-tele b{position:absolute;inset:0;display:grid;place-items:center;font-size:52px;animation:fv-popcorn .9s cubic-bezier(.3,1.6,.5,1) infinite alternate}
.fv-attente-rang{display:flex;gap:16px}
.fv-attente-siege{position:relative;display:grid;place-items:center;width:52px;height:40px;border-radius:14px 14px 8px 8px;background:linear-gradient(#6b2f55,#4a1d3c);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
.fv-attente-siege i{font-style:normal;font-size:28px;transform:translateY(-14px);animation:fv-spectateur 1.6s ease-in-out infinite}
.fv-attente p{margin:0;min-height:1.4em;font-size:15px;font-weight:800;color:#FFB3D9;animation:fv-entre .35s ease-out}
@keyframes fv-neige{to{transform:translateY(5px)}}
@keyframes fv-popcorn{from{transform:translateY(8px) rotate(-8deg) scale(.9)}to{transform:translateY(-10px) rotate(8deg) scale(1.08)}}
@keyframes fv-spectateur{0%,60%,100%{transform:translateY(-14px) scale(1)}20%{transform:translateY(-30px) scale(1.25)}}
.fv-message{margin:24px 16px;padding:18px;border-radius:18px;background:rgba(255,255,255,.06);display:flex;flex-direction:column;gap:10px;text-align:center}
.fv-message h2{margin:0;font-size:18px}
.fv-message p{margin:0;color:#E6CFDC;line-height:1.4}
.fv-bouton{min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;cursor:pointer}
.fv-second{background:rgba(255,255,255,.1)}
/* (lot FV10, le propriétaire, avec une capture d'Instagram : « que chaque zone vidéo, avec les émoticônes et la zone de
   texte, soit bien identifiable ») chaque carte, un bloc à elle : un fond un peu plus clair, un filet en haut et en bas,
   un vrai espace avant la suivante */
.fv-carte{position:relative;margin:0 0 14px;padding:0 0 16px;background:#150A12;border-top:1px solid rgba(255,255,255,.07);border-bottom:1px solid rgba(255,255,255,.07)}
.fv-carte.fv-autour{padding-top:12px}
.fv-tete{display:flex;align-items:center;gap:8px;padding:0 16px 8px;font-size:12.5px;color:#C9AFC0;min-width:0}
.fv-theme{flex:none;color:#FBF3EA;font-weight:800}
.fv-theme::after{content:"·";margin-left:8px;color:#8a7383;font-weight:400}
.fv-suivie{position:absolute;top:10px;left:10px;z-index:3;max-width:calc(100% - 90px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 10px;border-radius:999px;background:rgba(58,24,48,.88);border:1px solid #FF2E9A;color:#FFF4E6;font-size:12px;font-weight:800;pointer-events:none}
.fv-raison{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-raison.proches{color:#F2C46B;font-weight:800}
.fv-video{position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden}
.fv-video.recadree{aspect-ratio:4/5}
.fv-video[data-apercu-joue]{cursor:pointer}
.fv-reprendre{position:absolute;inset:0;z-index:4;display:grid;place-items:center;width:100%;border:0;padding:0;background:rgba(11,4,9,.38);cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-reprendre span{display:grid;place-items:center;width:68px;height:68px;padding-left:5px;border-radius:50%;background:rgba(11,4,9,.66);color:#fff;font-size:28px;box-shadow:0 6px 18px rgba(0,0,0,.4);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fv-reprendre:focus-visible span{outline:3px solid #FF8FCB;outline-offset:3px}
.fv-eclair{position:absolute;left:50%;top:50%;z-index:5;display:grid;place-items:center;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(11,4,9,.6);color:#fff;font-size:24px;font-weight:900;pointer-events:none;animation:fv-eclair .7s ease-out forwards}
.fv-video.en-pause .fv-eclair{display:none}
@keyframes fv-eclair{0%{opacity:0;transform:scale(.6)}25%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
.fv-video.haute{aspect-ratio:9/16;max-height:calc(100dvh - 230px - env(safe-area-inset-top) - env(safe-area-inset-bottom));width:auto;margin:0 auto}
.fv-vignette{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}
.fv-pops{position:absolute;inset:0;z-index:3;pointer-events:none}
.fv-pop{position:absolute;right:8px;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:rgba(11,4,9,.72);font-size:12px;font-weight:800;animation:fv-pop 2.7s ease-out forwards}
.fv-pop b{font-size:18px}
@keyframes fv-pop{0%{opacity:0;transform:translateX(30px) scale(.8)}12%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
.fv-dits{position:absolute;left:8px;bottom:8px;z-index:3;display:flex;flex-direction:column;gap:5px;max-width:72%;pointer-events:none}
.fv-dit{display:flex;align-items:flex-start;gap:6px;margin:0;padding:4px 10px 4px 4px;border-radius:14px;background:rgba(11,4,9,.74);font-size:12.5px;line-height:1.3;animation:fv-entre .3s ease-out;transition:opacity .6s}
.fv-dit.part{opacity:0}
.fv-dit.proche b{color:#F2C46B}
.fv-dit span{min-width:0;overflow-wrap:anywhere}
@keyframes fv-entre{from{opacity:0;transform:translateY(8px)}}
.fv-moment{position:absolute;inset:0;z-index:4;pointer-events:none}
.fv-reagir-attend{opacity:.4}
.fv-actions.avec-ma-figurine{flex-wrap:wrap;align-items:center;row-gap:2px}
.fv-reac-titre{flex:1 0 100%;display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0;padding:2px 8px 0;font-size:14px;font-weight:900;color:#FBF3EA}
.fv-reac-titre small{font-size:11px;font-weight:700;color:#C9AFC0;white-space:nowrap}
.fv-reac-titre small b{color:#ff2e8f;letter-spacing:1px;font-weight:900}
.fv-reac-rang{flex:1 1 0;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 4px;scroll-snap-type:x proximity}
.fv-reac-rang::-webkit-scrollbar{display:none}
.fv-actions .fv-reac-fig{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;width:50px;min-width:50px;min-height:0;padding:3px 0;border-radius:14px;background:rgba(255,255,255,.06);font-size:10.5px;font-weight:800;scroll-snap-align:start}
.fv-reac-tete{position:relative;width:40px;height:40px;border-radius:50%;overflow:hidden;background:#3a1a2c}
.fv-reac-tete img{width:100%;height:100%;object-fit:cover;object-position:center 12%}
.fv-reac-tete i{position:absolute;right:-1px;bottom:-1px;font-style:normal;font-size:14px;line-height:1}
.fv-reac-fig small{font-size:10.5px;color:#EBD7E2;white-space:nowrap}
.fv-actions{position:relative}
.fv-reste{position:absolute;right:12px;top:-10px;color:#ff2e8f;font-size:11px;letter-spacing:1px;white-space:nowrap;pointer-events:none}
.fv-grand{position:absolute;left:8px;top:8px;z-index:3;min-height:32px;padding:0 10px;border:0;border-radius:999px;background:rgba(11,4,9,.66);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.fv-rond{width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#3a1530;flex:none}
.fv-initiale{display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#FBF3EA}
.fv-ligne-canape{display:flex;align-items:center;gap:8px;margin:10px 12px 2px;padding:8px 8px 8px 10px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
.fv-ligne-canape .fv-rangee{flex:1;min-width:0;padding:0;min-height:0}
.fv-ligne-canape .fv-rangee-texte{font-size:13px}
.fv-ligne-canape .fv-entrer{min-width:0;min-height:40px;padding:5px 13px;font-size:13.5px;border-radius:99px}
.fv-rangee-seule{display:contents}
.fv-rangee{display:flex;align-items:center;gap:8px;width:100%;margin:0;padding:8px 16px 0;min-height:40px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-direct{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;background:rgba(255,46,154,.16);color:#FFB3D9;font-weight:800}
.fv-direct::before{content:"";width:7px;height:7px;border-radius:50%;background:#FF2E9A;animation:fv-bat 1.2s infinite}
@keyframes fv-bat{50%{opacity:.35}}
.fv-tetes>span.direct{box-shadow:0 0 0 2px #FF2E9A}
.fv-pop.direct,.fv-dit.direct{box-shadow:0 0 0 1.5px rgba(255,46,154,.75)}
.fv-gradin{margin:8px 0 2px;padding:30px 8px 10px;background:radial-gradient(120% 90% at 50% 0%,rgba(255,46,154,.18),transparent 70%),linear-gradient(180deg,#22091B,#170812);border-block:1px solid rgba(255,255,255,.08);animation:fv-deplie .35s cubic-bezier(.3,.9,.3,1)}
@keyframes fv-deplie{from{opacity:0;transform:translateY(-8px)}}
.fv-rang{display:flex;justify-content:center;gap:2px}
.fv-rang.arriere{transform:scale(.84);transform-origin:50% 100%;margin-bottom:-8px;opacity:.85}
.fv-siege{position:relative;width:64px;min-height:96px;display:flex;flex-direction:column;align-items:center}
.fv-jeu{padding:6px 12px 0}
.fv-jeu .sj-carte{margin:0}
.fv-jouer:disabled{opacity:.35}
.fv-menu-jeux{display:flex;flex-wrap:wrap;gap:6px;padding:4px 12px 2px}
.fv-menu-jeux button{border:0;border-radius:999px;padding:9px 14px;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.fv-feuille-jeu{color:#FBF3EA}
.fv-feuille-jeu .so-bouton{border:0;border-radius:999px;padding:10px 16px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.fv-feuille-jeu .so-bouton.doux{background:rgba(255,255,255,.1);color:#FBF3EA}
.fv-feuille-jeu .so-bouton:disabled{opacity:.45;cursor:default}
.fv-feuille-jeu .so-refus{margin:0;color:#FFB3C1;font-size:13px;font-weight:700}
.fv-fiche-gestes button.defi{background:#FF9F43;color:#2b1600}
.fv-fauteuil{position:absolute;left:5px;right:5px;top:34px;height:30px;border-radius:12px 12px 7px 7px;background:linear-gradient(#6b2f55,#4a1d3c);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
/* 🛋️ (lot L1) une place libre : un vrai fauteuil vide, plus une case en pointillés */
.fv-siege.vide .fv-fauteuil{opacity:.42}
.fv-assise{position:relative;height:62px;width:auto;max-width:60px;object-fit:contain;-webkit-user-drag:none}
span.fv-assise{width:40px;height:40px;margin:14px 0 8px;border-radius:50%;background:#3a1530}
.fv-siege.la .fv-assise{filter:drop-shadow(0 0 6px rgba(255,46,154,.85))}
/* 🎭 (30 novembre 2026, le soir) un Mini-moi vivant de la salle : la même place, sa tête qui change */
div.fv-assise.fv-vivante{display:block;width:auto;max-width:none}
div.fv-assise.fv-vivante .fvv{display:block}
.fv-siege small{position:relative;font-size:10.5px;font-weight:800;line-height:1.2;max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-siege.proche small{color:#F2C46B}
.fv-quand{font-size:9px;color:#C9AFC0;line-height:1.2;white-space:nowrap}
.fv-siege.la .fv-quand{color:#FFB3D9;font-weight:800}
.fv-bulle{position:absolute;top:-12px;right:4px;z-index:2;font-size:17px}
.fv-parole{position:absolute;bottom:calc(100% - 4px);left:50%;z-index:3;transform:translateX(-50%);max-width:150px;padding:4px 9px;border-radius:12px 12px 12px 3px;background:#FBF3EA;color:#22091B;font-size:10.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:fv-entre .3s ease-out}
.fv-silence{margin:8px 0 0;text-align:center;font-size:11.5px;color:#C9AFC0}
.fv-replier{display:block;margin:8px auto 0;min-height:34px;padding:0 14px;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
.fv-tetes{display:flex;flex:none}
.fv-tetes>span{position:relative;margin-left:-8px;border-radius:50%;border:2px solid #0B0409}
.fv-tetes>span:first-child{margin-left:0}
.fv-tetes>span.proche{border-color:#F2C46B}
.fv-tetes>span.toi{border-color:#FF2E9A}
.fv-tetes i{position:absolute;right:-4px;bottom:-4px;font-style:normal;font-size:12px}
.fv-rangee-texte{min-width:0;font-size:12.5px;color:#E6CFDC;line-height:1.3}
.fv-actions{display:flex;align-items:center;gap:2px;padding:6px 10px 0}
.fv-actions button,.fv-com{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:0;border-radius:999px;background:none;color:#FBF3EA;font:inherit;font-size:22px;cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent}
.fv-actions button:active{transform:scale(1.25)}
.fv-actions{gap:0;padding-left:4px;padding-right:4px}
.fv-actions button[data-reagir]{flex:1 1 0;min-width:36px}
.fv-com{margin-left:auto;gap:4px;padding:0 10px;font-size:15px;font-weight:800;background:rgba(255,255,255,.07)}
.fv-dire{display:flex;gap:8px;padding:6px 16px 0}
.fv-dire input{flex:1;min-width:0;min-height:42px;padding:0 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);color:#FBF3EA;font:inherit;font-size:16px}
.fv-dire input::placeholder{color:#a88f9f}
.fv-dire button{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:#FF2E9A;color:#fff;font:inherit;font-size:16px;cursor:pointer}
.fv-dire button:disabled{opacity:.45;cursor:default}
.fv-accord{display:flex;flex-direction:column;gap:8px;margin:8px 16px 0;padding:10px 12px;border-radius:14px;background:rgba(79,143,240,.16);font-size:13.5px;line-height:1.4}
.fv-accord-boutons{display:flex;justify-content:flex-end;gap:8px}
.fv-accord-boutons button{border:0;border-radius:999px;padding:8px 14px;background:rgba(255,255,255,.12);color:#FBF3EA;font:inherit;font-weight:800;cursor:pointer}
.fv-accord-boutons .oui{background:#4f8ff0;color:#fff}
.fv-note{margin:8px 16px 0;font-size:13px;color:#F2C46B;line-height:1.35}
.fv-infos{display:flex;align-items:center;gap:12px;padding:12px 16px 0;min-width:0}
.fv-infos-texte{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.fv-infos b{font-size:15px;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fv-infos small{font-size:12.5px;color:#C9AFC0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 🛋️ (lot FV10) « Entrer » : un vrai bouton, à côté du titre ; combien sont dedans, quand il y a du monde */
.fv-entrer{flex:none;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:92px;min-height:44px;padding:5px 14px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#B8247F);color:#fff;font:inherit;font-size:14px;font-weight:900;line-height:1.15;white-space:nowrap;cursor:pointer;box-shadow:0 8px 18px -10px rgba(255,46,154,.9);-webkit-tap-highlight-color:transparent}
.fv-entrer:active{transform:scale(.96)}
.fv-entrer.dedans{background:rgba(255,46,154,.16);color:#FFB3D9;box-shadow:inset 0 0 0 1.5px #FF2E9A}
.fv-entrer.ouverte{background:rgba(255,255,255,.1);color:#FBF3EA;box-shadow:none}
.fv-entrer small.fv-direct{gap:4px;padding:0;background:none;color:inherit;font-size:10.5px;font-weight:800}
.fv-entrer small.fv-direct::before{width:6px;height:6px;background:#fff}
.fv-entrer.dedans small.fv-direct::before{background:#FF2E9A}
/* 📤 (lot FV5) « Envoyer ta réaction » : la pastille sur la vidéo, après mon grand moment ; la feuille */
.fv-envoi{position:absolute;left:50%;bottom:12px;z-index:5;display:flex;align-items:center;gap:7px;min-height:38px;padding:4px 14px 4px 4px;transform:translateX(-50%);overflow:hidden;border:1px solid #ff6fbd;border-radius:999px;background:rgba(43,20,36,.94);color:#FFF4E6;font:inherit;font-size:13.5px;font-weight:800;white-space:nowrap;cursor:pointer;box-shadow:0 8px 20px -8px #000;animation:fv-envoi-monte .35s ease-out both}
.fv-envoi i{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#FF2E9A;color:#fff}
.fv-envoi small{font-size:12px;font-weight:600;color:#d9c3cf}
/* (⚡ phase 1, P2 : la frise des moments, posée au bas de la vidéo ; elle ne prend aucun toucher) */
.fv-frise{position:absolute;left:10px;right:10px;bottom:8px;height:3px;border-radius:2px;background:rgba(255,255,255,.28);pointer-events:none;z-index:3}
.fv-frise-lu{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:#FF2E9A;transition:width .5s linear}
.fv-frise-repere{position:absolute;bottom:4px;transform:translateX(-50%);font-size:13px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.fv-frise-repere.divise{font-size:16px}
.fv-frise-bandeau{position:absolute;left:10px;right:10px;top:10px;margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:14px;background:rgba(10,10,20,.72);color:#fff;font-size:13px;font-weight:700;pointer-events:none;z-index:3;animation:fv-frise-entre .35s ease-out}
.fv-frise-cote{display:inline-flex;align-items:center;gap:2px}
/* 🛋️ (3 décembre 2026) les habitués du salon : leur badge ambre, celui qui me répond se penche vers moi, 1,5 s */
.fv-siege.habitue .fv-assise{transition:transform .5s cubic-bezier(.3,1.4,.5,1),rotate .4s ease,translate .4s ease}
.fv-siege.habitue.parle.penche-d .fv-assise{transform:rotate(7deg) translateX(3px)}
.fv-siege.habitue.parle.penche-g .fv-assise{transform:rotate(-7deg) translateX(-3px)}
.fv-habitue-h{position:absolute;right:2px;top:0;z-index:3;width:17px;height:17px;border-radius:50%;display:grid;place-items:center;background:#F5B53D;color:#1b1020;font-size:10.5px;font-weight:900;line-height:1}
.fv-habitue-badge{color:#F5B53D;font-weight:800}
.fv-habitue-role{color:#FBF3EA;opacity:.8}
.fv-siege.habitue .fv-assise{filter:drop-shadow(0 0 5px rgba(245,181,61,.55))}
.fv-frise-repere.touchable{pointer-events:auto;border:0;background:transparent;padding:6px;margin-bottom:-6px;cursor:pointer;color:inherit}
/* ⚖️ (lot R2) l'écran des camps : ecran-camps.tsx */
/* 🪧 (phase 1, P3) la pancarte plantée à la seconde : son Mini-moi la lève, en bas à gauche de la vidéo */
.fv-pancarte{position:absolute;left:12px;bottom:22px;z-index:6;display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:70%;animation:fv-pancarte-leve .45s cubic-bezier(.2,1.4,.4,1)}
.fv-pancarte-panneau{margin:0;padding:8px 12px;border-radius:6px;background:#FFF6DC;color:#1B1020;font-size:18px;font-weight:900;line-height:1.15;letter-spacing:-.01em;box-shadow:0 3px 0 #C9A96B,0 6px 14px rgba(0,0,0,.45);transform:rotate(-2deg);word-break:break-word}
.fv-pancarte.proche .fv-pancarte-panneau{box-shadow:0 3px 0 #FF2E9A,0 6px 14px rgba(0,0,0,.45)}
.fv-pancarte-qui{display:flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;border-radius:999px;background:rgba(10,10,20,.7);color:#fff;font-size:12px}
.fv-pancarte-qui .fv-rond{width:26px;height:26px}
.fv-pancarte-qui button{border:0;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:11px;text-decoration:underline;padding:2px 4px;cursor:pointer}
@keyframes fv-pancarte-leve{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.fv-planter{position:relative;display:inline-flex;align-items:center;justify-content:center;padding:0;background:transparent;border:0}
.fv-planter .fv-rond{width:30px;height:30px}
.fv-planter i{position:absolute;right:-4px;bottom:-4px;font-size:13px;font-style:normal}
.fv-planter.clignote .fv-rond{animation:fv-planter-clignote 1.6s ease-in-out infinite}
@keyframes fv-planter-clignote{0%,100%{box-shadow:0 0 0 0 rgba(255,246,220,0)}50%{box-shadow:0 0 0 4px rgba(255,246,220,.55)}}
.fv-planter-feuille{display:flex;flex-direction:column;gap:8px;margin:8px 16px 0;padding:10px 12px;border-radius:14px;background:rgba(255,246,220,.12);font-size:13px}
.fv-planter-feuille input{font:inherit;font-size:16px;font-weight:800;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#FFF6DC;color:#1B1020}
.fv-frise-cote .fv-rond{width:22px;height:22px}
@keyframes fv-frise-entre{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.fv-envoi-temps{position:absolute;left:0;bottom:0;height:2px;width:100%;background:#FF2E9A;transform-origin:0 50%;animation:fv-envoi-temps var(--duree) linear forwards}
@keyframes fv-envoi-monte{from{opacity:0;transform:translate(-50%,10px)}}
.fv-video:has(.fv-envoi) .fv-dits{bottom:58px;transition:bottom .25s}
@keyframes fv-envoi-temps{to{transform:scaleX(0)}}
.fv-voile{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6)}
.fv-feuille{position:relative;box-sizing:border-box;width:100%;max-width:520px;max-height:88dvh;overflow:auto;padding:22px 18px calc(22px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#21101a;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.fv-feuille-fermer{position:absolute;right:10px;top:10px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:16px;cursor:pointer}
@media (min-width:760px){.fv-voile{align-items:center}.fv-feuille{border-radius:22px}}
.fv-voile-discussion{align-items:flex-end}
.fv-discussion{display:flex;flex-direction:column;height:78dvh;max-height:78dvh;padding:0;overflow:hidden}
.fv-discussion::before{content:"";flex:none;display:block;width:40px;height:5px;margin:8px auto 0;border-radius:3px;background:rgba(255,255,255,.25)}
.fv-discussion-tete{position:relative;flex:none;display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 52px;border-bottom:1px solid rgba(255,255,255,.08)}
.fv-discussion-tete b{font-size:16px}
.fv-discussion-fermer{position:absolute;left:8px;top:50%;width:40px;height:40px;margin-top:-20px;border:0;border-radius:50%;background:none;color:#FFF4E6;font:inherit;font-size:18px;cursor:pointer}
.fv-discussion-fermer:hover{background:rgba(255,255,255,.08)}
.fv-discussion-corps{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 14px 0}
@media (min-width:760px){.fv-voile-discussion{align-items:center}.fv-discussion{width:min(640px,calc(100% - 48px));max-width:640px;height:min(820px,86dvh);max-height:86dvh;border-radius:18px}.fv-discussion::before{display:none}.fv-discussion-tete{min-height:54px}}
.fv-siege.touchable{cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-siege.touchable:focus-visible{outline:2px solid #FF8FCB;outline-offset:2px;border-radius:12px}
.fv-fiche-tete{display:flex;align-items:flex-end;gap:14px;margin:0 36px 12px 0}
.fv-fiche-tete img,.fv-fiche-tete .fv-initiale{flex:none;height:150px;width:auto;max-width:42%;object-fit:contain;filter:drop-shadow(0 10px 14px rgba(0,0,0,.45))}
.fv-fiche-tete h2{margin:0;font-size:22px;line-height:1.15}
.fv-fiche-tete small{display:block;margin-top:2px;font-size:12.5px;color:#d9c3cf}
.fv-fiche-bonjour{margin-top:8px;min-height:36px;padding:0 12px;border:1px solid rgba(255,143,203,.4);border-radius:999px;background:rgba(255,46,154,.12);color:#FFF4E6;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.fv-fiche-passions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px;font-size:13px}
.fv-fiche-passions b{margin-right:2px}
.fv-fiche-passions span{padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.08)}
.fv-fiche-gestes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.fv-fiche-gestes button,.fv-fiche-liens a,.fv-fiche-liens button,.fv-fiche-signaler button{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 12px;border:0;border-radius:14px;background:rgba(255,255,255,.08);color:#FFF4E6;font:inherit;font-size:14px;font-weight:800;text-decoration:none;cursor:pointer}
.fv-fiche-liens{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.fv-fiche-liens button,.fv-fiche-liens a:not(.clair){background:#FF2E9A;color:#fff}
.fv-fiche-liens .ferme{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 10px;border-radius:14px;border:1px dashed rgba(255,255,255,.2);font-size:12.5px;color:#d9c3cf;text-align:center}
.fv-fiche-note{margin:0 0 10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06);font-size:13px;color:#ead6e2}
.fv-fiche-gestes.eteints button{opacity:.42;cursor:default}
.fv-fiche-attente span{min-height:44px;border-radius:14px;background:rgba(255,255,255,.08);animation:fv-attente-fiche 1s ease-in-out infinite alternate}
@keyframes fv-attente-fiche{from{opacity:.45}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.fv-fiche-attente span{animation:none}}
.fv-fiche-mots{display:grid;gap:6px;margin-bottom:10px;font-size:13.5px}
.fv-fiche-mots p{margin:0;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06)}
.fv-fiche-mots small{color:#d9c3cf}
.fv-fiche-vocaux{display:flex;gap:8px;overflow-x:auto}
.fv-fiche-vocaux button{flex:none;position:relative;width:110px;padding:0;border:0;border-radius:10px;overflow:hidden;background:#000;color:#fff;font:inherit;cursor:pointer}
.fv-fiche-vocaux img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;opacity:.8}
.fv-fiche-vocaux span{position:absolute;left:6px;bottom:4px;font-size:12px;font-weight:800}
.fv-fiche-signaler{display:grid;gap:8px}
.fv-fiche-signaler small{color:#d9c3cf}
.fv-fiche-discret{display:flex;justify-content:center;gap:18px;margin-top:4px}
.fv-fiche-discret button{min-height:40px;border:0;background:none;color:#d9c3cf;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}

/* 🧭 (lot FV4) les séances de ses proches, un rendez-vous de Mes groupes */
.fv-neige{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#1c0d18 0 2px,#2a1424 2px 4px)}
.fv-rdv-e{position:absolute;inset:0;display:grid;place-items:center;font-size:72px;background:radial-gradient(circle,#3a1530,#170812)}
.fv-devant{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;justify-content:center;gap:4px;padding:28px 8px 4px;background:linear-gradient(rgba(11,4,9,0),rgba(11,4,9,.78));pointer-events:none}
.fv-devant-fig{display:flex;flex-direction:column;align-items:center;min-width:0;animation:fv-entre .4s ease-out backwards}
.fv-devant-fig img{height:74px;width:auto;max-width:72px;object-fit:contain;-webkit-user-drag:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
.fv-devant-fig small{max-width:72px;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.fv-autour-bas{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px 16px 0;min-width:0}
.fv-autour-bas>b{font-size:16px;line-height:1.3;overflow-wrap:anywhere}
.fv-autour-bas>p{margin:0;font-size:13.5px;line-height:1.4;color:#E6CFDC}
.fv-autour-bas .fv-note{margin:0}
.fv-autour-bas .fv-bouton{display:inline-flex;align-items:center;justify-content:center;padding:0 18px;font-size:15px;text-decoration:none;box-sizing:border-box}
.fv-autour-bas .fv-bouton:disabled{opacity:.6;cursor:default}
.fv-boutons{display:flex;flex-wrap:wrap;gap:8px}
.fv-places{display:flex;flex-wrap:wrap;gap:4px}
.fv-place{display:inline-flex;border-radius:50%;border:2px solid #F2C46B}
.fv-place.libre{width:28px;height:28px;align-items:center;justify-content:center;border:2px dashed rgba(255,255,255,.3);color:#C9AFC0;font-size:13px}
.fv-rdv-mot{font-size:13.5px;font-style:italic;color:#FBF3EA;quotes:"« " " »"}
/* 🛋️ (lot FV6) LA SALLE EN PLEIN ÉCRAN : le fil se replie sur la carte (le même lecteur continue de jouer), la vidéo en
   haut, la salle qui prend la place qui reste, les réactions et « Dis un mot » en bas, sans défiler */
.fv.fv-plein{z-index:45;overflow:hidden;padding:env(safe-area-inset-top) 0 0;overscroll-behavior:none}
.fv.fv-plein>:not(.pleine):not([data-apercu-hote]){display:none!important}
.fv-carte.pleine{display:flex;flex-direction:column;box-sizing:border-box;height:calc(100dvh - env(safe-area-inset-top));margin:0;padding:4px 0 calc(8px + env(safe-area-inset-bottom));border:0;background:none;animation:fv-plein .25s ease-out}
.fv.fv-plein{transition:transform .2s ease-out}
.fv-carte.pleine::before{content:"";flex:none;display:block;width:44px;height:5px;margin:4px auto 8px;border-radius:3px;background:rgba(255,255,255,.28)}
@keyframes fv-plein{from{opacity:.4}}
.fv-carte.pleine .fv-tete,.fv-carte.pleine .fv-video,.fv-carte.pleine .fv-infos,.fv-carte.pleine .fv-rangee,.fv-carte.pleine .fv-actions,.fv-carte.pleine .fv-dire{flex:none}
/* (🛋️ lot FV8, le propriétaire : « quand je clique sur Entrer, il n'y a que les Mini-moi, on ne voit plus du tout la vidéo » —
   une vidéo en hauteur, centrée dans la colonne, n'avait plus de largeur : elle s'écrasait à rien. Sa hauteur est donnée, sa
   largeur en découle) */
.fv-carte.pleine .fv-video.haute{align-self:center;width:auto;height:min(46dvh,calc(100dvh - 420px));max-height:none}
.fv-carte.pleine .fv-video.recadree{aspect-ratio:16/9}
.fv-carte.pleine .fv-grand{display:none}
/* (en plein écran : le titre sur une ligne, sans la chaîne ; « Replier ▴ » à côté) */
.fv-carte.pleine .fv-infos{padding:8px 12px 0}
.fv-carte.pleine .fv-infos small{display:none}
.fv-carte.pleine .fv-infos b{-webkit-line-clamp:1;font-size:14px}
.fv-carte.pleine .fv-entrer{min-height:36px;padding:3px 12px}
/* (lot FV10 : en plein écran sur un téléphone, la rangée redit ce que montre la salle juste dessous — elle laisse sa place) */
.fv-carte.pleine .fv-rangee{display:none}
.fv-carte.pleine .fv-gradin{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;margin:4px 0;padding:18px 8px 8px;overflow:hidden;animation:none}
.fv-carte.pleine .fv-rang{gap:6px}
.fv-carte.pleine .fv-siege{width:84px;min-height:132px}
.fv-carte.pleine .fv-rang.cinq .fv-siege{width:min(84px,calc((100vw - 48px) / 5))}
.fv-carte.pleine .fv-fauteuil{left:6px;right:6px;top:56px;height:42px;border-radius:16px 16px 9px 9px}
.fv-carte.pleine .fv-assise{height:96px;max-width:84px}
.fv-carte.pleine span.fv-assise{width:56px;height:56px;margin:22px 0 14px;font-size:18px}
.fv-carte.pleine .fv-siege small{font-size:12px;max-width:82px}
.fv-carte.pleine .fv-quand{font-size:10.5px}
.fv-carte.pleine .fv-bulle{font-size:22px;top:-14px}
.fv-carte.pleine .fv-rang.arriere{transform:scale(.8);margin-bottom:-14px}
/* 🛋️ (lot L1) la salle vivante : les places, les annonces, la salle tournée vers celui qui réagit, le fil de lumière, les mots, « ça divise » */
.fv-siege .fv-assise{transition:rotate .4s ease,translate .4s ease}
.fv-siege.tourne-d .fv-assise{rotate:7deg;translate:3px 0}
.fv-siege.tourne-g .fv-assise{rotate:-7deg;translate:-3px 0}
.fv-siege.non .fv-assise{animation:fv-non .45s ease-in-out 3}
@keyframes fv-non{25%{rotate:-6deg}75%{rotate:6deg}}
.fv-siege.arrive .fv-assise{animation:fv-arrive .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes fv-arrive{from{opacity:0;translate:0 -24px;scale:.7}}
.fv-inviter{position:absolute;left:50%;top:6px;z-index:2;transform:translateX(-50%);min-height:30px;padding:0 10px;border:1.5px dashed rgba(255,196,140,.55);border-radius:999px;background:rgba(23,8,18,.72);color:#FBF3EA;font:inherit;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-inviter:focus-visible{outline:2px solid #FF8FCB;outline-offset:2px}
.fv-places{position:absolute;right:8px;top:6px;z-index:3;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);color:#FBF3EA;font-size:11px;font-weight:800;white-space:nowrap}
.fv-annonce{position:absolute;left:50%;top:30px;z-index:7;transform:translateX(-50%);max-width:calc(100% - 24px);padding:5px 12px;border-radius:999px;background:rgba(31,23,20,.94);border:1.5px solid #FFC23D;color:#FBF3EA;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:fv-annonce .35s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-annonce{from{opacity:0;transform:translate(-50%,-8px)}}
.fv-gradin .fv-moment[data-scene-autre]{bottom:auto}
.fv-lien{position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:visible}
.fv-lien path{fill:none;stroke:#FFC23D;stroke-width:3.5;stroke-linecap:round;stroke-dasharray:900;stroke-dashoffset:900;animation:fv-trace .7s ease-out forwards}
@keyframes fv-trace{to{stroke-dashoffset:0}}
.fv-carte.pleine .fv-video .fv-dits{display:none}
.fv-carte.pleine .fv-gradin{padding-bottom:62px}
.fv-mots-salle{position:absolute;left:8px;right:8px;bottom:6px;z-index:4;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}
.fv-mots-salle p{display:flex;align-items:center;gap:6px;max-width:100%;margin:0;padding:3px 10px 3px 3px;border-radius:14px;background:rgba(31,23,20,.9);border:1px solid rgba(255,196,140,.16);font-size:11.5px;line-height:1.25;animation:fv-monte .3s ease-out}
.fv-mots-salle p span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-mots-salle b{color:#FFC23D}
.fv-mots-salle p.proche b{color:#F2C46B}
.fv-mots-salle .fv-rond{width:20px;height:20px;flex:none}
@keyframes fv-monte{from{opacity:0;transform:translateY(6px)}}
.fv-coupe-carte{position:absolute;left:8px;right:8px;bottom:6px;z-index:6;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:16px;background:linear-gradient(90deg,rgba(255,194,61,.2),rgba(255,46,154,.18)),#1d0b17;border:1.5px solid rgba(255,194,61,.6);animation:fv-monte .35s ease-out}
.fv-coupe-carte .fv-rond{width:32px;height:32px;flex:none}
.fv-coupe-carte-texte{display:flex;flex:1;flex-direction:column;min-width:0}
.fv-coupe-carte-texte b{font-size:12.5px;line-height:1.2}
.fv-coupe-carte-texte small{font-size:11px;line-height:1.2;color:#C9AFC0}
.fv-coupe-duel{flex:none;min-height:34px;padding:0 12px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-coupe-fermer{flex:none;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FBF3EA;font:inherit;font-size:12px;cursor:pointer}
.fv-coupe-duel:focus-visible,.fv-coupe-fermer:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-coupe{position:absolute;left:50%;bottom:44px;z-index:5;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100% - 16px);padding:5px 10px;border-radius:16px;background:rgba(18,12,9,.86);border:1.5px solid #FFC23D;color:#FBF3EA;font-size:12px;font-weight:800;white-space:nowrap;animation:fv-coupe .4s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-coupe{from{opacity:0;transform:translate(-50%,12px)}}
.fv-coupe-cote{display:flex;flex:none;align-items:center;gap:2px}
.fv-coupe-cote .fv-rond{width:20px;height:20px;margin-left:-5px;border:1.5px solid #120c09}
.fv-coupe-cote .fv-rond:first-child{margin-left:0}
.fv-coupe-texte{overflow:hidden;text-overflow:ellipsis}
.fv-tetes>span.saute{animation:fv-saute .5s cubic-bezier(.3,1.8,.5,1)}
.fv-tetes>span.saute i{animation:fv-badge .4s cubic-bezier(.3,1.8,.5,1)}
@keyframes fv-saute{40%{transform:translateY(-6px) scale(1.15)}}
@keyframes fv-badge{from{transform:scale(0)}}
@media (prefers-reduced-motion:reduce){.fv-tetes>span.saute,.fv-tetes>span.saute i,.fv-siege .fv-assise,.fv-annonce,.fv-coupe,.fv-coupe-carte,.fv-mots-salle p{animation:none!important;transition:none!important}.fv-lien path{animation:none;stroke-dashoffset:0}}
/* 🌬️ (la partie 1 du 1er décembre) la salle respire, chacun à son rythme ; une réaction dans son fauteuil : son geste, 1,5 s */
.fv-gradin .fv-assise{transform-origin:50% 100%;animation:fv-respire var(--rd,4.2s) ease-in-out var(--rdl,0s) infinite}
@keyframes fv-respire{0%,100%{scale:1 1}50%{scale:1.012 1.026}}
.fv-siege.geste-rire .fv-assise{animation:fv-g-saute .5s ease-in-out 3}
.fv-siege.geste-coeur .fv-assise{animation:fv-g-balance .75s ease-in-out 2}
.fv-siege.geste-surprise .fv-assise{animation:fv-g-recule 1.5s ease-out}
.fv-siege.geste-fache .fv-assise{animation:fv-g-tremble .09s linear 16 alternate}
.fv-siege.geste-triste .fv-assise{animation:fv-g-baisse 1.5s ease-in-out}
.fv-siege.geste-bravo .fv-assise,.fv-siege.geste-pancarte .fv-assise{animation:fv-g-hoche .5s ease-in-out 3}
.fv-siege.geste-reflexion .fv-assise{animation:fv-g-penche 1.5s ease-in-out}
@keyframes fv-g-saute{50%{translate:0 -6px}}
@keyframes fv-g-balance{25%{rotate:-5deg}75%{rotate:5deg}}
@keyframes fv-g-recule{25%,75%{translate:0 6px;scale:.95}}
@keyframes fv-g-tremble{from{translate:-2px 0}to{translate:2px 0}}
@keyframes fv-g-baisse{25%,75%{rotate:-4deg;translate:0 4px}}
@keyframes fv-g-hoche{50%{rotate:5deg}}
@keyframes fv-g-penche{25%,75%{rotate:-8deg}}
.fv-badge{position:absolute;top:-12px;left:50%;z-index:3;transform:translateX(-50%);padding:2px 8px;border-radius:999px;background:rgba(18,12,9,.9);border:1.5px solid var(--c,#FFC23D);color:#FBF3EA;font-size:11px;font-weight:800;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none;animation:fv-badge-siege .25s cubic-bezier(.3,1.6,.5,1)}
.fv-badge[data-geste=coeur]{--c:#FF2E9A}
.fv-badge[data-geste=surprise]{--c:#7AA2FF}
.fv-badge[data-geste=fache]{--c:#FF3B2F}
.fv-badge[data-geste=triste]{--c:#5AC8FA}
.fv-badge[data-geste=bravo]{--c:#38D39F}
.fv-badge[data-geste=reflexion]{--c:#B48CFF}
@keyframes fv-badge-siege{from{opacity:0;transform:translate(-50%,6px) scale(.6)}}
/* 🗂️ (la partie 1 du 1er décembre) la cartouche du moment : sa seconde et « ⏪ » ; « ⏪ 0:26 » sur la vidéo */
.fv-mots-salle p{align-self:stretch}
.fv-mots-salle p span{flex:1;min-width:0}
.fv-mot-rejouer{position:relative;flex:none;min-height:24px;padding:0 9px;border:1px solid rgba(255,196,140,.3);border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:auto;cursor:pointer}
.fv-mot-rejouer::after{content:"";position:absolute;inset:-8px -4px}
.fv-mot-rejouer:focus-visible,.fv-coupe-revoir:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-retour{position:absolute;left:50%;top:50%;z-index:5;transform:translate(-50%,-50%);padding:7px 14px;border-radius:999px;background:rgba(11,4,9,.7);color:#fff;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums;pointer-events:none;animation:fv-retour .9s ease-out forwards}
@keyframes fv-retour{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}20%,70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.05)}}
/* 🔥 (la partie 1 du 1er décembre) la carte de la fin : « ⏪ Revoir 0:40 » et « ⚔️ Lancer un duel » sous le texte */
.fv-coupe-carte{flex-wrap:wrap}
.fv-coupe-boutons{display:flex;gap:8px;width:100%}
.fv-coupe-boutons:empty{display:none}
.fv-coupe-boutons>button{flex:1}
.fv-coupe-revoir{min-height:34px;padding:0 12px;border:1px solid rgba(255,196,140,.3);border-radius:999px;background:rgba(255,255,255,.08);color:#FBF3EA;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer}
.fv-carte.pleine .fv-gradin:has(.fv-coupe-carte){padding-bottom:104px}
@media (prefers-reduced-motion:reduce){.fv-badge,.fv-retour{animation:none}}
/* 🎚️ (la partie 1 du 1er décembre) la courbe des émotions, sous la vidéo, la salle ouverte : ce qui est lu, plus clair */
.fv-courbe{position:relative;flex:none;height:34px;margin:6px 12px 0}
.fv-courbe-reste,.fv-courbe-lu{position:absolute;left:0;top:0;height:34px;pointer-events:none}
.fv-courbe-reste{opacity:.38}
.fv-courbe-lu{overflow:hidden;transition:width .25s linear}
.fv-courbe svg{display:block;overflow:visible}
.fv-courbe svg path{mix-blend-mode:screen}
.fv-courbe-ligne{stroke:rgba(255,255,255,.35);stroke-width:2;stroke-linecap:round}
.fv-courbe-lu .fv-courbe-ligne{stroke:#fff}
.fv-bosse-neuve{transform-box:fill-box;transform-origin:50% 100%;animation:fv-bosse .7s cubic-bezier(.3,1.5,.5,1)}
@keyframes fv-bosse{from{transform:scaleY(0)}}
.fv-courbe-zone{position:absolute;inset:-6px 0;width:100%;border:0;border-radius:8px;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fv-courbe-zone:focus-visible{outline:2px solid #FFF4E6;outline-offset:2px}
.fv-courbe-repere{position:absolute;top:-4px;transform:translateX(-50%);font-size:11px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6));pointer-events:none}
.fv-courbe-repere.touchable{pointer-events:auto;border:0;background:transparent;padding:6px;margin-top:-6px;color:inherit;cursor:pointer}
.fv-courbe-tete{position:absolute;bottom:-3px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.9);transition:left .25s linear;pointer-events:none}
@media (prefers-reduced-motion:reduce){.fv-bosse-neuve{animation:none}.fv-courbe-lu,.fv-courbe-tete{transition:none}}
/* 🌅 (la partie 1 du 1er décembre) l'ambiance autour des fauteuils, derrière eux : une lumière par réaction, la seule qui
   se voit est aussi la seule qui s'anime (rien de flou ni de mêlé qui bouge : les téléphones restent fluides) */
.fv-gradin{position:relative;isolation:isolate}
.fv-rang{position:relative;z-index:1}
.fv-ambiances{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.fv-amb{position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease}
.fv-amb i,.fv-amb-fenetre::before{animation-play-state:paused}
.fv-gradin.amb-rire .fv-amb-rire,.fv-gradin.amb-coeur .fv-amb-coeur,.fv-gradin.amb-triste .fv-amb-triste,.fv-gradin.amb-surprise .fv-amb-surprise,.fv-gradin.amb-fache .fv-amb-fache,.fv-gradin.amb-bravo .fv-amb-bravo,.fv-gradin.amb-reflexion .fv-amb-reflexion{opacity:1}
.fv-gradin.amb-rire .fv-amb-rire i,.fv-gradin.amb-coeur .fv-amb-coeur i,.fv-gradin.amb-triste .fv-amb-fenetre::before,.fv-gradin.amb-fache .fv-amb-fache i,.fv-gradin.amb-bravo .fv-amb-bravo i{animation-play-state:running}
.fv-amb-rire{background:radial-gradient(70% 55% at 50% 0%,rgba(255,194,61,.42),transparent 72%),radial-gradient(80% 45% at 50% 100%,rgba(255,150,40,.32),transparent 75%)}
.fv-amb-rire i{position:absolute;bottom:-10px;width:9px;height:9px;border-radius:50%;background:radial-gradient(circle,#FFE6A8 0 28%,rgba(255,194,61,.55) 46%,transparent 70%);animation:fv-amb-monte 6s linear infinite}
.fv-amb-coeur{background:radial-gradient(70% 60% at 50% 30%,rgba(255,46,154,.36),transparent 72%),radial-gradient(80% 40% at 50% 100%,rgba(255,90,140,.26),transparent 75%)}
.fv-amb-coeur i{position:absolute;bottom:-14px;font-style:normal;font-size:12px;line-height:1;color:#FF7AB8;opacity:.6;animation:fv-amb-monte 7s linear infinite}
@keyframes fv-amb-monte{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(-340px);opacity:0}}
.fv-amb-triste{background:linear-gradient(180deg,rgba(40,70,140,.5),rgba(20,30,70,.4))}
.fv-amb-fenetre{position:absolute;left:50%;top:12px;width:112px;height:58px;margin-left:-56px;border-radius:8px;border:4px solid #3b2a4a;background:linear-gradient(180deg,#1a2a4a,#2a3d66);overflow:hidden}
.fv-amb-fenetre::before{content:"";position:absolute;left:0;right:0;top:-60px;height:130px;background:repeating-linear-gradient(105deg,transparent 0 9px,rgba(170,200,255,.55) 9px 10px,transparent 10px 19px);animation:fv-amb-pluie .6s linear infinite}
.fv-amb-fenetre::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:#3b2a4a;box-shadow:0 25px 0 0 #3b2a4a}
@keyframes fv-amb-pluie{to{transform:translateY(40px)}}
.fv-amb-surprise{background:radial-gradient(80% 60% at 50% 20%,rgba(160,200,255,.36),transparent 75%)}
.fv-amb-surprise::after{content:"";position:absolute;inset:0;background:#fff;opacity:0}
.fv-gradin.amb-surprise .fv-amb-surprise::after{animation:fv-amb-eclair 1.2s ease-out}
@keyframes fv-amb-eclair{0%{opacity:.45}20%{opacity:0}30%{opacity:.28}50%,100%{opacity:0}}
.fv-amb-fache{background:radial-gradient(90% 55% at 50% 100%,rgba(255,40,20,.4),transparent 75%)}
.fv-amb-fache i{position:absolute;inset:0;background:radial-gradient(70% 40% at 50% 100%,rgba(255,60,30,.35),transparent 75%);animation:fv-amb-pouls 2.4s ease-in-out infinite}
@keyframes fv-amb-pouls{50%{opacity:.2}}
.fv-amb-bravo i{position:absolute;top:-20px;width:110px;height:320px;background:linear-gradient(180deg,rgba(255,255,220,.4),transparent 85%);clip-path:polygon(45% 0,55% 0,100% 100%,0 100%);transform-origin:50% 0;animation:fv-amb-balaye 3s ease-in-out infinite alternate}
.fv-amb-bravo i:first-child{left:8px}
.fv-amb-bravo i:last-child{right:8px;animation-delay:-1.5s}
@keyframes fv-amb-balaye{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}
.fv-amb-reflexion{background:linear-gradient(180deg,rgba(90,60,160,.42),rgba(40,20,70,.32))}
.fv-amb-tableau{position:absolute;left:50%;top:12px;min-width:118px;height:54px;padding:0 12px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;border-radius:6px;border:5px solid #6b4a2e;background:#1f3a2c;color:rgba(255,255,255,.88);font-size:21px;font-weight:900;letter-spacing:.04em;white-space:nowrap;font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.fv-amb{transition:none}.fv-amb i,.fv-amb-fenetre::before,.fv-amb-surprise::after{animation:none!important}}
.fv-siege.en-scene .fv-assise{opacity:0}
/* 🛋️ (lot D2c de « Découvrir simplifié ») ma réaction jaillit de ma place : les autres places s'assombrissent le temps du moment */
.fv-gradin .fv-siege{transition:opacity .3s,filter .3s}
/* ⚔️ (lot D3a) le bandeau du duel, sur la vidéo du fil : il bat ; la place de ceux qui se défient */
.fv-qs{position:absolute;inset:0;z-index:8;pointer-events:none;background:radial-gradient(120% 90% at 50% 35%,rgba(0,0,0,.68),rgba(0,0,0,.88));animation:fv-qs-voile .5s ease-out both}
@keyframes fv-qs-voile{from{opacity:0}to{opacity:1}}
.fv-qs-tete{position:absolute;left:0;right:0;top:9%;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 22%;text-align:center}
.fv-qs-question{font-family:var(--font-clikme),Poppins,system-ui,sans-serif;font-size:clamp(21px,6.4vw,30px);font-weight:900;line-height:1.08;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.5),0 0 18px rgba(255,46,154,.4)}
.fv-qs-mot{display:inline-block;animation:fv-qs-mot .5s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(.25s + var(--i) * 30ms)}
@keyframes fv-qs-mot{from{opacity:0;transform:translateY(-14px) scale(1.4)}to{opacity:1;transform:none}}
.fv-qs-tete small{font-size:12px;font-weight:700;color:rgba(255,255,255,.75);animation:fv-qs-voile .4s 1.1s both}
.fv-qs-fig{position:absolute;bottom:0;height:46%;max-width:24%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 0 10px rgba(255,255,255,.35)) drop-shadow(0 6px 6px rgba(0,0,0,.8));animation:fv-qs-leve .6s .15s cubic-bezier(.3,1.6,.5,1) both}
.fv-qs-fig.g{left:4%}.fv-qs-fig.d{right:4%;animation-delay:.3s}
@keyframes fv-qs-leve{from{opacity:0;transform:translateY(30%) scale(.8)}to{opacity:1;transform:none}}
/* 😇😈 (lot QS2) assis sur le rebord : la ligne des cuisses sur le bord bas de la vidéo, les jambes qui pendent dessous */
.fv-rebord{position:relative;height:0;z-index:4;pointer-events:none}
.fv-rebord-fig{position:absolute;top:-40px;height:54px;display:block;animation:fv-qs-voile .4s ease-out both}
.fv-rebord-fig.g{left:10px}.fv-rebord-fig.d{right:10px}
.fv-rebord-fig img{display:block;height:100%;width:auto;max-width:56px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.75))}
.fv-rebord-fig i{position:absolute;top:-6px;font-style:normal;font-size:13px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.fv-rebord-fig.g i{left:-4px}.fv-rebord-fig.d i{right:-4px}
.fv-rebord + .fv-infos{padding-top:18px}
/* 😇😈 (lot QS4) les vrais : le rush entier (9:16), l'assise (le haut du cube vert, à ~72 % de sa hauteur) posée sur le bord */
.fv-rebord-fig.vrai{top:-72px;height:100px;width:56px}
.fv-rebord-fig.vrai.g{left:2px}.fv-rebord-fig.vrai.d{right:2px}
.fv-qs-fig.vrai{display:block;height:64%;width:auto;aspect-ratio:9/16;max-width:none;bottom:-14%}
span.fv-qs-fig:not(.vrai){display:block;width:24%;max-width:none}span.fv-qs-fig:not(.vrai) img{display:block;width:100%;height:100%;object-fit:contain;object-position:bottom}
.fv-qs-fig.jaillit{animation:none;z-index:2;transform:scale(1.28) translateY(-6%);transform-origin:50% 100%;transition:transform .45s cubic-bezier(.2,1.4,.4,1)}
.fv-qs-fig.rassis{animation:none;transform:scale(.62);transform-origin:50% 100%;opacity:.8;transition:transform .4s ease,opacity .3s}
.fv-qs-onde{position:absolute;bottom:14%;width:46%;aspect-ratio:1;border-radius:50%;border:4px solid rgba(255,255,255,.85);animation:fv-qs-onde .7s ease-out both}
.fv-qs-onde.g{left:-4%}.fv-qs-onde.d{right:-4%}
@keyframes fv-qs-onde{from{opacity:.9;transform:scale(.2)}to{opacity:0;transform:scale(1.6)}}
.fv-qs-gerbe{position:absolute;bottom:30%;width:0;height:0}
.fv-qs-gerbe.g{left:18%}.fv-qs-gerbe.d{right:18%}
.fv-qs-gerbe i{position:absolute;left:-12px;top:-12px;font-size:24px;font-style:normal;animation:fv-qs-gerbe .9s ease-out both}
@keyframes fv-qs-gerbe{from{opacity:1;transform:rotate(var(--a)) translateX(0) rotate(calc(-1 * var(--a)))}to{opacity:0;transform:rotate(var(--a)) translateX(120px) rotate(calc(-1 * var(--a)))}}
.fv-qs-reponses button.pris{outline:4px solid #fff;outline-offset:2px}
.fv-bascule{flex:1 0 100%;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%;margin:0 0 6px;padding:0 6px}
.fv-bascule button{min-width:0;min-height:40px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer}
.fv-bascule button.on.ange{background:linear-gradient(#ffe9a3,#f5c542);color:#1c1118;border-color:#f5c542}
.fv-bascule button.on.demon{background:linear-gradient(#ff7a6e,#d9302a);border-color:#d9302a}
.fv-bascule button.on.moi{background:#ff2e9a;border-color:#ff2e9a}
.fv-reac-cote{display:grid;place-items:center;width:100%;height:100%;font-size:30px;font-style:normal}
.fv-qs[data-cri] .fv-qs-tete{opacity:0;transform:translateY(-12px);transition:opacity .25s,transform .25s}
.fv-qs-reponses{display:flex;gap:12px;padding:12px 10px 4px}
.fv-qs-reponses button{position:relative;flex:1;min-height:50px;border:0;border-radius:16px;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;font-size:17px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.4),0 8px 18px rgba(0,0,0,.45);animation:fv-qs-bouton .45s cubic-bezier(.3,1.6,.5,1) both}
.fv-qs-reponses button em{font-style:normal}
.fv-qs-reponses button::before{content:"";position:absolute;top:-7px;width:14px;height:14px;transform:rotate(45deg);border-radius:3px}
.fv-qs-reponses .ange{background:linear-gradient(#ffe9a3,#f5c542);color:#1c1118;animation-delay:.8s}
.fv-qs-reponses .ange::before{left:28px;background:#ffe9a3}
.fv-qs-reponses .demon{background:linear-gradient(#ff7a6e,#d9302a);color:#fff;animation-delay:.95s}
.fv-qs-reponses .demon::before{right:28px;background:#ff7a6e}
.fv-qs-reponses button:disabled{opacity:.6}
@keyframes fv-qs-bouton{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.fv-qs,.fv-qs-mot,.fv-qs-fig,.fv-qs-reponses button,.fv-qs-tete small,.fv-qs-onde,.fv-qs-gerbe i{animation:none}.fv-qs-onde,.fv-qs-gerbe{display:none}}
.fv-duel-du-moment{margin:12px 10px;padding:12px 12px 14px;border-radius:20px;border:1.5px solid #FF7A45;background:linear-gradient(180deg,rgba(255,122,69,.14),rgba(24,10,20,.9) 60%)}
.fv-dm-eti{display:flex;align-items:center;gap:8px;margin:0;font-size:12px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#FF8A57}
.fv-dm-question{margin:6px 0 0;font-size:19px;font-weight:900;line-height:1.15;color:#fff}
.fv-dm-titre{margin:3px 0 0;font-size:12px;color:#C9AFC0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fv-dm-ring{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px;margin-top:10px}
.fv-dm-joueur{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;text-align:center}
.fv-dm-joueur img,.fv-dm-joueur .fv-rond{height:110px;width:auto;max-width:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))}
.fv-dm-cote{display:block;height:130px;width:74px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))}
.fv-dm-cotes{margin:4px 0 0;text-align:center;font:900 14px/1.25 Bangers,Impact,"Arial Black",system-ui,sans-serif;letter-spacing:.4px;color:#FFD66B}
.fv-dm-joueur .fv-rond{width:72px;height:72px;font-size:28px}
.fv-dm-joueur b{font-size:14px;font-weight:900;color:#fff}
.fv-dm-joueur small{font-size:11.5px;font-weight:800;color:#EBD7E2}
.fv-dm-bulle{align-self:stretch;padding:6px 9px;border-radius:12px;background:#fff;color:#1c1118;font-size:12px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.fv-dm-bulle.vide{background:rgba(255,255,255,.1);color:#C9AFC0;font-weight:700}
.fv-dm-vs{align-self:center;font-size:30px;font-weight:900;color:#FF7A45;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.fv-dm-voir{display:block;width:100%;min-height:46px;margin-top:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#FF2E9A,#FF7A59);color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.fv-aussi-fil{display:flex;align-items:center;gap:10px;margin:4px 0 10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.07);font-size:14px;font-weight:800;cursor:pointer}
.fv-aussi-fil input{width:20px;height:20px;accent-color:#FF2E9A}
.fv-duel-bandeau{position:absolute;left:8px;right:64px;top:48px;z-index:7;display:flex;align-items:center;gap:8px;padding:7px 8px 7px 10px;border:0;border-radius:14px;background:linear-gradient(90deg,rgba(255,46,154,.92),rgba(124,58,237,.92));color:#fff;font:inherit;text-align:left;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer;animation:fv-duel-lueur 1.6s ease-in-out infinite}
.fv-duel-bandeau i{font-style:normal;font-size:20px;line-height:1;animation:fv-duel-bat 1.6s ease-in-out infinite}
.fv-duel-texte{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
.fv-duel-texte b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv-duel-direct{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFE1F0}
.fv-duel-voir{flex:none;padding:6px 11px;border-radius:999px;background:#fff;color:#7C1D5A;font-weight:800;font-size:13px}
.fv-duel-bandeau.a-moi{background:linear-gradient(90deg,#F59E0B,#FF2E9A)}
@keyframes fv-duel-bat{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.25) rotate(-8deg)}}
@keyframes fv-duel-lueur{0%,100%{box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 0 rgba(255,46,154,.55)}50%{box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 6px rgba(255,46,154,0)}}
@media (prefers-reduced-motion:reduce){.fv-duel-bandeau,.fv-duel-bandeau i{animation:none}}
.fv-quand.fv-en-duel{color:#FFB3D9;font-weight:800}
/* ⚔️ (lot D3b) qui pense le contraire, sur le canapé ; le bouton pour le défier ; le ⚔️ de la frise, au-dessus des repères */
.fv-quand.fv-contraire{color:#FFD27A;font-weight:700}
/* (sur le canapé de cinq, les places sont étroites : la ligne sous le prénom passe à la ligne au lieu de chevaucher la voisine) */
.fv-rang.cinq .fv-quand{white-space:normal;text-align:center;max-width:100%;overflow-wrap:anywhere}
.fv-defier{margin-top:3px;min-height:26px;padding:0 9px;border:0;border-radius:999px;background:linear-gradient(90deg,#FF2E9A,#7C3AED);color:#fff;font:inherit;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer;box-shadow:0 2px 8px rgba(255,46,154,.35)}
.fv-frise-repere.duel{bottom:16px;font-size:15px}
.fv-courbe-repere.duel{top:-20px;font-size:14px}
.fv-gradin.projecteur .fv-siege:not(.en-scene){opacity:.38;filter:saturate(.35)}
.fv-gradin .fv-moment{position:absolute;inset:0;z-index:6;pointer-events:none}
.fv-gradin .fv-moment[data-moment-salle]{bottom:auto}
/* (lot FV8 : en plein écran, « Replier ▴ » est déjà en haut de la salle, et on glisse vers le bas : le bouton du bas, coupé, part) */
.fv-carte.pleine .fv-replier{display:none}

/* 🖥️ (lot FV6, le propriétaire : « en mode ordinateur, l'UX est très très mauvaise ») sur un ordinateur : le fil en une
   colonne au milieu, une carte à la fois ; la salle, en plein écran, comme au cinéma — la vidéo en grand à gauche, la salle
   à droite avec les réactions et « Dis un mot » */
@media (min-width:1000px){
.fv{padding-top:calc(76px + env(safe-area-inset-top));padding-left:max(16px,calc((100% - 660px) / 2));padding-right:max(16px,calc((100% - 660px) / 2));padding-bottom:calc(130px + env(safe-area-inset-bottom));scroll-snap-type:y proximity}
.fv-masque{top:calc(-76px - env(safe-area-inset-top));height:calc(76px + env(safe-area-inset-top));margin-top:calc(-76px - env(safe-area-inset-top))}
.fv-filtres{margin:0 -16px;padding-left:16px;padding-right:16px}
.fv .qn{border-radius:18px}
.fv-carte{margin:0 0 22px;padding:12px 0 18px;border:1px solid rgba(255,255,255,.07);border-radius:20px;background:#140910;overflow:hidden;scroll-snap-align:start;scroll-margin-top:calc(70px + env(safe-area-inset-top))}
.fv-video.haute{max-height:calc(100dvh - 420px)}
.fv-carte.pleine{display:grid;grid-template-columns:minmax(0,1fr) 460px;grid-template-rows:auto auto minmax(0,1fr) auto auto auto;grid-template-areas:"tete tete" "video rangee" "video gradin" "video actions" "video dire" "infos note";column-gap:28px;width:100%;max-width:1400px;height:100dvh;margin:0 auto;padding:22px 28px 22px;border:0;border-radius:0;background:radial-gradient(90% 70% at 30% 40%,rgba(255,46,154,.1),transparent 70%),#0B0409;overflow:hidden}
.fv-carte.pleine::before{display:none}
.fv.fv-plein{padding:0}
.fv-carte.pleine .fv-tete{grid-area:tete;padding:0 0 12px;font-size:14px}
.fv-carte.pleine .fv-video{grid-area:video;align-self:center;width:100%;border-radius:18px;max-height:calc(100dvh - 150px)}
.fv-carte.pleine .fv-video.haute{width:auto;height:calc(100dvh - 150px);max-height:none;justify-self:center}
.fv-carte.pleine .fv-infos{display:flex;grid-area:infos;padding:10px 0 0}
.fv-carte.pleine .fv-infos small{display:block}
.fv-carte.pleine .fv-infos b{-webkit-line-clamp:2;font-size:15px}
.fv-carte.pleine .fv-rangee{display:flex;grid-area:rangee;padding:4px 0}
.fv-carte.pleine .fv-gradin{grid-area:gradin;margin:8px 0;border-radius:18px;border:1px solid rgba(255,255,255,.08)}
.fv-carte.pleine .fv-actions{grid-area:actions;padding:8px 0 0;flex-wrap:wrap}
.fv-carte.pleine .fv-dire{grid-area:dire;padding:8px 0 0}
.fv-carte.pleine .fv-note,.fv-carte.pleine .fv-accord{grid-area:note;margin:8px 0 0}
/* (🛋️ lot FV8, le propriétaire : « les Mini-moi sont toutes petites par rapport à l'espace qu'il y a ») */
.fv-carte.pleine .fv-rang{gap:10px}
.fv-carte.pleine .fv-siege{width:100px;min-height:176px}
.fv-carte.pleine .fv-rang.cinq .fv-siege{width:100px}
.fv-carte.pleine .fv-fauteuil{left:8px;right:8px;top:80px;height:56px}
.fv-carte.pleine .fv-assise{height:128px;max-width:100px}
.fv-carte.pleine span.fv-assise{width:68px;height:68px;margin:30px 0 18px;font-size:22px}
.fv-carte.pleine .fv-siege small{font-size:13px;max-width:98px}
.fv-carte.pleine .fv-bulle{font-size:26px;top:-16px}
.fv-carte.pleine .fv-rang.arriere{transform:scale(.86);margin-bottom:-10px}
}
/* 🖥️ (lot FV8, le propriétaire : « les thèmes prennent trop d'espace et ce n'est pas beau ») sur un grand écran : les thèmes
   passent à gauche du fil, en colonne, au lieu de trois lignes de boutons au-dessus des vidéos */
@media (min-width:1180px){
.fv-filtres{position:fixed;top:calc(96px + env(safe-area-inset-top));left:max(16px,calc((100% - 660px) / 2 - 204px));z-index:6;flex-direction:column;align-items:stretch;gap:2px;width:184px;max-height:calc(100dvh - 230px);margin:0;padding:8px;overflow-x:hidden;overflow-y:auto;border:1px solid rgba(255,255,255,.07);border-radius:18px;background:rgba(20,9,16,.86)}
.fv-filtres button{min-height:38px;padding:0 12px;border:0;border-radius:12px;background:none;text-align:left;color:#E9D6E1}
.fv-filtres button:hover{background:rgba(255,255,255,.06)}
.fv-filtres button[aria-pressed="true"]{background:#FF2E9A;color:#fff}
}
@media (prefers-reduced-motion:reduce){.fv-carte.pleine{animation:none}.fv.fv-plein{transition:none}}
@media (prefers-reduced-motion:reduce){.fv-envoi,.fv-envoi-temps,.fv-pancarte,.fv-siege.habitue .fv-assise,.fv-planter.clignote .fv-rond,.fv-pop,.fv-dit,.fv-attente-tele::before,.fv-attente-tele b,.fv-attente-siege i,.fv-direct::before,.fv-gradin,.fv-parole,.fv-devant-fig{animation:none}}
`;
