#!/usr/bin/env bash
# Usage : notifier.sh succes|echec PLATEFORME LIEN
source "$(dirname "$0")/commun.sh"
statut="$1" plateforme="$2" lien="${3:-}"
SLACK_WEBHOOK="$(lire_secret slack webhook)"
if [[ -z "$SLACK_WEBHOOK" ]]; then
  non_configure "La notification Slack" slack
  exit 0
fi
[[ "$statut" == succes ]] && texte=":white_check_mark: Pipeline reussi" || texte=":x: Pipeline en echec"
message="$texte ($plateforme)
Application : *$APPLICATION* | Version : \`$VERSION\`
$(git log -1 --format='%an : %s')
$lien"
python3 -c 'import json,sys; print(json.dumps({"text": sys.argv[1]}))' "$message" |
  curl -fsS --header 'Content-Type: application/json' --data @- --config <(printf 'url = "%s"' "$SLACK_WEBHOOK") >/dev/null
echo "Notification Slack envoyee"
