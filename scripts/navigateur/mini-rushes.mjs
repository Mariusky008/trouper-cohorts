// Les fausses vidéos des gestes (`mini-tomate.mjs`, `mini-vol.mjs`) : une vraie petite vidéo, faite dans la page.
import fs from "node:fs";

/** Un geste filmé, dessiné sur le vert ; `ESSAI_RUSHES=<dossier>` : le vrai (`<geste>.mp4`). */
export const tourner = async (l, role, rush) => {
  const reel = process.env.ESSAI_RUSHES && `${process.env.ESSAI_RUSHES}/${rush}.mp4`;
  if (reel) return fs.readFileSync(reel);
  return Buffer.from(
    await l.evaluate(async ({ src, rush }) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [360, 640];
      const g = c.getContext("2d");
      let debut = Date.now();
      const entre = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
      const dessiner = () => {
        const t = (Date.now() - debut) / 1000;
        g.fillStyle = "#00ff00";
        g.fillRect(0, 0, 360, 640);
        const h = 300;
        const w = (h * i.width) / i.height;
        g.save();
        if (rush === "envol") {
          const y = 560 - entre(t, 1.2, 2.1) * 620;
          const x = 90 + entre(t, 0.6, 1.1) * 60;
          g.drawImage(i, x - w * 0.3, y - h * 0.6, w * 0.6, h * 0.6);
          g.drawImage(i, 270 - w * 0.3 - entre(t, 0.9, 1.1) * 30, y - h * 0.6, w * 0.6, h * 0.6);
        }
        g.translate(rush === "envol" ? 9999 : 180, 520 + (rush === "tombe" ? entre(t, 0.8, 1.4) * 500 : 0));
        g.rotate(rush === "tombe" ? entre(t, 0.6, 1.2) * 0.8 : rush === "recoit" ? entre(t, 0.6, 0.7) * 0.15 : 0);
        g.drawImage(i, -w / 2, -h, w, h);
        g.restore();
        if (rush === "pousse" && t > 0.9 && t < 1.5) {
          g.fillStyle = "#222";
          g.fillRect(180, 330, 175, 26);
        }
        const x = rush === "tomate" && t > 1.3 ? 200 + entre(t, 1.3, 1.6) * 200 : ["recoit", "attrape"].includes(rush) && t > 0.4 && t < 0.7 ? entre(t, 0.4, 0.6) * 130 - 10 : null;
        if (x !== null) {
          g.fillStyle = "#e01818";
          g.beginPath();
          g.arc(x, 290, 22, 0, 7);
          g.fill();
        }
      };
      dessiner();
      const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      r.start();
      debut = Date.now();
      const t = setInterval(dessiner, 40);
      await new Promise((ok) => setTimeout(ok, 2400));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    }, { src: `/mini/costumes/${role}.webp`, rush }),
  );
};
