# Les vidéos du Super Mini-moi (fond vert, branche `super-rushes`, copiées dans /tmp/sr) -> planches transparentes
# `public/presentation/img/super-*.webp` et `mesures.json`. Lancer depuis la racine du dépôt.
import subprocess, json, numpy as np
from PIL import Image
S,D='/tmp/sr/','public/presentation/img/'
R={}
for n,b in [('envolee',49),('vole',72),('atterrit',52),('porte',72)]:
    raw=subprocess.run(['ffmpeg','-v','error','-i',S+n+'.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    im=np.frombuffer(raw,np.uint8).reshape(-1,640,360,3)[:b].astype(np.int16);r,g,bl=im[...,0],im[...,1],im[...,2];m=np.maximum(r,bl)
    al=np.clip((95-(g-m))/60,0,1).astype(np.float32);al[al<.06]=0
    ys=np.where((al>.3).sum(axis=(0,2))>3)[0];xs=np.where((al>.3).sum(axis=(0,1))>3)[0]
    x0,x1,y0,y1=int(max(xs[0]-2,0)),int(min(xs[-1]+3,360)),int(max(ys[0]-2,0)),int(min(ys[-1]+3,640));w,h=x1-x0,y1-y0
    q=np.stack([r,np.minimum(g,m+4),bl,(al*255)],-1).astype(np.uint8)[:,y0:y1,x0:x1]
    N=len(q);cols=8;P=np.zeros((-(-N//cols)*h,cols*w,4),np.uint8);B=[]
    for i,f in enumerate(q):
        P[i//cols*h:(i//cols+1)*h,i%cols*w:(i%cols+1)*w]=f
        A=al[i]>.3;yy=np.where(A.sum(1)>1)[0];xx=np.where(A.sum(0)>1)[0]
        B.append([int(yy[0]),int(yy[-1]),int(xx[0]),int(xx[-1])] if len(yy)>3 else 0)
    Image.fromarray(P).save(D+f'super-{n}.webp',quality=74,alpha_quality=80,method=3)
    R[n]=dict(x=x0,y=y0,w=w,h=h,b=B);print(n,w,h,N,P.shape,B[0])
json.dump(R,open('outils/presentation/super/mesures.json','w'),separators=(',',':'))
