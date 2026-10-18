# Command Center

A personal dashboard that runs entirely in the browser and installs as an app on your phone (PWA). It has five tabs:

- **Dashboard**: daily quote, joke and riddle, business metrics (MRR chart), finance goals, projects, habits with streaks
- **Personal Finance**: income, expenses (by category), investments
- **Project Tracker**: projects moving through stages from Idea to Live
- **Nutrition**: food log with daily macro targets, and workouts
- **Gas Tracker**: fill-ups, MPG, cost per mile, monthly spend

It's plain HTML, CSS and JavaScript with no build step and no backend. Charts use [Chart.js 4.5.0](https://www.chartjs.org/), which is vendored in `vendor/chart.umd.js` so the app works offline.

## Your data

- Everything is stored in your browser's `localStorage`, **on this device only**. Nothing is sent anywhere.
- The app starts empty. Use **Data → Load demo data** to try it with sample numbers.
- Use **Data → Export backup** regularly. It downloads a JSON file. **Import backup** restores it, on this device or another one.
- **Data → Clear all data** wipes everything after asking you to confirm.
- If saved data can't be read, a copy is kept in `localStorage` under `cc_v4_corrupt_<timestamp>` and you get a warning. It is not silently overwritten.

## Run locally

Service workers need `http://localhost` or HTTPS. Opening the file directly (`file://`) won't work.

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy (static hosting, HTTPS required)

There's no build step. Publish the repository root as-is. All paths are relative, so the app works at a domain root or under a sub-path such as `/Command-Center-v1/`.

**Option A: Netlify or Cloudflare Pages (works with this private repo, free tier)**

1. Create a new site from Git and pick this repository.
2. Leave the build command empty and set the publish/output directory to the repository root (`.` or `/`).
3. Deploy. `netlify.toml` / `_headers` already make sure `sw.js`, `index.html` and `manifest.json` aren't cached, so updates reach installed copies.

**Option B: GitHub Pages**

GitHub Pages on a private repository needs a paid GitHub plan. On the free plan the repo would have to be public.

1. Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
2. The site is served at `https://<user>.github.io/Command-Center-v1/`. `.nojekyll` and `404.html` are included.

### Install on a phone

- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app*.

## Releasing an update

1. Change the files.
2. **Bump `CACHE` in `sw.js`** (e.g. `cc-v5` → `cc-v6`). If you add a new file the app needs offline, add it to `ASSETS` too.
3. Deploy. Open copies show a "new version available" banner. Tapping **Reload** switches to the new version.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The whole app (markup, styles, script) |
| `sw.js` | Service worker: offline cache, network-first page loads, update flow |
| `manifest.json` | PWA manifest (name, icons, colors) |
| `icon-*.png`, `favicon.png` | App icons (`icon-maskable-*` are full-bleed for Android) |
| `vendor/chart.umd.js` | Chart.js 4.5.0 (MIT) |
| `404.html`, `.nojekyll`, `netlify.toml`, `_headers` | Static-hosting support |
