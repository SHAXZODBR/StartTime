# Putting Star Time online

## Why not Vercel for the whole site

Vercel runs code as short-lived functions with a read-only file system. Star Time's server saves the
catalogue, settings, texts, orders and uploaded photos as files, so on Vercel every change would be
lost. Vercel is fine for a look-only preview (static mode), not for the working shop.

The working shop needs **a host that keeps a disk**: Railway, Render, Fly.io, or any VPS.

## What you need

| Thing | Why |
| --- | --- |
| A host with Node.js 18+ and a persistent disk | Runs `server/server.js` and keeps `DATA_DIR` |
| A domain (for example startime.uz) | Customers, Payme and Click need a fixed address |
| HTTPS | Required by Payme and Click. Railway, Render and Fly give it automatically |
| A GitHub account | The easy way to send the code to the host |

## Settings (environment variables)

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD` | A long password for the admin page. Required |
| `DATA_DIR` | Path of the persistent disk, for example `/data`. Required on hosting |
| `SITE_URL` | Your address with a slash at the end, for example `https://startime.uz/` |
| `PAYME_MERCHANT_ID`, `PAYME_KEY`, `PAYME_TEST` | From Payme Business. Keep `PAYME_TEST=true` until their tests pass |
| `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY` | From your Click merchant contract |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional. New orders are sent to your Telegram |

`PORT` is set by the host. Never put these values in the code or on GitHub.

## Option A: Railway (simplest)

1. Put the `star-time` folder in a GitHub repository (private is fine).
2. In Railway: New Project, Deploy from GitHub repo, choose the repository.
   Railway finds `package.json` and runs `npm start`.
3. Add a **Volume** to the service and mount it at `/data`.
4. In Variables, add `DATA_DIR=/data`, `ADMIN_PASSWORD=...` and the others from the table above.
5. In Settings, Networking: Generate Domain. Open it and check the shop, then `/#admin`.
6. When you buy your domain, add it under Networking, Custom Domain, and create the DNS record
   Railway shows you. Then set `SITE_URL` to the new address.

Railway is a paid service (a small monthly plan). Check its current prices before you start.

## Option B: Render

1. New, Web Service, connect the GitHub repository. Runtime: Node. Start command: `npm start`.
2. Add a **Disk**, mount path `/data`. Disks need a paid instance type.
3. Add the environment variables. Set `DATA_DIR=/data`.
4. Add your custom domain in Settings.

## Option C: your own VPS (best for production in Uzbekistan)

A VPS from a local hosting company keeps customer data on servers inside Uzbekistan (see the note
on personal data below) and gives the fastest speed for local customers.

```
# on the server (Ubuntu), once
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs caddy
sudo mkdir -p /opt/star-time /var/lib/star-time
# copy the star-time folder into /opt/star-time, then create /etc/systemd/system/star-time.service:

[Unit]
Description=Star Time
After=network.target
[Service]
WorkingDirectory=/opt/star-time
ExecStart=/usr/bin/node server/server.js
Environment=PORT=8080 DATA_DIR=/var/lib/star-time ADMIN_PASSWORD=change-me SITE_URL=https://startime.uz/
Restart=always
[Install]
WantedBy=multi-user.target

sudo systemctl enable --now star-time
# /etc/caddy/Caddyfile  (Caddy gets the HTTPS certificate by itself)
startime.uz {
    reverse_proxy localhost:8080
}
sudo systemctl reload caddy
```

Docker also works anywhere: `docker build -f server/Dockerfile -t star-time .` then
`docker run -d -p 8080:8080 -v startime-data:/data -e ADMIN_PASSWORD=... star-time`.

## After it is online

1. Open `/#admin`, sign in, and replace the sample watches, photos, prices and store details.
2. Check the three languages. Fix any wording in admin, Texts (switch language first, then edit).
3. Connect Payme and Click (see README) and run their test payments.
4. Set `demo: false` in Settings ("Show the sample catalogue notes" off).
5. Back up the data folder regularly. It holds orders and everything the owner changed.

## Personal data

The shop stores names, phone numbers and addresses of customers in Uzbekistan. Uzbekistan's
personal-data law has rules on where such data may be stored, and they were changed in 2026.
Ask a local lawyer whether your hosting choice and your privacy policy meet the current rules
before you take real orders. Hosting inside Uzbekistan (Option C) is the cautious choice.
