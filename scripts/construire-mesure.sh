#!/usr/bin/env bash
# 🏗️ CONSTRUIRE L'APPLI EN MESURANT SA MÉMOIRE (`docs/construction-vercel.md`)
#
# Vercel, en offre gratuite, construit l'appli sur une machine de 8 Go. Le 28 et le 29 novembre 2026, deux
# déploiements y ont échoué en pleine construction (#354, #360), sans changement de code en cause : la compilation
# montait à près de 8 Go, et passait ou cassait selon les fois. Ce script construit l'appli comme `npm run build`, mesure
# chaque demi-seconde la mémoire de toute la construction (Next, ses ouvriers, la vérification des types), et dit le pic.
# Au-dessus de la limite (CONSTRUCTION_LIMITE_GO, 7 Go par défaut), il échoue : une hausse se voit dans la CI, avant que
# Vercel ne casse.
#
#   bash scripts/construire-mesure.sh
#   CONSTRUCTION_LIMITE_GO=6 bash scripts/construire-mesure.sh
LIMITE_GO=${CONSTRUCTION_LIMITE_GO:-7}
MESURES=$(mktemp)

npm run build &
CONSTRUCTION=$!
while kill -0 "$CONSTRUCTION" 2>/dev/null; do
  # (toute la descendance de la construction, en Ko : le total, et le plus gros processus)
  ps -eo pid=,ppid=,rss= | awk -v r="$CONSTRUCTION" '
    { parent[$1] = $2; rss[$1] = $3 }
    END {
      for (p in parent) {
        q = p
        while (q in parent && q != r && q > 1) q = parent[q]
        if (q == r) { total += rss[p]; if (rss[p] > gros) gros = rss[p] }
      }
      printf "%d %d\n", total, gros
    }' >> "$MESURES"
  sleep 0.5
done
wait "$CONSTRUCTION"
CODE=$?

PIC=$(sort -n "$MESURES" | tail -1)
rm -f "$MESURES"
TOTAL_GO=$(echo "$PIC" | awk '{ printf "%.1f", $1 / 1048576 }')
GROS_GO=$(echo "$PIC" | awk '{ printf "%.1f", $2 / 1048576 }')
LIGNE="🏗️ Mémoire de la construction : $TOTAL_GO Go au plus (le plus gros processus : $GROS_GO Go ; limite : $LIMITE_GO Go, Vercel en offre gratuite : 8 Go)"
echo "$LIGNE"
[ -n "$GITHUB_STEP_SUMMARY" ] && echo "$LIGNE" >> "$GITHUB_STEP_SUMMARY"

[ "$CODE" -ne 0 ] && exit "$CODE"
if awk -v t="$TOTAL_GO" -v l="$LIMITE_GO" 'BEGIN { exit !(t > l) }'; then
  echo "La construction dépasse $LIMITE_GO Go : Vercel risque de la couper. Voir docs/construction-vercel.md."
  exit 1
fi
exit 0
