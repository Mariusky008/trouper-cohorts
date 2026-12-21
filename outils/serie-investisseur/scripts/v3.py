import sys,subprocess,time
sys.path.insert(0,'/tmp/ep1/scripts')
from v2 import vid,REAL,D
A="The ANGEL figurine (white feathered wings, golden halo)";DM="The DEVIL figurine (horns, red bat wings, tail)"
VA="speaks French with a calm, warm, slightly ironic man's voice, perfectly lip-synced. The devil stays SILENT with his mouth CLOSED the whole time."
VD="speaks French with a raspy, energetic, mocking man's voice, perfectly lip-synced. The angel stays SILENT with his mouth CLOSED the whole time."
FIN=" Only ONE character speaks in this shot. No music, no subtitles, no text on screen. "+REAL
P=[
 ('c1','6s',f"Camera static. {A} gives a small polite bow toward the investor on the right and says: \"Bonjour Monsieur Martin. Je suis l'ange de Jean-Philippe, le créateur de ClikMe. Et lui, c'est son démon.\" while presenting the devil with an open hand. He {VA}"),
 ('c2','4s',f"Camera static, slight push-in on the devil. {DM} steps forward, puffs out his chest, spreads his bat wings proudly and says: \"Sa version ultimate, plutôt.\" He {VD}"),
 ('c3','8s',f"Camera static. {A} rolls his eyes, gently pushes the devil back with one hand, then turns to the investor on the right and says: \"Ou celle qu'il garde pour lui, habituellement. Bref, il nous a créés avec un selfie, en quelques secondes.\" He {VA}"),
 ('c4','4s',f"Camera static. {DM} crosses his arms with a sly sideways smirk toward the investor and says: \"Et oui... pour dire ce qu'il n'ose pas dire.\" He {VD}"),
 ('c5','4s',f"Camera static. {A} leans toward the investor on the right as if sharing a secret, hand beside his mouth, and says: \"Mais non, c'est pour pas avoir à se coiffer.\" He {VA}"),
 ('c6','4s',f"Camera static. {DM} shrugs with a mischievous grin and says quickly: \"Ou par peur de bafouiller.\" then both figurines freeze and look up at the investor, waiting. He {VD}"),
 ('c7','4s',f"Camera static. For the first second both figurines stay silent and look up at the investor on the right. Then {A} says sweetly: \"45 secondes de votre temps.\" He {VA}"),
 ('c8','4s',f"Camera static. {DM} walks to the investor's wrist, taps the watch face twice with his finger and says with a cheeky grin: \"20, ça suffira large.\" He {VD}"),
]
quoi=sys.argv[1:] or [p[0] for p in P]
prev=D+'depart-c.png'
for n,d,t in P:
    if n in quoi:
        ok=False
        for essai in range(2):
            try: ok=vid("<FIRST_FRAME>@Image1\n"+t+FIN,[prev],D+n+'.mp4',d)
            except Exception as e: print(n,'erreur',e,flush=True);time.sleep(20)
            if ok: break
        if not ok: print('ARRET',n);sys.exit(1)
    subprocess.run(['ffmpeg','-v','error','-y','-sseof','-0.1','-i',D+n+'.mp4','-frames:v','1','-update','1',D+n+'-fin.png'],check=True)
    prev=D+n+'-fin.png'
print('fini')
