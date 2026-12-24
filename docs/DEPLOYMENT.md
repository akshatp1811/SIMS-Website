# Putting the website online

One Node.js program serves the website, the CMS and the uploaded images. There is no separate database server.

## What the host must provide

| Need | Detail |
|---|---|
| Node.js | 22.16 or newer |
| Process | Always running, **one instance only**. Published content is cached in memory, so two copies would show different content |
| Storage | A persistent folder outside the code, for the SQLite database and images |
| Install | `npm ci` |
| Build | `npm run build` |
| Start | `npm start`, or entry file `server/src/index.js` |
| Health check | `GET /health` returns `{"ok":true}` |

Hosts that erase their disk on each deploy (Vercel, Netlify, or Render and Railway without an attached disk) are not suitable: CMS changes and uploads would be lost.

## Environment variables

[`.env.example`](../.env.example) lists all of them. Required in production: `NODE_ENV=production`, `PUBLIC_URL`, `DATA_DIR`. The server refuses to start without the last two. `SETUP_TOKEN` is needed once, to create the first account. Set `TRUST_PROXY=1` behind one proxy, which covers the setups below.

Keep these values in the hosting panel or in `.env` on the server, never in the repository.

## Option A: Hostinger Node.js web app

Panel names and plan availability change, so check your plan in hPanel first. Hostinger's own steps: <https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/>.

1. Push the repository to GitHub.
2. In hPanel, add a Node.js web app and import the repository, branch `main`.
3. Settings: Node.js 22 or newer, build command `npm run build`, entry file `server/src/index.js`. If a framework is asked for, choose "Other". Leave the output directory empty if allowed.
4. Create the data folder in your account's home folder, outside the website and build folders, for example `/home/u123456789/hospital-website-data`. Deployments replace the code folders, so data kept inside them is lost.
5. Add the environment variables. `DATA_DIR` must be the full path; `$HOME` is not expanded. Do not set `PORT`; the host provides it.
6. Deploy, then open the temporary address and check `/health`.
7. **Prove that storage persists before entering real content:** create the first account, change a heading, upload an image, redeploy, and confirm that all three are still there.

## Option B: your own server (VPS) with Docker

`docker-compose.yml` runs the website and Caddy, which obtains and renews the HTTPS certificate.

1. Install Docker with the Compose plugin. Open ports 80 and 443 in the firewall.
2. Point the domain at the server (next section). The certificate cannot be issued before that.
3. Clone the repository on the server and create `.env` beside `docker-compose.yml`:

   ```
   SITE_DOMAIN=example.com
   SETUP_TOKEN=<64 random characters>
   ```

4. Run `docker compose up -d --build`.

To update: `git pull`, then `docker compose up -d --build`. Content stays in the `site_data` volume. Never run `docker compose down -v`; `-v` deletes the content.

## Connect the GoDaddy domain

These steps apply when the domain uses GoDaddy's nameservers. If it uses others, make the same changes at that provider.

1. Add the domain to the website in the hosting panel and note the **IP address** it gives (for a VPS, the server's IP).
2. In GoDaddy open **My Products > the domain > DNS**. Take a screenshot of the existing records first.
3. Edit the records:

   | Type | Name | Value |
   |---|---|---|
   | A | `@` | the host's IP address |
   | CNAME | `www` | `@` |

4. Delete any other A or AAAA record named `@`, such as "Parked", and turn off domain forwarding.
5. **Leave MX and TXT records alone.** They run the hospital's email. For the same reason, do not switch nameservers unless every email record is copied across first.
6. Changes usually appear within an hour and can take up to 48 hours. Check with `nslookup example.com`.
7. Set `PUBLIC_URL` to the final address, for example `https://www.example.com`, and restart. It is used for sitemap and sharing links, and it makes the CMS sign-in cookie secure.

GoDaddy help: <https://www.godaddy.com/help/a-19239>

## HTTPS

- **Hostinger:** open the website's SSL section, install the certificate once DNS has moved, and turn on "Force HTTPS".
- **Docker:** automatic. If it fails, check DNS and ports 80 and 443, then read `docker compose logs caddy`.

`PUBLIC_URL` must start with `https://`. Browsers then remember to use HTTPS for a year, so keep the certificate active.

## First account

1. Set `SETUP_TOKEN` to a random value and start the site.
2. Open `/admin` and create the owner account with that code.
3. Remove `SETUP_TOKEN` and restart. It stops working once an account exists, but there is no reason to keep it.

Forgotten password: another owner can set a new one under Team, or run `npm run admin:create` on the server (Docker: `docker compose exec web npm run admin:create`).

## Backups

`npm run backup` is safe while the site is running. It writes a dated copy of the database and images to `DATA_DIR/backups`, or to `BACKUP_DIR`. Schedule it daily with cron and copy the result to another machine. Old copies are not removed automatically. Backups contain patient enquiries, so store them privately.

```
0 2 * * * cd /path/to/site && npm run backup
0 2 * * * cd /path/to/site && docker compose exec -T web npm run backup
```

To restore: stop the site, move the current `content.sqlite`, `content.sqlite-wal`, `content.sqlite-shm` and `media` aside, copy in `content.sqlite` and `media` from the backup, and start the site.

## Launch checklist

1. In the CMS, replace the hospital name, phone numbers, email, address and map under Site settings.
2. Replace the placeholder photographs, and add real doctors with verified qualifications.
3. Have a doctor review the medical text, and a legal adviser the privacy and terms pages.
4. Send a test enquiry and confirm that it appears in the CMS inbox. Decide who checks it each day.
5. Set **Site settings > Launch > Website status** to Live. Until then the site shows sample labels and asks search engines to stay away.
6. Submit `https://www.example.com/sitemap.xml` in Google Search Console.

## Static preview on GitHub Pages

A temporary copy of the public pages, without the CMS, forms or search. It shows the content published on this computer; repeat these steps after changes.

1. `npm run build && npm run export:static` writes `dist-static/`. Set `SITE_URL` first if the address is not `https://akshatp1811.github.io/SIMS-Website`.
2. Push the contents of `dist-static/` to the `gh-pages` branch.
3. On GitHub: Settings > Pages > Deploy from a branch > `gh-pages`, `/ (root)`. A private repository needs a paid GitHub plan for this.
