# cauygibson.com

Personal portfolio: home, about, homelab, projects, résumé and contact pages.

**Read `docs/STANDARDS.md` first.** It holds the design, security, git and
deploy rules shared by all four sites. `docs/STANDARDS.md` and
`vaultcauy-theme.css` are **copies**; never edit them here. The master copies
are in the private vaultcauy.com repository.

> **This repository is public, and the web server serves this folder as the
> site.** Never commit server addresses, internal hostnames, paths, keys,
> tokens or anything else private, including in docs.

## Stack

Plain static files, no build step. Served by nginx straight from a git checkout.

| Path | What |
|---|---|
| `*.html` | One file per page |
| `includes/` | Shared top bar, hero, footer and lightbox, loaded into each page by `script.js` |
| `style.css` | Site styles; colours point at `vaultcauy-theme.css` |
| `script.js` | Includes, theme switch, nav highlight, photo galleries and lightbox |
| `images/` | Icons and diagrams; `images/web/` holds resized copies of large photos |
| `resume.pdf`, `manifest.json`, `favicon.ico` | As named |
| `.deploy/deploy.sh` | One-command deploy (in a dot-folder so nginx never serves it) |

New photos: add a resized copy (about 1600px max) in `images/web/` and use that
in the page, with `alt`, `width`, `height` and `loading="lazy"`.

## Working on it

```bash
python3 -m http.server 8000      # from the repository root, then open http://localhost:8000
```

Pages must be served from the root (the includes use absolute `/includes/` paths).
Check changes at desktop and 390px wide, in dark and light mode, with no
sideways scrolling.

## Deploying

On the web server, after merging to `main`:

```bash
.deploy/deploy.sh      # run from the live folder
```

It refuses to run with local edits, pulls `main`, checks the home page still
loads, and puts the previous version back if it doesn't. Nothing needs
restarting.
