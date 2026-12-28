# Architecture

Source is this repo: edit css/js/data directly, no build step.
Classic scripts share globals; keep the load order in index.html
(theme, core, app, data, learning, grammar-schedule, b1-tools, ui, vocab).
CSS cascade order: base, features, theme-panels, ui-polish.
localStorage keys and backup format are stable; do not rename.
Progress saves are debounced 80ms with pagehide/hidden/collect flush.
