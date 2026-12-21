import base64, json, os, urllib.request, io, sys, time
from PIL import Image
K=os.environ["GEMINI_VIDEO_API_KEY"];B="https://generativelanguage.googleapis.com/v1beta"
STYLE_VERT="A collectible caricature figurine with a big head and a small body (vinyl toy look, glossy 3D render). Keep the figurine EXACTLY as in the image: same face, hair, skin, clothes, proportions. The background stays a perfectly flat, uniform pure chroma-key green backdrop for the whole shot: no floor, no shadow, no objects, no camera move. The whole figurine stays inside the frame, wings included. No voice, no dialogue, no music, no text, no letters. Camera static."
def post(url,body):
    r=urllib.request.Request(url,data=json.dumps(body).encode(),headers={"x-goog-api-key":K,"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r,timeout=300))
def find(x):
    if isinstance(x,list):
        for y in x:
            v=find(y)
            if v: return v
    elif isinstance(x,dict):
        if (x.get('type')=='video' or str(x.get('mime_type','')).startswith('video/')) and (x.get('data') or x.get('uri')): return x
        for y in x.values():
            v=find(y)
            if v: return v
def video(img_path,prompt,out,res="360p",dur="3s"):
    im=Image.open(img_path).convert('RGB').resize((720,1280),Image.LANCZOS);b=io.BytesIO();im.save(b,'PNG')
    j=post(B+"/interactions",{"model":"gemini-omni-1.2-flash","input":[{"type":"text","text":"<FIRST_FRAME>@Image1\n"+prompt},{"type":"image","data":base64.b64encode(b.getvalue()).decode(),"mime_type":"image/png"}],"response_format":{"type":"video","aspect_ratio":"9:16","resolution":res,"duration":dur},"background":True})
    iid=j['id'];print(out,'commande',iid,flush=True)
    for _ in range(90):
        time.sleep(8)
        j=json.load(urllib.request.urlopen(urllib.request.Request(B+"/interactions/"+iid,headers={"x-goog-api-key":K}),timeout=120))
        if j.get('status') not in ('in_progress','queued','requires_continuation'): break
    v=find(j)
    if not v: print(out,'RIEN',str(j)[:400],flush=True);return False
    if v.get('data'): data=base64.b64decode(v['data'])
    else:
        u=v['uri'];u=u if u.startswith('http') else B+'/'+u.lstrip('/')
        if '/files/' in u and ':download' not in u: u=u.split('?')[0]+':download?alt=media'
        data=urllib.request.urlopen(urllib.request.Request(u,headers={"x-goog-api-key":K}),timeout=120).read()
    open(out,'wb').write(data);print(out,'ok',len(data),flush=True);return True
def image(parts_text,out,ref=None):
    parts=[]
    if ref:
        b=io.BytesIO();Image.open(ref).convert('RGB').save(b,'PNG');parts.append({"inline_data":{"mime_type":"image/png","data":base64.b64encode(b.getvalue()).decode()}})
    parts.append({"text":parts_text})
    r=post(B+"/models/gemini-3.1-flash-image:generateContent",{"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"9:16"}}})
    for p in r["candidates"][0]["content"].get("parts",[]):
        x=p.get("inlineData") or p.get("inline_data")
        if x: open(out,'wb').write(base64.b64decode(x["data"]));print(out,'image ok',flush=True);return True
    print(out,'pas d image',json.dumps(r)[:300]);return False
if __name__=="__main__":
    J='/tmp/ep1/r2/';G='/tmp/ep1/gen/'
    R={
     'jp-depasse':(J+'base-vert-cube.png',"Seated, the figurine looks overwhelmed and tired: its shoulders drop, it lets out a sigh and glances sideways with a worried expression, then stays still, slumped. No smiling."),
     'jp-parle':(J+'base-vert-cube.png',"Seated, the figurine talks seriously toward the camera, explaining with small hand gestures, mouth moving, slightly anxious face."),
     'demon-clic':(J+'base-vert-demon-cube.png',"Seated, the devil figurine abruptly leans forward and jabs its index finger hard toward the camera, as if pressing a button on the glass, with a mocking grin, then sits back with arms crossed."),
     'demon-redresse':(J+'base-vert-demon-cube.png',"Seated, the devil figurine shows a short awkward embarrassed grimace, then immediately straightens up proudly, lifts its chin and brushes off its shoulder and bat wing with the back of its hand, smug and confident."),
     'ange-soupir':(J+'base-vert-ange-cube.png',"Seated, the angel figurine sighs, shakes its head slightly, then gives a small satisfied smile and raises one eyebrow. Its feathered wings move gently."),
     'elodie-arrive':(G+'base-elodie.png',"The figurine angrily shoves forward toward the LEFT side of the frame with both hands, then plants its hands on its hips, frowning hard, furious face. No smiling at any moment."),
     'elodie-parle':(G+'base-elodie.png',"Furious, the figurine turns three quarters toward the LEFT side of the frame, points its finger and talks angrily to someone off-screen on the left, frowning, jaw clenched. No smiling at any moment."),
    }
    quoi=sys.argv[1:] or list(R)
    for k in quoi:
        img,c=R[k]
        for essai in range(2):
            try:
                if video(img,STYLE_VERT+"\nAction: "+c,G+k+'.mp4'): break
            except Exception as e: print(k,'erreur',e,flush=True);time.sleep(30)
        time.sleep(8)
