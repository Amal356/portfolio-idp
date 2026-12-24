#!/usr/bin/env bash
# Construit les images, les analyse avec Trivy, puis les publie dans Harbor.
# Une image contenant une faille critique corrigeable n'est jamais publiee.
source "$(dirname "$0")/commun.sh"
CACHE_TRIVY="${CACHE_TRIVY:-$HOME/.cache/trivy}"
mkdir -p "$CACHE_TRIVY"

trivy() {
  docker run --rm --volume /var/run/docker.sock:/var/run/docker.sock \
    --volume "$CACHE_TRIVY:/root/.cache/trivy" --volume "$RAPPORTS:/rapports" aquasec/trivy:0.77.0 "$@"
}

for service in "${SERVICES[@]}"; do
  image="$REGISTRE/$APPLICATION/$service:$VERSION"
  titre "Construction : $image"
  docker build --build-arg "APP_VERSION=$VERSION" --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
    --tag "$image" "$service"

  titre "Trivy : $image"
  trivy image --quiet --format json --output "/rapports/trivy-$service.json" "$image"
  trivy convert --format template --template "@/contrib/html.tpl" --output "/rapports/trivy-$service.html" "/rapports/trivy-$service.json"
  trivy image --quiet --ignore-unfixed --severity HIGH,CRITICAL "$image"
  trivy image --quiet --ignore-unfixed --severity CRITICAL --exit-code 1 "$image" >/dev/null ||
    { echo "Faille critique corrigeable : publication refusee"; exit 1; }
done

titre "Publication dans Harbor"
# Configuration Docker temporaire : l'acces ne reste pas sur la machine
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
lire_secret harbor password | docker login "$REGISTRE" --username "$(lire_secret harbor username)" --password-stdin 2>/dev/null
for service in "${SERVICES[@]}"; do
  docker push --quiet "$REGISTRE/$APPLICATION/$service:$VERSION"
done
