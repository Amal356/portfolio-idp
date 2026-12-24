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

# vault_api CHEMIN JETON [DONNEES] : une coupure de quelques secondes ne doit
# pas faire echouer tout le pipeline, on reessaie donc pendant une minute.
vault_api() {
  local chemin="$1" jeton="$2" donnees="${3:-}" reponse code envoi=()
  [[ -z "$donnees" ]] || envoi=(--data @-)
  for _ in {1..12}; do
    # Les valeurs passent par des tuyaux : elles n'apparaissent pas dans la liste des processus
    reponse="$(printf '%s' "$donnees" | curl -sS --max-time 20 --write-out '\n%{http_code}' \
      --header @<(printf 'X-Vault-Token: %s' "$jeton") "${envoi[@]}" "$VAULT_ADDR/v1/$chemin" || true)"
    code="${reponse##*$'\n'}"
    case "$code" in
      200) printf '%s' "${reponse%$'\n'*}"; return 0 ;;
      404) printf '{}'; return 0 ;;
      400 | 403) echo "Vault refuse l'acces (code $code) : verifiez VAULT_ROLE_ID et VAULT_SECRET_ID" >&2; return 1 ;;
    esac
    echo "Vault ne repond pas encore (code $code), nouvel essai dans ${PAUSE_VAULT:-5} s" >&2
    sleep "${PAUSE_VAULT:-5}"
  done
  echo "Vault reste injoignable : est-il verrouille ?" >&2
  return 1
}

# lire_secret CHEMIN CLE : lit un secret de Vault, vide s'il n'existe pas.
# La plateforme CI ne connait que VAULT_ROLE_ID et VAULT_SECRET_ID.
lire_secret() {
  local reponse jeton
  : "${VAULT_ROLE_ID:?Secret VAULT_ROLE_ID absent de la plateforme CI}"
  : "${VAULT_SECRET_ID:?Secret VAULT_SECRET_ID absent de la plateforme CI}"
  reponse="$(vault_api auth/approle/login "" \
    "$(printf '{"role_id":"%s","secret_id":"%s"}' "$VAULT_ROLE_ID" "$VAULT_SECRET_ID")")" || return 1
  jeton="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["auth"]["client_token"])' <<<"$reponse")"
  reponse="$(vault_api "secret/data/ci/$1" "$jeton")" || return 1
  python3 -c 'import json,sys; print(((json.load(sys.stdin).get("data") or {}).get("data") or {}).get(sys.argv[1], ""))' "$2" <<<"$reponse"
}

# Etape facultative tant que le compte n'est pas configure : on le dit clairement
non_configure() {
  echo "ATTENTION : $1 non execute, aucun jeton dans Vault (secret/ci/$2)" | tee "$RAPPORTS/$2-non-configure.txt"
}
