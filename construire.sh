#!/usr/bin/env bash
# Construit les deux images et les publie dans Harbor.
# Usage : bash construire.sh 1.0.0
set -euo pipefail
version="${1:?Indiquez une version, par exemple 1.0.0}"
registre="${REGISTRE:-harbor.tp.lan}/portfolio"
cd "$(dirname "$0")"

for service in backend frontend; do
  echo "=== $service $version"
  docker build --build-arg "APP_VERSION=$version" -t "$registre/$service:$version" "$service"
  docker push "$registre/$service:$version"
done
echo "PUBLICATION OK"
