import base64,json,os,io,urllib.request,sys
from PIL import Image
K=os.environ["GEMINI_VIDEO_API_KEY"];B="https://generativelanguage.googleapis.com/v1beta"
def ref(p):
    im=Image.open(p).convert('RGB');b=io.BytesIO();im.save(b,'PNG');return {"inline_data":{"mime_type":"image/png","data":base64.b64encode(b.getvalue()).decode()}}
def gen(parts,out):
    r=json.load(urllib.request.urlopen(urllib.request.Request(B+"/models/gemini-3.1-flash-image:generateContent",data=json.dumps({"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"9:16"}}}).encode(),headers={"x-goog-api-key":K,"Content-Type":"application/json"}),timeout=300))
    for p in r["candidates"][0]["content"].get("parts",[]):
        x=p.get("inlineData") or p.get("inline_data")
        if x: open(out,'wb').write(base64.b64decode(x["data"]));print(out,'ok');return
    print('raté',json.dumps(r)[:300])
E='/tmp/ep2/'
if sys.argv[1]=='B':
    gen([{"text":"Image 1: the scene to keep."},ref('/tmp/ep1/v2/depart-c.png'),
         {"text":"Image 2: Élodie's collectible figurine (reference). Image 3: the real Élodie (face reference)."},ref(E+'elodie-rond.png'),ref(E+'elodie-selfie.png'),
         {"text":"Image 4: Kilian's collectible figurine (reference). Image 5: the real Kilian (face reference)."},ref(E+'kilian-rond.png'),ref(E+'kilian-selfie.png'),
         {"text":"Edit image 1. Keep EVERYTHING exactly the same: framing, warm golden light, office, laptop, the investor's arm, hands and watch on the right, the coffee cup, and the angel and devil figurines with their faces, poses and size. ADD: (1) a black smartphone lying flat on the desk, screen up and dark, between the laptop and the coffee cup, clearly visible; (2) standing on the desk to the right of the devil, slightly in front, Élodie's figurine (image 2, face like image 3: long dark brown wavy hair, beige zip hoodie, dark jeans) and next to her Kilian's figurine (image 4, face like image 5), both the same height as the angel and devil, same big-head collectible figurine style, turned three-quarters toward the investor on the right. All four must look physically present: contact shadows, same warm light, same depth of field. All fully visible, not cut. No text."}],E+'B.png')
if sys.argv[1]=='A':
    gen([ref(E+'B.png'),{"text":"Remove ONLY the two figurines of the young woman and the young man (Élodie and Kilian) from this photo, filling the desk and background naturally. Keep EVERYTHING else exactly identical: the angel and devil figurines, the smartphone, laptop, coffee cup, hands, watch, light, framing. No text."}],E+'A.png')
