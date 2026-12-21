import subprocess
import sys,json
D=sys.argv[1];SP=1.1
seg=json.loads(sys.argv[2]);INV=sys.argv[3];INVAT=float(sys.argv[4]);SORTIE=sys.argv[5];MUET=json.loads(sys.argv[6]) if len(sys.argv)>6 else {}
cmd=['ffmpeg','-v','error','-y'];fl=[];n=0;t=0;inv_at=None
for nom,a,b in seg:
    cmd+=['-ss',str(a),'-t',str(b-a),'-i',D+nom+'.mp4']
    if nom in MUET:
        fl.append(f"[{n}:v]setpts=(PTS-STARTPTS)/{SP},fps=24,format=yuv420p[v{n}];amovie={MUET[nom]},atempo={SP},aresample=44100,aformat=channel_layouts=mono,apad,atrim=0:{(b-a)/SP}[a{n}]")
    else: fl.append(f"[{n}:v]setpts=(PTS-STARTPTS)/{SP},fps=24,format=yuv420p[v{n}];[{n}:a]asetpts=PTS-STARTPTS,atempo={SP},aresample=44100,aformat=channel_layouts=mono[a{n}]")
    if nom==INV: inv_at=t+(INVAT-a)/SP
    t+=(b-a)/SP;n+=1
cmd+=['-loop','1','-t','2.2','-i','/tmp/ep1/v2/carton.png'];fl.append(f"[{n}:v]fps=24,format=yuv420p,fade=t=in:d=0.3[v{n}];anullsrc=r=44100:cl=mono,atrim=0:2.2[a{n}]");n+=1
TT=t+2.2
fl.append(''.join(f'[v{i}][a{i}]' for i in range(n))+f'concat=n={n}:v=1:a=1[v][a0x]')
cmd+=['-i',D+'investisseur.wav','-i','/mnt/project-files/clikme-pro/outil/voix/musique.wav','-i','/tmp/ep1/m/stinger.wav']
iv,im,ist=n,n+1,n+2
ms=lambda s:int(s*1000)
fl.append(f"[{iv}:a]aresample=44100,aformat=channel_layouts=mono,atempo={SP},volume=1.1,adelay={ms(inv_at)}|{ms(inv_at)},apad=whole_dur={TT}[inv]")
fl.append(f"[{im}:a]aresample=44100,aformat=channel_layouts=mono,atrim=0:{TT},afade=t=in:d=1,afade=t=out:st={TT-1.2}:d=1.2,volume=0.10[mus]")
fl.append(f"[{ist}:a]aresample=44100,aformat=channel_layouts=mono,adelay={ms(t)}|{ms(t)},volume=0.6,apad=whole_dur={TT}[st]")
fl.append("[a0x][inv][mus][st]amix=inputs=4:normalize=0,loudnorm=I=-14:TP=-1.5[a]")
cmd+=['-filter_complex',';'.join(fl),'-map','[v]','-map','[a]','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','44100','-movflags','+faststart',SORTIE]
subprocess.run(cmd,check=True);print('ok',round(TT,2),'investisseur à',round(inv_at,2))
