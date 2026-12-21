#!/bin/sh
# Remet en place les dossiers de travail /tmp/ep1, /tmp/ep2, /tmp/ep3 attendus par les scripts,
# à partir de ce dossier et de /mnt/project-files/serie-investisseur/ (vidéos, rushes).
set -e
ICI=$(cd "$(dirname "$0")" && pwd); PF=/mnt/project-files/serie-investisseur
mkdir -p /tmp/ep1/scripts /tmp/ep1/v2 /tmp/ep1/m /tmp/ep1/f /tmp/ep2 /tmp/ep3
cp "$ICI"/scripts/*.py /tmp/ep1/scripts/
cp "$PF"/v2/*.mp4 "$PF"/v2/*.png /tmp/ep1/v2/ 2>/dev/null || true
cp "$ICI"/images/carton.png /tmp/ep1/v2/carton.png
cp "$ICI"/sons/ep1-investisseur.wav /tmp/ep1/v2/investisseur.wav
cp "$ICI"/sons/stinger.wav /tmp/ep1/m/stinger.wav
cp "$PF"/atelier/polices/*.ttf /tmp/ep1/f/ 2>/dev/null || true
cp "$PF"/ep2/* /tmp/ep2/ 2>/dev/null || true
cp "$ICI"/sons/ep2-investisseur.wav /tmp/ep2/investisseur.wav
cp "$ICI"/sons/ep2-p3-son.wav /tmp/ep2/p3-son.wav; cp "$ICI"/sons/ep2-p7-son.wav /tmp/ep2/p7-son.wav
cp -r "$PF"/ep3/* /tmp/ep3/ 2>/dev/null || true
for s in q1 q3b q7; do cp "$ICI"/sons/ep3-$s-son.wav /tmp/ep3/$s-son.wav; done
python3 - "$ICI" <<'PY'
from PIL import Image
import sys
I=sys.argv[1]+'/images/'
for s,d in {'ep2-A-bureau':'/tmp/ep3/A.png','ref-style-minimoi-de-dos':'/tmp/ep3/dos.png'}.items():
    import os
    if not os.path.exists(d): Image.open(I+s+'.webp').save(d)
PY
echo "prêt : /tmp/ep1 /tmp/ep2 /tmp/ep3"
