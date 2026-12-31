# AGENTS.md

Family app (PWA) and a playground for children learning to code. Code must stay readable by a beginner.

## Principles

- Minimalist all the way: no build step, no dependencies beyond Alpine.js, Tailwind and the few libraries in `vendor/`. Nothing is loaded from another site.
- No verbosity, in code or in text. Straight to the point.
- Each page is an independent micro-app in its own folder. A page may diverge from these rules when there is a reason.
- Mobile first. Functionality first, nothing in excess.
- Theme: restful, minimalist, dark print style (`core.css`). Must work in greyscale: never convey meaning by colour alone.

## Shared core (keep it tiny)

- `core.css`: theme, base element styles. Pages add Tailwind utilities on top.
- `core.js`: service worker registration, `offline`, `store`, `$store.profile`.
- `sw.js`: offline cache. A page is kept when first opened.
- Data: `store.get(key, fallback)` / `store.set(key, value)`, JSON in localStorage under the `mbx:` prefix, one key per page. The profile page downloads/restores everything.

## New page

- Folder with an `index.html`, head copied from `tuner/index.html`.
- Link on the home page. A sub-page (e.g. `chess/puzzles/`) is linked only from its parent page.
- Files loaded later by the code (data, sounds, `import()`) declared with `offline(...)`.
- What proves that the page works added to `USES` in `tests/pages.test.js`.

## Security

- The Content Security Policy is the same in every page and in `sw.js`. Never loosen it for one page.
- `vendor/`: never edit. To update, see `SECURITY.md`.
- Show text with `x-text`. `x-html` only for content made by our own code, never for what a user typed or restored.

## About page

- `about/index.html` and `README.md` say the same things: change both together.

## Tests

- `node --test` (Node 24 and Chrome, nothing to install). Opens every page, online then offline.
- `npx @biomejs/biome@2.6.12 lint --error-on-warnings`: finds likely bugs, not style.
- Both run on GitHub at each push. Run them before committing.

## Agents

- No other agent files. Docs and tooling stay minimal.
