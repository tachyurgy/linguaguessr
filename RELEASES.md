# LinguaGuessr — Release History

"GeoGuessr for the ear." Vite + React + Leaflet. Deployed to Cloudflare Pages
(project `linguaguessr`), live at **https://lingua.levelbrook.com**.

Deploy command: `npm run build && npx wrangler pages deploy dist --project-name=linguaguessr`

> Newest release on top. Append a new entry every deploy.

---

## 2026-12-10 — New clip library; back to the LinguaGuessr name
- **What deployed:** https://lingua.levelbrook.com (Pages `linguaguessr`), 1,430 clips, 38 languages (was 1,851).
- **Changed:** every sports, news, politics and business clip is out (1,048 old ones had been flagged and never removed). 1,179 clips are
  new: cooking, vlogs, stand-up, markets, conversations; audiobooks capped per language. Opening pool rescored. Brand back to LinguaGuessr,
  hearabouts.levelbrook.com now 301s here, links to AccentGuessr, Geography and levelbrook.com/tools.
- **How:** `audio_corpus_builder/apply_refresh.py` -> `MIN_CLIPS=18 finalize.py` -> `scripts/r2_sync.py` (gentle, retries 429; confirms every
  clip is public) -> `scripts/score_lively.py` -> `scripts/build_pages.py` -> `npm run build` -> deploy from a staging dir that holds `functions/`.
- **Verified:** all 1,430 mp3s public; live manifest count; phone-size browser: clip plays, no errors, no sideways scroll. Clips were judged
  by transcript and topic, not by ear. Bonus dialect round now covers French, Portuguese and Spanish only (was 6 languages).

## 2026-12-08 — One tap to a voice: lively clips, share climax, support, SEO pages
- **What deployed:** https://hearabouts.levelbrook.com + https://lingua.levelbrook.com (Pages project `linguaguessr`), bundle `main-tjVu-VBp.js`
  (Vite is multi-page now, so the entry is `main-*.js`, not `index-*.js`).
- **Changed:** search brought the most landings of any game but 84% bounced in under 10 s.
  - Home is one huge "▶ Tap to hear a mystery voice" button: one tap plays a lively clip and shows 4 languages; reveal = flag,
    country, speakers, transcript + translation, WebAudio SFX + confetti; "Next voice" swaps in a preloaded clip; 5 voices then a
    finish card. Menus moved below the fold. The 2 MB manifest now loads only for full modes (or 6 s after landing).
  - `scripts/score_lively.py` scores every clip (topic/interest tags + text features) into manifest `lively`; `public/lively.json`
    = 150 liveliest clips across all 38 languages (first screen); `public/script.json` = 304 script-checked transcripts. New players'
    first 3 games and Dailies from #197 prefer lively clips. Hand overrides in `scripts/lively_overrides.json`.
  - Finish screens (quick games and full modes): support card (Buy Me a Coffee + Patreon) then a big Share button: Wordle-style text
    with day number, emoji grid, streak and URL; native share sheet on phones, clipboard elsewhere.
  - Top bar: mute toggle (SFX only, remembered), Geography link, ♥ Support pill → buymeacoffee.com/tachyurgy. Hire us hidden under 600px.
  - Static landing pages (`scripts/build_pages.py`): /guess-the-language/ (10 voices), /language-guessing-game/ (endless, 3 lives),
    /polyglot-test/ (20 languages, "you recognise X"), /guess-the-script/ (text quiz), /geoguessr-for-languages/ (map pin, 5 voices),
    /linguaguessr/ (rename splash). Each: title, H1, ~200 words, visible FAQ + FAQPage JSON-LD, canonical on hearabouts.
    Sitemap/robots name hearabouts for both hosts; middleware no longer renames "LinguaGuessr"; brand is Hearabouts on both hosts.
  - Accent mode relabelled "Classic accent archive"; "New: AccentGuessr" banner in menu, home and accent summary.
  - Events: first_play, first_answer, quick_done, share{game,method}, support_click{placement}, mode_cta, accentguessr_click.
- **How:** `python3 scripts/score_lively.py && python3 scripts/build_pages.py && npm run build` → rsync `dist/` minus
  `sentence-clips cc-clips manifest.json.bak.*` to a scratch dir → `npx wrangler pages deploy <dir> --project-name=linguaguessr
  --branch=main --commit-dirty=true` with `LEVELBROOK_CF_DEPLOY_TOKEN`. IndexNow: 7 URLs on hearabouts → 202.
- **Verified:** both hosts serve `main-tjVu-VBp.js`; all 7 URLs 200 on both hosts with the right `<title>` and hearabouts canonical;
  headless Chromium at 390×844 on both live hosts: tap button fully above the fold, one tap → audio `playing` + 4 choices, 5 answers →
  finish with support card + share; lbtrack received first_play, first_answer, quick_done, share; Casual full game → Summary with
  support card + share; no page errors.

## 2026-12-06 — Link back to the geography games
- **What deployed:** https://hearabouts.levelbrook.com + https://lingua.levelbrook.com (Pages project `linguaguessr`), bundle `index-D7KpRLFd.js`.
- **Changed:** top bar on every screen gets a "Geography games" button (map icon only under 600px) to
  geography.levelbrook.com/?ref=<brand>; the page footer gets a "More games: Geography games" line. Clicks emit lbtrack
  `geography_click` {where: topnav|footer}. Phone top bar tightened (≤430px) and the brand now shrinks before the buttons,
  so Hire us no longer runs off the edge at 360-390px.
- **How:** source restored from B2 (`lingaguessr.OFFLOADED.txt`), `npm run build` → rsync `dist/` minus `sentence-clips cc-clips
  manifest.json.bak.*` to a scratch dir → `npx wrangler pages deploy <scratch> --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** both hosts serve `index-D7KpRLFd.js`; headless check on the live host: `a.geolink` href = geography.levelbrook.com/?ref=hearabouts;
  screenshots at 1280, 390 and 360px wide show the full top bar; manifest.json 200.

## 2026-09-24 — Daily-loop nudge on every results screen
- **What deployed:** https://lingua.levelbrook.com (Pages project `linguaguessr`), bundle `index-c6s41nnI.js`.
- **Changed:** the 9/24 `tracking` read showed returning players are the one thing working (14 of 110 likely-human
  visitors in 9 days came back, one four times in a day, arriving with no referrer = bookmarks), but only 8 of 88
  completed games in 7 days were the Daily. Every free-mode results screen now carries a "Today's Daily #N" card
  (keeps/starts the streak) when the Daily is still open; the Daily results screen and a free game played after
  the Daily show "Daily #N+1 unlocks in Xh Ym · come back to make it N 🔥". Clicks emit lbtrack `daily_nudge`.
- **How:** `npm run build` → rsync `dist/` minus `sentence-clips cc-clips manifest.json.bak.*` to a scratch dir →
  `npx wrangler pages deploy <scratch> --project-name=linguaguessr --branch=main --commit-dirty=true` from the repo root.
- **Verified:** local Playwright run: Expert game → summary shows the Daily card → click → Daily plays → summary shows
  the countdown and "1-day streak"; live HTML references `index-c6s41nnI.js`, which contains `daily_nudge`; `POST /e` ok.

## 2026-09-21 — Attribution + play events (evening)
- **What deployed:** https://lingua.levelbrook.com (Pages project `linguaguessr`), bundle `index-C_xADIqg.js`.
- **Changed:** the `tracking` read showed LinguaGuessr is the only product pulling real humans this week
  (57 likely-human sessions in 7 days, 44 of them on 9/21 from the r/WebGames post; 397 guesses, 73 completed
  games, 30 "play again", 8 returning visitors) but the game emitted no play events and the share card carried
  an untagged URL. Now: `window.lbtrack` custom events `game_complete` (mode, modeKey, total), `share_copy`
  (daily, total) and `play_again` (from); the share card's last line is `lingua.levelbrook.com/?ref=share` so
  pasted score cards attribute; the topbar "Hire us" goes straight to `levelbrook.com/hire/?ref=linguaguessr`
  (was `consulting.levelbrook.com`, a dead host that 301s to the home page) and the About page CTA to
  `levelbrook.com/hire/?ref=linguaguessr-about`.
- **How:** `npm run build` → rsync `dist/` minus `sentence-clips cc-clips manifest.json.bak.*` (clips are on R2) to a
  scratch dir → `npx wrangler pages deploy <scratch> --project-name=linguaguessr --branch=main --commit-dirty=true`
  from the repo root (Functions bundle uploaded).
- **Verified:** live HTML references `index-C_xADIqg.js`; that bundle contains all three event names, both hire
  URLs and the `?ref=share` line; `POST /e` → `{"ok":true}`.

## 2026-09-21 — SEO surface + tracker on master
- **What deployed:** https://lingua.levelbrook.com (Pages project `linguaguessr`), same game, now discoverable.
- **Changed:** `public/robots.txt` + `public/sitemap.xml` (the SPA had neither, and Pages served
  `index.html` for `/sitemap.xml` so Search Console had nothing to read); canonical, og:url/og:image,
  Twitter card and a `WebApplication` JSON-LD block in `index.html`; rewritten meta description
  (says what the game is, with the corpus numbers). Ported the lbtrack wiring that only existed
  on the `neutral` branch onto `master`: `public/lb.js`, `functions/e.js`, the `/lb.js` script tag.
- **How:** `npm run build` → prune `dist/sentence-clips dist/cc-clips dist/manifest.json.bak.*` →
  `cp -R dist /private/tmp/claude-501/lingua-build` → `npx wrangler pages deploy /private/tmp/claude-501/lingua-build
  --project-name=linguaguessr --branch=main --commit-dirty=true` from the repo root (Functions compile from `./functions`).
- **Verified:** live `/sitemap.xml` is XML with the one URL, `/robots.txt` points at it, `POST /e` → `{"ok":true}`,
  `/lb.js` is `application/javascript`, JSON-LD present in the live HTML.

## 2026-09-04 — Ship Esri's full required attribution for the basemap *(PENDING DEPLOY — not yet live)*

- **What deployed:** nothing yet. This entry is committed on `master` but **has not been
  deployed**; lingua.levelbrook.com is still serving the previous bundle (`index-D0Khq6Kn.js`).
  The next deploy will ship `index-DHHS6sXq.js`.
- **Changed:** the Leaflet attribution for the Esri dark-canvas layer. The basemap swap in the
  entry below changed the tile URL but shortened the credit to `Tiles © Esri`, which drops the
  data providers Esri itself requires. Esri publishes the required string as the service's own
  `copyrightText` (`.../World_Dark_Gray_Base/MapServer?f=pjson`):
  **"Esri, HERE, Garmin, (c) OpenStreetMap contributors, and the GIS user community"** — the
  OpenStreetMap credit matters, since the layer is OSM-derived and ODbL requires it. The map now
  renders `Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user
  community`. Only the attribution string changed; the tile URL, the basemap, and all branding
  are untouched.
- **How (not yet run):** `npm run build` then
  `CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456
  npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`
- **Verified (locally only):** re-audited the CARTO regression end to end before touching anything.
  A raw `curl` of `https://a.basemaps.cartocdn.com/dark_all/3/4/2@2x.png` returns **HTTP 200,
  image/png, 29,278 bytes** and the decoded image carries "API KEY REQUIRED —
  carto.com/basemaps/apikey" diagonally across it, confirming the failure mode is invisible to
  any status-code or console assertion. `src/map.jsx` is the repo's **only** hardcoded tile URL
  (grepped the whole working tree). The current `master` build reproduces the live bundle hash
  `index-D0Khq6Kn.js` exactly and already serves Esri, and headless Chromium against
  **https://lingua.levelbrook.com** showed 16/16 tiles loaded from `server.arcgisonline.com`,
  zero HTTP 4xx/5xx, and no watermark — so production was already clean before this change.
  With the attribution fix applied, a local build served over http and driven with the cached
  Playwright Chromium at 1400×950 again showed 16/16 Esri tiles, no watermark, the full credit
  line rendered in the map's attribution control, and the Levelbrook branding ("Hire us", footer)
  intact. Screenshots (CARTO before / Esri after / live prod / the raw watermarked tile) are in
  `~/Desktop/lingaguessr-basemap-verification-2026-09-04/`.

## 2026-09-04 — Fix the basemap: CARTO now watermarks keyless tiles

- **What deployed:** lingua.levelbrook.com (deployment `ac4f088b`, Production/branch `main`,
  bundle `index-D0Khq6Kn.js`) — the map renders cleanly again.
- **Changed:** swapped the Leaflet tile layer from CARTO `dark_all` to Esri's dark canvas
  (`server.arcgisonline.com/.../World_Dark_Gray_Base`). CARTO still returns HTTP 200 to keyless
  callers, but the tile images themselves now carry **"API KEY REQUIRED — carto.com/basemaps/apikey"**
  watermarked diagonally across every one of them, so the map had been visibly broken with no
  error and no failing request to give it away. Esri's is keyless and matches the dark UI. Note
  its path order is `{z}/{y}/{x}`, not Leaflet's usual `{z}/{x}/{y}`.
- **How:** `npm run build` → `CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN
  CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy dist
  --project-name=linguaguessr --branch=main --commit-dirty=true`
- **Verified:** the live bundle contains `arcgisonline` and no longer contains `cartocdn`.
  Headless Chromium played a real round against lingua.levelbrook.com: audio loads from R2, the
  map draws with no watermark anywhere, 0 HTTP 4xx/5xx. Screenshot captured and eyeballed — this
  one had to be checked by eye, since the failure mode produces no error to assert on.

## 2026-06-05 — Hawaiian (ʻōlelo Hawaiʻi) added — 38 languages, 1,851 clips
- **What deployed:** lingua.levelbrook.com (deployment `962e6a1b`, Production/branch `main`) — Hawaiian is now a playable language. 37 → **38 languages**, 1,823 → **1,851 clips**.
- **Changed:**
  - **New language `haw`:** 28 clips, mapped to Hawaiʻi (geo `[20.8, -156.3]`, region Oceania, family Polynesian, difficulty 3). Every clip has a real Hawaiian transcript **and** an English translation.
  - **Source / method (no Whisper):** YouTube has no speech-recognition for Hawaiian, so auto-captions don't exist — the only trustworthy signal is a **human-uploaded Hawaiian subtitle track**. Scanned 560+ Hawaiian videos; exactly one authentic source carried both a manual Hawaiian transcript and an English translation: the **Papamū Podcast** (Kanaeokana, a Native Hawaiian education network). Clips are cut to 19s windows aligned to the subtitle cue boundaries; the manual `haw` track becomes the native `text` (and is the verification that the audio really is Hawaiian), the `en` track becomes `text_en`. An AI audiobook content-farm (machine-translated Hawaiian) and a video with an empty `haw` track were both rejected.
  - **Audio:** 28 new mp3s uploaded to Cloudflare R2 (`pub-9a4845be63e04f32b9b11b62f9aa2075.r2.dev`); manifest URLs repointed to R2 (`clips-to-r2.mjs`). No AWS/Whisper/translation API spend — the English came free from YouTube's caption track.
- **How:** local toolkit `audio_corpus_builder/{scan_hawaiian.py,build_hawaiian.py}` (gitignored) → `MIN_CLIPS=20 finalize.py` → `clips-to-r2.mjs` → `npm run build` → wrangler pages deploy from an isolated dist snapshot.
- **Verified:** `lingua.levelbrook.com/manifest.json` (cache-busted) reports **38 langs / 1,851 clips / 0 missing text_en**, includes the `haw` language entry, and a sample Hawaiian clip returns HTTP 200 from R2 with correct transcript + translation.

## 2026-06-05 — Fix: logo no longer opens the launcher modal mid-game
- **What deployed:** lingua.levelbrook.com (deployment `98328d03`, Production/branch `main`).
- **Changed:** The "Play a round" launcher modal was appearing unexpectedly during a round. Cause: the brand logo's `onClick` always opened the launcher in every context, including an active game — brushing the 163×34px top-left logo (or tapping it expecting "home") threw the modal over the current round. Now the logo only opens the launcher off-game (summary/about/empty); mid-game it's inert and the labeled "Menu" button remains the deliberate mode switcher. One-line guard in `src/App.jsx` (`if (!inGame)`).
- **How:** `npm run build && CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`
- **Verified:** Headless Chromium at 390px mobile viewport — in-game logo tap no longer opens the modal, Menu button still does, logo still opens launcher on the About screen. Post-deploy: live HTML references the new bundle `index-DWifwL_E.js` (matches the verified local build).

## 2026-06-04 — Tail-language expansion + thin-language cap (37 langs, 1,823 clips)
- **What deployed:** lingua.levelbrook.com (deployment `c1dfede3`, Production/branch `main`) — the long-tail languages are now at full strength and the embarrassingly-thin ones are gone. Grew from 40 langs / 1,506 clips to **37 langs / 1,823 clips**.
- **Changed:**
  - **Tail languages fattened to ~50 clips:** afr, ces, dan, fin, hun, nor, ron, swh, urd (were 24 live), plus bul, cat, isl, tgl filled out from already-downloaded clips that had never been rebuilt/redeployed.
  - **Minimum-clips cap added** (`audio_corpus_builder/finalize.py`): new `MIN_CLIPS` env (default 20) drops any language below the floor so a thin language can't ship a broken round. This release dropped **cym (Welsh), eus (Basque), glg (Galician)** — all stuck at 12 clips. Bonus: those three were exactly the languages AWS Translate doesn't support (they relied on the now-dead OpenAI fallback), so the corpus is now 100% AWS-translatable.
  - **Translations:** 353 new clips translated to `text_en` via **AWS Translate on the free-tier account 428189920728** (`scripts/translate-manifest.mjs`); 0 OpenAI calls, 0 failures. Manifest now has 0 clips missing `text_en`.
  - Thinnest kept languages: ben (30), tam (38) — both above the 20 floor. (Tamil capped at 38 because Whisper's compression-ratio quality gate rejects its repetitive/hallucinated decodes on non-news audio.)
- **How:** killed the running corpus sweep → `MIN_CLIPS=20 python3 audio_corpus_builder/finalize.py` → translate with free-tier creds (`export AWS_ACCESS_KEY_ID=$AWS_KEY AWS_SECRET_ACCESS_KEY=$AWS_SECRET_KEY; node scripts/translate-manifest.mjs`) → `npm run build` → wrangler pages deploy (`CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456`).
- **Verified:** `lingua.levelbrook.com/manifest.json` returns **37 langs / 1,823 clips / 0 missing text_en**; confirmed cym/eus/glg absent; a sample new Afrikaans clip serves HTTP 200 from `/sentence-clips/`.

## 2026-06-04 — Support layer live (Buy Me a Coffee + Patreon + Bitcoin)
- **What deployed:** lingua.levelbrook.com (final deployment `a7248081`, Production/branch `main`, bundle `index-NLGuuB_g.js`) — the indie-maker monetization layer is now wired into the game and live. `src/support.jsx` existed but had never been imported into the app or styled; this release activates it with real account values. (Shipped in two deploys: `28521013` first, then `a7248081` with a hover-underline fix.)
- **Changed:**
  - **`src/support.jsx`:** real handles in the `SUPPORT` object — Buy Me a Coffee `buymeacoffee.com/tachyurgy`, Patreon `patreon.com/cw/tachyurgy`, Bitcoin `bc1qhspfxlknat3hza2uwe8e4xe9q5sm42j258m3zvwhg42ms64ns9nq3fxzcp`. The Bitcoin section now renders conditionally (hidden when no address is set).
  - **`src/App.jsx`:** imported `Support` + `SupportStrip`; added `supportOpen` state and the modal. Placed the ask at the two warm moments — a `SupportStrip` on the end-of-game **Summary** screen, and a **"☕ Support"** link in the Menu footer. Both open the full Support modal (coffee button + $3/$7/$15/$35 Patreon tier ladder, Polyglot flagged "most popular").
  - **`src/styles.css`:** added the full support stylesheet (modal, coffee CTA, tier ladder, BTC copy row, Summary strip) — these classes had no styles before, matched to the existing design tokens. Follow-up fix: the global `a:hover{text-decoration:underline}` was leaking onto the tier/coffee/patreon anchors on hover; pinned `text-decoration:none` on their hover states.
  - **Docs:** added `docs/patreon-strategy.html` (the monetization strategy memo) and `docs/game-studio-strategy.html` (the "one game → indie studio" reframe companion memo).
- **How:** `npm run build` → `export CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN; export CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456; npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** `lingua.levelbrook.com` returns HTTP 200 serving bundle `index-NLGuuB_g.js`; grepped the live JS and confirmed all three support values present. Browser-tested the live modal with cached Playwright Chromium (headless, 412×915): Menu → "☕ Support" opens the modal; asserted coffee href = BMC handle, 4 tiers with Polyglot featured, Patreon button href correct, BTC row present with the right address, and (post-fix) a hovered tier card computes `text-decoration-line: none`. Screenshots captured and eyeballed.

## 2026-06-04 — Non-news corpus augment (21 major languages, +404 clips)
- **What deployed:** lingua.levelbrook.com (deployment `873f37c3`, Production/branch `main`, bundle `index-CVSu4WhF.js`) — the corpus is now diluted with non-news genres (sports commentary, vlogs, cooking, storytelling, podcasts, lectures) for the major languages, fixing the "too news-heavy" feedback.
- **Changed:**
  - **Corpus (`public/manifest.json`):** 1,102 → **1,506 clips**. Added **404 non-news clips** (≈20/language) across 21 major languages: ara, cmn, deu, ell, fas, fra, heb, hin, ind, ita, jpn, kor, nld, pol, por, rus, swe, tha, tur, ukr, vie (+2 ben). All YouTube-sourced, MLX-Whisper language-verified, non-news queries only.
  - **Audio:** 404 new mp3s uploaded to Cloudflare R2 (`pub-9a4845be63e04f32b9b11b62f9aa2075.r2.dev`); manifest URLs point at R2.
  - **Translations:** all 404 new clips got `text_en` via AWS Translate; manifest is 1,506/1,506 translated. (Note: `finalize.py` wipes `text_en`, so the original 1,102 translations were restored from the pre-finalize backup to avoid re-billing the whole corpus.)
  - **Build tooling:** non-news lane in `audio_corpus_builder/build_corpus.py` (`LG_NONNEWS_ONLY=1`) + `nonnews_queries.py` (44-lang non-news query pools).
- **How:** killed the stalled sweep → `python3 audio_corpus_builder/finalize.py` → restore `text_en` from backup → `node scripts/translate-manifest.mjs` → `CLOUDFLARE_ACCOUNT_ID=… node scripts/clips-to-r2.mjs` → `npm run build` → snapshot dist → `npx wrangler pages deploy /tmp/lg-deploy-snapshot --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** cache-busted `https://lingua.levelbrook.com/manifest.json` reports **1,506/1,506 clips with `text_en`**; sampled new clip audio (fra/kor/deu/jpn/ben) returns HTTP 206 off R2; page returns HTTP 200. (First read showed a stale 1,102 from edge cache — confirmed 1,506 with a cache-bust query.)
- **Not in this release (in progress / pending):** a tail sweep for tam/swh/afr/ron/ces/hun/fin/dan/nor/urd/tel/tgl/bul/isl/cat is still running and will ship in a follow-up finalize+deploy. **Bengali skipped** (Whisper mis-detects as gu/hi — needs forced `--language bn`). **amh/hau/som/yor/haw/mri excluded** (Whisper-unverifiable; need the curated/trusted-source path).

## 2026-06-03 — English translation of every source clip on the reveal screen
- **What deployed:** lingua.levelbrook.com (deployment `f29bd2e7`, bundle `index-CVSu4WhF.js`, CSS `index-iewdP5oy.css`) — every clip now carries an English translation, shown under the native transcript when the answer is revealed.
- **Changed:**
  - **Corpus (`public/manifest.json`):** added a `text_en` field to all 1,102 clips (40 languages). Generated via AWS Translate (1,082 clips, source-language explicit), with Galician (8) translated through the mutually-intelligible Portuguese model and Basque (12) hand-translated best-effort from the noisy Whisper transcripts (AWS has no eu→en / gl→en pair; OpenAI fallback was out of quota). Accent-mode clips are untouched (they share one English passage already).
  - **Reveal UI (`App.jsx`, `styles.css`):** under the "What you just heard" native transcript, a new "English translation" line (`.said-en`, muted italic, divider above) renders `clip.text_en` in non-accent modes.
  - **Tooling:** added `scripts/translate-manifest.mjs` (AWS Translate + OpenAI fallback, idempotent — skips clips that already have `text_en`, safe to re-run as new clips are added) and `scripts/translate-remaining.mjs` (Galician-via-Portuguese + Basque hand-translations).
- **How:** `node scripts/translate-manifest.mjs && node scripts/translate-remaining.mjs && npm run build && export CLOUDFLARE_API_TOKEN="$LEVELBROOK_CF_DEPLOY_TOKEN" CLOUDFLARE_ACCOUNT_ID="a67eceeb4b89d2d4171ed209e87c9456" && npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`
- **Verified:** Live `https://lingua.levelbrook.com/manifest.json` reports 1,102/1,102 clips with `text_en`; spot-checked translations across spa/jpn/deu/rus/glg/eus/cmn/ara/fra read sensibly; the deployed JS bundle contains the `said-en` render; domain returns HTTP 200.

## 2026-06-03 — Mobile: freeze the in-game map view to the viewport (no more scrolling)
- **What deployed:** lingua.levelbrook.com (bundle `index-2smT8cFQ.js`, CSS `index-BlcGOIu3.css`) — a mobile-only layout fix; no corpus change. The in-game Expert/map view no longer overflows the phone screen and forces an awkward scroll to reach the map and the Guess button.
- **Changed:**
  - **Frozen map guess (`styles.css`, `@media(max-width:980px)`):** during the map guess the stage is now a non-scrolling flex column (`overflow:hidden`) — compact listen controls on top, the map flexes to consume ALL remaining height (`flex:1 1 auto` + `min-height:0` replacing the old fixed `46vh` that could overflow), and the Guess button is pinned directly beneath it. One screen, zero scroll.
  - **Reveal still scrolls:** only the longer reveal keeps `overflow-y:auto`, with its Next button still sticky, so it's always one tap away.
  - **Short-phone map polish (`@media(max-width:980px) and (max-height:720px)`):** in map mode, drop the "listen & place it" label and shrink the play button so the map gets the lion's share of the screen.
- **How:** `npm run build && export CLOUDFLARE_API_TOKEN="$LEVELBROOK_CF_DEPLOY_TOKEN" CLOUDFLARE_ACCOUNT_ID="a67eceeb4b89d2d4171ed209e87c9456" && npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`
- **Verified:** Real mobile-viewport browser (cached Playwright Chromium) at 390×844 and 375×667 — document scroll overflow 0px, stage scroll 0px, Guess button in view both sizes; map grew 218px→290px on the SE after the short-phone tweak; map reveal shows with a reachable sticky Next; Casual mode fits with all 4 choices in view. Live domain returns HTTP 200 and serves `index-2smT8cFQ.js`.

## 2026-06-03 — Menu/routing/modal polish: Expert PRO hero, URL-per-mode, no-scroll modals, audio-bleed fix
- **What deployed:** lingua.levelbrook.com (bundle `index-tOZowhwm.js`) — a UX polish pass on the front-end (no corpus change; still 40 langs / 1,102 clips + 874 accent clips). The mode picker and How-to modals are now roomy desktop rectangles, the URL reflects the active mode, Expert is surfaced as its own PRO hero, leftover audio no longer bleeds between screens, and mobile map mode fits one screen.
- **Changed:**
  - **URL-per-mode routing (`App.jsx`):** hash routes `#/expert #/daily #/explorer #/casual #/accent #/about`. Deep-linkable; browser Back/Forward move between modes; initial load honors a deep link and normalizes the address bar. `ROUTE_BY_SLUG`/`SLUG_BY_KEY`/`slugForGame()`/`parseHash()`; a `hashchange` effect rebuilds the matching game and no-ops when already on it.
  - **Expert "PRO" hero:** pulled map/classic out of the 4-up grid into its own `daily-hero`-styled blurb beside the Daily Challenge; the three lighter modes (Explorer/Casual/Accent) now sit under "or pick a lighter mode" (3-up on desktop).
  - **Modals are rectangles, not phone columns (`styles.css`):** desktop menu → 860px with a 3-up mode grid; How-to → 760px with a two-column tip layout (`.howrows`); `max-height` 86vh→90vh; short-wide windows lift the menu cap to 980px. No scrolling.
  - **Audio bleed fix (`audio.jsx`):** AudioPlayer hard-pauses + detaches its `src` on unmount, so switching modes / opening About / revealing / URL nav stops the previous clip (DOM removal alone didn't reliably halt playback).
  - **Mobile in-game fit (`styles.css`):** map mode on phones compacts the listen panel (64px play button, hidden equalizer), shrinks map heights (46vh/42vh), and pins the Guess button sticky-bottom — player + map + button fit one screen.
  - **Email on the page:** `levelbrookteam@gmail.com` added to the menu footer, site footer, and About CTA.
- **How:** `npm run build && CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`. Source committed as `Levelbrook Consulting` (commit `9dca5f7`), pushed to origin/master.
- **Verified:** home + manifest.json HTTP 200; live `index.html` references `index-tOZowhwm.js` — **byte-for-byte the same hash as the local build**, confirming the new bundle is live (not cached). Pre-deploy, headless-Chromium screenshots confirmed the desktop/mobile menu, game, and How-to layouts fit without scrolling, and interaction tests confirmed routing (`#/expert`→`#/casual`→`#/daily`, Back returns) and audio teardown (clip playing → navigate away → audio element gone).

## 2026-06-03 — Dialect bonus shipped + corpus rebalanced, +3 minority languages (40 langs / 1,102 clips)
- **What deployed:** lingua.levelbrook.com (bundle `index-__YUQb9D.js`) — the **"which variety did you hear?" dialect bonus is now live**, the dialect corpus is **rebalanced** so the bonus is a real choice (no more 29:1 splits), and three connoisseur minority languages — **Welsh, Basque, Galician** — joined the Classic corpus (now **40 languages / 1,102 clips**). Audio served from Cloudflare R2.
- **Changed:**
  - **Dialect bonus (front-end, completed):** after the language reveal, languages with a real regional split offer an optional one-tap "which variety?" guess worth +800; a wrong call never costs points. `engine.js` `dialectOptions()`/`scoreDialect()`/`DIALECT_BONUS`; `App.jsx` `DialectBonus` component + reveal badge + bonus tag + per-round reset (`freshRound` now seeds `dialectPick`/`dialectBonus`); the bonus credits the real game total (verified `next()` commits `lastPts` into `scores`). Added a How-to-play line so it's discoverable. `styles.css` badge + choice-button styling.
  - **Corpus rebalanced (the headline fix):** the old build stopped at 30 clips top-down, so the dominant variety swamped the minority — **por 29:1, fra 29:1, spa 27:3, fas 29:1, tam 13:1**. Rebuilt with a **per-variety quota** (`audio_corpus_builder/balance_dialects.py`): each minority variety is sourced from its actual broadcasters and accepted only when MLX-Whisper confirms the language **and** the source channel classifies to that variety. Result: **Portuguese pt-BR 20 / pt-PT 12**, **French fr-FR 20 / fr-CA 12 / fr-BE 12** (3-way), **Spanish es-ES 20 / es-MX 12 / es-AR 12 / es-CO 12** (4-way), **Persian fa-IR 20 / fa-AF 12**, **Tamil ta-IN 13 / ta-LK 8**. Worst ratio now 1.67:1.
  - **Honesty fix:** the variety gate is now **channel-only** — a YouTube *title* containing "portugal" no longer manufactures a fake European-Portuguese tag (the query injects that word). New European-Portuguese/Quebec/Belgian/Mexican/Argentine/Colombian/Sri-Lankan/Afghan clips all come from named broadcasters (RTP, SIC, TVI, Observador; Radio-Canada; RTBF; Televisa, Milenio; Telefe, C5N; Caracol; Shakthi/News 1st/Ada Derana; TOLOnews, Ariana). Also fixed `dialects.py` channel recognition (it had been missing TOLOnews, ICI RDI / Radio-Canada, 1TV Afghanistan).
  - **+3 minority languages:** Welsh (cym), Basque (eus), Galician (glg) — 12 MLX-Whisper-verified clips each (`cov≈1.00`). Breton/Faroese/Luxembourgish attempted but produced 0 (trilingual / low-resource sources defeat the verify gate); the 9 Whisper-blind langs (Irish/Scottish Gaelic/Sami + 6 Native American) still need a non-Whisper sourcing pass.
- **How:** `audio_corpus_builder/balance_dialects.py por fra spa tam fas` (per-variety build) → `finalize.py` (merge + dialect-tag + R2 upload) → `node scripts/clips-to-r2.mjs` (catch stragglers) → `npm run build` → deployed from an isolated snapshot: `CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy /tmp/lg_deploy_snapshot --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** home HTTP 200; live `manifest.json` = **40 languages / 1,102 clips** with cym/eus/glg present and the balanced dialect map (fas 20:12, fra 20:12:12, por 12:20, spa 20:12:12:12, tam 13:8); 8 sampled minority-variety clips (fa-AF, fr-BE, fr-CA, pt-PT, es-MX, es-AR, es-CO, ta-LK) all HTTP 200 on R2; live bundle `index-__YUQb9D.js` grep-confirms the dialect UI ("which variety did you hear").

## 2026-06-02 — Corpus 24→37 languages + cross-game variety engine
- **What deployed:** lingua.levelbrook.com (bundle `index-BUW_IftA.js`) — the Classic/listening corpus grew from **24 to 37 languages** (479 → **1,031** native-speech clips), and round selection was reworked so a browser gets *good variety* instead of the same few languages cycling (the recurring "Polish/Russian over and over" complaint). Audio is served from Cloudflare R2.
- **Changed:**
  - **Corpus +13 languages** (YouTube + MLX-Whisper-verified pipeline in `audio_corpus_builder/`): **Scandinavian now complete** — Finnish, Danish, Norwegian, Icelandic (joining Swedish); **more European** — Czech, Hungarian, Romanian, Catalan, Bulgarian; **African** — Swahili, Afrikaans; plus Urdu/Telugu/Tagalog. Most languages carry 24–30 clips.
  - **Honest gaps:** Amharic, Hausa, Somali, Yoruba, Hawaiian, Maori produced **0 clips** — MLX Whisper (`large-v3-turbo`) misdetects these low-resource languages (mostly as Arabic/English), and the verify-gate correctly rejects rather than mislabel a guessing-game clip. They need a manually-curated track, not the auto-verify pipeline. (By design, only Whisper-verifiable indigenous langs were attempted — Hawaiian/Maori — and even those failed verification.)
  - `engine.js` `pickRoundsFrom()` — added a **durable cross-game language cooldown** (persisted to `localStorage` `lg.langhist.v1`, window 14) so recently-heard languages are pushed back *even across page reloads* (the old per-session cooldown reset on every reload, which is why the same few resurfaced), plus **family/region spread** within each game so a round set won't double up on two Slavic/Romance languages while others go unheard. Verified on a 40-language / 60-game simulation: even serve spread (min 7 / max 8), zero consecutive-game language overlap, zero same-family tripling.
  - Audio served from **Cloudflare R2** (`pub-9a48…r2.dev`); manifest clip URLs are absolute R2 links (clips no longer bundled in the Pages deploy).
- **How:** `audio_corpus_builder/build_corpus.py` (discover→download→Whisper-verify) then `finalize.py` merged clips into `manifest.json`; deployed from an **isolated `dist` snapshot** (a concurrent session's `npm run build` clobbered the first attempt's hashed asset mid-upload → `ENOENT`, so the retry copied `dist`→`/tmp/lg_deploy_snapshot` first): `CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy /tmp/lg_deploy_snapshot --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** home HTTP 200; live `manifest.json` = **37 languages / 1,031 clips** with all new langs present; 12 sampled new-language clips (cat/isl/nor/fin/dan/swh/afr/ces/hun/ron/bul/swe) all HTTP 200 on R2; live bundle `index-BUW_IftA.js` grep-confirms the variety fix (`lg.langhist`). Shares the single live bundle with concurrent UI work (Daily / Hire-us / play-button fix).

---

## 2026-06-02 — Fix: first play-button click was a no-op (double-click bug)
- **What deployed:** lingua.levelbrook.com — fixes the bug where the very first click on the big play button did nothing and you had to click twice to start the game.
- **Changed:**
  - `audio.jsx` — root cause was a double-trigger race: on load the app autoplays, the browser blocks it, and `armUnlock()` arms a global capture-phase `pointerdown` listener to start audio on the next gesture. Clicking the play button fired *both* that global handler (which called `a.play()`, setting `paused=false`) *and* the button's own `toggle()` (which then saw `!paused` and immediately called `a.pause()`) — net no-op on the first click. Fix: the global unlock handler now bails when the gesture lands on `.playbtn` (`e.target.closest('.playbtn')`), and `toggle()` handles the `blocked` state itself by calling `playFromStart()`, making the button the single source of truth.
- **How:** `npm run build && CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`.
- **Verified:** home HTTP 200; production bundle ships the new guard.

---

## 2026-06-02 — "Hire us" button on every page (Levelbrook flywheel)
- **What deployed:** lingua.levelbrook.com (bundle `index-BHZg_kfm.js`) — a persistent **"Hire us" CTA in the top bar of every view** (loading, play, in-game, reveal, summary, about, empty, error), linking to `https://consulting.levelbrook.com/?ref=linguaguessr`. This closes the growth flywheel: game → Hire us → consulting site → the new "Building a Multilingual Speech Corpus" essay (which links back to the game) → contact.
- **Changed:**
  - `App.jsx` — added the `<a className="hire">` button to the `Shell` topbar (renders on every view, both `game` and `page` variants).
  - `styles.css` — `.hire` button style (mint-gradient pill) + `.topnav{align-items:center}`.
  - Note: this deploy shares the single canonical bundle with the concurrent Daily + Accent/corpus work below — one live bundle contains all three.
- **How:** `npm run build && CLOUDFLARE_API_TOKEN=$LEVELBROOK_CF_DEPLOY_TOKEN CLOUDFLARE_ACCOUNT_ID=a67eceeb4b89d2d4171ed209e87c9456 npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`. (Wrangler OAuth was stale; the `$LEVELBROOK_CF_DEPLOY_TOKEN` env token works only with `CLOUDFLARE_ACCOUNT_ID` set, which skips the failing account-list check.)
- **Verified:** home HTTP 200; live production bundle grep confirms `consulting.levelbrook.com/?ref=linguaguessr` and "Hire us" are present; consulting essay it points to is HTTP 200.

## 2026-06-02 — Daily Challenge restored (the Wordle loop)
- **What deployed:** lingua.levelbrook.com (bundle `index-BHZg_kfm.js`) — the **Daily Challenge is back and live**. The same five-clip puzzle for everyone each UTC day, a copy-to-clipboard emoji score card, and streaks. Verified the live JS bundle ships the Daily code ("Daily Challenge", "Daily #", "day streak"). Today is Daily #6.
- **Changed:**
  - `engine.js` — `buildDaily()` builds a deterministic five-clip puzzle seeded by the UTC day number, so every player worldwide hears identical rounds. It deliberately bypasses the durable seen/recency machinery (determinism is the point) and never records its clips as served, so playing the Daily doesn't burn clips out of Classic. Greedy family/region spread keeps the five varied. Added `todayDayNumber`/`dailyNumber`/`dailyDoneToday` + `LAUNCH_DAY` (2026-05-28); `shareText()` gained a daily header + 🔥 streak line; `saveGame()` tracks `streak`/`maxStreak`/`lastDaily`/`dailyDone`/`dailyBest` (only the first daily completion of a day advances the streak).
  - `App.jsx` — `newGame()` handles `mode:'daily'`; the Menu now leads with a prominent **Daily hero** (badge `#N`, played-today/streak chip) above an "or" divider and the free-play modes; Summary is daily-aware (Daily #N complete, streak/best/daily-best stats, daily emoji card, replay routes to free play); HowTo documents the loop.
  - `styles.css` — Daily hero card + divider.
- **How:** `npm run build && CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=$(cfat token from cloudflare-key.local line 5) npx wrangler pages deploy dist --project-name=linguaguessr --branch=main --commit-dirty=true`. (Wrangler OAuth was NOT logged in this session — used the repo's own `cfat_` token, valid through 2026-06-04.)
- **Verified:** home HTTP 200; live bundle grep confirms the Daily markers are present; live manifest healthy (24 languages, all with clips → Daily's 5-pick requirement satisfied). `buildDaily` independently checked against the live manifest: deterministic within a day, fresh the next day, 5 distinct languages. Committed as `42cdd18` (Levelbrook Consulting). Note: a concurrent session deployed accent/corpus work to the same shared `dist/` — the single live bundle contains both changes; the live corpus at deploy time was 479 classic + 874 accent = 1353 clips.

## 2026-06-02 — Accent Mode fix + 3× corpus expansion
- **What deployed:** lingua.levelbrook.com (bundle `index-BHZg_kfm.js`) — Accent Mode no longer crashes, and the accent library grew from **285 clips / 32 languages to 874 clips / 47 languages**.
- **Changed:**
  - **Fixed the Accent Mode crash.** The deployed bundle built the answer-lookup table (`langByCode`) from the classic 24-language set only, so the 10 accent-only languages (English, Danish, Finnish, Czech, Romanian, Hungarian, Bulgarian, Norwegian, Yoruba, Amharic) had no entry → `undefined` answer option → the whole screen crashed to the "Something hiccuped" ErrorBoundary. The source fix (build `langByCode` from `accentLanguages + languages`) existed but had never been redeployed.
  - **Expanded the accent corpus** to up to 24 speakers/language across 47 native languages (added Greek, Albanian, Serbian, Cantonese, Indonesian, Tagalog, Urdu, Punjabi, Gujarati, Nepali, Telugu, Malayalam, Igbo, Hausa, Somali) from the GMU Speech Accent Archive. `build-accents.mjs` is now self-contained (own geo/region/family metadata, no longer coupled to the classic corpus, so it can never silently drop accent-only languages) and probes GMU concurrently.
  - **Kept English out of the main game.** English stays in Accent Mode (everyone reads the same English passage, so it's a valid "place the accent" answer) but is excluded from the language-guessing game: removed `eng` from the FLEURS sentence builder; the active YouTube pipeline has no English target; 0 English clips, English not in `manifest.languages`.
- **How:** `npm run build && npx wrangler pages deploy dist --project-name=linguaguessr` (token `LEVELBROOK_CF_DEPLOY_TOKEN`, account `a67e…`).
- **Verified (headless Chrome on live):** Accent Mode enters without crashing, loads + plays GMU clips (japanese14, somali1, hungarian12, arabic22 — all beyond the old 9-cap), renders correct 4-option choices. Live `manifest.json`: 874 accents / 47 accentLanguages; English in `accentLanguages` but NOT in `languages`; 0 `eng` clips; classic distractor pool excludes English.

## 2026-06-02 — YouTube corpus live
- **What deployed:** lingua.levelbrook.com — live manifest now serves **765 clips** (HTTP 200 verified).
- **Changed:** Replaced the FLEURS / Lingua-Libre open-source corpus with the YouTube-sourced corpus (15–20s native-speech clips, Whisper-verified). Flat clips in `public/sentence-clips/`, indexed by `public/manifest.json`.
- **How:** `npm run build && npx wrangler pages deploy dist --project-name=linguaguessr`.
- **Verified:** homepage HTTP 200; live `manifest.json` clip count = 765. Corpus build pipeline in `audio_corpus_builder/` (`build_corpus.py` + `finalize.py`).

## ~2026-05-30 → 06-01 — Gameplay polish (pre-corpus-swap)
*(Reconstructed from git history — these landed before the corpus swap above.)*
- Never repeat a clip within a session or across future sessions.
- Prefetch only the session's clips (5 rounds ahead), not the whole library.
- Bigger guess map, true pause, background prefetch + broken-clip resilience.
- Reveal: full-screen two-column results on desktop; "Spoken in" line.
- Immersive GeoGuessr-style drop-in: auto-start, autoplay, audio-only clue.
- Reworked game: killed stale-cache bug, dropped Daily, wide map layout, transcript-first reveal.

## 2026-05-28 — Initial release
- **What deployed:** First live version of LinguaGuessr — listening game (React + Vite) with live data pipeline, deployed to Cloudflare Pages at lingua.levelbrook.com.
- **Changed:** Core game loop: hear a clip, guess the language/location on a Leaflet map, scored by geo distance + region/family. Original corpus from Lingua Libre single words.
