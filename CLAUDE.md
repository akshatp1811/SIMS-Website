# SIMS Website

Goal: production-quality changes with minimal context use. Never trade correctness or security for tokens.

## Project state

Website and CMS for Siddhast Institute of Medical Sciences (SIMS), a multi-speciality hospital. Setup and commands: `README.md`. Hosting: `docs/DEPLOYMENT.md`. Staff guide: `docs/CMS_GUIDE.md`.

- **Stack:** Node >=22.16, plain JS (ESM), one `package.json`. Fastify 5, better-sqlite3, sharp, React 19, Vite 8.
- **Schema first:** `shared/schema.js` defines every content type, field and page section. It drives CMS forms, validation, reference checks and media-usage checks. New fields start there; a new section also needs a renderer in `site/components/Blocks.jsx`.
- **Website** (`site/`, entry `entry.jsx`, routes `routes.jsx`): React rendered on the server only. Browser JS is `site/client/main.js`; pages must work without it. Styles: `site/styles/site.css`.
- **CMS** (`admin/src/`, entry `main.jsx`): React app at `/admin`.
- **Server** (`server/src/`, entry `index.js`): `app.js` public routes, `admin-api.js` CMS API under `/api/admin`, `content.js` drafts and publishing, `media.js` images, `auth.js`, `db.js` tables.
- **Data:** SQLite and media in `DATA_DIR` (`.data/` in development, never committed). Documents are JSON with separate `draft` and `published`, a version for conflict detection, and 25 revisions. `seed/` fills an empty database only.
- **Auth:** scrypt passwords, HttpOnly session cookie, CSRF header, origin check, rate limits. Roles: owner (also manages the team) and editor. First owner: from this computer in development, with `SETUP_TOKEN` in production.
- **API:** errors are `{ error, details? }`, thrown as `ContentError(status, message)`. Rich text always goes through `shared/html.js`.

Decisions:

- One process only: published content is cached in memory.
- Never invent hospital facts. Unverified items carry `sample: true`, are labelled during setup and hidden when `siteMode` is `live`. `{hospital}` in text becomes the hospital name.
- No patient accounts. Enquiries are stored in the CMS; no email is sent.
- Design: follow the approved layout. Keep its amount of content per page and its exact colours (the tokens at the top of `site/styles/site.css`); add no new ones. Bordered cards, pill buttons, icon tiles, two-tone headings.
- Page sections can carry `sample: true` too: labelled during setup, hidden when live.
- `npm run export:static` writes a static preview for GitHub Pages (`docs/DEPLOYMENT.md`). `offline` in the site context leaves out forms and search there.
- Run `npm run build` before `npm start` or `npm test`; the server serves `dist/`.

## Repository

- Root: this folder. Remote: `origin` (`akshatp1811/SIMS-Website`), default branch `main`.
- Run git only from inside this folder. The user's home directory is also a git repository with an unrelated remote, so git commands run from the parent folder act on the home directory.

## Finding code

Use the cheapest tool that answers the question:

1. Graphify, once installed and a graph exists: architecture, relationships and dependencies.
   - Not installed yet. Ask the user before installing it. The official PyPI package is `graphifyy` (double y); the command is `graphify`.
   - Use targeted queries. Do not load the whole graph or report.
   - Reuse the existing graph and update it incrementally when relationships change. Do not rebuild it unnecessarily.
   - It is a navigation aid. Confirm against the source before editing.
2. `rg` for text and symbols, Glob for file names.
3. LSP or Serena, if available, for definitions and references.
4. `git diff` and `git log` for what changed.
5. Context7, if available, only for external library documentation.

Do not add MCP servers or tools without weighing their context cost and getting approval.

## Context use

- Read only relevant files, by symbol or line range. Do not reread unchanged files.
- Bound search results and command output. No recursive dumps.
- Skip lockfiles, generated files, build output, dependencies, logs and large JSON unless the task needs them.
- Use subagents only when they clearly save context, never for simple tasks.
- Save key implementation decisions before context is compacted.

## Workflow

1. Understand the outcome; check the graph and docs if relevant.
2. Find the smallest relevant set of files, then read the source and affected dependencies.
3. Make the smallest complete, maintainable change. Go straight to it when the request is clear.
4. Review the diff.
5. Validate only as the risk requires.
6. Update this file, docs and the graph only if they are now out of date.

No unrelated refactoring, formatting, dependency upgrades or architectural changes.

## Validation

- Do not run tests, builds, lint or type checks after every change, or the full suite unless asked or the risk justifies it.
- Styling, text, layout and minor edits: check the source only. Avoid unnecessary browser checks and screenshots.
- Complex logic, authentication, database or high-risk changes: run targeted checks.
- Create test files only when asked or when a critical change needs them.
- Do not repeat a check without a reason. Stop once confidence is sufficient.

## Code quality and security

- Follow existing conventions and reuse existing components, utilities, hooks and services.
- Avoid duplicate implementations and unnecessary abstractions. Keep backward compatibility where practical.
- Validate inputs, handle errors, and preserve authentication, authorization and data access boundaries.
- Never expose secrets, credentials, environment variables or user data.

## Needs explicit approval

Commits, pushes, deploys, destructive operations, new dependencies, global settings changes and external services.

## Replies

A brief summary and, when useful, the files modified. Leave out routine test results, validation reports, remaining-issue or blocker sections, unsolicited suggestions, and code already written to the repository. Interrupt only for essential information, authorization or a critical decision.
