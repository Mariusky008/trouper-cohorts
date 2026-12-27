/** ✨ La lumière des attentions : un rectangle plein écran et un petit programme (WebGL) pour la vitre, la mousse, l'aurore. */
export type Programme = { p: WebGLProgram; ou: Record<string, WebGLUniformLocation | null>; textures: WebGLTexture[] };
export type Lumiere = NonNullable<ReturnType<typeof creerLumiere>>;
const SOMMETS = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}";
/** Un hasard doux, dont se servent tous les programmes. */
export const BRUIT = `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;

/** `null` : ce téléphone ne sait pas (les moments ont alors une version plus simple). */
export function creerLumiere(c: HTMLCanvasElement, W: number, H: number, r: number) {
  const gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  c.width = Math.round(W * r);
  c.height = Math.round(H * r);
  const plein = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, plein);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const texture = (g: Pick<Programme, "textures">, i: number, src: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    g.textures[i] ??= gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, g.textures[i]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };
  return {
    gl,
    programme(fragment: string): Programme {
      const p = gl.createProgram()!;
      for (const [type, source] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, `precision highp float;varying vec2 u;${fragment}`]] as const) {
        const o = gl.createShader(type)!;
        gl.shaderSource(o, source);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error("[attentions]", gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      gl.linkProgram(p);
      return { p, ou: {}, textures: [] };
    },
    texture,
    /** `T…` : le numéro d'une texture ; sinon un nombre, ou deux, ou trois. `vers` : dans une autre image que l'écran. */
    peindre(g: Programme, valeurs: Record<string, number | number[]>, l = c.width, h = c.height) {
      gl.viewport(0, 0, l, h);
      gl.useProgram(g.p);
      const a = gl.getAttribLocation(g.p, "p");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const [k, v] of Object.entries(valeurs)) {
        const ou = (g.ou[k] ??= gl.getUniformLocation(g.p, k));
        if (Array.isArray(v)) {
          if (v.length === 2) gl.uniform2fv(ou, v);
          else gl.uniform3fv(ou, v);
        } else if (k.startsWith("T")) gl.uniform1i(ou, v);
        else gl.uniform1f(ou, v);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    eteindre: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** Un flou sans `filter` (Safari ne l'a pas sur une toile) : on rétrécit, puis on agrandit, par étapes. */
export function flouter(src: HTMLCanvasElement, fois: number): HTMLCanvasElement {
  let c = src;
  const tailles = Array.from({ length: fois + 1 }, (_, i) => [Math.max(2, src.width >> i), Math.max(2, src.height >> i)]);
  for (const [l, h] of [...tailles.slice(1), ...tailles.slice(1, -1).reverse()]) {
    const n = Object.assign(document.createElement("canvas"), { width: l, height: h });
    const x = n.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(c, 0, 0, l, h);
    x.globalAlpha = 0.25;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(c, a, b, l, h);
    c = n;
  }
  return c;
}
