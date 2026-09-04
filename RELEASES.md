# Releases — LinguaGuessr (unbranded build)

Release history for the standalone build of the game, deployed to the
Cloudflare Pages project `linguaguessr-game`, live at
**https://linguaguessr-game.pages.dev**.

This is the `neutral` branch. It carries no consulting-brand framing of any
kind; that version lives on `master` and deploys to a different project.

## 2026-09-04 — First unbranded release
- **What deployed:** https://linguaguessr-game.pages.dev — the full game, 38 languages
  and 1,851 clips, with every trace of the original demo framing removed.
- **Changed:**
  - Removed the "Hire us" button, the footer pitch, the contact email, and the
    Cloudflare Web Analytics beacon.
  - Rewrote the About page. It was a services page with the game attached; it now
    describes the project itself — the corpus, the Whisper verification pass, the stack.
  - Removed the Support/donate surface entirely, including its stylesheet block, which
    was still shipping the words "patreon" and "buy me a coffee" into the CSS bundle.
  - Bad-audio reports now POST to a same-origin Pages Function (`functions/api/report-audio.js`)
    that forwards them to the QA ingest server-side, so the private host no longer appears
    in a visitor's network tab. Endpoint and key are deploy secrets (`REPORT_ENDPOINT`,
    `REPORT_API_KEY`).
  - Swapped the basemap from CARTO `dark_all` to Esri's dark canvas. CARTO now stamps
    "API KEY REQUIRED" across every tile for keyless callers, so the map had gone visibly
    broken. **This affects `master` too and is not yet fixed there.**
  - Dropped the unreferenced `public/sentence-clips` and `public/cc-clips` trees from the
    deploy (541 MB, ~2,380 files). All audio is served from R2; these were legacy.
- **How:** `npm run build` → prune `dist/sentence-clips dist/cc-clips dist/manifest.json.bak.*`
  → `CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456
  npx wrangler pages deploy dist --project-name=linguaguessr-game --branch=main --commit-dirty=true`
  (run from the repo root so `functions/` is compiled into the deploy).
- **Verified:**
  - Live HTML, JS bundle, CSS bundle and `manifest.json` fetched and grepped: **zero** hits for
    any of the brand, handle, or personal-identity strings checked.
  - Headless Chromium: home screen and a live round both render, audio loads and plays from R2,
    the map draws with no watermark, **zero** requests to any brand domain, **zero** HTTP 4xx/5xx.
  - `POST /api/report-audio` returns `{"ok":true,"forwarded":true}` — the proxy reaches the
    ingest.
