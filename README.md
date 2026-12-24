# Siddhast Institute of Medical Sciences: website and CMS

The hospital website, with its own content management system.

- Website: `/`
- CMS: `/admin`

## Run it on this computer

Needs Node.js 22.16 or newer.

```
npm install
npm run build
npm start
```

Open http://localhost:4000, and http://localhost:4000/admin to create the first CMS account. Content is kept in `.data/`. For development, `npm run dev` rebuilds when files change.

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Build the website and CMS into `dist/` |
| `npm start` | Start the server (reads `.env` when present) |
| `npm run dev` | Build and restart on every change |
| `npm test` | Run the server tests on a temporary database |
| `npm run admin:create` | Create an owner, or reset a forgotten password |
| `npm run backup` | Copy the database and images to a dated folder |

## Guides

- [Putting the website online](docs/DEPLOYMENT.md): hosting, GoDaddy domain, HTTPS, backups
- [Using the CMS](docs/CMS_GUIDE.md): for hospital staff
