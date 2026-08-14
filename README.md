# Downloader BD

A private, personal-use video downloader for **YouTube** and **Facebook**,
built with pure HTML5, CSS3, and vanilla JavaScript — no frameworks, no
build tools, no login, no data storage. Powered by the [Cobalt](https://github.com/imputnet/cobalt)
API. Designed to be hosted on GitHub Pages for a small private group.

by Aminul Islam Apon @ Bangladesh

---

## Status: Feature-complete (Phase 0–8)

- [x] Phase 0 — Shell, theme architecture, folder skeleton
- [x] Phase 1 — Full static UI (hero, fetch card, result card)
- [x] Phase 2 — URL validation & platform detection
- [x] Phase 3 — Cobalt API communication layer
- [x] Phase 4 — Full download flow (loading, results, progress, errors)
- [x] Phase 5 — Video quality selector (144p–4K)
- [x] Phase 6 — PWA: service worker, offline page, install banner
- [x] Phase 7 — Accessibility & performance polish
- [x] Phase 8 — Documentation & deployment guide

---

## 1. One-time setup: configure your Cobalt endpoint

This is the **only manual configuration step**. Open `js/api.js` and find
this line near the top:

```js
const COBALT_ENDPOINT = "https://dog.kittycat.boo"; // e.g. "https://your-instance.example.com"
```

Replace the URL with a Cobalt API instance you trust. Two options:

1. **Use a community instance** (fastest way to get started) — browse
   [cobalt.directory](https://cobalt.directory) or
   [instances.cobalt.best](https://instances.cobalt.best) and pick one
   that's online, supports YouTube + Facebook, and has CORS enabled.
2. **Self-host your own instance** (most reliable long-term — community
   instances can go offline or rate-limit at any time, and YouTube
   specifically needs a properly configured session/cookie setup to
   keep working) — see
   [Cobalt's self-hosting guide](https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md).

> **Note on reliability:** YouTube actively bot-detects automated
> requests. This is a server-side limitation of the Cobalt instance you
> point at, not something this app's code can fix. If downloads start
> failing, it usually means your configured instance has been
> rate-limited or blocked — try a different instance, or self-host.

---

## 2. Preview locally

Because this app uses a real service worker (for offline support), it
needs to be served over `http://` or `https://` — opening `index.html`
directly via `file://` will work for basic browsing, but the service
worker and install banner will not activate under `file://`.

The simplest way to serve it locally:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## 3. Deploy to GitHub Pages

1. **Create a GitHub repository** (if you haven't already) and push this
   whole `downloader-bd/` folder to it:
   ```bash
   git init
   git add .
   git commit -m "Downloader BD — initial deploy"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In your repository on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a
   branch**.
4. Under **Branch**, choose `main` and folder `/ (root)`, then **Save**.
5. Wait 1–2 minutes. GitHub will give you a live URL, typically:
   `https://<your-username>.github.io/<your-repo>/`
6. Open that URL — the app should load, and on Chrome/Edge (desktop or
   Android) you should see the "Install Downloader BD" banner appear
   after a few seconds.

**Updating after the first deploy:** any time you change files, just
commit and push again —

```bash
git add .
git commit -m "Update: <what changed>"
git push
```

GitHub Pages redeploys automatically within a minute or two.

> Because `service-worker.js` caches the app shell, people who already
> installed the app may see the OLD version for a bit after you push an
> update — the cache-busting logic in `service-worker.js` (the
> `CACHE_VERSION` constant) will pick up the new files on their next
> visit once the old cache is cleared. If you want to force an update
> to show up immediately for everyone, bump `CACHE_VERSION` in
> `service-worker.js` when you deploy a meaningful change.

---

## 4. Installing the app (for your group)

Once deployed, anyone visiting the site on Chrome, Edge, or most Android
browsers will see a custom **"Install Downloader BD"** banner slide up
from the bottom after a few seconds. Tapping **Install** adds it as a
standalone app (its own icon, opens without browser chrome).

On iOS Safari, there's no automatic install prompt (Apple doesn't
support `beforeinstallprompt`) — instructions there are: open the site,
tap the Share icon, then **Add to Home Screen**.

---

## Folder structure

```
downloader-bd/
├── index.html               Main page markup
├── manifest.json            PWA manifest (name, icons, theme color)
├── service-worker.js        Offline caching (app shell + offline fallback)
├── offline.html             Shown when offline and a page isn't cached
├── css/
│   ├── theme.css            Design tokens: colors, fonts, light/dark vars
│   ├── style.css            Component styles (layout, buttons, cards)
│   └── responsive.css       Breakpoints
├── js/
│   ├── app.js                Boots the app, wires up theme + events
│   ├── api.js                 Talks to the Cobalt API (COBALT_ENDPOINT here)
│   ├── downloader.js          Orchestrates the fetch → download flow
│   ├── validator.js           URL validation + platform detection
│   ├── ui.js                  All DOM rendering / UI state changes
│   ├── utils.js                Shared helper functions
│   └── pwa.js                  Service worker registration + install banner
├── assets/
│   ├── icons/                App icon (SVG)
│   └── images/
└── README.md                  This file
```

---

## Design system reference

| Token | Value |
|---|---|
| App name | Downloader BD |
| Primary color (Cobalt blue) | `#1E4FD8` |
| Headings font | Poppins |
| Body font | Inter |
| Technical/mono font | JetBrains Mono |
| Supported platforms | YouTube, Facebook |
| UI language | English only |

---

## Scope (intentionally out of bounds)

This is a small private-group tool, kept deliberately minimal:

- No login / accounts
- No server-side storage or database (Supabase, etc.)
- No Instagram, TikTok, X/Twitter, or Reddit support
- No build tools or JS frameworks — pure HTML/CSS/JS by design

---

## Credits

Built by **Aminul Islam Apon** @ Bangladesh, for a small private group of
friends. Powered by the open-source [Cobalt](https://github.com/imputnet/cobalt)
project.
