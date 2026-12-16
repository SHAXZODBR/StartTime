#!/usr/bin/env bash
# Star Time: send the site from this computer to your server and start it.
#   first time:   bash deploy.sh <server-ip> [domain] [ssh-port]      e.g.  bash deploy.sh 185.0.0.1 startime.uz
#   after that:   bash deploy.sh                                      (remembers the server; run it after every change)
# The first run asks for the server's root password once, to install a login key. Later runs ask for nothing.
set -euo pipefail
cd "$(dirname "$0")"

ST_HOST=""; ST_DOMAIN=""; ST_PORT=22
if [ -f .deploy ]; then
  ST_HOST=$(sed -n 's/^host=//p' .deploy); ST_DOMAIN=$(sed -n 's/^domain=//p' .deploy); ST_PORT=$(sed -n 's/^port=//p' .deploy)
fi
ST_HOST="${1:-$ST_HOST}"; ST_DOMAIN="${2:-$ST_DOMAIN}"; ST_PORT="${3:-${ST_PORT:-22}}"

[ -n "$ST_HOST" ] || { echo "Tell me the server's IP address:  bash deploy.sh <server-ip> [domain]"; exit 1; }
printf '%s' "$ST_HOST" | grep -Eq '^[A-Za-z0-9.:-]+$' || { echo "\"$ST_HOST\" is not a valid server address."; exit 1; }
printf '%s' "$ST_PORT" | grep -Eq '^[0-9]+$' || { echo "\"$ST_PORT\" is not a valid port."; exit 1; }
if [ -n "$ST_DOMAIN" ]; then
  ST_DOMAIN=$(printf '%s' "$ST_DOMAIN" | tr '[:upper:]' '[:lower:]' | sed -e 's#^https\{0,1\}://##' -e 's#/.*$##' -e 's#^www\.##')
  printf '%s' "$ST_DOMAIN" | grep -Eq '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$' || { echo "\"$ST_DOMAIN\" is not a valid domain (example: startime.uz)."; exit 1; }
fi
printf 'host=%s\ndomain=%s\nport=%s\n' "$ST_HOST" "$ST_DOMAIN" "$ST_PORT" > .deploy

SSH_OPTS="-p $ST_PORT -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15"
REMOTE="root@$ST_HOST"

# 1. A login key, so the password is needed only once
if [ ! -f ~/.ssh/id_ed25519 ] && [ ! -f ~/.ssh/id_rsa ] && [ ! -f ~/.ssh/id_ecdsa ]; then
  echo "==> Creating a login key on this computer"
  mkdir -p ~/.ssh && chmod 700 ~/.ssh
  ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519
fi
# shellcheck disable=SC2086
if ! ssh $SSH_OPTS -o BatchMode=yes "$REMOTE" true 2>/dev/null; then
  echo "==> First connection: type the server's root password when asked (nothing shows while you type)"
  # shellcheck disable=SC2086
  ssh-copy-id $SSH_OPTS "$REMOTE" || {
    echo
    echo "Could not log in. Check the IP address and password. If the server asks you to change"
    echo "the password on first login, do that once with:  ssh -p $ST_PORT $REMOTE   then run this again."
    exit 1
  }
fi

# 2. Send the site. Orders, photos and settings live outside this folder on the server, so they are never touched.
echo "==> Sending the site to $ST_HOST"
# shellcheck disable=SC2086
COPYFILE_DISABLE=1 tar -czf - --no-xattrs \
  --exclude ./.git --exclude ./node_modules --exclude ./server/data --exclude ./server/config.json \
  --exclude ./_to_delete --exclude ./.deploy --exclude ./.vercel --exclude .DS_Store --exclude '._*' . |
  ssh $SSH_OPTS "$REMOTE" '
    set -e
    rm -rf /opt/star-time.new && mkdir -p /opt/star-time.new
    tar -xzf - -C /opt/star-time.new --no-same-owner --warning=no-unknown-keyword
    test -f /opt/star-time.new/server/server.js
    rm -rf /opt/star-time.old
    if [ -d /opt/star-time ]; then mv /opt/star-time /opt/star-time.old; fi
    mv /opt/star-time.new /opt/star-time'

# 3. Set up (first time) or restart (later)
# shellcheck disable=SC2086
ssh $SSH_OPTS "$REMOTE" "bash /opt/star-time/server/setup.sh '$ST_DOMAIN'"
