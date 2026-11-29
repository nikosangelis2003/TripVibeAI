#!/bin/sh
# Επαληθεύει ότι κάθε αρχείο υπάρχει ΚΑΙ είναι η τρέχουσα εκδοχή του.
# Τρέξε το από τη ρίζα του repo:  sh verify.sh
fail=0
check() {
  if [ ! -f "$1" ]; then printf '  MISSING   %s\n' "$1"; fail=1
  elif grep -qF "$2" "$1"; then printf '  ok        %s\n' "$1"
  else printf '  OLD COPY  %s   (δεν περιέχει: %s)\n' "$1" "$2"; fail=1
  fi
}
echo "Έλεγχος 10 αρχείων:"
check src/lib/catalog.js     "PRICE_TIERS"
check src/lib/recommender.js "the decisive defect"
check src/App.jsx            "Compare with the old formula"
check eval/metrics.js        "mulberry32"
check eval/qrels.js          "ANNOTATION PROTOCOL"
check eval/run.mjs           "order-invariance"
check demo/index.html        "const pct ="
check docs/RECOMMENDER.md    "Negative result, reported as such"
check docs/SETUP.md          "Ποιος κάνει τι"
check README.md              "What is real and what is not"
echo
if [ $fail -eq 0 ]; then
  echo "Όλα τρέχοντα. Τρέχω το harness:"
  node eval/run.mjs > /dev/null 2>&1 && echo "  harness: PASS — έτοιμο για push" \
    || echo "  harness: FAIL — δες τις προϋποθέσεις στο docs/SETUP.md §1"
else
  echo "Διόρθωσε τα παραπάνω πριν κάνεις push."
fi
