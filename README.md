# 오늘의 문장

Personal Korean-learning app (A2, aiming B1/B2). Static, offline-first,
no build step: open `index.html` via any static host or GitHub Pages.

## Layout
- `index.html` — markup, relative links only (Pages subpath safe)
- `css/` — 4 files: base, features, theme-panels, ui-polish
- `js/` — 8 classic scripts: theme, core, app, learning,
  grammar-schedule, b1-tools, ui, vocab (load order in index.html)
- `data/` — split content data (course, assignments, conversation, reading)
- `icons/` — logo/favicon/PWA icons; `site.webmanifest` at root
- `docs/` — architecture notes

## Notes
- No modules/bundler/minification; files are readable and cache-busted
  with `?v=` hashes in index.html.
- Progress lives in browser localStorage (per origin) and optional
  cloud sync; export a backup before switching origins/devices.
- Korean audio uses the device built-in voice by default.
