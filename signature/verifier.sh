#!/bin/bash
# Vérifie atheria-signature.txt avec la clé PUBLIQUE (aucun secret). Utilisé aussi par GitHub à chaque PR.
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
ok=1
for f in pack.toml NOUVEAUTES.txt; do
  [ -f "$f" ] || continue
  l=$(grep "^$f " atheria-signature.txt || true)
  if [ -z "$l" ]; then echo "PAS SIGNÉ : $f (lance bash signature/signer.sh)"; ok=0; continue; fi
  h=$(sha256sum "$f" | cut -d' ' -f1)
  printf 'atheria-pack-v1 %s %s' "$f" "$h" > "$T/m"
  echo "$l" | cut -d' ' -f3 | base64 -d > "$T/s"
  if openssl pkeyutl -verify -pubin -inkey signature/cle-publique.pem -rawin -in "$T/m" -sigfile "$T/s" >/dev/null 2>&1; then
    echo "Signature valide : $f"
  else
    echo "SIGNATURE FAUSSE : $f a changé depuis la signature (lance bash signature/signer.sh)"; ok=0
  fi
done
[ $ok = 1 ]
