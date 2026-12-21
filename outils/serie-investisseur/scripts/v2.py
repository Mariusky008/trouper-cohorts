import base64,json,os,io,urllib.request,sys,time
sys.path.insert(0,'/tmp/ep1/scripts')
from gen import post,find,K,B
from PIL import Image
def b64(p,size=(720,1280)):
    im=Image.open(p).convert('RGB').resize(size,Image.LANCZOS);b=io.BytesIO();im.save(b,'PNG');return base64.b64encode(b.getvalue()).decode()
def vid(texte,imgs,out,dur,res="720p"):
    inp=[{"type":"text","text":texte}]+[{"type":"image","data":b64(p),"mime_type":"image/png"} for p in imgs]
    j=post(B+"/interactions",{"model":"gemini-omni-1.2-flash","input":inp,"response_format":{"type":"video","aspect_ratio":"9:16","resolution":res,"duration":dur},"background":True})
    iid=j['id'];print(out,'commande',flush=True)
    for _ in range(100):
        time.sleep(8)
        j=json.load(urllib.request.urlopen(urllib.request.Request(B+"/interactions/"+iid,headers={"x-goog-api-key":K}),timeout=120))
        if j.get('status') not in ('in_progress','queued','requires_continuation'): break
    v=find(j)
    if not v: print(out,'RIEN',str(j)[:500],flush=True);return False
    if v.get('data'): data=base64.b64decode(v['data'])
    else:
        u=v['uri'];u=u if u.startswith('http') else B+'/'+u.lstrip('/')
        if '/files/' in u and ':download' not in u: u=u.split('?')[0]+':download?alt=media'
        data=urllib.request.urlopen(urllib.request.Request(u,headers={"x-goog-api-key":K}),timeout=120).read()
    open(out,'wb').write(data);print(out,'ok',len(data),flush=True);return True
def vide(src,out):
    r=post(B+"/models/gemini-3.1-flash-image:generateContent",{"contents":[{"parts":[{"inline_data":{"mime_type":"image/png","data":b64(src,Image.open(src).size)}},{"text":"Remove the two small figurines (the angel and the devil) from this photo and fill in the desk, background and shadows naturally where they were. Keep EVERYTHING else exactly identical: framing, light, colors, laptop, hands, watch, coffee cup, lamp, books. No text."}]}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"9:16"}}})
    for p in r["candidates"][0]["content"].get("parts",[]):
        x=p.get("inlineData") or p.get("inline_data")
        if x: open(out,'wb').write(base64.b64decode(x["data"]));print(out,'ok');return True
    print('vide raté',json.dumps(r)[:300]);return False
REAL="Photorealistic, filmed on a smartphone, natural physics. The two small collectible figurines (an angel with white feathered wings and golden halo, and a devil with small horns, red bat wings and a tail, both with the same grey-haired man's face) look truly physically present on the desk, with soft contact shadows and the warm golden light of the office. They keep exactly their faces, outfits and size. The investor's face never appears."
VOIX="The ANGEL speaks French with a calm, warm, slightly ironic man's voice. The DEVIL speaks French with a raspy, energetic, mocking man's voice. Only the character who speaks moves his lips, perfectly lip-synced. No music, no subtitles, no text on screen."
D='/tmp/ep1/v2/'
quoi=sys.argv[1] if __name__=="__main__" and len(sys.argv)>1 else ""
if quoi=='vide': vide(D+'depart-c.png',D+'vide.png')
if quoi=='arrivee':
    vid("<FIRST_FRAME>@Image1 <LAST_FRAME>@Image2\nCamera completely static. The investor's hands calmly type on the laptop keyboard. Suddenly the small angel figurine glides down from the top of the frame, white wings spread, with a light shower of golden sparkles, and lands softly on the desk. A second later the small devil figurine drops down next to it in a small puff of red smoke, lands crouched, then stands up and dusts off its shoulders. The investor's hands stop typing abruptly and freeze above the keyboard, surprised. Both figurines end standing exactly as in the last image, turned toward the investor on the right. "+REAL+" Sound: soft keyboard typing, a magical chime when the angel lands, a whoosh and a puff when the devil lands, then silence. No voice, no music, no text.",[D+'vide.png',D+'depart-c.png'],D+'arrivee.mp4','4s')
if quoi=='plan1':
    vid("<FIRST_FRAME>@Image1\nCamera static, very slow push-in. The investor's hands stay still above the keyboard. The angel figurine, polite, gives a small bow toward the investor on the right and says in French: \"Bonjour Monsieur Martin. Je suis l'ange de Jean-Philippe, le créateur de ClikMe. Et lui, c'est son démon.\" pointing at the devil with an open hand. Then the devil figurine steps forward, puffs out its chest and spreads its bat wings proudly, and says in French: \"Sa version ultimate.\" "+REAL+" "+VOIX,[D+'depart-c.png'],D+'plan1.mp4','8s')
