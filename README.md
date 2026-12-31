# Moubillixyz

<!-- Same content as about/index.html: change both together. -->

A few simple tools and games in one small app: [app.moubilli.xyz](https://app.moubilli.xyz). We are a family, we built it for ourselves, and we like it. Letting you use it costs us nothing.

## Principles

- **Your attention is not the product.** Nothing is. No ads, no notifications, nothing to keep you here. Open a page, use it, leave.
- **Your data stays with you.** No account, no server of ours, no tracking. What you enter is stored in your browser, and only there: save a copy from the profile page. GitHub hosts the files and, like any web host, sees the address of the devices that download them.
- **Nothing is hidden.** The code you can read is the code that runs, without any build step. The libraries we use are included, and nothing is loaded from another site. How we protect your data, and the limits: [SECURITY.md](SECURITY.md).
- **Small.** A page is downloaded when you first open it, then works without network.
- **Easy on the eye.** Dark, plain and quiet.
- **Free.** No price, no paid version. At most a donation button one day.

## Feel free to

- **Use it.** It is a web address. Add it to your home screen and it behaves like an app.
- **Learn from it.** It is also where our children learn to code. The pages are short and independent: open one, change it, see what happens.
- **Adapt it.** Fork the project, remove what you don't need, add your own pages, and publish it for free with [GitHub Pages](https://docs.github.com/en/pages). It can become your family's app. Delete `CNAME`, or put your own domain name in it. Projects under the same `name.github.io` share their saved data: prefer a separate account or a domain name.
- **Contribute.** Fixes are welcome. For a new page, let's talk first: we keep this app small, and your own fork may be a better home for it.

## Made with AI, openly

The first version was written by hand. Since December 2026, nearly all the code has been written by an AI agent, Claude Code. The texts too, including this one.

A person decides what gets built, uses it, and asks for changes until it is right. The commits written with AI say so.

We know that many people distrust AI-made software, often with good reason. So don't take our word for it: the code is short and public, automated tests open every page, and most of the app was made because one of us needed it.

AI can still be wrong, and so can we. If you find a mistake, [tell us](https://github.com/moubillixyz/moubillixyz.github.io/issues).

There is no AI inside the app, and nothing you enter is sent to one. The chess coach is Stockfish, a chess engine that runs on your device.

## For developers

HTML, CSS and JavaScript, with [Alpine.js](https://alpinejs.dev/) and [Tailwind CSS](https://tailwindcss.com/). The rules of the project are in [AGENTS.md](AGENTS.md).

- Run: `python3 -m http.server 8000`
- Test: `node --test` (Node 24 and Chrome, nothing to install)
- Look for likely bugs: `npx @biomejs/biome@2.6.12 lint`

## Licence

[GPL-3.0](LICENSE). The work of others we rely on: [CREDITS.md](CREDITS.md).
