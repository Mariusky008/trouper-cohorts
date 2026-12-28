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

/** 🌟 Les sept prises du Super Mini-moi (`mini-super.mjs`), dessinées ensemble là où `POSES` les attend ; ou les vraies. */
export const tournerSuper = async (l) => {
  const prises = ["envolee", "vole", "atterrit", "porte", "poing", "gna", "splatch"];
  if (process.env.ESSAI_RUSHES) return Object.fromEntries(prises.map((p) => [p, fs.readFileSync(`${process.env.ESSAI_RUSHES}/${p}.mp4`)]));
  const films = await l.evaluate(async (prises) => {
    const i = new Image();
    i.src = "/mini/costumes/super.webp";
    await i.decode();
    const entre = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    // (hauteur, pieds, milieu : la moitié de `POSES`)
    const OU = { envolee: [300, 606, 200], vole: [371, 495, 200], atterrit: [351, 605, 202], porte: [331, 611, 200], poing: [331, 591, 240], gna: [484, 581, 178], splatch: [275, 542, 103] };
    const un = async (prise) => {
      const c = Object.assign(document.createElement("canvas"), { width: 360, height: 640 });
      const g = c.getContext("2d");
      const [h, bas, x] = OU[prise];
      const w = Math.min(330, (h * i.width) / i.height);
      let debut = Date.now();
      const dessiner = () => {
        const t = (Date.now() - debut) / 1000;
        g.fillStyle = "#0aac42";
        g.fillRect(0, 0, 360, 640);
        const boite = (couleur, ...r) => ((g.fillStyle = couleur), g.fillRect(...r));
        const tombe = prise === "splatch" && t > 1.9;
        if (tombe) g.drawImage(i, x, bas - 70, 230, 70);
        else g.drawImage(i, x - w / 2, bas - h - (prise === "envolee" ? entre(t, 0.9, 1.7) * 660 : 0), w, h);
        if (prise === "porte") for (const k of [-60, 45]) boite("#222", x + k, bas - h * 0.5 - entre(t, 1.2, 1.4) * h * 0.65, 15, h * 0.5);
        if (prise === "poing" && t > 1.3) boite("#222", x - 200, bas - h * 0.66, 190, 26);
        if (prise === "splatch" && t > 0.4 && !tombe) boite("#e01818", x - 45, bas - h * 0.95, 90, 90);
      };
      dessiner();
      const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      r.start();
      debut = Date.now();
      const t = setInterval(dessiner, 40);
      await new Promise((ok) => setTimeout(ok, 3000));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    };
    return Promise.all(prises.map(async (p) => [p, await un(p)]));
  }, prises);
  return Object.fromEntries(films.map(([p, o]) => [p, Buffer.from(o)]));
};
