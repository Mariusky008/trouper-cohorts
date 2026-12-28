"""Essai du live, étape 2 : pour chaque Mini-moi, sa vidéo calme posée dans un décor (elle boucle), et ses 24 bouches
   (8 ouvertures × 3 formes : ronde, neutre, étirée), tirées de SA vraie bouche ouverte, déformée vers chaque position.
   Avec, image par image, où est sa tête (la bouche la suit). python3 bouches.py <dossier de travail> <sortie> [perso…]"""
import sys, os, json, subprocess, cv2, numpy as np, mediapipe as mp
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
ICI = os.path.dirname(os.path.abspath(__file__)); PUB = ICI + '/../../public/'
T, S = sys.argv[1], sys.argv[2]
DECOR = {'kilian-ange': 'toit', 'kilian-demon': 'tokyo', 'elodie-ange': 'plage', 'elodie-demon': 'espace'}
OUV = [.16, .24, .34, .45, .57, .7, .84, 1.]  # part de l'ouverture la plus grande
FORMES = [.66, .97, 1.13]  # largeur des lèvres : ronde, neutre, étirée
HAUT = [.86, .82, .58]     # une bouche étirée s'ouvre moins
det = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=PUB + 'mediapipe/face_landmarker.task')))
LEV_EXT = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
LEV_INT = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191]
OVALE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
FIXES = [1, 2, 98, 327, 168, 6, 197, 195, 5, 33, 133, 263, 362, 159, 386, 145, 374, 50, 280, 101, 330, 205, 425]

def points(im):
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(im[..., ::-1])))
    return np.array([[p.x * im.shape[1], p.y * im.shape[0]] for p in r.face_landmarks[0]]) if r.face_landmarks else None

def alpha(im):
    c = im.astype('f4'); d = c[..., 1] - np.maximum(c[..., 0], c[..., 2]); a = 1 - np.clip((d - 10) / 38, 0, 1)
    lab, n = nd.label(a > .4)
    if n > 1:
        t = np.bincount(lab.ravel()); a = np.where(((t < 500) & (np.arange(n + 1) > 0))[lab], 0, a)
    return nd.gaussian_filter(np.clip((cv2.erode(a, np.ones((5, 5))) * .6 + a * .4 - .12) / .8, 0, 1), 1.1)

def pose(im, fond):
    a = alpha(im)[..., None]; c = im.astype('f4'); lim = np.maximum(c[..., 0], c[..., 2]); v = c[..., 1] - lim
    c[..., 1] = np.where(v > 0, lim + np.minimum(v, 2), c[..., 1])
    return (c * a + fond * (1 - a)).clip(0, 255).astype('u1')

def deforme(im, src, dst):
    """L'image dont les points `src` arrivent en `dst` (plaque mince, calculée sur une grille puis agrandie)."""
    h, w = im.shape[:2]; f = RBFInterpolator(dst, src - dst, kernel='thin_plate_spline', smoothing=2.)
    gy, gx = np.mgrid[0:h + 7:8, 0:w + 7:8]; d = f(np.c_[gx.ravel(), gy.ravel()].astype('f8')).reshape(*gx.shape, 2).astype('f4')
    M = np.float32([[.125, 0, 0], [0, .125, 0]]); y, x = np.mgrid[0:h, 0:w].astype('f4')
    D = cv2.remap(d, x / 8, y / 8, cv2.INTER_LINEAR)
    return cv2.remap(im, x + D[..., 0], y + D[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

def fait(c):
    C = np.load(f'{T}/{c}-calme.npy'); B = np.load(f'{T}/{c}-bouche.npy'); H, W = C.shape[1:3]
    fond = cv2.imread(PUB + f'mini/mondes/{DECOR[c]}.jpg')[:670]; k = max(W / fond.shape[1], H / fond.shape[0])
    fond = cv2.resize(fond, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); x = (fond.shape[1] - W) // 2; fond = cv2.GaussianBlur(fond[-H:, x:x + W], (0, 0), 7)
    R = C[0]; lr = points(R)
    # la bouche ouverte la plus grande, tête droite
    mieux = None
    for f in B:
        l = points(f)
        if l is None: continue
        g = np.linalg.norm(l[14] - l[13]) / np.linalg.norm(l[33] - l[263]); pen = abs(np.linalg.norm(l[1] - l[33]) - np.linalg.norm(l[1] - l[263])) / 400
        if mieux is None or g - pen > mieux[0]: mieux = (g - pen, f, l)
    _, O, lo = mieux
    # 1. la vidéo, et le chemin de la tête (ECC sur le nez, les joues et le front, sans les yeux qui clignent)
    masque = np.zeros((H, W), 'u1'); cv2.fillConvexPoly(masque, cv2.convexHull(lr[OVALE].astype('f4')).astype(int), 255); masque[int(lr[2][1]) + 4:] = 0
    for e in ([33, 133, 159, 145], [263, 362, 386, 374]):
        p = lr[e]; m = p.mean(0); cv2.ellipse(masque, (int(m[0]), int(m[1])), (int(np.ptp(p[:, 0]) * .75), int(np.ptp(p[:, 0]) * .5)), 0, 0, 360, 0, -1)
    g0 = cv2.GaussianBlur(cv2.cvtColor(R, 7), (0, 0), 2); m = np.eye(2, 3, dtype='f4'); mats = []
    for f in C:
        try: _, m = cv2.findTransformECC(g0, cv2.GaussianBlur(cv2.cvtColor(f, 7), (0, 0), 2), m.copy(), cv2.MOTION_AFFINE, (3, 60, 1e-5), masque, 5)
        except cv2.error: print(c, 'ECC perdu', len(mats))
        mats.append(m.copy())
    mats = nd.gaussian_filter1d(np.array(mats), 1.2, axis=0, mode='nearest')
    n = len(C); boucle = list(range(n)) + list(range(n - 2, 0, -1)); comp = [pose(f, fond) for f in C]
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-g', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{S}/{c}.mp4'], stdin=subprocess.PIPE)
    for i in boucle: p.stdin.write(comp[i].tobytes())
    p.stdin.close(); p.wait(); Rc = comp[0]; cv2.imwrite(f'{S}/{c}.jpg', Rc, [1, 84]); Oc = pose(O, fond)
    # 2. les bouches
    ech = np.linalg.norm(lr[33] - lr[263]) / np.linalg.norm(lo[33] - lo[263])
    gap = np.linalg.norm(lo[14] - lo[13]) * ech; Lr = np.linalg.norm(lr[61] - lr[291])
    ax = (lr[291] - lr[61]) / Lr; ay = np.array([-ax[1], ax[0]]); ctr = (lr[61] + lr[291]) / 2
    cx, cy = ctr; x0, x1 = int(cx - 150), int(cx + 150); y0 = int(lr[2][1] - 14); y1 = min(H, int(lr[152][1] + gap * .62 + 60))
    bord = np.array([[x, y] for x in np.linspace(0, W, 9) for y in np.linspace(0, H, 9) if not (x0 - 40 < x < x1 + 40 and y0 - 200 < y < y1 + 60)] )
    planche = np.zeros((len(FORMES) * (y1 - y0), len(OUV) * (x1 - x0), 4), 'u1')
    for fi, (larg, hh) in enumerate(zip(FORMES, HAUT)):
        for oi, o in enumerate(OUV):
            o2 = o * hh; chute = gap * o2
            # où vont les points de la tête calme : le bas de la mâchoire descend, les lèvres prennent leur forme
            def cible(l):
                d = l.copy(); u = (l - ctr) @ ax; v = (l - ctr) @ ay; bas = max(1., (lr[152] - ctr) @ ay)
                poids = np.clip(v / bas, 0, 1) ** .8 * np.clip(1.25 - np.abs(u) / (Lr * 1.15), 0, 1)
                return d + ay * (chute * .62 * poids)[:, None]
            tr = cible(lr)
            # les lèvres : la vraie forme ouverte, remise à l'échelle dans l'axe de la bouche calme
            co = (lo[61] + lo[291]) / 2; Lo = np.linalg.norm(lo[61] - lo[291]); bx = (lo[291] - lo[61]) / Lo; by = np.array([-bx[1], bx[0]])
            for ids, epais in ((LEV_EXT, 1), (LEV_INT, 0)):
                for i in ids:
                    u = (lo[i] - co) @ bx / Lo * Lr * larg
                    vint = {a: b for a, b in zip(LEV_EXT, LEV_INT)}.get(i, i)
                    vi = (lo[vint] - (lo[13] + lo[14]) / 2) @ by * ech
                    ep = (lo[i] - lo[vint]) @ by * ech
                    calme = (lr[13] - ctr) @ ay
                    v = calme + (vi + gap / 2) * o2 - gap * .14 * o2 + ep
                    tr[i] = ctr + ax * u + ay * v
            # (les lèvres calmes suivent les nouvelles : leurs coins ne restent pas dessinés sur la joue)
            peau = deforme(Rc, np.r_[lr[OVALE + FIXES + LEV_EXT], bord], np.r_[tr[OVALE + FIXES + LEV_EXT], bord])
            pts = sorted(set(LEV_EXT + LEV_INT + OVALE + FIXES)); doux = cv2.GaussianBlur(Oc, (0, 0), sigmaX=max(.3, .45 / larg), sigmaY=max(.3, .42 / o2))  # (écrasée, elle garderait des bords en escalier)
            bouche = deforme(doux, lo[pts], tr[pts])
            m = np.zeros((H, W), 'f4'); q = tr[LEV_EXT]; g = q.mean(0); q = g + (q - g) * [1.12, 1.0] ; cv2.fillPoly(m, [q.astype(int)], 1.); m = cv2.dilate(m, np.ones((15, 15))); anneau = cv2.dilate(m, np.ones((21, 21))) - m
            s = anneau > .5; dc = np.median(peau[s].astype('f4') - bouche[s], 0); m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]
            im = peau * (1 - m) + (bouche + dc).clip(0, 255) * m
            a = np.zeros((H, W), 'f4'); a[y0 + 12:y1 - 16, x0 + 16:x1 - 16] = 1
            vis = np.zeros((H, W), 'f4'); cv2.fillConvexPoly(vis, cv2.convexHull(np.r_[tr[OVALE], lr[OVALE]].astype('f4')).astype(int), 1.); vis = cv2.dilate(vis, np.ones((13, 13)))
            a = cv2.GaussianBlur(a * vis, (0, 0), 5); a = np.clip(a * 1.15 - .08, 0, 1)
            z = np.dstack([im, a * 255])[y0:y1, x0:x1].clip(0, 255).astype('u1'); hh_, ww = z.shape[:2]
            planche[fi * hh_:(fi + 1) * hh_, oi * ww:(oi + 1) * ww] = z
    cv2.imwrite(f'{S}/{c}-bouches.webp', planche, [cv2.IMWRITE_WEBP_QUALITY, 86])
    tete = [[round(float(v), 4) for v in (m[0, 0], m[1, 0], m[0, 1], m[1, 1], m[0, 2], m[1, 2])] for m in mats]
    json.dump(dict(w=W, h=H, images=len(boucle), x=x0, y=y0, l=x1 - x0, t=y1 - y0, ouvertures=OUV, tete=tete), open(f'{S}/{c}.json', 'w'), separators=(',', ':'))
    # pour vérifier d'un coup d'œil
    v = []
    for fi in range(3):
        L = []
        for oi in range(8):
            z = planche[fi * hh_:(fi + 1) * hh_, oi * ww:(oi + 1) * ww].astype('f4'); f = Rc.astype('f4').copy(); r = np.s_[y0:y1, x0:x1]; al = z[..., 3:] / 255; f[r] = f[r] * (1 - al) + z[..., :3] * al
            L.append(cv2.resize(f[int(lr[10][1]) - 50:y1 + 20, x0 - 20:x1 + 20].astype('u1'), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
        v.append(np.hstack(L))
    cv2.imwrite(f'{T}/{c}-planche.jpg', np.vstack(v)); print(c, W, H, 'gap', round(gap), 'chemin', np.ptp(np.array(mats)[:, :, 2], 0).round(1), flush=True)

for c in (sys.argv[3:] or DECOR): fait(c)
