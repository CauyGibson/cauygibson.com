# Shared standards for Cauy's sites

These rules apply to all four apps. Each repository holds an identical copy of
this file; the **master copy is `docs/STANDARDS.md` in `CauyGibson/vaultcauy.com`**.
Change it there, then run `scripts/sync-shared.sh` in that repo to copy it into the
others (see [Keeping shared files in sync](#keeping-shared-files-in-sync)).

Each repository also has an `AGENTS.md` with the details specific to that app
(stack, how to test, how to deploy). Read both before changing anything.

| App | Repository | What it is |
|---|---|---|
| VaultCauy | `CauyGibson/vaultcauy.com` (private) | Home-server portal: dashboard, game servers, requests, manga |
| Job Vault | `CauyGibson/JobVault` (private) | Job search workspace: Next.js website + Python workers |
| cauygibson.com | `CauyGibson/cauygibson.com` (**public**) | Portfolio: static HTML/CSS/JS served by nginx |
| Homelab Watchdog | `CauyGibson/Pi-Homelab-Watchdog` (private) | Raspberry Pi status screen + admin page (Python) |

> **cauygibson.com is public**, and nginx serves that repository's folder.
> Never put server addresses, internal hostnames, paths, keys or tokens in it,
> including in this file. Server details live in `docs/SERVERS.md` in the
> private vaultcauy.com repository.

---

## Target versions

Pin **exact** versions (no `^` or `~`) so a reinstall can't change anything.
Upgrade VaultCauy and Job Vault **together**, to the same versions, and update
this table in the same change.

| Component | Version | Used by |
|---|---|---|
| Node.js | 22 (`node:22-alpine`, `node:22-bookworm-slim`) | VaultCauy, Job Vault |
| Next.js | 16.4.6 | VaultCauy, Job Vault |
| React / React DOM | 19.3.0 | VaultCauy, Job Vault |
| NextAuth (`next-auth`) | 5.0.0-beta.32 | VaultCauy, Job Vault |
| TypeScript | 5.9.3 | VaultCauy, Job Vault |
| `@types/node` / `@types/react` / `@types/react-dom` | 20.19.43 / 19.3.0 / 19.3.0 | VaultCauy, Job Vault |
| PostgreSQL | 17 (`postgres:17-alpine`) | VaultCauy, Job Vault |
| Python | the host's Python 3 (no extra frameworks) | Job Vault workers, Watchdog |

Languages are chosen per job, not unified: Next.js/TypeScript for the two web
apps, Python for Job Vault's workers and the Pi, plain static files for the
portfolio. Don't rewrite one into another without a concrete reason.

## Design

All four sites share one look, defined in **`vaultcauy-theme.css`** (master copy:
`app/vaultcauy-theme.css` in vaultcauy.com; synced like this file).

- **Colours**: use the shared `--vc-*` tokens (or the site's own names that point
  at them). Never hard-code a colour in a component. Add a new token to the shared
  theme rather than inventing a one-off.
- **Light and dark**: dark is the default; light follows the device setting.
  Every site has a **System / Light / Dark** switch that sets `data-theme` on
  `<html>` (Job Vault: `data-jv-theme`), saves the choice in the browser, and
  applies it before first paint. Check every change in both modes.
- **Font**: Arial / Helvetica (`--vc-font`). No web-font downloads.
- **Components**: sticky 64px top bar; welcome card with the uppercase "eyebrow"
  label; cards with `--vc-radius-card` corners; light primary button in dark mode
  (dark in light mode); outlined secondary buttons.
- **Status colours**: `--vc-status-up` / `-down` / `-warn`. Never rely on colour
  alone; add a label or `aria-label`.

## Accessibility and phone layout

- Text contrast at least **4.5:1** against its background, in both themes.
- Visible keyboard focus (`:focus-visible` outline) on everything clickable.
- Every image has `alt` text (`alt=""` only when purely decorative); icon-only
  links and buttons have an `aria-label`.
- Form fields have labels.
- Pages work at **390px wide** with no sideways scrolling, and include the
  viewport meta tag.
- Images: serve resized web copies (about 1600px max), with `width`/`height` and
  `loading="lazy"`.

## Code

- **Web apps are TypeScript** with `"strict": true` in both Next.js apps. Keep it
  on: declare types (from Prisma's generated types where the data comes from the
  database) rather than using `any`. Don't add new `.js` files to either app.
- **No backup copies in the repo or on the servers** (`*.bak`, `*.before-*`,
  `*.backup-*`, `old.*`). Git history is the backup.
- Delete unused files and code rather than leaving them "just in case".
- Keep `.gitignore` covering `.env*`, `secrets/`, keys, `node_modules/`, `.next/`
  and build caches.

## Secrets and security

- Secrets come from environment variables or `/run/secrets/*` files, never from
  the code. Never commit `.env`, keys, tokens or passwords. If one is committed,
  treat it as leaked: rotate it, then remove it.
- Admin tools (proxy manager, DNS, downloaders, Proxmox, TrueNAS) are **never
  public**: in Nginx Proxy Manager they use the "Internal Only" access list or
  sit behind Authentik.
- nginx must refuse hidden files (`location ~ /\.(?!well-known) { deny all; }`)
  wherever a repository folder is served directly.
- Unused proxy hosts and DNS names are removed, not left pointing at nothing.

## Sign-in (Authentik + NextAuth)

- All sign-in goes through **Authentik** at `auth.vaultcauy.com`.
- The app's **Sign in** button calls NextAuth's `signIn("authentik")` directly.
  Never send people to NextAuth's built-in `/api/auth/signin` page: Chrome flagged
  it as phishing. Set `pages: { signIn: "/" }` so that URL redirects home.
- Each app's session cookie has a **unique name**. VaultCauy's is shared across
  `*.vaultcauy.com` (`__Secure-vaultcauy.session-token`); others stay host-only.
- Authentik's login page carries the VaultCauy branding and title.

## Git workflow

- `main` is what's live. Never commit straight to `main` and never force-push it.
- Work on a branch named `review/<topic>`, open a pull request, merge on GitHub.
- One topic per pull request, in small commits with clear messages.
- The live servers are git checkouts of `main`. **Never edit files on a server**;
  change the repository and deploy. The deploy scripts refuse to run when the
  live folder has local edits.

## Deploying

- Each app deploys with its own script (see that repo's `AGENTS.md`). The script
  pulls `main`, rebuilds only what changed, checks the site answers, and rolls
  back automatically if it doesn't.
- **Deploy scripts never touch a database.** Migrations are written, reviewed and
  applied by hand, after a backup.
- Before merging: the app builds and type-checks; pages checked at desktop and
  390px, in dark and light mode; no secrets in the diff.

## Rules for AI agents and helpers

- Follow this file and the repo's `AGENTS.md`.
- Never connect to, migrate or change a database, its schema or data files.
- Never deploy, push to `main`, merge, or change repository or server settings
  without the owner's explicit OK.
- Don't delete files, branches or data unless asked; list candidates instead.
- Never print or copy secrets; report their location only.
- Say what was tested and what wasn't. Don't claim something works without
  having seen it work.

## Keeping shared files in sync

Two files are shared by all four repositories:

| File | Master copy (vaultcauy.com) | Copy location in the others |
|---|---|---|
| Theme | `app/vaultcauy-theme.css` | Job Vault `web/src/app/`, cauygibson.com and Watchdog repo root |
| Standards | `docs/STANDARDS.md` | `docs/STANDARDS.md` |

To change either:

1. Edit the master copy in vaultcauy.com.
2. Run `scripts/sync-shared.sh <JobVault> <cauygibson.com> <Pi-Homelab-Watchdog>`
   with the paths of local checkouts (`--check` only reports which are out of date).
3. Commit each repository on a `review/<topic>` branch and open pull requests.
