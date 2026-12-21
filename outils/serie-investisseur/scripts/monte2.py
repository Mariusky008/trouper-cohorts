import subprocess
D='/tmp/ep1/v2/';SP=1.1
seg=[('arrivee',0,4.0),('c1',0.53,5.98),('c2',0.73,3.98),('c3',0.53,7.33),('c4',0.68,3.58),('c5',1.13,3.68),('c6',0.88,3.85),('c7',1.13,2.88),('c8',0.63,3.73)]
cmd=['ffmpeg','-v','error','-y'];fl=[];n=0;t=0;inv_at=None
for nom,a,b in seg:
    cmd+=['-ss',str(a),'-t',str(b-a),'-i',D+nom+'.mp4']
    fl.append(f"[{n}:v]setpts=(PTS-STARTPTS)/{SP},fps=24,format=yuv420p[v{n}];[{n}:a]asetpts=PTS-STARTPTS,atempo={SP},aresample=44100,aformat=channel_layouts=mono[a{n}]")
    if nom=='c6': inv_at=t+(2.45-a)/SP
    t+=(b-a)/SP;n+=1
cmd+=['-loop','1','-t','2.2','-i',D+'carton.png'];fl.append(f"[{n}:v]fps=24,format=yuv420p,fade=t=in:d=0.3[v{n}];anullsrc=r=44100:cl=mono,atrim=0:2.2[a{n}]");n+=1
TT=t+2.2
fl.append(''.join(f'[v{i}][a{i}]' for i in range(n))+f'concat=n={n}:v=1:a=1[v][a0x]')
cmd+=['-i',D+'investisseur.wav','-i','/mnt/project-files/clikme-pro/outil/voix/musique.wav','-i','/tmp/ep1/m/stinger.wav']
iv,im,ist=n,n+1,n+2
ms=lambda s:int(s*1000)
fl.append(f"[{iv}:a]aresample=44100,aformat=channel_layouts=mono,atempo={SP},volume=1.1,adelay={ms(inv_at)}|{ms(inv_at)},apad=whole_dur={TT}[inv]")
fl.append(f"[{im}:a]aresample=44100,aformat=channel_layouts=mono,atrim=0:{TT},afade=t=in:d=1,afade=t=out:st={TT-1.2}:d=1.2,volume=0.10[mus]")
fl.append(f"[{ist}:a]aresample=44100,aformat=channel_layouts=mono,adelay={ms(t)}|{ms(t)},volume=0.6,apad=whole_dur={TT}[st]")
fl.append("[a0x][inv][mus][st]amix=inputs=4:normalize=0,loudnorm=I=-14:TP=-1.5[a]")
cmd+=['-filter_complex',';'.join(fl),'-map','[v]','-map','[a]','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','44100','-movflags','+faststart',D+'episode1-v2.mp4']
subprocess.run(cmd,check=True);print('ok',round(TT,2),'investisseur à',round(inv_at,2))
