"use client";

/**
 * 📡 L'ESSAI DU LIVE : LA LIAISON ENTRE DEUX TÉLÉPHONES (WebRTC). La voix va d'un téléphone à l'autre, sans passer par nos
 * serveurs et sans être gardée. Pour se trouver, les deux téléphones se parlent d'abord par un canal du direct (Supabase
 * Realtime, « broadcast ») qui porte le code de la rencontre ; ensuite, il ne sert plus que si la liaison se coupe.
 *
 * Aucun relais payant ici : sur un réseau qui refuse la liaison directe, l'essai le dit (« bloque »). C'est une des choses
 * qu'il doit nous apprendre.
 */
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

export type EtatLiaison = "attend" | "relie" | "en-direct" | "coupe" | "bloque" | "plein";
export type Mesures = { allerRetour?: number; tampon?: number; perdus?: number; chemin?: string; coupures: number; miseEnRelation?: number };
/** `perso`, `question` : seulement dans la messagerie (`src/app/m/live.tsx`) ; ils passent par la liaison chiffrée, jamais par le canal. */
export type EtatAutre = { cache: boolean; muet: boolean; perso?: string; question?: number };
type Mot =
  | { t: "la"; perso: string }
  | { t: "plein" }
  | { t: "parti" }
  | { t: "relance" }
  | { t: "offre" | "reponse"; perso: string; sdp: string }
  | { t: "chemin"; c: RTCIceCandidateInit };
type Recu = Mot & { de: string; a?: string };
export type Canal<T> = { dire: (m: T) => void; fermer: () => void };

const RELAIS_PUBLICS: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
const PATIENCE_MS = 20_000;

/** Deux téléphones qui connaissent le même nom se parlent (rien n'est gardé). */
export async function ouvrirCanal<T extends object>(nom: string, recu: (m: T) => void, pret: (ok: boolean) => void): Promise<Canal<T>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle || /127\.0\.0\.1|localhost/.test(url)) {
    // (les essais automatiques : deux pages du même navigateur)
    const b = new BroadcastChannel(nom);
    b.onmessage = (e) => recu(e.data as T);
    pret(true);
    return { dire: (m) => b.postMessage(m), fermer: () => b.close() };
  }
  const { createClient } = await import("@supabase/supabase-js");
  const c: SupabaseClient = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const ch: RealtimeChannel = c
    .channel(nom, { config: { broadcast: { self: false } } })
    .on("broadcast", { event: "mot" }, (e) => recu(e.payload as T))
    .subscribe((etat) => pret(etat === "SUBSCRIBED"));
  return {
    dire: (m) => void ch.send({ type: "broadcast", event: "mot", payload: m }),
    fermer: () => void c.removeChannel(ch).then(() => c.realtime.disconnect()),
  };
}

export class Liaison {
  private moi = crypto.randomUUID();
  private autre: string | null = null;
  private canal: Canal<Recu> | null = null;
  private pc: RTCPeerConnection | null = null;
  private envoi: RTCRtpSender | null = null;
  private donnees: RTCDataChannel | null = null;
  private enAttente: RTCIceCandidateInit[] = [];
  private finie = false;
  private relances = 0;
  private debut = 0;
  private coupures = 0;
  private miseEnRelation: number | undefined;
  private etat: EtatLiaison = "attend";
  private battement: number | undefined;
  private delai: number | undefined;
  private monEtat: EtatAutre = { cache: false, muet: false };

  constructor(
    private code: string,
    private perso: string,
    private micro: MediaStream,
    private dit: { etat: (e: EtatLiaison) => void; voix: (s: MediaStream) => void; perso: (p: string) => void; autre: (e: EtatAutre) => void; /** il a raccroché */ parti?: () => void },
  ) {}

  async ouvrir(): Promise<void> {
    const canal = await ouvrirCanal<Recu>(`essai-live-${this.code}`, (m) => void this.recevoir(m).catch(() => undefined), (ok) => ok && this.appeler());
    if (this.finie) return canal.fermer();
    this.canal = canal;
    this.appeler();
    // (tant qu'on n'est pas reliés, on redit « je suis là » : l'autre peut arriver, ou revenir, n'importe quand)
    this.battement = window.setInterval(() => this.appeler(), 1500);
  }
  private appeler(): void {
    if (this.etat !== "en-direct" && this.etat !== "plein") this.dire({ t: "la", perso: this.perso });
  }
  private dire(m: Mot, a?: string): void {
    this.canal?.dire({ ...m, de: this.moi, a });
  }
  private passer(e: EtatLiaison): void {
    if (this.finie || e === this.etat) return;
    this.etat = e;
    this.dit.etat(e);
  }

  private async recevoir(m: Recu): Promise<void> {
    if (this.finie || !m || m.de === this.moi || (m.a && m.a !== this.moi)) return;
    if (m.t === "la") {
      if (this.autre && this.autre !== m.de) {
        if (this.pc?.connectionState === "connected") return this.dire({ t: "plein" }, m.de);
        this.raccrocherAutre(); // (il a rechargé sa page : il revient sous un autre nom)
      }
      this.dit.perso(m.perso);
      if (!this.autre) {
        this.autre = m.de;
        this.dire({ t: "la", perso: this.perso });
      }
      // (un seul des deux propose : celui dont le nom vient après)
      if (this.moi > m.de && !this.pc) await this.proposer(false);
      return;
    }
    if (m.t === "plein") {
      if (!this.pc) this.passer("plein");
      return;
    }
    if (m.t === "offre") {
      if (this.autre !== m.de) {
        if (this.pc?.connectionState === "connected") return;
        this.raccrocherAutre();
        this.autre = m.de;
      }
      this.dit.perso(m.perso);
      const pc = this.pc ?? this.creer();
      await pc.setRemoteDescription({ type: "offer", sdp: m.sdp });
      await this.viderAttente();
      await pc.setLocalDescription();
      this.dire({ t: "reponse", perso: this.perso, sdp: pc.localDescription?.sdp ?? "" }, m.de);
      return;
    }
    if (m.de !== this.autre) return;
    if (m.t === "reponse" && this.pc?.signalingState === "have-local-offer") {
      await this.pc.setRemoteDescription({ type: "answer", sdp: m.sdp });
      await this.viderAttente();
    } else if (m.t === "chemin") {
      if (this.pc?.remoteDescription) await this.pc.addIceCandidate(m.c);
      else this.enAttente.push(m.c);
    } else if (m.t === "relance") await this.proposer(true);
    else if (m.t === "parti") {
      this.raccrocherAutre();
      this.passer("attend");
      this.dit.parti?.();
    }
  }
  private async viderAttente(): Promise<void> {
    for (const c of this.enAttente.splice(0)) await this.pc?.addIceCandidate(c).catch(() => undefined);
  }

  private creer(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: RELAIS_PUBLICS });
    this.pc = pc;
    this.debut = performance.now();
    this.passer("relie");
    const piste = this.micro.getAudioTracks()[0];
    if (piste) this.envoi = pc.addTrack(piste, this.micro);
    this.donnees = pc.createDataChannel("etat", { negotiated: true, id: 0 });
    this.donnees.onopen = () => this.direEtat({});
    this.donnees.onmessage = (e) => {
      try {
        this.dit.autre(JSON.parse(String(e.data)) as EtatAutre);
      } catch {
        // (un mot illisible : on l'ignore)
      }
    };
    pc.onicecandidate = (e) => e.candidate && this.dire({ t: "chemin", c: e.candidate.toJSON() }, this.autre ?? undefined);
    pc.ontrack = (e) => this.dit.voix(e.streams[0] ?? new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const e = pc.connectionState;
      window.clearTimeout(this.delai);
      if (e === "connected") {
        this.miseEnRelation ??= Math.round(performance.now() - this.debut);
        this.relances = 0;
        this.passer("en-direct");
      } else if (e === "disconnected") {
        this.coupures++;
        this.passer("coupe");
        // (souvent, ça revient tout seul en une ou deux secondes ; sinon on refait le chemin)
        this.delai = window.setTimeout(() => this.refaire(), 2500);
      } else if (e === "failed") this.refaire();
    };
    this.surveiller();
    return pc;
  }
  /** Pas reliés après vingt secondes : on refait le chemin une fois, puis on le dit. */
  private surveiller(): void {
    window.clearTimeout(this.delai);
    this.delai = window.setTimeout(() => {
      if (this.pc && this.pc.connectionState !== "connected") this.refaire();
    }, PATIENCE_MS);
  }
  private refaire(): void {
    if (this.finie || !this.pc) return;
    if (this.relances++ >= 2) return this.passer("bloque");
    if (this.moi > (this.autre ?? "")) void this.proposer(true).catch(() => undefined);
    else this.dire({ t: "relance" }, this.autre ?? undefined);
    this.surveiller();
  }
  /** Le réseau a changé (wifi vers 4G), ou l'écran revient : on refait le chemin sans attendre. */
  reveiller(): void {
    if (!this.pc || this.pc.connectionState === "connected") return;
    this.relances = 0;
    this.passer("coupe");
    this.refaire();
  }
  private async proposer(refaire: boolean): Promise<void> {
    const pc = this.pc ?? this.creer();
    await pc.setLocalDescription(await pc.createOffer({ iceRestart: refaire }));
    this.dire({ t: "offre", perso: this.perso, sdp: pc.localDescription?.sdp ?? "" }, this.autre ?? undefined);
  }
  private raccrocherAutre(): void {
    window.clearTimeout(this.delai);
    const pc = this.pc;
    this.pc = null;
    this.envoi = null;
    this.donnees = null;
    this.autre = null;
    this.enAttente = [];
    this.relances = 0;
    pc?.close();
  }

  direEtat(e: Partial<EtatAutre>): void {
    this.monEtat = { ...this.monEtat, ...e };
    if (this.donnees?.readyState === "open") this.donnees.send(JSON.stringify(this.monEtat));
  }
  /** Le micro rendu par le téléphone après une coupure (un appel, l'écran verrouillé). */
  async changerMicro(flux: MediaStream): Promise<void> {
    this.micro = flux;
    await this.envoi?.replaceTrack(flux.getAudioTracks()[0] ?? null);
  }

  async mesurer(): Promise<Mesures> {
    const r: Mesures = { coupures: this.coupures, miseEnRelation: this.miseEnRelation };
    const s = await this.pc?.getStats().catch(() => null);
    if (!s) return r;
    const tout = new Map<string, Record<string, unknown>>();
    s.forEach((v: Record<string, unknown>, k: string) => tout.set(k, v));
    const choisi = [...tout.values()].find((v) => v.type === "transport")?.selectedCandidatePairId;
    for (const v of tout.values()) {
      if (v.type === "candidate-pair" && (choisi ? v.id === choisi : v.nominated && v.state === "succeeded")) {
        if (typeof v.currentRoundTripTime === "number") r.allerRetour = Math.round(v.currentRoundTripTime * 1000);
        const a = tout.get(String(v.localCandidateId))?.candidateType;
        const b = tout.get(String(v.remoteCandidateId))?.candidateType;
        r.chemin = a === "relay" || b === "relay" ? "relais" : a === "host" && b === "host" ? "même réseau" : "direct, par internet";
      }
      if (v.type === "inbound-rtp" && v.kind === "audio") {
        const sortis = Number(v.jitterBufferEmittedCount ?? 0);
        if (sortis) r.tampon = Math.round((Number(v.jitterBufferDelay ?? 0) / sortis) * 1000);
        const recus = Number(v.packetsReceived ?? 0);
        if (recus) r.perdus = Math.round((Math.max(0, Number(v.packetsLost ?? 0)) / (recus + Math.max(0, Number(v.packetsLost ?? 0)))) * 1000) / 10;
      }
    }
    return r;
  }
  /** Quand l'analyse du son reçu ne donne rien (un vieux Safari) : le niveau que le téléphone annonce lui-même. */
  niveauAnnonce(): number {
    const r = this.pc?.getReceivers().find((x) => x.track?.kind === "audio");
    return r?.getSynchronizationSources?.()[0]?.audioLevel ?? 0;
  }

  fermer(): void {
    if (this.finie) return;
    this.dire({ t: "parti" }, this.autre ?? undefined);
    this.finie = true;
    window.clearInterval(this.battement);
    this.raccrocherAutre();
    const c = this.canal;
    window.setTimeout(() => c?.fermer(), 300);
  }
}
