"use client";

/**
 * 🎭 LE PETIT CLIKME — ce que ses écrans partagent (`docs/univers/mini-clikme.md`) : les lettres et les couleurs de la
 * maquette (https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW), le socle, la bulle posée juste au-dessus de la tête, le
 * cadenas ; et les trois écrans que voit le client chez le pro : son rôle, garder son Mini-moi, la question du figurant.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Baloo_2, Bangers, Nunito } from "next/font/google";
import { ROLES_MINI, roleMini, costume, type RoleMini } from "@/lib/direct/mini-clikme";
import { decorDe } from "@/lib/direct/mini-decors";
import { ChoixPartage } from "./partage";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["700", "800"], variable: "--pm-titre", display: "swap" });
const bangers = Bangers({ subsets: ["latin"], weight: "400", variable: "--pm-bd", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--pm-texte", display: "swap" });

/** Ce que garde ce téléphone (sans mémoire, en navigation privée : rien ne casse). `""` : l'oublier. */
export const lireIci = (cle: string): string => {
  try {
    return window.localStorage.getItem(cle) || "";
  } catch {
    return "";
  }
};
export const garderIci = (cle: string, v: string) => {
  try {
    if (v) window.localStorage.setItem(cle, v);
    else window.localStorage.removeItem(cle);
  } catch {
    /* (sans mémoire) */
  }
};
/** 🤝 Il crée son Mini-moi depuis une conversation : à qui proposer d'être amis, une fois né. */
export const DEVENIR_AMIS = "clikme-devenir-amis";
/** Où ce téléphone garde le lien de son petit ClikMe. */
export const CLE_MINI = "clikme-mini";
export const miniDuTelephone = (): string => lireIci(CLE_MINI);
export const garderSurLeTelephone = (jeton: string) => garderIci(CLE_MINI, jeton);

const STYLES = `
.pm{min-height:100dvh;background:#160d1f;color:#fff;font:600 16px/1.4 var(--pm-texte),system-ui,sans-serif;display:flex;justify-content:center}
.pm *{box-sizing:border-box}
.pm-c{width:100%;max-width:430px;min-height:100dvh;display:flex;flex-direction:column;padding:0 16px calc(20px + env(safe-area-inset-bottom));position:relative}
.pm-c.nav{padding-bottom:calc(88px + env(safe-area-inset-bottom))}
.pm-haut{height:60px;display:flex;align-items:center;justify-content:center;position:relative;flex:none;font-weight:700;font-size:15px;color:#d9cbe4}
.pm-ret{position:absolute;left:-6px;top:8px;width:44px;height:44px;border:0;background:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.pm h1{margin:0;font:800 30px/1.08 var(--pm-titre),sans-serif;text-align:center;text-wrap:balance}
.pm h2{margin:0;font:800 20px/1.1 var(--pm-titre),sans-serif}
.pm-ret.d{left:auto;right:-6px}
.pm-sous{margin:6px 0 0;text-align:center;font-size:16px;color:#d9cbe4;text-wrap:balance}
.pm-btn{border:0;cursor:pointer;width:100%;min-height:56px;border-radius:999px;font:800 18px var(--pm-texte),sans-serif;color:#fff;background:linear-gradient(90deg,#e0187c,#c9440f);padding:12px 20px;flex:none}
.pm-btn.b{border:1px solid #6b4d83;background:#2c1b3a;min-height:50px;font-size:16px}
a.pm-btn{display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none}
.pm-btn:disabled{opacity:.45;cursor:default}
.pm-pousse{flex:1;min-height:16px}
.pm-socle{position:absolute;left:50%;bottom:4px;width:250px;height:54px;margin-left:-125px;border-radius:50%;background:#e0187c;box-shadow:0 0 0 10px #e0187c44}
.pm-pop{animation:pm-pop .45s cubic-bezier(.3,1.6,.5,1)}
.pm-bulle{position:absolute;left:50%;transform:translateX(-50%);z-index:4;width:max-content;max-width:240px;background:#fff;color:#111;border:2px solid #111;border-radius:14px;padding:7px 12px;font:400 18px/1.15 var(--pm-bd),sans-serif;letter-spacing:.4px;text-align:center}
.pm-bulle:after{content:"";position:absolute;left:50%;bottom:-11px;width:16px;height:12px;margin-left:-8px;background:inherit;clip-path:polygon(0 0,100% 0,50% 100%)}
.pm-bulle:before{content:"";position:absolute;left:50%;bottom:-15px;width:22px;height:15px;margin-left:-11px;background:#111;clip-path:polygon(0 0,100% 0,50% 100%)}
.pm-l{display:block;font-weight:800;font-size:14px;color:#d9cbe4;margin-top:12px}
.pm-champ{width:100%;height:50px;margin-top:5px;border-radius:14px;border:1px solid #6b4d83;background:#2c1b3a;color:#fff;font:700 17px var(--pm-texte),sans-serif;padding:0 14px}
.pm-case{display:flex;gap:12px;align-items:center;margin-top:14px;min-height:44px;font-size:15px;cursor:pointer}
.pm-case input{width:24px;height:24px;flex:none;margin:0;accent-color:#e0187c}
.pm-erreur{margin:12px 0 0;text-align:center;font-weight:700;color:#ffb3cf}
.pm-trio{position:relative;flex:none;width:100%;max-width:380px;margin:0 auto}
.pm-trio img{position:absolute;bottom:14px;left:50%;max-width:none;transform:translateX(-50%)}
.pm-trio img.normal{z-index:1}.pm-trio img.ange{left:20%}.pm-trio img.demon{left:80%}
.pm-trio img.la{animation:pm-pop .45s cubic-bezier(.3,1.6,.5,1)}
.pm-trio img.attend{animation:pm-attend 1.4s ease-in-out infinite alternate}
@keyframes pm-attend{from{opacity:.45}to{opacity:1}}
.pm-roles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:18px}
.pm-role{position:relative;height:236px;border-radius:22px;border:3px solid #4a3260;background:#2c1b3a;padding:12px 4px;cursor:pointer;color:#fff;font:800 16px/1.1 var(--pm-titre),sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}
.pm-role .pm-cadenas{bottom:auto;top:8px;right:8px}
.pm-role[aria-pressed=true]{border-color:#ff2e93;background:#4a1740}
.pm-role img{height:172px;max-width:100%;object-fit:contain}
.pm-coffre{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-top:8px}
.pm-coffre button{position:relative;height:92px;border-radius:14px;border:2px solid #4a3260;background:#2c1b3a;padding:4px 2px;cursor:pointer;color:#fff}
.pm-coffre button[aria-pressed=true]{border-color:#ff2e93}
.pm-coffre img{height:100%;width:100%;object-fit:contain}
.pm-coffre .ferme img{opacity:.55}
.pm-coffre.quatre{grid-template-columns:repeat(4,minmax(0,1fr))}
.pm-rire{margin-top:10px;flex:none}.pm-rire-titre{display:flex;align-items:center;justify-content:space-between;gap:10px}.pm-rire-titre>b{font:800 15px var(--pm-texte),sans-serif}.pm-rire-titre>button{border:0;background:none;color:#fff;cursor:pointer;min-height:44px;margin:-10px 0;padding:0;font:700 14px/1.2 var(--pm-texte),sans-serif;text-align:right}.pm-rire-titre u{color:#ffd23f;margin-left:8px;font-weight:800}.moi .pm-rire>.pm-coffre{margin-top:5px}.pm-rire .ferme img{opacity:.9}
.pm-cadenas{position:absolute;right:3px;bottom:3px;width:24px;height:24px;border-radius:50%;background:#160d1f;color:#ffd23f;display:flex;align-items:center;justify-content:center}
.pm-nav{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10;display:flex;gap:2px;padding:6px;border-radius:999px;background:#1d1229d9;-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);border:1px solid #ffffff2e;box-shadow:0 10px 30px #0007}
.pm-nav button{position:relative;height:52px;border:2px solid #0000;border-radius:999px;background:none;cursor:pointer;color:#fff;font:800 15px var(--pm-texte),sans-serif;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 13px;white-space:nowrap}
.pm-nav button[aria-current=page]{background:#ffe27a;color:#1c1026;border-color:#111;box-shadow:0 3px 0 #111;padding:0 16px}
.pm-nav .pm-rond{width:30px;height:30px;background:#8b6fb0}
.pm-souvenirs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.pm-souvenir{border:0;padding:0;cursor:pointer;position:relative;height:132px;border-radius:16px;overflow:hidden;background:#2c1b3a}
.pm-souvenir.vide{border:3px dashed #6b4d83;background:none;display:flex;align-items:center;justify-content:center;color:#a98cc0;font:800 30px var(--pm-titre),sans-serif}
.pm-regle{width:100%;margin-top:12px;min-height:76px;border-radius:22px;border:3px solid #4a3260;background:#2c1b3a;color:#fff;cursor:pointer;display:flex;align-items:center;gap:12px;padding:10px 16px;text-align:left;flex:none}
.pm-regle[aria-checked=true]{border-color:#ff2e93}
.pm-regle b{display:block;font:800 19px/1.1 var(--pm-titre),sans-serif}
.pm-regle small{display:block;font:700 14px/1.3 var(--pm-texte),sans-serif;color:#d9cbe4;margin-top:3px}
.pm-inter{width:58px;height:34px;border-radius:99px;background:#6b4d83;position:relative;flex:none}
.pm-inter i{position:absolute;top:4px;left:4px;width:26px;height:26px;border-radius:50%;background:#fff;transition:left .15s}
[aria-checked=true]>.pm-inter{background:#e0187c}
[aria-checked=true]>.pm-inter i{left:28px}
.pm-idees{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:18px}
.pm-idee{height:190px;border:0;border-radius:18px;background:#2c1b3a;color:#fff;padding:0;cursor:pointer;overflow:hidden;font:800 17px/1.1 var(--pm-titre),sans-serif;display:flex;flex-direction:column;align-items:center}
.pm-vignette{position:relative;display:block;width:100%;height:146px;flex:none;overflow:hidden;margin-bottom:12px}
.pm-vignette>img{position:absolute;bottom:-18px;transform:translateX(-50%);max-width:none}
.pm-idee[data-ferme] .pm-vignette>img{opacity:.7}
.pm-signe{position:absolute;left:12px;top:10px;font:400 34px/1 var(--pm-bd),sans-serif}
.pm-deux{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;background:#2c1b3a;border-radius:999px;padding:4px;margin-bottom:12px;flex:none}
.pm-deux button{border:0;cursor:pointer;border-radius:999px;min-height:44px;background:none;color:#fff;font:800 15px var(--pm-texte),sans-serif}
.pm-deux button[aria-pressed=true]{background:#d0156f}
.pm-changer{position:absolute;left:10px;top:10px;height:44px;border:0;border-radius:999px;background:#160d1fe0;color:#fff;font:800 14px var(--pm-texte),sans-serif;padding:4px 14px 4px 4px;display:flex;align-items:center;gap:7px;cursor:pointer}
.pm-changer span{width:36px;height:36px;border-radius:50%;background:#e0187c;overflow:hidden;display:block}
.pm-changer img{width:36px;height:36px;object-fit:cover;object-position:50% 0}
.pm-taille{position:absolute;right:10px;bottom:44px;display:flex;flex-direction:column;gap:8px}
.pm-taille button,.pm-plus{width:48px;height:48px;border:0;border-radius:50%;background:#160d1fd9;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
.pm-plus{position:absolute;color:#ffd23f}
.pm-photos{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:12px;flex:none}
.pm-photos button{height:54px;border-radius:14px;border:3px solid #4a3260;background:#2c1b3a center/cover;cursor:pointer;padding:0;color:#ffd23f;display:flex;align-items:center;justify-content:center}
.pm-photos button[aria-pressed=true]{border-color:#ff2e93}
.pm-photos .mienne{border-style:dashed;border-color:#ffd23f}
.pm-cote{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pm-lien{background:none;border:0;color:#d9cbe4;text-decoration:underline;font:inherit;font-size:14px;min-height:44px;margin-top:10px;cursor:pointer}
.pm-rappel{width:100%;margin-top:16px;border:0;border-radius:20px;background:#ffd23f;color:#1c1026;cursor:pointer;display:flex;align-items:center;gap:12px;padding:8px;text-align:left;font:800 19px/1.15 var(--pm-titre),sans-serif;flex:none}
.pm-rappel img{width:56px;height:68px;border-radius:12px;object-fit:cover;flex:none}
.pm-selfie{align-self:center;margin-top:14px;width:176px;height:200px;border-radius:88px 88px 30px 30px;border:3px dashed #ffd23f;background:#2c1b3a center/cover;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:800 18px var(--pm-texte),sans-serif;flex:none}
.pm-pastilles{display:flex;justify-content:center;gap:14px;margin-top:16px;flex:none}
.pm-pastilles button{width:48px;height:48px;border-radius:50%;border:3px dashed #6b4d83;background:none;color:#a98cc0;display:flex;align-items:center;justify-content:center;font:800 20px var(--pm-titre),sans-serif;padding:0}
.pm-pastilles .envoyee{border:3px solid #ffd23f;color:#ffd23f;cursor:pointer}
.pm-pastilles .envoyee[aria-pressed=true]{background:#ffd23f;color:#1c1026}
.pm-pastilles .reservee{border:3px solid #ff2e93;background:#d0156f;color:#fff}
.pm-billet{margin-top:18px;border-radius:26px;background:#ffd23f;color:#1c1026;padding:16px;text-align:center;flex:none;display:flex;flex-direction:column;gap:4px}
.pm-billet b{font:800 26px/1.1 var(--pm-titre),sans-serif;margin-top:10px}
.pm-billet>span{font-weight:700}
.pm-billet-photo{position:relative;height:330px;border-radius:18px;overflow:hidden;background:#3a1f52}
.pm-billet-photo .fond{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.6)}
.pm-billet-photo .cache{position:absolute;left:50%;bottom:16px;height:250px;max-width:none;transform:translateX(-50%);filter:brightness(0) drop-shadow(0 0 3px #ffd23f) drop-shadow(0 0 10px #ffd23f)}
.pm-billet-photo .verrou{position:absolute;left:50%;margin-left:-32px;top:140px;width:64px;height:64px;border-radius:50%;background:#ffd23f;display:flex;align-items:center;justify-content:center}
.pm-facons{display:flex;flex-direction:column;gap:10px;margin-top:16px;flex:none}
.pm-facon{width:100%;min-height:92px;border:3px solid #4a3260;border-radius:22px;background:#2c1b3a;color:#fff;cursor:pointer;display:flex;align-items:center;gap:12px;padding:8px 14px 8px 10px;text-align:left}
.pm-facon.premiere{border-color:#ff2e93;background:#7a1650}
.pm-facon b{display:block;font:800 19px/1.1 var(--pm-titre),sans-serif}
.pm-facon small{display:block;font:700 14px/1.25 var(--pm-texte),sans-serif;color:#d9cbe4;margin-top:3px}
.pm-facon.premiere small{color:#fff}
.pm-facon .rond{width:60px;height:60px;border-radius:50%;background:#4a3260;color:#ffd23f;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}
.pm-facon .rond img{width:100%;height:100%;object-fit:cover}
.pm-facon .prix{font:800 18px/1 var(--pm-titre),sans-serif;color:#ffd23f;flex:none}
.pm-prix{width:100%;min-height:62px;border:3px solid #4a3260;border-radius:20px;background:#2c1b3a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:8px 18px;font:800 19px var(--pm-titre),sans-serif}
.pm-prix[aria-pressed=true]{border-color:#ff2e93;background:#7a1650}
.pm-rond{border-radius:50%;background:#4a1740;color:#ffd23f;overflow:hidden;display:flex;justify-content:center;align-items:center;flex:none;font:800 26px var(--pm-titre),sans-serif}
.pm-rond img{height:185%;max-width:none;align-self:flex-start;margin-top:4%}
.pm-rond.vide{background:none;border:3px dashed #6b4d83;color:#ffd23f}
.pm-amis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 6px;margin-top:4px}
.pm-amis button{border:0;background:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;padding:2px;font:800 14px/1.1 var(--pm-texte),sans-serif;min-width:0}
.pm-amis button>span:last-child{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-amis button[aria-pressed=true] .pm-rond{box-shadow:0 0 0 3px #160d1f,0 0 0 6px #ff2e93}
.pm-mystere{width:52px;height:64px;border-radius:14px;border:3px solid #ffd23f;color:#ffd23f;display:flex;align-items:center;justify-content:center;font:800 32px var(--pm-titre),sans-serif;flex:none}
.pm-scene{display:block;width:100%;aspect-ratio:4/5;border-radius:22px;object-fit:cover;background:#21132d}
.pm-fil{display:flex;flex-direction:column;gap:10px}
.pm-jour{text-align:center;color:#b79ecb;font-weight:700;font-size:13px;margin-top:6px}
.pm-mot{margin:0;align-self:flex-start;max-width:82%;background:#fff;color:#1c1026;border-radius:20px 20px 20px 5px;padding:10px 16px;font-weight:700;font-size:17px;overflow-wrap:anywhere}
.pm-mot.moi{align-self:flex-end;background:#ffe27a;border-radius:20px 20px 5px 20px}
.pm-mot small{display:block;color:#5d4a6d;font-size:14px;margin-top:4px}
.pm-carte{position:relative;align-self:flex-start;width:230px;height:288px;border:0;padding:0;border-radius:22px;overflow:hidden;cursor:pointer;background:#21132d;flex:none}
.pm-carte.moi{align-self:flex-end}
.pm-carte img{width:100%;height:100%;object-fit:cover;display:block}
.pm-carte span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:#ffd23f;font:800 24px/1.1 var(--pm-titre),sans-serif}
.pm-carte:not(.moi) span{font-size:84px}
.pm-ecrire{display:flex;gap:8px;align-items:center;margin-top:14px;flex:none}
.pm-ecrire .pm-champ{margin:0;flex:1;min-width:0;border-radius:999px;padding:0 20px}
.pm-ecrire button{width:50px;height:50px;border:0;border-radius:50%;background:#d0156f;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.pm-ecrire button:disabled{opacity:.45}
.pm-nav .pm-pastille{position:absolute;left:26px;top:2px;min-width:20px;height:20px;border-radius:99px;background:#e0187c;color:#fff;font:800 13px/20px var(--pm-texte),sans-serif;padding:0 5px}
.pm-nav .pm-point{position:absolute;left:32px;top:8px;width:9px;height:9px;border-radius:50%;background:#e0187c}
.pm-mouv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;flex:none}
.pm-mouv button{position:relative;height:92px;border:2px solid #4a3260;border-radius:16px;background:#2c1b3a;color:#fff;cursor:pointer;font:800 13px/1.1 var(--pm-texte),sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:4px}
.pm-mouv button>svg{color:#ff5fae}
.pm-mouv button[aria-pressed=true]{border-color:#ff2e93;background:#4a1740}
.pm-mouv .ferme>svg{opacity:.55}
.pm-mouv .pm-cadenas{top:4px;right:4px;bottom:auto}
.pm-mouv.bas button{height:68px;gap:5px}
.pm-lecture{position:absolute;left:12px;top:12px;width:42px;height:42px;border-radius:50%;background:#fff;color:#1c1026;display:flex;align-items:center;justify-content:center}
.pm-voix{display:flex;gap:8px;margin-top:10px;flex:none}
.pm-voix button{flex:1;min-height:48px;border:2px solid #ff2e93;border-radius:999px;background:#4a1740;color:#fff;cursor:pointer;font:800 16px var(--pm-texte),sans-serif;display:flex;align-items:center;justify-content:center;gap:8px;padding:4px 14px}
.pm-voix .ecoute{background:#c4126a;border-color:#fff}
.pm-voix .rond{flex:none;width:48px;padding:0;border:0;background:#ffd23f;color:#1c1026}
.pm-voix .rond.b{background:#2c1b3a;color:#fff}
.pm-filmer{position:absolute;left:50%;top:17%;transform:translateX(-50%);min-height:56px;border:3px dashed #ffd23f;border-radius:999px;background:#160d1fd9;color:#fff;cursor:pointer;font:800 18px var(--pm-texte),sans-serif;display:flex;align-items:center;gap:8px;padding:8px 22px;white-space:nowrap}
.pm-tourne{position:absolute;left:12px;top:12px;background:#d3122a;border-radius:999px;padding:6px 14px;font-weight:800;font-size:14px}
.pm-voile{position:fixed;inset:0;z-index:30;background:#160d1fe6;display:flex;align-items:center;justify-content:center;font:800 20px var(--pm-titre),sans-serif;text-align:center;padding:30px}
.pm-partage{width:min(420px,100%);max-height:100%;overflow:auto;border-radius:26px;background:#21132d;border:1px solid #6b4d83;padding:22px;display:flex;flex-direction:column;gap:12px;outline:0;font:700 17px/1.35 var(--pm-texte),sans-serif}
.pm-partage>img,.pm-partage>video{align-self:center;height:min(300px,36vh);border-radius:16px}
.pm-partage .pm-amis{margin:0}
.pm-partage h2{margin:0}
.pm-partage p{margin:0;text-wrap:balance}
.pm-partage p:empty{display:none}
.pm-partage .pm-cote{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.pm-partage .pm-lien{margin:0}
.pm button:focus-visible,.pm input:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
.pm-c.plein{padding-top:env(safe-area-inset-top)}
.pm-c.plein .pm-haut{position:absolute;left:16px;right:16px;top:env(safe-area-inset-top);z-index:5;height:52px}
.pm-flou{position:fixed;inset:0;background:center/cover no-repeat}
.pm-flou:after{content:"";position:absolute;inset:0;background:linear-gradient(#160d1f70 40%,#160d1fa6 56%,#160d1fd6)}
.pm-c.moi{--pm-titre:var(--pm-texte);z-index:1}
.pm-bord{position:relative;margin:0 -16px;padding:62px 16px 0;min-height:330px;display:flex;flex-direction:column;align-items:center;flex:none}
.pm-bord h1{position:relative;font-size:27px;max-width:340px;text-shadow:0 2px 10px #0008}
.pm-decor{position:absolute;inset:0;overflow:hidden}
.pm-decor.ciel{-webkit-mask-image:linear-gradient(#000 78%,#0000);mask-image:linear-gradient(#000 78%,#0000)}
.pm-decor img,.pm-decor video{position:absolute;left:50%;bottom:0;transform:translateX(-50%);max-width:none;width:max(100%,360px);aspect-ratio:780/720;min-height:100%;object-fit:cover}
.pm-decor:after{content:"";position:absolute;inset:0 0 auto;height:150px;background:linear-gradient(#160d1fd9,#160d1f00)}
.pm-muret{position:absolute;z-index:-1;left:0;top:100%;width:100%;aspect-ratio:780/230;margin-top:-1px}
.pm-c.fil .pm-muret{-webkit-mask-image:linear-gradient(#000 45%,#0000);mask-image:linear-gradient(#000 45%,#0000)}
.pm-pose{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;pointer-events:none}
.pm-pose .pm-bulle{position:relative;left:auto;transform:none;margin:14px 0 16px;max-width:320px;background:#ffe27a;overflow-wrap:anywhere}
.pm-vivant{position:relative}
.pm-vivant>img{display:block;max-width:none;transform-origin:50% 71%}
.pm-assise{position:absolute;left:50%;width:0;height:0;pointer-events:none}
.pm-assise:before,.pm-assise:after{content:"";position:absolute}
.pm-assise:before{left:-.31em;bottom:0;width:.62em;height:.085em;background:radial-gradient(50% 100% at 50% 100%,#000000b8,#00000070 45%,#0000)}
.pm-assise:after{left:-.17em;top:0;width:.4em;height:.27em;background:radial-gradient(50% 100% at 50% 0,#000000b8,#00000066 55%,#0000)}
.pm-vivant>.respire{animation:pm-respire 3.6s ease-in-out infinite}
.pm-nuage{position:absolute;left:50%;transform:translateX(-50%);max-width:none}
.pm-pose.vogue{animation:pm-vogue 6s ease-in-out infinite}
.pm-change-role{position:absolute;right:10px;bottom:12px;z-index:4;min-height:46px;border:1.5px solid #ffffffb0;border-radius:999px;background:#160d1fd9;color:#fff;cursor:pointer;font:800 15px var(--pm-texte),sans-serif;padding:3px 14px 3px 5px;display:flex;align-items:center;gap:7px}
.pm-donner-vie{position:absolute;left:10px;bottom:12px;z-index:4;min-height:46px;border:0;border-radius:999px;background:#e0187c;color:#fff;cursor:pointer;font:800 15px var(--pm-texte),sans-serif;padding:3px 16px}
.pm-donner-vie:disabled{background:#160d1fd9;cursor:default}
.pm-change-role .pm-rond{width:36px;height:36px}
.pm-qui{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px;flex:none}
.pm-qui button{position:relative;height:126px;border-radius:20px;border:1px solid #ffffff3d;background:linear-gradient(155deg,#ffffff26,#ffffff0d);color:#fff;cursor:pointer;overflow:hidden;padding:0 0 6px;display:flex;align-items:flex-end;justify-content:center;font:800 14px var(--pm-texte),sans-serif}
.pm-qui button[aria-pressed=true]{border:2px solid var(--lueur);background:linear-gradient(155deg,color-mix(in srgb,var(--lueur) 40%,transparent),#ffffff1a)}
.pm-qui img{position:absolute;left:50%;top:6px;height:160px;max-width:none;transform:translateX(-50%)}
.pm-qui .ferme{opacity:.6}
.pm-qui span:not(.pm-cadenas){position:relative;background:#160d1fd9;border-radius:99px;padding:2px 9px}
.pm-qui .pm-cadenas{top:5px;right:5px;bottom:auto}
.pm .pm-sous-lui{margin-top:76px}
.pm-al-tete{display:flex;justify-content:space-between;align-items:center;min-height:44px;margin-top:20px;flex:none}
.pm-al-tete h2{font-size:22px;line-height:1.05}
.pm-al-tete span{border:1.5px solid;border-radius:999px;background:#160d1f80;font:800 15px/1.1 var(--pm-texte),sans-serif;padding:8px 14px}
.pm-al-tete button{min-height:44px;border:2px solid #ffd23f;border-radius:999px;background:#2c1b3a;color:#ffd23f;cursor:pointer;font:800 15px var(--pm-texte),sans-serif;padding:4px 18px}
.pm-garder{margin-top:22px;border:2px solid #ffd23f;border-radius:22px;background:#2c1b3a;padding:16px;text-align:center;flex:none}
.pm-garder .pm-btn{margin-top:12px}
.pm-garder h2{text-wrap:balance}
.pm-garder .pm-lien{display:block;margin-left:auto;margin-right:auto}
.pm-code{text-align:center;letter-spacing:.3em;font-size:26px!important;height:60px!important}
.pm-cases{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px;flex:none}
.pm-cases button{min-width:0;min-height:112px;border-radius:20px;padding:13px 14px;cursor:pointer;color:#fff;text-align:left;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:10px;background:linear-gradient(155deg,#ffffff30,#ffffff12);border:1px solid #ffffff3d;box-shadow:0 8px 22px #0004,inset 0 1px 0 #ffffff33;font:700 14px/1.2 var(--pm-texte),sans-serif}
.pm-cases b{font:800 17px/1.22 var(--pm-texte),sans-serif;text-wrap:balance;overflow-wrap:anywhere}
.pm-cases button>span{display:flex;align-items:center;gap:8px;color:#ffffffd9}
.pm-cases .pm-rond{width:28px;height:28px;border:1.5px solid #fff}
.pm-cases .pm-vide{background:#ffffff0a;border:1.5px dashed #ffffff4d;box-shadow:none}
.pm-histoire.neuf{animation:pm-arrive .6s ease-out}
.pm-jauge{height:5px;border-radius:99px;background:#ffffff26;overflow:hidden;margin-top:18px;flex:none}
.pm-jauge i{display:block;height:100%;border-radius:99px;background:var(--lueur,#ffd23f);transition:width .5s}
.pm-publics{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;flex:none}
.pm-publics button{min-height:52px;border-radius:26px;border:2px solid #6b4d83;background:#2c1b3a;color:#fff;cursor:pointer;font:800 15px/1.1 var(--pm-texte),sans-serif;padding:4px 8px}
.pm-publics button[aria-pressed=true]{border-color:#ff77ab;background:#c01569}
.pm-phrases{display:flex;flex-direction:column;gap:8px;margin-top:10px;flex:none}
.pm-phrases button,.pm-phrases .pm-champ{min-height:48px;height:auto;margin:0;border-radius:24px;border:1px solid #ffffff4d;background:#160d1f99;color:#fff;font:800 16px/1.2 var(--pm-texte),sans-serif;padding:8px 18px;text-align:left}
.pm-phrases button{cursor:pointer}
.pm-phrases button[aria-pressed=true]{background:#ffe27a;border-color:#ffe27a;color:#1c1026}
.pm-phrases .pm-champ::placeholder{color:#d9cbe4}
.pm-naissance{border:0;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px;flex:none}
.pm-naissance .pm-l{margin:0}
.pm-naissance select{appearance:auto;color-scheme:dark}
.pm-reponse{display:flex;flex-direction:column;gap:10px;flex:none}
.pm-reponse .pm-champ{margin:0}
.pm-reponse textarea{height:auto;padding:12px 16px;resize:none}
.pm-reponse h2{text-align:center}
.pm-recu{margin:0;border-radius:22px;background:#fff;color:#1c1026;padding:16px 18px;font-weight:700;font-size:19px;line-height:1.35;overflow-wrap:anywhere;white-space:pre-wrap}
.pm-envoi{position:sticky;bottom:calc(82px + env(safe-area-inset-bottom));z-index:5;margin-top:14px;box-shadow:0 8px 26px #0008}
.pm-btn.pm-envoi:disabled{opacity:1;filter:saturate(.5)}
.moi .pm-facon:not(.premiere){background:#160d1f99;border-color:#ffffff3d}
.pm-btn.pm-jaune{background:#ffd23f;color:#1c1026}
.moi .pm-btn.pm-jaune{background:linear-gradient(180deg,#fff3d6,#ffd98a);box-shadow:0 10px 28px #0006,inset 0 1px 0 #fff}
.moi .pm-garder{background:linear-gradient(155deg,#ffffff26,#ffffff0d);border:1px solid #ffffff4d}
.moi .pm-deux{background:#160d1fc0;border:1px solid #ffffff3d;margin-bottom:0}
.moi .pm-coffre{margin-top:10px;flex:none}
.moi .pm-coffre button{height:88px;padding:0;overflow:hidden;border:1px solid #ffffff3d;border-radius:16px;background:#160d1f8c}
.moi .pm-coffre button[aria-pressed=true]{border:2.5px solid var(--lueur);background:color-mix(in srgb,var(--lueur) 38%,#160d1fc0)}
.moi .pm-coffre img{position:absolute;left:50%;top:6px;width:auto;height:84px;max-width:none;transform:translateX(-50%)}
.moi .pm-mouv button{border:1px solid #ffffff3d;background:#160d1f8c}
.moi .pm-mouv button>svg{color:var(--lueur)}
.moi .pm-amis{margin-top:14px}
.moi .pm-champ{background:#160d1f99;border-color:#ffffff4d}
.moi .pm-publics button{background:#160d1f80;border-color:#ffffff3d}
.moi .pm-publics button[aria-pressed=true]{background:color-mix(in srgb,var(--lueur) 30%,#160d1f80);border-color:var(--lueur)}
.moi .pm-souvenir.vide{border:1.5px dashed #ffffff4d;color:#ffffff80}
.pm-verre{background:#1d1229a6;-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);border:1px solid #ffffff2e}
.pm-lignes{border-radius:24px;overflow:hidden;flex:none}
.pm-lignes button{width:100%;min-height:68px;border:0;border-top:1px solid #ffffff1f;background:none;color:#fff;cursor:pointer;text-align:left;display:flex;align-items:center;gap:12px;padding:9px 16px 9px 12px;font:600 15px/1.35 var(--pm-texte),sans-serif}
.pm-lignes button:first-child{border-top:0}
.pm-lignes button[aria-current=true]{background:#ffffff1f}
.pm-lignes button:focus-visible{outline-offset:-3px}
.pm-lignes .pm-rond,.pm-qui-parle .pm-rond{border:2px solid #ffe6a8}
.pm-lignes .pm-rond.seul,.pm-qui-parle .pm-rond.seul{border:0;background:#ffffff26}
.pm .pm-rond.seul svg{width:100%;height:100%}
.pm-rond.initiale{border:0!important;align-items:center;color:#fff;font-family:var(--pm-texte),sans-serif}
.pm-caps{display:flex;gap:8px;flex:none}
.pm-caps button{flex:1;min-width:0;min-height:44px;border:0;border-radius:22px;padding:0 6px;display:flex;align-items:center;justify-content:center;gap:7px;color:#fff;cursor:pointer;font:700 14px var(--pm-texte),sans-serif;background:linear-gradient(160deg,#ffffff2b,#ffffff0d 60%),#1d122973;-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 1px #ffffff38}
.pm-caps button[aria-current=true]{box-shadow:inset 0 0 0 1.5px #ffe27a}
.pm-caps button:disabled{cursor:default}
.pm-caps svg{stroke-width:1.6;flex:none}
.pm-caps button>i{width:7px;height:7px;border-radius:50%;background:#ff5fae;flex:none}
.pm-chercher{display:flex;align-items:center;gap:10px;height:46px;border-radius:23px;padding:0 16px;color:#fff;flex:none}
.pm-chercher input{flex:1;min-width:0;height:44px;border:0;background:none;color:#fff;font:600 16px var(--pm-texte),sans-serif;-webkit-appearance:none;appearance:none}
.pm-chercher input::placeholder{color:#ffffffb8;opacity:1}
.pm .pm-chercher input:focus-visible{outline:0}
.pm-chercher:focus-within{border-color:#ffe27a}
.pm-premier{border-radius:24px;padding:20px 18px 22px;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:8px;flex:none}
.pm-premier p{margin:0 0 8px;color:#ffffffd9}
.pm-lignes .mots{flex:1;min-width:0}
.pm-lignes b{display:block;font-weight:800;font-size:17px;line-height:1.2}
.pm-lignes .mots small{display:block;font-size:15px;color:#ffffffc7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-lignes .neuf .mots small{font-weight:800;color:#ffe6a8}
.pm-lignes .quand{display:flex;flex-direction:column;align-items:flex-end;gap:7px;flex:none;font-weight:700;font-size:13px;line-height:1;color:#ffffffb8}
.pm-lignes .quand i{width:10px;height:10px;border-radius:50%;background:#ff4fa3}
.pm-pilules{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;flex:none}
.pm-pilule{border:0;border-radius:999px;min-height:48px;padding:0 20px;font:800 16px var(--pm-texte),sans-serif;color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(180deg,#e8278a,#c41468);box-shadow:0 8px 22px #e0187c40;text-decoration:none}
.pm-pilule.b{background:#ffffff26;box-shadow:none}
.pm-pilule.b.pm-verre{background:#1d1229a6}
.pm-pilule:disabled{opacity:.45;cursor:default}
.pm-c.fil{height:100dvh;min-height:0;overflow:hidden;padding-bottom:0}
.pm-c.fil .pm-haut{justify-content:flex-start;padding-left:42px;left:12px;right:12px;height:62px}
.pm-c.fil .pm-ret,.pm-points{width:44px;height:44px;border:0;border-radius:50%;background:#160d1f73;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}
.pm-c.fil .pm-ret{left:-4px;top:9px}
.pm-c.fil .pm-bord{min-height:min(300px,40dvh)}
.pm-c.fil.grand .pm-bord{flex:1;min-height:0}
.pm-qui-parle{display:flex;align-items:center;gap:10px;min-width:0;flex:1;padding:0 8px;color:#fff;text-align:left;text-shadow:0 1px 8px #2a1840}
.pm-qui-parle b{display:block;font:800 19px/1.1 var(--pm-texte),sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-qui-parle small{display:block;font:700 13px/1.25 var(--pm-texte),sans-serif}
.pm-points svg{stroke-width:4.5}
.pm-menu{position:absolute;right:0;top:58px;z-index:12;min-width:190px;border-radius:18px;overflow:hidden;background:#1d1229f5}
.pm-menu button{display:block;width:100%;min-height:48px;border:0;border-top:1px solid #ffffff1f;background:none;color:#fff;text-align:left;padding:0 18px;font:800 16px var(--pm-texte),sans-serif;cursor:pointer}
.pm-menu button:first-child{border-top:0}
.pm-menu .rouge{color:#ff9db8}
.pm-defile{position:relative;z-index:4;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:46px -16px 0;padding:22px 16px 12px;display:flex;flex-direction:column;gap:10px;-webkit-mask-image:linear-gradient(#0000,#000 20px);mask-image:linear-gradient(#0000,#000 20px)}
.pm-defile>*{flex:none}
.pm-etat{align-self:flex-end;font-weight:700;font-size:13px;margin-top:-6px;color:#ffffffd0}
.pm-cache{user-select:none}
.pm-cache span{filter:blur(6px)}
.pm-par-wa{align-self:flex-end;min-height:44px;border:0;background:none;color:#b9f5d0;cursor:pointer;font:800 15px var(--pm-texte),sans-serif;display:flex;align-items:center;gap:7px;padding:0 14px;border-radius:999px;background:#1d1229a6;text-decoration:none}
.pm-bas{position:relative;z-index:5;flex:none;padding:8px 0 calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}
.grand .pm-bas{margin-top:84px}
.pm-barre{display:flex;align-items:center;gap:8px;border-radius:999px;padding:5px 5px 5px 20px}
.pm-barre input{flex:1;min-width:0;height:46px;border:0;background:none;color:#fff;font:700 17px var(--pm-texte),sans-serif}
.pm .pm-barre input:focus-visible{outline:0}
.pm-barre:focus-within{border-color:#ffe27a}
.pm-barre input::placeholder,.pm-c textarea::placeholder{color:#ffffffb8;opacity:1}
.pm-barre button{width:46px;height:46px;border:0;border-radius:50%;background:linear-gradient(180deg,#e8278a,#c41468);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}
.pm-barre button:disabled{opacity:.45;cursor:default}
.pm-feuille{position:relative;z-index:11;flex:none;margin:auto -16px 0;border-radius:28px 28px 0 0;padding:22px 18px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;background:#1d1229f0}
.pm-gestes{margin:0;padding:6px 18px;border-radius:24px;list-style:none;color:#fff}
.pm-gestes li{display:flex;align-items:center;gap:14px;min-height:58px;padding:8px 0;font-weight:700;font-size:16px;line-height:1.25}
.pm-gestes li+li{border-top:1px solid #ffffff1f}
.pm-gestes i{width:42px;height:42px;border-radius:13px;background:#ffe27a;color:#1c1026;display:flex;align-items:center;justify-content:center;flex:none}
.pm-previens{position:relative;z-index:4;display:flex;align-items:center;gap:8px;min-height:46px;padding:0 4px 0 14px;border-radius:999px;color:#fff;font:700 14px/1.25 var(--pm-texte),sans-serif;flex:none}
.pm-previens svg{flex:none}
.pm-previens span{flex:1;min-width:0;padding:6px 0}
.pm-previens button{border:0;background:none;color:#ffe27a;min-width:44px;height:44px;font:800 15px var(--pm-texte),sans-serif;cursor:pointer;flex:none}
.pm-previens .x{color:#ffffffb8;display:flex;align-items:center;justify-content:center}
.pm-message h2{text-wrap:balance}
.pm-feuille h2{text-align:center;font-size:22px}
.pm-feuille .pm-champ{margin:0}
.pm-message{position:relative;z-index:4;display:flex;flex-direction:column;gap:12px;flex:none}
.pm-c .pm-message textarea{height:auto;margin:0;border-radius:24px;padding:13px 20px;resize:none}
.pm-duo{display:flex;align-items:flex-end;justify-content:center}
.pm-duo>.lui{display:flex;flex-direction:column;align-items:center;position:relative;z-index:1}
.pm-voisin{position:relative;margin-left:-14px}
.pm-voisin img{display:block;max-width:none}
.pm-voisin.ombre img{filter:brightness(0) invert(1) opacity(.45) drop-shadow(0 0 7px #fff)}
.pm-voisin b{position:absolute;left:0;right:0;top:13%;text-align:center;font:800 44px/1 var(--pm-texte),sans-serif;text-shadow:0 0 10px #3a2050,0 0 3px #3a2050}
.pm-cote-liste{display:none}
.pm-cote-liste.ici{display:flex;flex-direction:column;flex:1;gap:12px}
.pm-saisie{position:relative}
.pm-tiroir{position:absolute;left:0;bottom:calc(100% + 10px);z-index:6;width:max-content;max-width:100%;display:flex;flex-direction:column;padding:6px;border-radius:22px;background:#2a1d38f2;-webkit-backdrop-filter:blur(30px) saturate(1.6);backdrop-filter:blur(30px) saturate(1.6);box-shadow:inset 0 0 0 1px #ffffff1c,0 14px 40px #0b061266;transform-origin:24px 100%;animation:pm-verre .2s cubic-bezier(.2,.9,.3,1.15)}
@keyframes pm-verre{from{transform:scale(.86) translateY(8px);opacity:0}}
.pm-defile{transition:opacity .2s,filter .2s}
.pm-c:has(.pm-tiroir) .pm-defile{opacity:.22;filter:blur(5px)}
.pm-tiroir button,.pm-tiroir label{position:relative;min-height:46px;border:0;border-radius:16px;padding:0 20px 0 13px;background:none;color:#fff;cursor:pointer;display:flex;align-items:center;gap:13px;font:700 16px/1.2 var(--pm-texte),sans-serif;text-align:left}
.pm-tiroir button:active,.pm-tiroir label:active,.pm-tiroir button:focus-visible{background:#ffffff1a}
@media (hover:hover){.pm-tiroir button:hover,.pm-tiroir label:hover{background:#ffffff14}}
.pm-tiroir svg{color:#ffffffc4;stroke-width:1.7;flex:none}
.pm-tiroir input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0}
.pm-tiroir label:focus-within{outline:3px solid #ffd23f;outline-offset:2px;border-radius:16px}
.pm-barre.avec-plus{padding-left:5px}
.pm-barre .visage{background:none;color:#ffffffc8;width:40px;margin:0 -6px 0 -8px}
.pm-barre .visage[aria-expanded=true]{color:#fff}
.pm-tiroir.pm-gestes{left:auto;right:0;padding:8px 8px 11px;transform-origin:calc(100% - 70px) 100%}
.pm-gestes .qui,.pm-gestes .quoi{display:flex;justify-content:center}
.pm-gestes .qui{padding-bottom:7px;margin-bottom:8px;border-bottom:1px solid #ffffff17}
.pm-gestes .qui button{width:44px;height:44px;min-height:0;padding:0;border-radius:50%;justify-content:center;opacity:.5;transition:opacity .15s}
.pm-gestes .qui [aria-pressed=true]{opacity:1}
.pm-gestes .pm-rond{background:#ffffff1f}
.pm-gestes .qui [aria-pressed=true] .pm-rond{box-shadow:0 0 0 2px #2a1d38,0 0 0 3.500px #fff}
.pm-gestes .quoi button{flex-direction:column;gap:6px;padding:0;min-width:64px;font-size:14px;background:none!important}
.pm-vignette{position:relative;width:52px;height:52px;border-radius:50%;overflow:hidden;background:#ffffff14;transition:transform .12s}
.pm-gestes .pm-vignette{overflow:visible}
.pm-gestes .a-deux{color:#ffffffa8}
.pm-gestes .a-deux .pm-vignette>:first-child{filter:grayscale(.7) brightness(.62)}
.pm-vignette canvas{width:100%;height:100%;border-radius:50%}
.pm-vignette>i{position:absolute;right:-7px;bottom:-5px;width:28px;height:28px;border-radius:50%;background:#2a1d38;color:#fff;display:flex;align-items:center;justify-content:center}
.pm-gestes .quoi button:active .pm-vignette{transform:scale(.88)}
@media (hover:hover){.pm-gestes .qui button:hover{opacity:1;background:none}.pm-gestes .quoi button:hover .pm-vignette{background:#ffffff29;transform:scale(1.06)}}
.pm-joue{position:relative;display:block}
.pm-joue>img{display:block;max-width:none}
.pm-joue.la>img{opacity:0}
.pm-joue.devant,.pm-duo>.lui:has(.devant){z-index:2}
.pm-voisin:has(.devant){z-index:3}
.pm-joue.revient>img{animation:pm-revient .3s ease-out}
.pm-joue.remonte>img{animation:pm-remonte .7s cubic-bezier(.2,.8,.4,1)}
.pm-joue canvas.tombe{mask:linear-gradient(#000 84%,#0000),linear-gradient(90deg,#000 80%,#0000);mask-composite:intersect;-webkit-mask:linear-gradient(#000 84%,#0000),linear-gradient(90deg,#000 80%,#0000);-webkit-mask-composite:source-in;mask-composite:intersect}
.pm-joue canvas.fete{mask:linear-gradient(90deg,#000 82%,#0000);-webkit-mask:linear-gradient(90deg,#000 82%,#0000)}
.pm-duo{position:relative}
.pm-duo.envole>.lui,.pm-duo.envole>.pm-voisin{visibility:hidden}
.pm-bulle.pm-bulle.dite{position:absolute;left:50%;top:auto;bottom:100%;transform:translateX(-50%);margin:0 0 14px;max-width:210px;z-index:5;animation:pm-dit .2s ease-out}
.pm-voisin .pm-bulle.dite{transform:translateX(-64%)}
@keyframes pm-dit{from{opacity:0}}
.pm-projo{position:absolute;left:-22%;right:-22%;top:-75%;bottom:-6%;pointer-events:none;animation:pm-projo 2.600s ease-out both;z-index:4}
.pm-projo:before{content:"";position:absolute;inset:0;background:conic-gradient(from 165deg at 50% -12%,#fff1d800,#fff1d899 9deg 21deg,#fff1d800 30deg);-webkit-mask:linear-gradient(#0000,#000 25%,#000 85%,#0000);mask:linear-gradient(#0000,#000 25%,#000 85%,#0000)}
.pm-projo i{position:absolute;top:0;width:6px;height:9px;border-radius:1px;opacity:0;animation:pm-confetti 1.6s linear both}
.pm-projo i:nth-child(1){left:11%;background:#ffd23f;animation-delay:0.00s;animation-duration:1.30s}.pm-projo i:nth-child(2){left:48%;background:#ff5fa8;animation-delay:0.53s;animation-duration:1.59s}.pm-projo i:nth-child(3){left:85%;background:#a55cff;animation-delay:0.36s;animation-duration:1.88s}.pm-projo i:nth-child(4){left:22%;background:#59c8ff;animation-delay:0.19s;animation-duration:1.37s}.pm-projo i:nth-child(5){left:59%;background:#fff;animation-delay:0.02s;animation-duration:1.66s}.pm-projo i:nth-child(6){left:96%;background:#ffd23f;animation-delay:0.55s;animation-duration:1.95s}.pm-projo i:nth-child(7){left:33%;background:#ff5fa8;animation-delay:0.38s;animation-duration:1.44s}.pm-projo i:nth-child(8){left:70%;background:#a55cff;animation-delay:0.21s;animation-duration:1.73s}.pm-projo i:nth-child(9){left:7%;background:#59c8ff;animation-delay:0.04s;animation-duration:2.02s}.pm-projo i:nth-child(10){left:44%;background:#fff;animation-delay:0.57s;animation-duration:1.51s}.pm-projo i:nth-child(11){left:81%;background:#ffd23f;animation-delay:0.40s;animation-duration:1.80s}.pm-projo i:nth-child(12){left:18%;background:#ff5fa8;animation-delay:0.23s;animation-duration:2.09s}.pm-projo i:nth-child(13){left:55%;background:#a55cff;animation-delay:0.06s;animation-duration:1.58s}.pm-projo i:nth-child(14){left:92%;background:#59c8ff;animation-delay:0.59s;animation-duration:1.87s}.pm-projo i:nth-child(15){left:29%;background:#fff;animation-delay:0.42s;animation-duration:1.36s}.pm-projo i:nth-child(16){left:66%;background:#ffd23f;animation-delay:0.25s;animation-duration:1.65s}.pm-projo i:nth-child(17){left:3%;background:#ff5fa8;animation-delay:0.08s;animation-duration:1.94s}.pm-projo i:nth-child(18){left:40%;background:#a55cff;animation-delay:0.61s;animation-duration:1.43s}.pm-projo i:nth-child(19){left:77%;background:#59c8ff;animation-delay:0.44s;animation-duration:1.72s}.pm-projo i:nth-child(20){left:14%;background:#fff;animation-delay:0.27s;animation-duration:2.01s}.pm-projo i:nth-child(21){left:51%;background:#ffd23f;animation-delay:0.10s;animation-duration:1.50s}.pm-projo i:nth-child(22){left:88%;background:#ff5fa8;animation-delay:0.63s;animation-duration:1.79s}
@keyframes pm-confetti{0%{opacity:0;transform:translateY(0)}8%{opacity:1}85%{opacity:1}to{opacity:0;transform:translate(14px,330px) rotate(540deg) rotateX(700deg)}}
@keyframes pm-projo{from{opacity:0}12%,80%{opacity:1}to{opacity:0}}
@keyframes pm-revient{from{opacity:.2;transform:scale(.95)}}
@keyframes pm-remonte{0%{opacity:0;transform:translateY(70%)}25%{opacity:1}75%{transform:translateY(-6%)}}
.pm-splatch{position:absolute!important;left:50%!important;right:auto!important;top:-14px!important;z-index:4;font:400 34px/1 var(--pm-bd),sans-serif!important;color:#fff;-webkit-text-stroke:5px #b3121f;paint-order:stroke fill;text-shadow:none!important;white-space:nowrap;animation:pm-splatch .9s ease-out both}
@keyframes pm-splatch{from{opacity:0;transform:translateX(-50%) rotate(-8deg) scale(.4)}18%{opacity:1;transform:translateX(-50%) rotate(-8deg) scale(1.15)}30%,75%{opacity:1;transform:translateX(-50%) rotate(-8deg)}to{opacity:0;transform:translateX(-50%) rotate(-8deg)}}
.pm-avec{position:relative;align-self:flex-start;max-width:82%;display:flex;flex-direction:column;margin-bottom:12px}
.pm-avec.moi{align-self:flex-end}
.pm-avec>.pm-mot{max-width:100%}
.pm-reaction{position:absolute;right:-6px;bottom:-14px;border:0;padding:0;width:34px;height:34px;border-radius:50%;background:none;cursor:pointer;animation:pm-verre .25s cubic-bezier(.2,.9,.3,1.4)}
.pm-avec.moi .pm-reaction{right:auto;left:-6px}
.pm-reaction:after{content:"";position:absolute;inset:-6px}
.pm-reaction .pm-rond{border:2px solid #fff;background:#3a2850}
.pm-reaction+.pm-reaction{right:26px}
.pm-avec.moi .pm-reaction+.pm-reaction{right:auto;left:26px}
.pm-reaction.seul{position:relative;right:auto;bottom:auto;align-self:flex-start}
.pm-reaction.seul.moi{align-self:flex-end}
.pm-barre .plus{background:#ffffff26}
.pm-barre .plus.ouvert{background:#ffffff40}
.pm-barre .plus svg{transition:transform .2s}
.pm-barre .plus.ouvert svg{transform:rotate(45deg)}
.pm-barre .parle{flex:1;min-width:0;display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px;font-variant-numeric:tabular-nums}
.pm-barre .parle i{width:12px;height:12px;border-radius:50%;background:#ff4f6d;animation:pm-bat 1s ease-in-out infinite;flex:none}
button.pm-mot{border:0;cursor:pointer;text-align:left;font-family:inherit}
.pm-piece{position:relative;flex:none;align-self:flex-start;width:220px;height:165px;border:0;padding:0;border-radius:20px 20px 20px 5px;overflow:hidden;cursor:pointer;background:#21132d center/cover}
.pm-piece.moi{align-self:flex-end;border-radius:20px 20px 5px 20px}
.pm-piece>img,.pm-piece>video{width:100%;height:100%;object-fit:cover;display:block}
.pm-piece>i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:linear-gradient(180deg,#e8278a,#c41468);color:#fff;display:flex;align-items:center;justify-content:center;z-index:3}
.pm-piece>i svg{fill:currentColor}
.pm-piece.film{border:solid #0b0610;border-width:14px 0;height:158px}
.pm-piece.film>img{position:absolute;bottom:-34px;width:auto;height:136px;max-width:none;object-fit:contain;transform:translateX(-50%)}
.pm-piece.film>img:nth-of-type(1){left:34%}
.pm-piece.film>img:nth-of-type(2){left:67%;height:128px}
.pm-piece .ombre{filter:brightness(0) invert(1) opacity(.5)}
.pm-piece.nuit:before,.pm-piece.orage:before{content:"";position:absolute;inset:0;background:#1a1450a6}
.pm-vocal{flex:none;align-self:flex-start;display:flex;align-items:center;gap:10px;width:246px;max-width:100%;background:#fff;color:#1c1026;border-radius:26px 26px 26px 5px;padding:6px 12px 6px 6px}
.pm-vocal.moi{align-self:flex-end;background:#ffe27a;border-radius:26px 26px 5px 26px}
.pm-vocal button{width:44px;height:44px;border:0;border-radius:50%;background:#d0156f;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none;padding:0}
.pm-vocal button svg{fill:currentColor}
.pm-vocal .oter{width:28px;background:none;color:#5d4a6d;margin-right:-6px}
.pm-vocal small{font-weight:800;font-size:14px;font-variant-numeric:tabular-nums}
.pm-vocal .ondes{flex:1;height:28px;display:flex;align-items:center;gap:2px;min-width:0}
.pm-vocal .ondes i{flex:1;border-radius:9px;background:#1c102680}
.pm-vocal.joue .ondes i{background:#d0156f;animation:pm-bat .7s ease-in-out infinite}
.pm-vocal.joue .ondes i:nth-child(odd){animation-delay:-.35s}
.pm-bulle.voix{display:flex;align-items:center;justify-content:center;gap:4px;height:42px;width:74px}
.pm-bulle.voix i{width:6px;height:22px;border-radius:9px;background:#111;animation:pm-onde .7s ease-in-out infinite}
.pm-bulle.voix i:nth-child(even){animation-delay:-.35s}
.pm-duo.fixe .pm-bulle{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin:0 0 16px;max-width:226px}
.pm-dessus{position:fixed;inset:0;z-index:20;background:#0b0610;display:flex;flex-direction:column;--pm-titre:var(--pm-texte);overflow:hidden}
.pm-dessus.film{padding:calc(72px + env(safe-area-inset-top)) 0 0}
.pm-au-bord{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;isolation:isolate;padding-bottom:var(--sous)}
.pm-au-bord .pm-bord{flex:1;min-height:0;margin:0}
.pm-au-bord .pm-decor{bottom:0}
.pm-au-bord .pm-photo{bottom:calc(-1*var(--sous))}
.pm-au-bord .pm-decor.ciel{bottom:calc(-1*var(--sous));-webkit-mask-image:none;mask-image:none}
.pm-au-bord .pm-decor img,.pm-au-bord .pm-decor video{width:100%;height:100%;aspect-ratio:auto}
.pm-au-bord .pm-muret{height:max(var(--sous),150px);aspect-ratio:auto;object-fit:cover;object-position:50% 0}
.pm-au-bord:before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .4s}
.pm-au-bord.nuit:before{opacity:1;background:radial-gradient(1.5px 1.5px at 20% 30%,#fff,#0000),radial-gradient(1.5px 1.5px at 70% 18%,#fff,#0000),radial-gradient(1px 1px at 45% 55%,#fff,#0000),radial-gradient(1.5px 1.5px at 85% 65%,#fff,#0000),linear-gradient(#0b1450d9,#2a1f6aa6);background-size:170px 150px,170px 150px,170px 150px,170px 150px,100% 100%}
.pm-au-bord.orage:before{opacity:1;background:linear-gradient(#101a34d0,#2b355690)}
.pm-au-bord.nuit .pm-vivant,.pm-au-bord.nuit .pm-voisin>img,.pm-au-bord.nuit .pm-nuage{filter:brightness(.74) saturate(.8)!important}
.pm-au-bord.orage .pm-vivant,.pm-au-bord.orage .pm-voisin>img,.pm-au-bord.orage .pm-nuage{filter:brightness(.8) saturate(.75)!important}
.pm-au-bord .pm-voisin.ombre>img{filter:brightness(0) invert(1) opacity(.45) drop-shadow(0 0 7px #fff)!important}
.pm-au-bord .lune{position:absolute;z-index:2;right:46px;top:64px;width:64px;height:64px;border-radius:50%;background:#fff6d8;box-shadow:0 0 40px 12px #fff1c466}
.pm-au-bord .pluie{position:absolute;z-index:2;inset:-200px -60px;pointer-events:none;background:url(data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22200%22%20height=%22200%22%3E%3Cpath%20d=%22M68%2077l-4%2016M192%20101l-4%2020M47%2023l-4%2016M13%20102l-4%2022M82%2015l-4%2016M141%20137l-4%2020M78%2044l-4%2016M75%2054l-4%2016M172%2066l-4%2020M57%2042l-4%2020M82%20160l-4%2022M103%2022l-4%2022M94%20171l-4%2020M137%2063l-4%2016M71%20121l-4%2020M30%20140l-4%2020M9%2074l-4%2022M188%2079l-4%2022M57%20105l-4%2020M161%2073l-4%2020%22%20stroke=%22%23dfe8ff%22%20stroke-opacity=%22.5%22%20stroke-width=%221.3%22/%3E%3C/svg%3E);animation:pm-pluie .55s linear infinite}
.pm-fin{position:relative;z-index:5;flex:none;min-height:calc(132px + env(safe-area-inset-bottom));padding:14px 18px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:4px}
.pm-fin.sur{position:absolute;left:0;right:0;bottom:0;min-height:0}
.pm-fin .pm-btn{max-width:440px}
.pm-fin .pm-lien{margin:0}
.pm-fermer,.pm-oter{position:absolute;z-index:6;top:calc(12px + env(safe-area-inset-top));border:0;border-radius:999px;background:#160d1fb8;color:#fff;cursor:pointer;height:46px;display:flex;align-items:center;justify-content:center}
.pm-fermer{right:12px;width:46px}
.pm-fermer.gauche{right:auto;left:12px}
.pm-oter{right:12px;padding:0 18px;font:800 15px var(--pm-texte),sans-serif}
.pm-dessus.film .pm-oter{right:auto;left:12px}
.pm-dessus>.pm-feuille{margin:-22px 0 0;max-height:72dvh;overflow-y:auto}
.pm-dessus.voile{background:#160d1fd9;justify-content:flex-end}
.pm-replique{display:flex;align-items:center;gap:10px}
.pm-replique.autre{flex-direction:row-reverse}
.pm-replique input{flex:1;min-width:0;height:50px;border:0;border-radius:16px;background:#ffe27a;color:#1c1026;padding:0 14px;font:700 17px var(--pm-texte),sans-serif}
.pm-replique.autre input{background:#fff}
.pm-replique input::placeholder{color:#1c102694;opacity:1}
.pm-replique .pm-rond{border:2px solid #ffe6a8}
.pm-toucher{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}
.pm-photo{position:absolute;inset:0;background:#0b0610;overflow:hidden}
.pm-photo img,.pm-photo video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.pm-photo .flou{object-fit:cover;filter:blur(24px) brightness(.6);transform:scale(1.15)}
@keyframes pm-monte{from{transform:translateY(16px);opacity:0}}
@keyframes pm-bat{50%{opacity:.35}}
@keyframes pm-onde{50%{transform:scaleY(.4)}}
@keyframes pm-pluie{to{transform:translate(-40px,200px)}}
@keyframes pm-vogue{50%{transform:translateY(-7px)}}
@keyframes pm-respire{50%{transform:scale(1.008,1.018)}}
@keyframes pm-arrive{from{transform:translateY(-40px) scale(1.08);opacity:0}}
@keyframes pm-pop{from{transform:translateX(-50%) translateY(-50px) scale(.7);opacity:0}}
@media (min-width:900px){
.pm-c.moi{--sol:clamp(120px,21vh,210px);max-width:none;padding:92px max(48px,calc(48vw - 768px)) 110px calc(52vw + 48px)}
.pm-c.moi:not(.nav){--bas:0px;justify-content:center;padding-bottom:60px}
.pm-c.moi .pm-pousse{flex:none;min-height:24px}
.pm-c.moi .pm-bord{position:fixed;left:0;top:0;bottom:calc(var(--bas,70px) + var(--sol));width:52vw;margin:0;padding-top:74px}
.pm-c.moi .pm-bord .pm-pousse{flex:1;min-height:0}
.pm-c.moi .pm-bord h1{font-size:36px;max-width:min(460px,46vw)}
.pm-c.moi .pm-decor.ciel{bottom:calc(-1*var(--sol));-webkit-mask-image:none;mask-image:none}
.pm-c.moi .pm-decor img,.pm-c.moi .pm-decor video{width:100%;height:100%;aspect-ratio:auto}
.pm-c.moi .pm-muret{height:calc(var(--sol) + 50px);aspect-ratio:auto;object-fit:cover;object-position:50% 0}
.pm-c.moi .pm-pose{zoom:1.6}
.pm-c.moi .pm-bulle{max-width:270px}
.pm-c.moi .pm-bulle.longue{font-size:14px}
.pm-c.moi .pm-change-role,.pm-c.moi .pm-donner-vie{bottom:22px}
.pm-c.moi .pm-change-role{right:22px}
.pm-c.moi .pm-donner-vie{left:22px}
.pm-c.moi .pm-haut{position:fixed;left:26px;right:26px;top:10px;justify-content:flex-start}
.pm-c.moi:not(.nav) .pm-haut{padding-left:46px}
.pm.pm .moi .pm-sous-lui{margin-top:0}
.pm.pm .moi .pm-btn.pm-sous-lui~.pm-al-tete{margin-top:26px}
.pm-c.moi .pm-coffre{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}
.pm-c.moi .pm-coffre button{height:130px}
.pm-c.moi .pm-coffre img{height:146px}
.pm-c.moi .pm-envoi{bottom:90px}
.pm-c.moi .pm-qui button{height:170px}
.pm-c.moi .pm-qui img{height:212px}
.pm-c.moi .pm-cases button{min-height:128px}
.pm-c.moi .pm-souvenir{height:176px}
.pm-c.tchat{--col:404px;padding:0 max(32px,calc(50vw - 482px)) 0 calc(var(--col) + max(32px,calc(50vw - 482px)));height:100dvh;min-height:0;overflow:hidden;justify-content:flex-start}
.pm-c.tchat .pm-bord{position:relative;width:auto;bottom:auto;flex:none;height:min(400px,46dvh);margin:0;padding-top:56px}
.pm-c.tchat.grand .pm-bord,.pm-c.tchat.liste .pm-bord{flex:1;height:auto;margin-bottom:min(230px,26dvh)}
.pm-c.tchat :is(.pm-decor,.pm-muret){left:50%;right:auto;width:min(calc(100vw - var(--col)),1000px);max-width:none;transform:translateX(-50%);-webkit-mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000);mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000)}
.pm-c.tchat.fil .pm-muret{-webkit-mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000),linear-gradient(#000 50px,#0000 120px);mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000),linear-gradient(#000 50px,#0000 120px);-webkit-mask-composite:source-in;mask-composite:intersect}
.pm-c.tchat .pm-decor.ciel{position:fixed;inset:0;width:auto;transform:none;-webkit-mask-image:linear-gradient(#000 78%,#0000);mask-image:linear-gradient(#000 78%,#0000)}
.pm-c.tchat .pm-pose{zoom:1.1}
.pm-c.tchat.grand .pm-pose,.pm-c.tchat.liste .pm-pose{zoom:1.45}
.pm-c.tchat .pm-haut{left:calc(var(--col) + 14px);right:18px;padding-left:0}
.pm-c.tchat:not(.seul) .pm-ret{display:none}
.pm-c.tchat.seul .pm-haut{padding-left:46px}
.pm-c.tchat.liste .pm-bord h1{display:none}
.pm-c.tchat.seul{--col:0px}
.pm-c.moi.tchat.fil{padding-bottom:0}
.pm-c.tchat .pm-cote-liste .pm-pousse{flex:1}
.pm-c.tchat .pm-sous,.pm-c.tchat .pm-etat,.pm-c.tchat .pm-jour,.pm-c.tchat .pm-l,.pm-c.tchat .pm-message h2{color:#fff;text-shadow:0 1px 6px #1d1229,0 0 3px #1d1229}
.pm-c.tchat .pm-message{padding-bottom:24px}
.pm-c.tchat .pm-feuille{margin:auto 0 24px;border-radius:28px}
.pm-c.tchat .pm-defile{margin:62px 0 0}
.pm-c.tchat>.pm-cote-liste{display:flex;flex-direction:column;gap:18px;position:fixed;z-index:6;left:0;top:0;bottom:0;width:404px;padding:22px 18px 96px;background:#160d1f8c;border-right:1px solid #ffffff26;overflow-y:auto}
.pm-c.tchat>.pm-cote-liste h1{font-size:28px}
.pm-c.tchat .pm-cote-liste .pm-sous-lui{margin-top:0}
.tchat~.pm-nav{left:202px;bottom:20px}
}
@media (max-width:899px){.fil~.pm-nav,.sans-nav~.pm-nav{display:none}.pm-c.sans-nav{padding-bottom:20px}.pm-c.message .pm-bord{flex:1}.pm-c.message .pm-message{margin-top:84px}.pm-c.fil .pm-pose{zoom:.86}.pm-c.fil.grand .pm-pose{zoom:1}.pm-cote-liste .pm-titre{display:none}.pm-cote-liste.ici:has(.pm-ecrire){padding-bottom:56px}.pm-ecrire{position:fixed;z-index:9;right:max(16px,calc(50vw - 199px));bottom:calc(90px + env(safe-area-inset-bottom));min-height:46px;padding:0 18px;font-size:15px}}
@media (max-width:374px){.pm-nav button{padding:0 9px;font-size:14px}.pm-nav button[aria-current=page]{padding:0 12px}}
@media (max-width:899px) and (max-height:720px){.moi .pm-bord{min-height:250px}.moi .pm-pose{zoom:.72}.pm.pm .moi .pm-sous-lui{margin-top:54px}}
@media (min-width:900px) and (max-height:780px){.pm-c.moi .pm-pose{zoom:1.25}}
@media (min-width:900px){.pm-dessus .pm-pose{zoom:1.35}.pm-dessus:has(>.pm-feuille){flex-direction:row;align-items:stretch}.pm-dessus>.pm-feuille{align-self:center;flex:none;width:440px;border-radius:28px;margin:0 48px 0 0}.pm-dessus.voile{justify-content:center}.pm-dessus>.pm-au-bord:has(+.pm-feuille){overflow:visible;--sous:150px!important}.pm-dessus>.pm-au-bord:has(+.pm-feuille) .pm-decor{right:-488px;width:auto}.pm-dessus>.pm-feuille{position:relative;z-index:5}.pm-dessus.voile>.pm-feuille{margin:0}.pm-piece{width:260px;height:195px}.pm-piece.film{height:180px}}
@media (max-height:700px){.pm-dessus .pm-pose{zoom:.8}}
@media (prefers-reduced-motion:reduce){.pm-au-bord .pluie,.pm-tiroir,.pm-reaction,.pm-barre .parle i,.pm-vocal .ondes i,.pm-bulle.voix i{animation:none!important}}
@media (prefers-reduced-motion:reduce){.pm-pop,.pm-trio img,.pm-histoire.neuf,.pm-pose.vogue,.pm-vivant>.respire{animation:none}.pm-decor video{display:none}.pm-inter i,.pm-jauge i{transition:none}}
`;

const TRACES = {
  dos: "M12 20V5M6 11l6-6 6 6",
  recule: "M12 4v15M6 13l6 6 6-6",
  court: "M4 6l6 6-6 6M12 6l6 6-6 6",
  micro: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
  lire: "M7 4.5v15l12-7.5z",
  cadenas: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  jouer: "M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM4 10l-.6-3.6 15.7-3 .6 3.2zM8 5.600l2.2 3.200M13 4.600l2.2 3.2",
  compte: "M4 7h9M19 7h1M16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17h1M11 17h9M8 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  moi: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-4 3.4-6.3 7.5-6.3s7.5 2.3 7.5 6.3",
  regle: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5",
  retour: "M15 5l-7 7 7 7",
  messages: "M12 4c5 0 8.5 2.9 8.5 6.700S17 17.4 12 17.400c-.8 0-1.6-.1-2.3-.2L5.5 20.500l.8-4.500C4.6 14.8 3.5 13 3.5 10.7 3.5 6.9 7 4 12 4zM8.5 10.800h.01M12 10.800h.01M15.5 10.800h.01",
  crayon: "M4 20l1-4.500L16.5 4l3.5 3.500L8.5 19z",
  tomate: "M12 7.200c-1.600-1-7.500-1-7.500 5.300 0 4.500 3.400 7.700 7.500 7.700s7.500-3.200 7.500-7.700c0-6.300-5.900-6.300-7.500-5.300zM12 7.200c0-1.700.6-3 2-3.900M12 7.200c-1.200-1.600-2.700-2-4.300-1.800M12 7.200c1.200-1 2.700-1.200 4.300-.6",
  vol: "M4 18c5-1 8-3.500 9.500-7.500M4 13c3.500-.5 5.500-2 6.500-4.500M20 4l-8.500 3.500 5 5z",
  bravo: "M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.800l-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.8z",
  garde: "M6.500 4h11v16.500L12 16.500l-5.500 4z",
  tel: "M6 3.500h3.200l1.600 4.300-2.100 1.600a12 12 0 0 0 5.900 5.900l1.600-2.100 4.300 1.600V18a2.500 2.500 0 0 1-2.700 2.500A16 16 0 0 1 3.500 6.200 2.500 2.500 0 0 1 6 3.500z",
  lien: "M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1",
  mots: "M5 6.500h14M5 12h14M5 17.500h8",
  copier: "M9 9h11v11H9zM15 5.500V4H4v11h1.500",
  poubelle: "M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7M10.500 10.500v6M13.500 10.500v6",
  fait: "M5 12.500l4.500 4.500L19 7.500",
  louche: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.300 15.300L20.500 20.500",
  pousse: "M4 5v14M8 12h12M14.500 6.500L20 12l-5.500 5.500",
  visage: "M12 21.2a9.2 9.2 0 1 0 0-18.4 9.2 9.2 0 0 0 0 18.4zM8 14.2c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5M8.800 9.600v.3M15.200 9.600v.3",
  ciel: "M7 19.500h10.500a4 4 0 0 0 .4-8 6 6 0 0 0-11.500 1.500A3.300 3.300 0 0 0 7 19.500zM6.500 4.500v-1M3 6.500l-.8-.6M10.500 6l.6-.8",
  bisou: "M12 19.500S4.500 15 4.500 9.800A3.900 3.900 0 0 1 12 8.200a3.900 3.900 0 0 1 7.500 1.600C19.500 15 12 19.500 12 19.500z",
  note: "M9 18V5.500l10-2V16M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z",
  points: "M5 12h.01M12 12h.01M19 12h.01",
  monte: "M12 19V5M5.5 11.500L12 5l6.5 6.5",
  whatsapp: "M4 20l1.3-4A8.2 8.2 0 1 1 8.3 19zM9 8.500c0 4 2.7 6.5 6.3 6.700l1-1.9-2.3-1.2-1 1c-1.2-.5-2-1.3-2.5-2.500l1-1-1.1-2.200z",
  envoi: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  plus: "M12 5v14M5 12h14",
  croix: "M6 6l12 12M18 6L6 18",
  stop: "M7 7h10v10H7z",
  image: "M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 3-3 5 5M9 9h.01",
  parle: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12",
  moins: "M5 12h14",
  soleil: "M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  mail: "M4 6h16v12.500H4zM4 7l8 6.500L20 7",
  bas: "M12 3v17M4.500 12.500L12 20l7.500-7.500",
  partager: "M12 15V3M8 6.5L12 3l4 3.500M8 10H5.5v11h13V10H16",
  accueil: "M5 4h14v16H5zM12 8.500v7M8.5 12h7",
  cloche: "M6 10.500a6 6 0 0 1 12 0c0 4.500 2 5.500 2 5.500H4s2-1 2-5.500M10 19.500a2 2 0 0 0 4 0",
  euro: "M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h9",
} as const;
export type NomDeTrace = keyof typeof TRACES;
export function Trace({ t, taille = 26 }: { t: keyof typeof TRACES; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACES[t]} />
    </svg>
  );
}
export const Cadenas = () => (
  <span className="pm-cadenas">
    <Trace t="cadenas" taille={14} />
  </span>
);

export function EcranMini({ titre, retour, droite, nav, attente, erreur, plein, decor, sol, tchat, cote, dessus, children }: { /** 🌤️ à la place du décor flou, la couleur de leur monde */ sol?: string; /** ce qui s'ouvre par-dessus tout l'écran */ dessus?: ReactNode; /** « Messages » : la liste, ou une conversation (`grand` : le Mini-moi en grand, rien de dit encore) ; `seul` : sans la liste à gauche */ tchat?: string; /** sur un ordinateur, la liste reste à gauche */ cote?: ReactNode;  titre?: ReactNode; retour?: () => void; /** un bouton en haut à droite */ droite?: ReactNode; nav?: ReactNode; /** la scène monte jusqu'en haut de l'écran */ plein?: boolean; /** la page « Moi » : le décor de ce rôle, flou, derrière tout l'écran */ decor?: RoleMini; attente?: string; erreur?: string; children: ReactNode }) {
  return (
    <div className={`pm ${baloo.variable} ${bangers.variable} ${nunito.variable}`} style={decor ? ({ "--lueur": decorDe(decor).lueur } as CSSProperties) : undefined}>
      <style>{STYLES}</style>
      {decor ? <div className="pm-flou" style={sol ? { background: sol, transition: "background 1.4s" } : { backgroundImage: `url(${decorDe(decor).flou})` }} /> : null}
      {attente ? (
        <div className="pm-voile" role="status">
          {attente}
        </div>
      ) : null}
      <main className={`pm-c${nav ? " nav" : ""}${plein ? " plein" : ""}${decor ? " moi" : ""}${tchat ? ` tchat ${tchat}` : ""}`}>
        {cote}
        <header className="pm-haut">
          {retour ? (
            <button type="button" className="pm-ret" onClick={retour} aria-label="Retour">
              <Trace t="retour" />
            </button>
          ) : null}
          {titre ?? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/mini/logo.png" alt="ClikMe" style={{ height: 28 }} />
          )}
          {droite}
        </header>
        {children}
        {erreur ? (
          <p className="pm-erreur" role="alert">
            {erreur}
          </p>
        ) : null}
      </main>
      {nav}
      {dessus}
      <ChoixPartage />
    </div>
  );
}

/**
 * L'image de son avis a des bords vides : sans eux, sa tête touche presque la bulle. (Dans son petit ClikMe, le serveur les
 * a déjà retirés.) Si le téléphone ne peut pas la lire, l'image telle quelle.
 */
function useAuPlusJuste(src: string): string {
  const [juste, setJuste] = useState({ de: "", url: "" });
  useEffect(() => {
    let parti = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const [l, h] = [img.naturalWidth, img.naturalHeight];
        const toile = document.createElement("canvas");
        toile.width = l;
        toile.height = h;
        const ctx = toile.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, l, h).data;
        let [x0, y0, x1, y1] = [l, h, -1, -1];
        for (let y = 0; y < h; y++)
          for (let x = 0; x < l; x++)
            if (px[(y * l + x) * 4 + 3] > 24) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
              y0 = Math.min(y0, y);
              y1 = y;
            }
        if (x1 < x0 || parti) return;
        const net = document.createElement("canvas");
        net.width = x1 - x0 + 1;
        net.height = y1 - y0 + 1;
        net.getContext("2d")!.drawImage(toile, -x0, -y0);
        setJuste({ de: src, url: net.toDataURL("image/png") });
      } catch {
        /* (l'image telle quelle) */
      }
    };
    img.src = src;
    return () => {
      parti = true;
    };
  }, [src]);
  return juste.de === src ? juste.url : src;
}

/** Son Mini-moi sur son socle, et sa bulle, dont la pointe touche presque sa tête. */
export function SurLeSocle({ src, nom, dit, hauteur = 196, boite = 290 }: { src: string; nom: string; dit?: string; hauteur?: number; boite?: number }) {
  const image: CSSProperties = { position: "absolute", left: "50%", bottom: 32, height: hauteur, maxWidth: "none", transform: "translateX(-50%)" };
  return (
    <div style={{ position: "relative", height: boite, flex: "none" }}>
      <div className="pm-socle" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} className="pm-pop" src={src} alt={nom} style={image} />
      {dit ? (
        <div className="pm-bulle" style={{ bottom: 32 + hauteur + 16 }} data-bulle>
          {dit}
        </div>
      ) : null}
    </div>
  );
}

/** 👼😈 Les trois côte à côte : ceux qu'il a, et le costume qui attend pour les autres (`attend` : il s'enfile en ce moment). */
export function LeTrio({ images, attend = [], dit, hauteur = 176 }: { images: Partial<Record<RoleMini, string>>; attend?: readonly RoleMini[]; dit?: string; hauteur?: number }) {
  return (
    <div className="pm-trio" style={{ height: hauteur + 94 }}>
      {dit ? (
        <div className="pm-bulle" style={{ bottom: hauteur + 34 }} data-bulle>
          {dit}
        </div>
      ) : null}
      {(["ange", "normal", "demon"] as const).map((r) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${r}${images[r] ? "-la" : ""}`} src={images[r] ?? costume(r)} alt={roleMini(r).nom} className={`${r}${images[r] ? " la" : ""}${attend.includes(r) ? " attend" : ""}`} style={{ height: r === "normal" ? hauteur : hauteur * 0.94 }} data-trio={r} data-la={images[r] ? "" : undefined} />
      ))}
    </div>
  );
}

// ─── chez le pro : son rôle, garder son Mini-moi, la question du figurant ──────────────────────────────────────────────────

/** 🎭 (2) « Tu veux être qui ? », avant le selfie. */
export function ChoixRole({ commerce, role, onRole, suite, retour }: { commerce: string; role: RoleMini; onRole: (r: RoleMini) => void; suite: () => void; retour: () => void }) {
  return (
    <EcranMini titre={commerce} retour={retour}>
      <h1>Tu veux être qui ?</h1>
      <div className="pm-roles">
        {ROLES_MINI.map((r) => (
          <button type="button" key={r.cle} className="pm-role" aria-pressed={role === r.cle} onClick={() => onRole(r.cle)} data-role-mini={r.cle}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={costume(r.cle)} alt="" />
            <span>{r.nom}</span>
          </button>
        ))}
      </div>
      <div className="pm-pousse" />
      <button type="button" className="pm-btn" onClick={suite} data-mettre-ma-tete>
        Mettre ma tête dessus
      </button>
    </EcranMini>
  );
}

export type FormulaireGarder = { prenom: string; tel: string; ville: string; cadeaux: boolean };
/** 💛 (6) « Il est à toi » : prénom, ville, et son téléphone s'il veut les cadeaux du commerce. */
export function GarderMiniMoi({ commerce, image, prenom, attente, erreur, retour, garder }: { commerce: string; image: string; prenom: string; attente: string; erreur: string; retour: () => void; garder: (f: FormulaireGarder) => void }) {
  const nette = useAuPlusJuste(image);
  const [f, setF] = useState<FormulaireGarder>({ prenom, tel: "", ville: "", cadeaux: false });
  const change = (plus: Partial<FormulaireGarder>) => setF((x) => ({ ...x, ...plus }));
  const pret = Boolean(f.prenom.trim() && f.ville.trim() && (!f.cadeaux || f.tel.trim()));
  return (
    <EcranMini titre={commerce} retour={retour} attente={attente} erreur={erreur}>
      <SurLeSocle src={nette} nom="Ton Mini-moi" hauteur={164} boite={204} />
      <h1 style={{ marginTop: 12 }}>Il est à toi</h1>
      <p className="pm-sous">Garde-le pour jouer avec.</p>
      <form
        style={{ display: "contents" }}
        onSubmit={(e) => {
          e.preventDefault();
          if (pret) garder(f);
        }}
      >
        <label className="pm-l">
          Prénom
          <input className="pm-champ" value={f.prenom} onChange={(e) => change({ prenom: e.target.value })} maxLength={30} autoComplete="given-name" data-garder-prenom />
        </label>
        <label className="pm-l">
          Ville
          <input className="pm-champ" value={f.ville} onChange={(e) => change({ ville: e.target.value })} maxLength={60} autoComplete="address-level2" data-garder-ville />
        </label>
        <label className="pm-case">
          <input type="checkbox" checked={f.cadeaux} onChange={(e) => change({ cadeaux: e.target.checked })} data-garder-cadeaux />
          <span>
            Je veux aussi les cadeaux de {commerce}. Je peux arrêter quand je veux.
          </span>
        </label>
        {f.cadeaux ? (
          <label className="pm-l">
            Téléphone
            <input className="pm-champ" type="tel" value={f.tel} onChange={(e) => change({ tel: e.target.value })} maxLength={30} autoComplete="tel" data-garder-tel />
          </label>
        ) : null}
        <div className="pm-pousse" />
        <button type="submit" className="pm-btn" disabled={!pret} data-garder>
          Garder mon Mini-moi
        </button>
      </form>
    </EcranMini>
  );
}

/** 🎬 (6 bis) « Tu veux bien jouer pour d'autres commerçants de <sa ville> ? » : sa ville est celle qu'il vient de donner. */
export function QuestionFigurant({ commerce, image, ville, attente, erreur, repondre }: { commerce: string; image: string; ville: string; attente: string; erreur: string; repondre: (oui: boolean) => void }) {
  const nette = useAuPlusJuste(image);
  return (
    <EcranMini titre={commerce} attente={attente} erreur={erreur}>
      <SurLeSocle src={nette} nom="Ton Mini-moi" dit="Moi, figurant ? Évidemment." hauteur={260} boite={390} />
      <h1 style={{ marginTop: 24, fontSize: 27 }}>Tu veux bien jouer pour d’autres commerçants de {ville} ?</h1>
      <p className="pm-sous">Ils te demandent à chaque fois.</p>
      <div className="pm-pousse" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
        <button type="button" className="pm-btn b" style={{ minHeight: 64, fontSize: 20 }} onClick={() => repondre(false)} data-figurant="non">
          Non
        </button>
        <button type="button" className="pm-btn" style={{ minHeight: 64, fontSize: 20 }} onClick={() => repondre(true)} data-figurant="oui">
          Oui
        </button>
      </div>
      <p className="pm-sous" style={{ fontSize: 14 }}>
        « Oui » : à partir de 18 ans
      </p>
    </EcranMini>
  );
}
