import json,os,urllib.request,base64,wave,sys
K=os.environ["GEMINI_VIDEO_API_KEY"];B="https://generativelanguage.googleapis.com/v1beta"
L=[
 ('01-mm','Fenrir',"Say in French, in a tense, overwhelmed voice trying to stay calm: 45 secondes. Pas de blague, pas de provocation. On reste pros."),
 ('02-ange','Achird',"Say in French, deadpan and dry: Miracle."),
 ('03-demon','Algenib',"Say in French, raspy, faux-innocent and mocking: Je suis un modèle de sobriété."),
 ('04-demon','Algenib',"Say in French, raspy and mocking, dragging the end, contemptuous: Franchement, cette vidéo est d'une tristesse..."),
 ('05-elodie','Aoede',"Say in French, offended and threatening, fast: Tu parles de ma vidéo, là ?"),
 ('06a-demon','Algenib',"Say in French, surprised and awkward, very short: Ah. C'est à toi ?"),
 ('06b-demon','Algenib',"Say in French, with total cocky confidence, mocking: Alors c'est encore plus triste."),
 ('07-elodie','Aoede',"Say in French, cold and provocative, slowly: Viens le dire en face."),
 ('08-ange','Achird',"Say in French, with a sigh first, fake-disappointed but amused: Tu avais promis de rester pro."),
 ('09-demon','Algenib',"Say in French, triumphant and proud: Je viens d'ouvrir un rendez-vous d'affaires."),
]
quoi=sys.argv[1:]
for n,v,t in L:
    if quoi and n not in quoi: continue
    r=urllib.request.Request(B+"/models/gemini-3.8-flash-tts:generateContent",data=json.dumps({"contents":[{"role":"user","parts":[{"text":t.split(": ",1)[1] if t.startswith("Say") else t}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":v}}}}}).encode(),headers={"x-goog-api-key":K,"Content-Type":"application/json"})
    j=json.load(urllib.request.urlopen(r,timeout=120))
    d=[p['inlineData'] for p in j['candidates'][0]['content']['parts'] if 'inlineData' in p][0]
    pcm=base64.b64decode(d['data']);w=wave.open(f'/tmp/ep1/voix/{n}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000);w.writeframes(pcm);w.close()
    import time;time.sleep(7);print(n,len(pcm)/48000,'s',j.get('usageMetadata',{}).get('totalTokenCount'),flush=True)
