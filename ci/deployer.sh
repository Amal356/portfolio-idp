#!/usr/bin/env bash
# GitOps : on ecrit la nouvelle version dans Git, et ArgoCD la deploie.
# Le pipeline n'a donc aucun acces au cluster.
source "$(dirname "$0")/commun.sh"
BRANCHE="${BRANCHE:-main}"
titre "Version $VERSION demandee pour l'environnement $ENVIRONNEMENT"

git config user.name "pipeline-ci"
git config user.email "pipeline-ci@users.noreply.github.com"
for essai in 1 2 3; do
  git fetch --quiet origin "$BRANCHE"
  git checkout --quiet -B deploiement FETCH_HEAD
  for service in "${SERVICES[@]}"; do
    sed -i -E "s#^(  tag: ).*#\1\"$VERSION\"#" "gitops/environnements/$ENVIRONNEMENT/$service.yaml"
  done
  if git diff --quiet; then
    echo "Version deja demandee : rien a faire"
    exit 0
  fi
  git commit --quiet --all --message "deploie $VERSION en $ENVIRONNEMENT [skip ci]"
  if git push --quiet origin "HEAD:$BRANCHE"; then
    echo "Version publiee dans Git : ArgoCD prend le relais"
    exit 0
  fi
  echo "Quelqu'un a pousse en meme temps, nouvel essai ($essai/3)"
done
exit 1
