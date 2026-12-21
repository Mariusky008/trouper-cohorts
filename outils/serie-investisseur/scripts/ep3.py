import sys,subprocess,time
sys.path.insert(0,'/tmp/ep1/scripts')
from v2 import vid
E='/tmp/ep3/'
REAL="Photorealistic, filmed on a smartphone, natural physics, camera completely static, NO zoom, NO camera move, same framing as the first image. The small collectible figurines look truly physically present on the desk, with soft contact shadows and the warm golden light of the office. They keep exactly their faces, outfits and size. The businessman figurine in the navy suit is ALWAYS seen from behind, his face NEVER appears. The investor's face never appears. Only ONE character speaks in this shot, perfectly lip-synced; all the others keep their mouths CLOSED. No music, no subtitles, no text on screen."
REALR="Photorealistic, filmed on a smartphone, natural physics, camera completely static, NO zoom, NO camera move, same framing as the first image. The small collectible figurines look truly physically present on the restaurant counter, with soft contact shadows and the warm light of the restaurant. They keep exactly their faces, outfits and size. Only ONE character speaks in this shot, perfectly lip-synced; all the others keep their mouths CLOSED. No music, no subtitles, no text on screen."
A="The ANGEL figurine with grey hair (white feathered wings, golden halo) speaks French with a calm, warm, slightly ironic man's voice"
DM="The DEVIL figurine with grey hair (horns, red bat wings, tail) speaks French with a raspy, energetic, mocking man's voice"
P=[
 ('q1','4s','A',E+'D1b.png',"A burst of golden sparkles appears on the desk in the foreground, left of center, and a new small businessman figurine in an elegant navy blue suit materializes in it, seen strictly from behind, facing the angel and devil. The angel and devil look at him, impressed. They end exactly as in the last image. Nobody speaks. Sound: magical sparkling shimmer."),
 ('q2','6s','q1',None,f"{A}, with an open hand gesture toward the businessman figurine seen from behind, then turning to the investor on the right: \"Voilà. Il ne vous manque plus que votre visage. Un selfie, et c'est vous.\""),
 ('q3','6s','q2',None,f"{DM}, turned toward the investor on the right, with a cunning grin: \"Et pour votre question, ça rapporte quoi ? Regardez.\" On the last word he snaps his fingers toward the laptop on the left, and the laptop screen lights up with a bright glow."),
 ('q3b','4s','q3',E+'R0.png',"The camera smoothly pans left and pushes in toward the laptop screen, which shows a video of a busy, warm burger restaurant; the camera dives into the screen until the restaurant fills the whole frame, ending exactly on the last image. Nobody speaks. No voice. Photorealistic, filmed on a smartphone, warm golden light, no text on screen, no music."),
 ('q4','6s','R0',None,"The DEVIL figurine with curly black hair (horns, red bat wings, tail), standing on the counter to the right of the gigantic burger, points at the burger with both hands, looks at the camera and speaks French with a cheeky, mocking young man's voice: \"Ce burger est tellement énorme qu'il lui faut un permis de construire.\" The angel figurine with curly hair looks up at the burger, silent, mouth closed."),
 ('q5','8s','q3',None,f"{A}, turned toward the investor on the right, calm and precise, counting on his fingers: \"Ce restaurateur paie vingt-neuf euros quatre-vingt-dix par mois. Ses Mini-moi tournent quatre épisodes par semaine.\""),
 ('q6','6s','q5',None,f"{DM}, delighted, leaning toward the investor on the right with a wicked smile: \"Moins cher qu'une agence. Et beaucoup plus drôle.\""),
 ('q7','4s','q4',E+'R1.png',"A real customer's hand enters the frame holding a smartphone and scans the QR code stand on the counter; the phone beeps, and in a burst of golden sparkles a new small figurine of a young woman with long brown wavy hair and a beige hoodie appears on the counter and waves happily at the camera. Kilian's angel and devil figurines turn to her, delighted, mouths closed. They end exactly as in the last image. Nobody speaks. Sound: a short scan beep then a magical sparkle."),
 ('q8','4s','q6',None,f"{A}, turned toward the investor on the right, with a confident small smile: \"Ses clients scannent, et ils entrent dans la série.\""),
 ('q9','4s','q8',None,f"{DM}, arms crossed, looking at the investor on the right with a defiant grin: \"Alors, patron ? Toujours sceptique ?\""),
]
quoi=sys.argv[1:] or [p[0] for p in P]
for n,d,dep,last,t in P:
    if n not in quoi: continue
    first=E+dep+('.png' if dep in ('A','R0') else '-fin.png')
    real=REALR if n in ('q4','q7') else ('' if n=='q3b' else REAL)
    texte=("<FIRST_FRAME>@Image1 <LAST_FRAME>@Image2\n" if last else "<FIRST_FRAME>@Image1\n")+t+" "+real
    ok=False
    for essai in range(2):
        try: ok=vid(texte,[first]+([last] if last else []),E+n+'.mp4',d)
        except Exception as e: print(n,'erreur',e,flush=True);time.sleep(20)
        if ok: break
    if not ok: print('ARRET',n);sys.exit(1)
    subprocess.run(['ffmpeg','-v','error','-y','-sseof','-0.1','-i',E+n+'.mp4','-frames:v','1','-update','1',E+n+'-fin.png'],check=True)
print('fini',quoi)
