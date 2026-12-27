오늘의 문장 — GitHub Pages bundle
==================================
index.html + data/*.js (course, assignments, conversation, reading content)
+ site.webmanifest and icons (existing red/blue logo) for install/favicon.
Push ALL files to the repo root, keeping the data/ folder.
Generated from the canonical single-file app; do not edit by hand.
build-manifest.json is just file hashes, not the PWA manifest.

Progress note: browser storage is per-origin. Progress on 127.0.0.1:8765
does NOT appear on github.io automatically. Export a backup in the local
app (Backup tab), then import it on the Pages site once. Same for the
Gemini API key (Settings) and cached TTS audio (regenerates/caches again).

Local fallback: the single-file korean_sentence_builder_rebuilt.html in
the launcher folder keeps working unchanged.
