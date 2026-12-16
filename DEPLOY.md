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

Buy a VPS with **Ubuntu 24.04** (1 GB of memory is enough to start). Then, on your own computer,
open Terminal in the `star-time` folder and run:

```
bash deploy.sh <server-ip> startime.uz
```

It asks for the server's root password once (to install a login key), sends the site, and sets
everything up: Node.js, the shop as a service that restarts by itself, Caddy with automatic HTTPS,
a firewall, and a daily copy of orders and photos. Without a domain yet, leave the domain out and
the site opens at `http://<server-ip>` for a first look.

After any change to the site, run `bash deploy.sh` again. Orders, photos and settings live outside
the site folder on the server (`/var/lib/star-time`, `/etc/star-time/env`) and are never replaced.

Point the domain at the server: in the registrar's DNS settings add two **A** records, `@` and
`www`, both with the server's IP address. HTTPS turns on by itself a few minutes later.

On the server (`ssh root@<server-ip>`):

| Command | What it does |
| --- | --- |
| `star-time password` | shows the admin password |
| `star-time settings` | opens the settings file (Payme, Click, Telegram keys), then restarts |
| `star-time logs` | shows the latest server messages |
| `star-time status` | shows whether the shop and web server are running |
| `star-time backup` | makes a copy of orders and photos now |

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
