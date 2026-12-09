# Hearabouts growth push, 2026-12-08 (progress notes)

Brief: first screen = one tap to hear a lively clip, liveliest clips first, share as climax,
support front and centre, SEO landing pages, WebAudio SFX, cross-links (Geography, AccentGuessr).
Plan source: /private/tmp/claude-501/s/608500327336/scratchpad/strategist-plan.md (may vanish).

## Log
- 00: read code. Existing `audio_corpus_builder/audit_interest.json` already has per-clip topic +
  interest (1-5) + clean Gemini text_en for 1,842 of 1,851 clips: reused as the base of the lively score.
- 01: steps 1-4 built (one-tap hero `src/quick.jsx`, lively score `scripts/score_lively.py` -> manifest `lively`,
  `public/lively.json` 150 clips/38 langs + `public/script.json`, share `src/share.js`, SFX `src/sfx.js`, support pill/card,
  AccentGuessr banner) AND step 5 pages (`scripts/build_pages.py` writes index.html + 6 landing dirs, sitemap, robots;
  vite multi-page via scripts/pages.json). Local headless check passed (tap plays audio, 4 choices, finish share+support,
  all 6 pages 200 with titles + FAQPage). Next: commit, deploy, verify live, IndexNow.
- 02: DEPLOYED (bundle main-tjVu-VBp.js). Verified live on both hosts (titles, canonical, headless tap→audio, events). IndexNow 202.
  Steps 6 (SFX + mute) and 7 (Geography/AccentGuessr links, Classic accent archive label + banner) shipped in the same deploy.
