import base64,json,os,io,urllib.request,sys
from PIL import Image
K=os.environ["GEMINI_VIDEO_API_KEY"];B="https://generativelanguage.googleapis.com/v1beta"
def ref(p):
    im=Image.open(p).convert('RGB');b=io.BytesIO();im.save(b,'PNG');return {"inline_data":{"mime_type":"image/png","data":base64.b64encode(b.getvalue()).decode()}}
R='/tmp/ep1/r2/'
parts=[{"text":"Image 1: the ANGEL figurine (reference)."},ref(R+'base-vert-ange-debout.png'),{"text":"Image 2: the DEVIL figurine (reference)."},ref(R+'base-vert-demon-debout.png'),
{"text":"Photorealistic vertical 9:16 photo, shot on a smartphone, natural and believable. A warm, cosy private office at the end of the afternoon: dark walnut desk, warm golden sunlight through the window, a brass desk lamp glowing, leather-bound books and a green plant softly blurred in the background, warm amber tones. The camera is placed slightly to the LEFT of the investor, at desk height: on the RIGHT side of the frame we see the investor's forearm, rolled-up shirt sleeve, elegant silver watch and both hands typing on an open laptop (his face is NOT visible, out of frame). A coffee cup near the laptop. Standing on the desk in the center-left of the frame: the angel figurine from image 1 and, next to it, the devil figurine from image 2, each a little taller than the coffee cup. Both are turned three-quarters toward the RIGHT and look up at the investor (they are NOT looking at the camera). Keep their faces, grey hair, outfits, wings, halo, horns and tail EXACTLY as in the reference images (same man, same age), collectible big-head figurine style. They must look truly physically present in the photo: correct perspective and scale, soft contact shadows on the wood, warm rim light from the window on their hair and wings, the same shallow depth of field and grain as the rest of the photo, subtle reflection on the varnished desk. Both fully visible, wings fully inside the frame. No text, no letters, no logos."}]
r=json.load(urllib.request.urlopen(urllib.request.Request(B+"/models/gemini-3.1-flash-image:generateContent",data=json.dumps({"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"9:16"}}}).encode(),headers={"x-goog-api-key":K,"Content-Type":"application/json"}),timeout=300))
for p in r["candidates"][0]["content"].get("parts",[]):
    x=p.get("inlineData") or p.get("inline_data")
    if x: open(sys.argv[1],'wb').write(base64.b64decode(x["data"]));print('ok');break
else: print(json.dumps(r)[:400])
