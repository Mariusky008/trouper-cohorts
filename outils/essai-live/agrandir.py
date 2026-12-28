"""Essai du live, étape 1 : la vue « buste » de chaque Mini-moi assis, agrandie quatre fois (Real-ESRGAN, sr.onnx).
   python3 agrandir.py <sr.onnx> <dossier de travail>"""
import sys, os, cv2, numpy as np, onnxruntime as o
from multiprocessing import Pool
ICI = os.path.dirname(os.path.abspath(__file__))
E = ICI + '/../../public/collection/ange-demon/essai/'
PERSOS = ('kilian-ange', 'kilian-demon', 'elodie-ange', 'elodie-demon')
X0, X1, Y0, Y1 = 59, 301, 230, 454  # la vue, dans la prise de 360 × 640

def travail(a):
    c, m = a
    S = o.SessionOptions(); S.intra_op_num_threads = 1
    s = o.InferenceSession(sys.argv[1], S)
    k = cv2.VideoCapture(E + f'{c}-assis-{m}.mp4'); Q = []; i = -1
    while True:
        ok, f = k.read(); i += 1
        if not ok: break
        if m == 'bouche' and i % 4: continue  # (une image sur quatre suffit pour choisir la bouche ouverte)
        x = f[Y0:Y1, X0:X1]
        y = s.run(None, {'in': x[..., ::-1].transpose(2, 0, 1)[None].astype('f4') / 255})[0][0].transpose(1, 2, 0).clip(0, 1) * 255
        Q.append(y[..., ::-1].astype('u1'))
    np.save(f'{sys.argv[2]}/{c}-{m}.npy', np.array(Q)); return c, m, len(Q)

if __name__ == '__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(travail, [(c, m) for m in ('calme', 'bouche') for c in PERSOS], chunksize=1): print(*r, flush=True)
