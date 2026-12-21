import numpy as np, wave
SR=44100;O='/tmp/ep1/m/'
def w(nom,x):
    x=np.clip(x,-1,1);d=(x*32767*0.9).astype(np.int16)
    with wave.open(O+nom,'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes(d.tobytes())
t=lambda s:np.arange(int(SR*s))/SR
rng=np.random.default_rng(3)
# zip du Démon : bruit filtré qui monte vite, avec des petits crans
x=t(0.32);n=rng.standard_normal(len(x));hp=n-np.convolve(n,np.ones(6)/6,'same')
teeth=0.5+0.5*np.sign(np.sin(2*np.pi*(60+400*x)*x));env=np.minimum(1,x/0.02)*np.exp(-np.maximum(0,x-0.25)*40)
w('zip.wav',0.8*hp*teeth*env)
# ding de l'Ange : cloche claire
x=t(1.2);w('ding.wav',(np.sin(2*np.pi*1568*x)+0.45*np.sin(2*np.pi*2352*x)+0.2*np.sin(2*np.pi*3136*x))*np.exp(-x*3.2)*0.45)
# tic-tac
o=np.zeros(int(SR*1.6))
for k in range(4):
    x=t(0.03);s=np.sin(2*np.pi*(2600 if k%2==0 else 2100)*x)*np.exp(-x*220);i=int(k*0.4*SR);o[i:i+len(s)]+=s*0.6
w('tictac.wav',o)
# clic
x=t(0.05);w('clic.wav',np.sin(2*np.pi*1800*x)*np.exp(-x*150)+0.3*rng.standard_normal(len(x))*np.exp(-x*300))
# fracas : verre qui casse + coup sourd
x=t(1.0);n=rng.standard_normal(len(x));hp=n-np.convolve(n,np.ones(3)/3,'same')
gl=hp*np.exp(-x*7)*0.7
for f in [3100,4200,5300,6100,7300]:
    d=rng.uniform(0,0.25);xx=np.maximum(0,x-d);gl+=0.15*np.sin(2*np.pi*f*xx)*np.exp(-xx*18)*(x>d)
th=np.sin(2*np.pi*(90*np.exp(-x*6))*x)*np.exp(-x*9)
w('fracas.wav',gl+0.9*th)
# coup sourd (bouton)
x=t(0.4);w('boum.wav',np.sin(2*np.pi*(70*np.exp(-x*4))*x)*np.exp(-x*10)+0.15*rng.standard_normal(len(x))*np.exp(-x*40))
# whoosh
x=t(0.4);n=rng.standard_normal(len(x));env=np.sin(np.pi*x/0.4)**2;f=n-np.convolve(n,np.ones(25)/25,'same');w('whoosh.wav',0.5*f*env)
# pop
x=t(0.09);w('pop.wav',0.6*np.sin(2*np.pi*(900-5000*x)*x)*np.exp(-x*60))
# coup de cymbale grave de fin (stinger)
x=t(2.2);n=rng.standard_normal(len(x));h=n-np.convolve(n,np.ones(4)/4,'same')
w('stinger.wav',0.45*h*np.exp(-x*2.2)+0.6*np.sin(2*np.pi*55*x)*np.exp(-x*2.5)+0.3*np.sin(2*np.pi*110*x)*np.exp(-x*3))
print('ok')
