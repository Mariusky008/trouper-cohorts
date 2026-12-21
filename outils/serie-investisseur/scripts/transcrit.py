import sys,base64,json,os,urllib.request,subprocess
K=os.environ["GEMINI_VIDEO_API_KEY"];B="https://generativelanguage.googleapis.com/v1beta"
for f in sys.argv[1:]:
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-vn','-ac','1','-ar','16000','/tmp/t.wav'],check=True)
    d=base64.b64encode(open('/tmp/t.wav','rb').read()).decode()
    body={"contents":[{"parts":[{"inline_data":{"mime_type":"audio/wav","data":d}},{"text":"Transcribe exactly every spoken word in this audio with timestamps in seconds (start-end) for each phrase, and say how many different voices speak. If nothing is spoken, answer: AUCUNE PAROLE. Also list non-speech sounds briefly."}]}]}
    r=json.load(urllib.request.urlopen(urllib.request.Request(B+"/models/gemini-3.8-flash:generateContent",data=json.dumps(body).encode(),headers={"x-goog-api-key":K,"Content-Type":"application/json"}),timeout=120))
    print('==',f, r["candidates"][0]["content"]["parts"][0]["text"].strip()[:600],flush=True)
