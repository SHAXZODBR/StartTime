#!/usr/bin/env bash
# Star Time: sets up the shop on a fresh Ubuntu 24.04 server. Safe to run again after every update.
#   bash /opt/star-time/server/setup.sh [domain]
# Normally you do not run this by hand: deploy.sh on your own computer runs it for you.
set -euo pipefail

DOMAIN="${1:-}"
APP=/opt/star-time
DATA=/var/lib/star-time
ETC=/etc/star-time
ENVF=$ETC/env

[ "$(id -u)" = 0 ] || { echo "Run this as root."; exit 1; }
[ -f "$APP/server/server.js" ] || { echo "The site files are not in $APP yet. Run deploy.sh from your computer."; exit 1; }
if [ -n "$DOMAIN" ] && ! printf '%s' "$DOMAIN" | grep -Eq '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$'; then
  echo "\"$DOMAIN\" does not look like a domain name (example: startime.uz)."; exit 1
fi

echo "==> Installing Node.js, the web server and the firewall"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nodejs caddy ufw openssl ca-certificates curl >/dev/null
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 18 ] || { echo "Node.js $NODE_MAJOR is too old (18 or newer is needed). Use Ubuntu 24.04."; exit 1; }

echo "==> Preparing folders and settings"
id startime >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin startime
mkdir -p "$DATA" "$ETC" /var/backups/star-time
chown -R startime:startime "$DATA"
chmod 750 "$DATA"
chmod -R a+rX "$APP"
touch "$ENVF"; chown root:startime "$ENVF"; chmod 640 "$ENVF"

# setting KEY VALUE [keep]  -> writes KEY=VALUE into the settings file; with "keep", an existing value stays
setting() {
  if grep -q "^$1=" "$ENVF"; then
    [ "${3:-}" = keep ] && return 0
    grep -v "^$1=" "$ENVF" > "$ENVF.tmp" || true
    cat "$ENVF.tmp" > "$ENVF"; rm -f "$ENVF.tmp"
  fi
  printf '%s=%s\n' "$1" "$2" >> "$ENVF"
}
IP=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}' || true)
[ -n "$IP" ] || IP=$(hostname -I 2>/dev/null | awk '{print $1}' || true)
[ -n "$IP" ] || IP="your-server-ip"
setting PORT 3000
setting HOST 127.0.0.1
setting DATA_DIR "$DATA"
setting ADMIN_PASSWORD "$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)" keep
if [ -n "$DOMAIN" ]; then setting SITE_URL "https://$DOMAIN/"; else setting SITE_URL "http://$IP/" keep; fi

echo "==> Starting the shop"
cat > /etc/systemd/system/star-time.service <<UNIT
[Unit]
Description=Star Time shop
After=network.target

[Service]
User=startime
Group=startime
WorkingDirectory=$APP
EnvironmentFile=$ENVF
ExecStart=/usr/bin/node server/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable -q star-time
systemctl restart star-time

echo "==> Connecting it to the web"
if [ -n "$DOMAIN" ]; then
  cat > /etc/caddy/Caddyfile <<CADDY
# Written by /opt/star-time/server/setup.sh. HTTPS certificates are fetched and renewed automatically.
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
www.$DOMAIN {
	redir https://$DOMAIN{uri} permanent
}
CADDY
else
  cat > /etc/caddy/Caddyfile <<CADDY
# Written by /opt/star-time/server/setup.sh. No domain yet: plain http on the server's address, for a first look only.
:80 {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
CADDY
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { echo "The web server settings are not valid."; caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; exit 1; }
systemctl enable -q caddy
systemctl restart caddy

echo "==> Firewall: only SSH and the website stay open"
SSH_PORTS=$( { sshd -T 2>/dev/null | awk '$1=="port"{print $2}'; echo "${SSH_CONNECTION:-}" | awk '{print $4}'; } | grep -E '^[0-9]+$' | sort -u)
for p in ${SSH_PORTS:-22}; do ufw allow "$p/tcp" >/dev/null; done
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

echo "==> Daily copy of orders and photos (kept for 14 days in /var/backups/star-time)"
cat > /etc/cron.daily/star-time-backup <<'CRON'
#!/bin/sh
tar -czf "/var/backups/star-time/data-$(date +%F).tar.gz" -C /var/lib star-time
find /var/backups/star-time -name 'data-*.tar.gz' -mtime +14 -delete
CRON
chmod 755 /etc/cron.daily/star-time-backup

cat > /usr/local/bin/star-time <<'TOOL'
#!/bin/sh
# Small helper for the shop's server.
case "${1:-}" in
  status)   systemctl --no-pager status star-time caddy ;;
  logs)     journalctl -u star-time -n "${2:-80}" --no-pager ;;
  restart)  systemctl restart star-time && echo "Restarted." ;;
  password) sed -n 's/^ADMIN_PASSWORD=//p' /etc/star-time/env ;;
  settings) "${EDITOR:-nano}" /etc/star-time/env && systemctl restart star-time && echo "Saved and restarted." ;;
  backup)   /etc/cron.daily/star-time-backup && ls -lh /var/backups/star-time | tail -n 3 ;;
  *) echo "Use: star-time status | logs | restart | password | settings | backup" ;;
esac
TOOL
chmod 755 /usr/local/bin/star-time

# Wait for the shop to answer
OK=no
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:3000/api/health 2>/dev/null | grep -q starTime; then OK=yes; break; fi
  sleep 1
done
echo
if [ "$OK" = yes ]; then
  echo "The shop is running."
else
  echo "The shop did not answer. See why with:  star-time logs"; exit 1
fi
if [ -n "$DOMAIN" ]; then
  echo "Address:  https://$DOMAIN   (works once the domain points to $IP)"
else
  echo "Address:  http://$IP   (no domain yet, so no HTTPS: do not log in to the admin over this address)"
fi
echo "Admin:    add #admin to the address. To see the admin password, run on the server:  star-time password"
