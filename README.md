# wired.rs

The website of **Wired Layer Co.**, a one-person software studio in Curitiba.

The page is one print. Scrolling separates its plates and puts them back. Cobalt, warm paper
and near-black ink, lowercase type, and a Serial Experiments Lain undertow.

Static HTML, CSS and JavaScript: no build step, no framework, no CDN, no runtime dependencies.

## Run locally

```bash
uv run python -m http.server 3320
```

Open `http://localhost:3320`.

## Structure

```
index.html            markup, metadata and the pre-paint language script
css/base.css          tokens, header and menu, the picture, method
css/sections.css      standard, manifesto, contact, footer
css/protocol.css      protocol 7
js/i18n.js            EN and PT dictionaries and the language switch
js/core.js            helpers, the scroll loop and anchor positions
js/*.js               one file per part of the page
assets/               images, fonts and the art direction notes
Dockerfile            nginx serving the repository as it is
```

## Behaviour

- **Language**: English by default, Portuguese through the `en` / `pt` switch. The choice is
  kept in `localStorage` under `wired-rs:lang`. Both dictionaries in `js/i18n.js` must hold
  the same keys.
- **Motion**: with `prefers-reduced-motion` or without JavaScript the page is a composed
  static document.
- **Scroll loop**: it sleeps when nothing moves. A scene that animates returns `true` from
  `draw`, and anything that changes what a scene reads calls `WIRED.wake()`.
- **Anchors**: `method`, `standard`, `manifesto` and `contact`. A scene declares where a
  section is settled with `WIRED.anchor(id, fn)`. Links to the previous Portuguese anchors
  are redirected.
- **Protocol 7**: type `lain`, or use the line "you are connected". Esc, a click or the
  button returns.

## Deploy

A push to `main` (Markdown-only changes excluded) runs `.github/workflows/deploy.yml`:

1. GitHub Actions builds the container image from the `Dockerfile`.
2. The image is pushed to GitHub Container Registry, tagged `latest` and with the commit SHA.
3. The workflow asks Coolify to deploy it.

The workflow reads the `GHCR_TOKEN` and `COOLIFY_TOKEN` repository secrets.

## License

© Wired Layer Co. All rights reserved.
