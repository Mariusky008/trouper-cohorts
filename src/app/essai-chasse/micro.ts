"use client";

/** 🎙️ LE TALKIE-WALKIE, CÔTÉ MICRO : on garde le doigt, on parle, on relâche. La voix devient un petit paquet que tous les téléphones savent lire. */
import { enMu, F_VOIX, VOIX_MAX_S } from "@/lib/direct/chasse";

export class Micro {
  private prise: { r: MediaRecorder; morceaux: Blob[]; debut: number } | null = null;
  constructor(readonly flux: MediaStream, private ctx: AudioContext) {
    this.ouvert(false);
  }
  private ouvert(oui: boolean) {
    this.flux.getAudioTracks().forEach((t) => (t.enabled = oui));
  }
  commencer(): boolean {
    if (this.prise) return false;
    try {
      this.ouvert(true);
      const r = new MediaRecorder(this.flux);
      const morceaux: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
      r.start();
      this.prise = { r, morceaux, debut: performance.now() };
      return true;
    } catch {
      this.ouvert(false);
      return false;
    }
  }
  /** null : trop court, ou rien d'enregistré. */
  async finir(): Promise<Uint8Array<ArrayBuffer> | null> {
    const p = this.prise;
    if (!p) return null;
    this.prise = null;
    const dure = performance.now() - p.debut;
    await new Promise<void>((ok) => {
      p.r.onstop = () => ok();
      if (p.r.state === "inactive") ok();
      else p.r.stop();
    });
    this.ouvert(false);
    if (dure < 350 || !p.morceaux.length) return null;
    const son = await this.ctx.decodeAudioData(await new Blob(p.morceaux, { type: p.r.mimeType }).arrayBuffer());
    const n = Math.floor(Math.min(VOIX_MAX_S, son.duration) * F_VOIX);
    if (n < 1) return null;
    const hors = new OfflineAudioContext(1, n, F_VOIX);
    const s = hors.createBufferSource();
    s.buffer = son;
    s.connect(hors.destination);
    s.start();
    const onde = (await hors.startRendering()).getChannelData(0);
    // (chaque micro a sa force : la voix la plus faible doit s'entendre dans une rue)
    const fort = onde.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    return fort < 0.004 ? null : enMu(onde.map((v) => (v * 0.9) / Math.max(fort, 0.08)));
  }
  fermer() {
    this.flux.getTracks().forEach((t) => t.stop());
  }
}
