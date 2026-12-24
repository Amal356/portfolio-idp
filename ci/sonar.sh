#!/usr/bin/env bash
# Analyse SonarQube. Le pipeline s'arrete si la "Quality Gate" refuse le code.
source "$(dirname "$0")/commun.sh"
titre "SonarQube : qualite du code"
SONAR_TOKEN="$(lire_secret sonarqube token)"
SONAR_HOST_URL="$(lire_secret sonarqube url)"
export SONAR_TOKEN SONAR_HOST_URL
if [[ -z "$SONAR_TOKEN" ]]; then
  echo "Aucun jeton SonarQube dans Vault : lancez le playbook 06-sonarqube.yml"
  exit 1
fi
# Reseau de l'hote : il connait les adresses *.tp.lan
outil --network host --env SONAR_TOKEN --env SONAR_HOST_URL --env SONAR_SCANNER_OPTS=-Xmx512m \
  --volume "${CERTIFICAT_CA:-/usr/local/share/ca-certificates/tp-backstage-ca.crt}:/tmp/cacerts/ca.crt:ro" \
  sonarsource/sonar-scanner-cli:12.5 -Dsonar.projectVersion="$VERSION" \
  2>&1 | tee "$RAPPORTS/sonarqube.txt"
