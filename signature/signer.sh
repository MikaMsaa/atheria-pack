#!/bin/bash
# Signe pack.toml (et NOUVEAUTES.txt) avec la clé privée d'Atheria, qui n'est JAMAIS sur GitHub.
# À lancer à la racine du dépôt après la dernière modification de pack.toml, juste avant le commit :
#   bash signature/signer.sh
# Écrit atheria-signature.txt. Sans signature valide, l'installateur des joueurs refuse la mise à jour.
set -euo pipefail
cd "$(dirname "$0")/.."
CLE="${ATHERIA_CLE:-/mnt/project-files/securite/signature-pack/cle-privee.pem}"
[ -f "$CLE" ] || { echo "Clé privée introuvable : $CLE"; exit 1; }
h(){ sha256sum "$1" | cut -d' ' -f1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
P=$(h pack.toml)
printf 'atheria-pack-v1 pack.toml %s' "$P" > "$T/p"
SP=$(openssl pkeyutl -sign -inkey "$CLE" -rawin -in "$T/p" | base64 -w0)
{
  echo "# Signature d'Atheria : prouve que pack.toml vient bien de Mika. Écrit par signature/signer.sh."
  echo "pack.toml $P $SP"
  if [ -f NOUVEAUTES.txt ]; then
    N=$(h NOUVEAUTES.txt)
    printf 'atheria-pack-v1 NOUVEAUTES.txt %s' "$N" > "$T/n"
    SN=$(openssl pkeyutl -sign -inkey "$CLE" -rawin -in "$T/n" | base64 -w0)
    echo "NOUVEAUTES.txt $N $SN"
  fi
} > atheria-signature.txt
bash signature/verifier.sh
