#!/usr/bin/env bash
# Poora project (web + API) aik AWS server par. Dobara chalana mehfooz hai: secrets server par wahi rehte hain.
#   deploy/aws.sh ubuntu@IP key.pem site.domain
set -euo pipefail
HOST=${1:?ubuntu@IP}; KEY=$(realpath "${2:?key.pem}"); DOMAIN=${3:?domain}
cd "$(dirname "$0")/.."
SSH="ssh -i $KEY -o BatchMode=yes"
BUILD=${BUILD_DIR:-$(mktemp -d)}

# Alag copy mein build, taake chalta hua "next dev" kharab na ho
build_web() {
  mkdir -p "$BUILD/src"
  rsync -a --delete --exclude node_modules --exclude .next --exclude '.env*' --exclude .git ./ "$BUILD/src/"
  for d in . web; do [ -e "$BUILD/src/$d/node_modules" ] || cp -al "$d/node_modules" "$BUILD/src/$d/node_modules"; done
  (cd "$BUILD/src" && STANDALONE=1 npm run build)
  local out="$BUILD/src/web/.next/standalone"
  cp -r "$BUILD/src/web/public" "$out/web/"; cp -r "$BUILD/src/web/.next/static" "$out/web/.next/"
  $SSH "$HOST" 'mkdir -p paani/deploy/web-build'
  rsync -az --delete -e "$SSH" "$out/" "$HOST:paani/deploy/web-build/"
}

build_api() {
  $SSH "$HOST" 'mkdir -p paani'
  rsync -az --delete -e "$SSH" --exclude node_modules --exclude .next --exclude '.env*' --exclude .git --exclude .expo --exclude .claude \
    --exclude /plates --exclude /ride --exclude /screens --exclude /web/public \
    --exclude /deploy/web-build --exclude /deploy/api.env --exclude /deploy/web.env ./ "$HOST:paani/"
  $SSH "$HOST" "cd paani/deploy && sudo SITE_DOMAIN=$DOMAIN docker compose build -q api"
}

build_api & api=$!
build_web & web=$!
wait $api; wait $web
$SSH "$HOST" "cd paani/deploy && test -s api.env && test -s web.env && sudo SITE_DOMAIN=$DOMAIN docker compose up -d --build && sudo docker image prune -f >/dev/null && sudo docker compose ps" 2>&1 | sed 's/^/[server] /'
