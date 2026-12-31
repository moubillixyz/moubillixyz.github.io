# Security

The safest data is the data we never receive: there is no account and no server of ours. What you enter stays in your browser.

## What protects you

- **Nothing from other sites.** Libraries are in the repository, at fixed versions. A test compares each one with its recorded fingerprint (`vendor/SHA256SUMS`).
- **Nothing to other sites.** Every page tells the browser to load and contact only our own files (a Content Security Policy). A library turned hostile cannot simply send your data away. A test plays the attacker and checks it.
- **Small and readable.** No build step: what you read is what runs.
- **Few tools.** The tests need no package. On GitHub, actions are pinned to exact commits and can only read the code.

## What does not

- Hostile code inside the app could still read your data, and send you to another address with that data in it. No browser setting prevents this: careful review of every change does.
- All pages share the same storage: a page can read the data of the others.
- Data is not encrypted on your device. Anyone who can use your browser can read it, and so can anyone who has your backup file.
- Projects published under the same `name.github.io` share their storage too. For your own copy, use a separate GitHub account or your own domain name.
- We rely on GitHub, which hosts the app.

## Updating a library

One library per commit. Take the file from its npm package, compare it with the previous one, then run `sha256sum vendor/*.js chess/engine/*.{js,wasm} > vendor/SHA256SUMS` and update `CREDITS.md`.

## Report a problem

Use "Report a vulnerability" in the [Security tab](https://github.com/moubillixyz/moubillixyz.github.io/security) rather than a public issue.
