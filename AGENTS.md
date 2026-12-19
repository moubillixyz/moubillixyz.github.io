# AGENTS.md

Family app (PWA) and a playground for children learning to code. Code must stay readable by a beginner.

## Principles

- Minimalist all the way: no build step, no dependencies beyond Alpine.js and Tailwind from a CDN.
- No verbosity, in code or in text. Straight to the point.
- Each page is an independent micro-app in its own folder. A page may diverge from these rules when there is a reason.
- Mobile first. Functionality first, nothing in excess.
- Theme: restful, minimalist, dark print style (`core.css`). Must work in greyscale: never convey meaning by colour alone.

## Shared core (keep it tiny)

- `core.css`: theme, base element styles. Pages add Tailwind utilities on top.
- `core.js`: service worker registration, `store`, `$store.profile`.
- `sw.js`: offline cache.
- Data: `store.get(key, fallback)` / `store.set(key, value)`, JSON in localStorage under the `mbx:` prefix, one key per page. The profile page downloads/restores everything.

## New page

- Folder with an `index.html`, head copied from `tuner/index.html`.
- Link on the home page. A sub-page (e.g. `chess/puzzles/`) is linked only from its parent page.
- Files added to `PRECACHE` in `sw.js`, and `CACHE` version bumped.

## Agents

- No other agent files, docs or tooling.
