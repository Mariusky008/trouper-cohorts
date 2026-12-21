import sys,subprocess,time
sys.path.insert(0,'/tmp/ep1/scripts')
from v2 import vid
E='/tmp/ep2/'
REAL="Photorealistic, filmed on a smartphone, natural physics, camera completely static, NO zoom, NO camera move, same framing as the first image. The small collectible figurines look truly physically present on the desk, with soft contact shadows and the warm golden light of the office. They keep exactly their faces, outfits and size. The investor's face never appears. Only ONE character speaks in this shot, perfectly lip-synced; all the others keep their mouths CLOSED. No music, no subtitles, no text on screen."
A="The ANGEL figurine (white feathered wings, golden halo) speaks French with a calm, warm, slightly ironic man's voice"
DM="The DEVIL figurine (horns, red bat wings, tail) speaks French with a raspy, energetic, mocking man's voice"
EL="The figurine of the young woman with long brown wavy hair and beige hoodie (Élodie) speaks French with a lively young woman's voice"
KI="The figurine of the young man with curly black hair and white t-shirt (Kilian) speaks French with an enthusiastic young man's voice"
CM=' Pronounce the brand name "ClikMe" like the English words "click me".'
P=[
 ('p1','6s',None,f"{A}, turned toward the investor on the right, with an open-handed presenting gesture: \"ClikMe, c'est ultra simple. Chacun crée son Mini-moi.\""+CM),
 ('p2','6s',None,f"The devil snaps his fingers with a wicked, delighted devilish grin. {DM}: \"Ils ont tous leur propre personnalité... réglable.\" He relishes the word \"réglable\" with a diabolical smile."),
 ('p3','4s',E+'B.png',"Two more small figurines drop from above and land on the desk to the right of the devil, one after the other with a soft thud: first a young woman figurine with long brown wavy hair and a beige hoodie, then a young man figurine with curly black hair and a white t-shirt. The angel and devil turn their heads toward them. They end exactly as in the last image. Nobody speaks. Sound: two soft landing thuds."),
 ('p4','4s',None,f"{EL}, looking up at the investor, curious: \"Et ça sert à quoi ?\""),
 ('p5','6s',None,f"{KI}, turned toward the investor, convinced, with lively hand gestures: \"À faire des épisodes où chaque membre du staff devient un personnage auquel on s'attache.\""),
 ('p6','6s',None,f"The black smartphone lying flat on the desk lights up and starts vibrating with a stack of notifications popping on its screen. {A}, proud and calm: \"Le plus beau, c'est que tout est automatisé, pour ne pas avoir à y passer des heures. Juste une minute, le lundi.\" Sound: phone vibrating and notification chimes under the voice."),
 ('p7','4s',None,"The smartphone on the desk keeps vibrating and lighting up. The investor's hand reaches for it and flips it over, screen face down on the desk, with a firm gesture. The four figurines watch, silent. Nobody speaks. Sound: vibration, then a dry tap of the phone on the wood, then silence."),
 ('p8','4s',None,f"{DM}, delighted, rubbing his hands: \"Ah ! Enfin une bonne question.\""),
 ('p9','6s',None,f"{A}, with a mischievous little smile, turned toward the investor on the right, raising one eyebrow: \"Et si on commençait par vous transformer en Mini-moi, histoire d'être au même niveau...\""),
]
quoi=sys.argv[1:] or [p[0] for p in P]
prev=E+'A.png'
for n,d,last,t in P:
    if n in quoi:
        ok=False
        texte=("<FIRST_FRAME>@Image1 <LAST_FRAME>@Image2\n" if last else "<FIRST_FRAME>@Image1\n")+t+" "+REAL
        for essai in range(2):
            try: ok=vid(texte,[prev]+([last] if last else []),E+n+'.mp4',d)
            except Exception as e: print(n,'erreur',e,flush=True);time.sleep(20)
            if ok: break
        if not ok: print('ARRET',n);sys.exit(1)
    subprocess.run(['ffmpeg','-v','error','-y','-sseof','-0.1','-i',E+n+'.mp4','-frames:v','1','-update','1',E+n+'-fin.png'],check=True)
    prev=E+n+'-fin.png'
print('fini')
