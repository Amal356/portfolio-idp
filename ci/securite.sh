#!/usr/bin/env bash
# Secrets (GitGuardian), dependances (Snyk), infrastructure (Checkov).
# Les trois analyses s'executent toujours, puis l'etape echoue si l'une a echoue.
source "$(dirname "$0")/commun.sh"
echecs=()

titre "GitGuardian : secrets oublies dans le code"
GITGUARDIAN_API_KEY="$(lire_secret gitguardian token)"
export GITGUARDIAN_API_KEY
if [[ -n "$GITGUARDIAN_API_KEY" ]]; then
  outil --env GITGUARDIAN_API_KEY gitguardian/ggshield:v1.57.0 \
    ggshield secret scan repo /src 2>&1 | tee "$RAPPORTS/gitguardian.txt" || echecs+=(GitGuardian)
else
  non_configure GitGuardian gitguardian
fi

titre "Snyk : failles connues dans les dependances"
SNYK_TOKEN="$(lire_secret snyk token)"
export SNYK_TOKEN
if [[ -n "$SNYK_TOKEN" ]]; then
  for service in "${SERVICES[@]}"; do
    outil --env SNYK_TOKEN snyk/snyk:node snyk test --file="$service/package-lock.json" \
      --severity-threshold=high --fail-on=upgradable --json-file-output="/src/rapports/snyk-$service.json" \
      2>&1 | tee "$RAPPORTS/snyk-$service.txt" || echecs+=("Snyk $service")
  done
else
  non_configure Snyk snyk
fi

titre "Checkov : Dockerfiles, charts Helm et pipelines"
outil bridgecrew/checkov:3.4.16 --config-file /src/.checkov.yaml --directory /src \
  --output cli --output junitxml --output-file-path "console,/src/rapports/checkov.xml" || echecs+=(Checkov)

if ((${#echecs[@]})); then
  echo "ECHEC de securite : ${echecs[*]}"
  exit 1
fi
