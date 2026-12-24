#!/usr/bin/env bash
# Linting, tests unitaires avec couverture et build de production
source "$(dirname "$0")/commun.sh"
CACHE_NPM="${CACHE_NPM:-$HOME/.cache/npm-ci}"
mkdir -p "$CACHE_NPM"

for service in "${SERVICES[@]}"; do
  titre "Qualite : $service"
  outil --volume "$CACHE_NPM:/tmp/.npm" --env NEXT_TELEMETRY_DISABLED=1 --workdir "/src/$service" node:24-alpine sh -ec '
    npm ci --no-audit --no-fund
    npm run lint
    npm test
    npm run build --if-present
  '
done

# SonarQube attend des chemins relatifs a la racine du depot
sed -i 's#^SF:#SF:backend/#' backend/lcov.info
sed -i 's#^SF:#SF:frontend/#' frontend/coverage/lcov.info
cp backend/lcov.info "$RAPPORTS/couverture-backend.info"
cp frontend/coverage/lcov.info "$RAPPORTS/couverture-frontend.info"
