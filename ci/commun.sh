#!/usr/bin/env bash
# Reglages communs a GitHub Actions, GitLab CI et Jenkins.
# Chaque plateforme appelle les memes scripts : les etapes sont donc identiques.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

RACINE="$PWD"
RAPPORTS="$RACINE/rapports"
# shellcheck disable=SC2034  # utilise par les autres scripts
SERVICES=(backend frontend)
APPLICATION="${APPLICATION:-portfolio}"
REGISTRE="${REGISTRE:-harbor.tp.lan}"
VAULT_ADDR="${VAULT_ADDR:-https://vault.tp.lan}"
ENVIRONNEMENT="${ENVIRONNEMENT:-dev}"
# Une image par commit : on sait toujours quel code tourne
VERSION="${VERSION:-$(git rev-parse --short=8 HEAD)}"
mkdir -p "$RAPPORTS"

titre() { printf '\n=== %s\n' "$*"; }

# Lance un outil dans un conteneur, avec le projet monte dans /src
outil() {
  docker run --rm --user "$(id -u):$(id -g)" --env HOME=/tmp \
    --volume "$RACINE:/src" --workdir /src "$@"
}

# lire_secret CHEMIN CLE : lit un secret de Vault, vide s'il n'existe pas.
# La plateforme CI ne connait que VAULT_ROLE_ID et VAULT_SECRET_ID.
lire_secret() {
  : "${VAULT_ROLE_ID:?Secret VAULT_ROLE_ID absent de la plateforme CI}"
  : "${VAULT_SECRET_ID:?Secret VAULT_SECRET_ID absent de la plateforme CI}"
  if [[ -z "${JETON_VAULT:-}" ]]; then
    JETON_VAULT="$(printf '{"role_id":"%s","secret_id":"%s"}' "$VAULT_ROLE_ID" "$VAULT_SECRET_ID" |
      curl -fsS --data @- "$VAULT_ADDR/v1/auth/approle/login" |
      python3 -c 'import json,sys; print(json.load(sys.stdin)["auth"]["client_token"])')"
  fi
  curl -sS --header @<(printf 'X-Vault-Token: %s' "$JETON_VAULT") "$VAULT_ADDR/v1/secret/data/ci/$1" |
    python3 -c 'import json,sys; print(((json.load(sys.stdin).get("data") or {}).get("data") or {}).get(sys.argv[1], ""))' "$2"
}

# Etape facultative tant que le compte n'est pas configure : on le dit clairement
non_configure() {
  echo "ATTENTION : $1 non execute, aucun jeton dans Vault (secret/ci/$2)" | tee "$RAPPORTS/$2-non-configure.txt"
}
