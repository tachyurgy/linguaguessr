import { BRAND, LINKS, PAGE } from "./brand.js";
import { useEffect, useMemo, useRef, useState } from "react";
import * as E from "./engine.js";
import { FACTS, fallbackFact } from "./facts.js";
import { burst } from "./confetti.js";
import AudioPlayer from "./audio.jsx";
import MapGuess from "./map.jsx";
import About from "./about.jsx";
import Support from "./support.jsx";
import { reportBadAudio } from "./report.js";
import QuickQuiz, { ScriptQuiz, SupportCard, ShareButton } from "./quick.jsx";
import { isMuted, setMuted, onMute, sfx, unlock } from "./sfx.js";
import { bumpPlayStreak, loadPlayStreak } from "./share.js";

const REGION_EMOJI = {
  "Western Europe": "🏰", "Northern Europe": "❄️", "Southern Europe": "🏛️", "Eastern Europe": "⛪",
  "Middle East": "🕌", "East Asia": "🏯", "Southeast Asia": "🌴", "South Asia": "🛕", "Africa": "🦒",
};
const freshRound = () => ({ plays: 0, guess: null, picked: null, region: null, revealed: false, lastPts: 0, dialectPick: null, dialectBonus: 0 });

// Country name from its ISO code (built-in, no data table needed) for "Spoken in …".
const REGION_NAMES = (() => { try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; } })();
const countryName = (cc) => { try { return REGION_NAMES?.of(cc) || cc; } catch { return cc; } };

// All the ways to play. Expert (map) is the headline pro challenge, surfaced as
// its own hero in the menu; the rest are lighter free-play modes.
const EXPERT = { key: "map", mode: "classic", emoji: "🎯", t: "Expert", d: "Drop a pin on the world map" };
const MODES = [
  { key: "region", mode: "classic", emoji: "🧭", t: "Explorer", d: "Pick the world region" },
  { key: "choice", mode: "classic", emoji: "🎧", t: "Casual", d: "Choose from four languages" },
  { key: "accent", mode: "accent", emoji: "🗣️", t: "Classic accent archive", d: "Same English passage, guess the accent" },
];
const MODE_TITLE = { daily: "Daily", map: "Expert map", region: "Explorer", choice: "Casual", accent: "Classic accent archive" };

// ---- URL routing: the address bar reflects the exact mode you're playing, so a
// page is deep-linkable and the browser Back button moves between modes. Each
// mode has a stable slug; the game's modeKey maps back to it for the reverse.
// An empty hash on the home page is the one-tap landing (QuickQuiz). ----
const ROUTE_BY_SLUG = {
  daily:    { key: "daily",  mode: "daily" },
  expert:   { key: "map",    mode: "classic" },
  explorer: { key: "region", mode: "classic" },
  casual:   { key: "choice", mode: "classic" },
  accent:   { key: "accent", mode: "accent" },
};
// key (what onPick passes) -> slug, and modeKey (what a built game carries) -> slug.
const SLUG_BY_KEY = { daily: "daily", map: "expert", region: "explorer", choice: "casual", accent: "accent" };
const slugForGame = (g) => (g.mode === "daily" ? "daily" : SLUG_BY_KEY[g.modeKey] || "expert");
const parseHash = () => (location.hash || "").replace(/^#\/?/, "").split(/[/?]/)[0].toLowerCase();
const routeOf = (slug) => (slug === "about" ? "about" : ROUTE_BY_SLUG[slug] ? "play" : PAGE === "home" ? "home" : "landing");

function newGame(manifest, key, mode, stats) {
  E.setLivelyBias((stats?.played || 0) < E.LIVELY_GAMES);
  // Daily Challenge: a fixed, everyone-hears-the-same five-clip map game.
  if (mode === "daily") {
    return { mode: "daily", guessMode: "map", modeKey: "daily", rounds: E.buildDaily(manifest), idx: 0, scores: [], ...freshRound() };
  }
  const guessMode = mode === "accent" ? "choice" : key;
  const rounds = mode === "accent" ? E.buildAccent(manifest) : E.buildClassic(manifest);
  return { mode, guessMode, modeKey: key, rounds, idx: 0, scores: [], ...freshRound() };
}

// Landing pages (static HTML under /<slug>/ with data-page on #root) each mount
// one quick game. The H1 comes from the static HTML so the crawlable copy and the
// rendered page always agree.
const staticH1 = (() => { try { return document.querySelector("#root h1")?.textContent?.trim() || ""; } catch { return ""; } })();
const LANDINGS = {
  "guess-the-language": { kind: "gtl", title: "Guess the Language", rounds: 10, sub: "10 real voices from 38 languages. One tap each. How many can you name?" },
  "language-guessing-game": { kind: "lgg", title: "Language Guessing Game", lives: 3, near: 2, sub: "Endless voices, three lives. Every voice you name keeps you alive." },
  "polyglot-test": { kind: "polyglot", title: "Polyglot Test", rounds: 20, near: 2, sub: "20 voices, 20 different languages. Find out how many you really recognise." },
  "linguaguessr": { kind: "linguaguessr", title: "Guess the Language", rounds: 5, sub: "Same game, new name. Tap and you're playing in one second." },
  "geoguessr-for-languages": { kind: "geo", title: "GeoGuessr for Languages", rounds: 5, guess: "map", sub: "Hear a voice, then drop a pin where on Earth it's spoken. 5 rounds." },
};

export default function App() {
  const [manifest, setManifest] = useState(null);
  const [err, setErr] = useState(null);
  const [slug, setSlug] = useState(parseHash);
  const route = routeOf(slug);
  const [menuOpen, setMenuOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [stats, setStats] = useState(() => E.loadStats());
  const [game, setGame] = useState(null);
  // A speculative next game, built and cache-warmed while the player is still
  // finishing the current one, so "Play again" starts instantly with no load
  // wait. Holds { key, mode, game }; consumed by start() on a matching mode.
  const nextGameRef = useRef(null);
  const loading = useRef(null);

  // The 2 MB clip library is only needed for the full modes. The one-tap landing
  // runs off the small lively.json, so load the library when a mode is opened
  // (or quietly a few seconds after landing, so the Menu is instant later).
  const ensureManifest = () => {
    if (manifest) return Promise.resolve(manifest);
    loading.current ||= E.loadManifest().then((m) => { setManifest(m); return m; }).catch((e) => { loading.current = null; setErr(e.message); throw e; });
    return loading.current;
  };
  useEffect(() => {
    const onHash = () => setSlug(parseHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (route === "play" || route === "about") { ensureManifest().catch(() => {}); return; }
    const t = setTimeout(() => ensureManifest().catch(() => {}), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);
  // Build (or reuse) the game the URL names, whenever the URL or library changes.
  useEffect(() => {
    if (!manifest || route !== "play") return;
    const r = ROUTE_BY_SLUG[slug];
    setGame((cur) => {
      if (cur && slugForGame(cur) === slug && cur.idx < E.ROUNDS) return cur;
      const pre = nextGameRef.current;
      const g = pre && pre.key === r.key && pre.mode === r.mode ? pre.game : newGame(manifest, r.key, r.mode, stats);
      nextGameRef.current = null;
      E.prefetchAll(manifest, { priority: g.rounds.map((c) => c.url) }).catch(() => {});
      return g;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest, slug, route]);
  // Static SEO copy below the app is for landing/home screens, not mid-game.
  useEffect(() => { document.body.classList.toggle("in-game", route === "play"); }, [route]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2200); };
  const goAbout = () => { location.hash = "#/about"; setMenuOpen(false); };
  const goHome = () => { setMenuOpen(false); if (PAGE !== "home") { location.href = "/"; return; } history.pushState(null, "", location.pathname + location.search); setSlug(""); scrollTo({ top: 0 }); };
  const start = (key, mode) => {
    const s = SLUG_BY_KEY[key] || "expert";
    setMenuOpen(false);
    if (PAGE !== "home") { location.href = "/#/" + s; return; }
    window.lbtrack?.("mode_start", { slug: s });
    // Reuse the speculative game we built during the last round if it matches the
    // requested mode — its clips are already warmed, so play begins instantly.
    if (manifest) {
      const pre = nextGameRef.current;
      const g = pre && pre.key === key && pre.mode === mode ? pre.game : newGame(manifest, key, mode, stats);
      nextGameRef.current = null;
      setGame(g);
      E.prefetchAll(manifest, { priority: g.rounds.map((c) => c.url) }).catch(() => {});
    } else setGame(null);
    if (parseHash() !== s) location.hash = "#/" + s;
    setSlug(s);
  };

  // Build and cache-warm the next same-mode game ahead of time. Idempotent for a
  // given mode so it runs at most once per game-end. Called when the player
  // reaches the final round, so the clips are already downloaded by the time they
  // hit "Play again" — eliminating the perceived load between games.
  const prepareNext = (key, mode) => {
    if (!manifest) return;
    const pre = nextGameRef.current;
    if (pre && pre.key === key && pre.mode === mode) return;
    const g = newGame(manifest, key, mode, stats);
    nextGameRef.current = { key, mode, game: g };
    E.prefetchAll(manifest, { priority: g.rounds.map((c) => c.url) }).catch(() => {});
  };

  // The moment the player lands on the last round (question 5) or the summary,
  // pre-warm the next game so replaying never stalls on a network fetch.
  useEffect(() => {
    if (game && game.idx >= E.ROUNDS - 1) prepareNext(game.modeKey, game.mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.idx, game?.modeKey, game?.mode]);

  const modals = (
    <>
      {menuOpen && <Menu manifest={manifest} current={route === "play" ? game : null} stats={stats} onPick={start} onAbout={goAbout} onHow={() => { setHowOpen(true); setMenuOpen(false); }} onSupport={() => { setSupportOpen(true); setMenuOpen(false); }} onClose={() => setMenuOpen(false)} />}
      {howOpen && <HowTo onClose={() => setHowOpen(false)} />}
      {supportOpen && <Support onClose={() => setSupportOpen(false)} />}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
  const shellProps = { onBrand: goHome, onMenu: () => { ensureManifest().catch(() => {}); setMenuOpen(true); }, onHow: () => setHowOpen(true) };

  // ---- the one-tap landing (home + every SEO landing page) ----
  if (route === "home" || route === "landing") {
    const cfg = LANDINGS[PAGE];
    return (
      <Shell variant="page" foot={false} {...shellProps}>
        <div className="narrow landing">
          {PAGE === "guess-the-script" ? (
            <ScriptQuiz rounds={10} h1={staticH1 || "Guess the Script"} sub="Ten real sentences, transcribed from people talking. Which language is each one written in?" onToast={showToast} />
          ) : (
            <QuickQuiz
              kind={cfg?.kind || "home"} title={cfg?.title || "Guess the Language"} rounds={cfg?.rounds || 5} lives={cfg?.lives || null}
              near={cfg?.near || 1} guess={cfg?.guess || "choice"} path={PAGE === "home" ? "/" : `/${PAGE}/`}
              h1={staticH1 || "Whose voice is this?"} sub={cfg?.sub || "Real people, 38 languages. Hear a few seconds, name the language."}
              onToast={showToast}
            />
          )}
          {PAGE === "home" && <HomeBelow stats={stats} onPick={start} onSupport={() => setSupportOpen(true)} />}
        </div>
        {modals}
      </Shell>
    );
  }

  if (err) return <Shell variant="page" {...shellProps}><div className="center"><p>😕 {err}</p></div></Shell>;
  if (!manifest || (route === "play" && !game)) {
    return <Shell variant="game" {...shellProps}><div className="center"><div className="brand pop"><span className="globe">🌍</span></div><p className="muted">Tuning in to the world…</p></div></Shell>;
  }

  const complete = game && game.idx >= Math.min(E.ROUNDS, game.rounds.length);
  const empty = game && game.rounds.length === 0;
  const inGame = route !== "about" && !complete && !empty;

  return (
    <Shell variant={inGame ? "game" : "page"} {...shellProps}>
      {route === "about" ? (
        <div className="narrow"><About onHome={goHome} /></div>
      ) : empty ? (
        <div className="narrow center"><EmptyMode onMenu={() => setMenuOpen(true)} /></div>
      ) : complete ? (
        <div className="narrow"><Summary game={game} stats={stats}
          onAgain={() => { window.lbtrack?.("play_again", { from: game.mode }); game.mode === "daily" ? start("map", "classic") : start(game.modeKey, game.mode); }}
          onDaily={() => { window.lbtrack?.("daily_nudge", { from: game.modeKey }); start("daily", "daily"); }}
          onMenu={() => setMenuOpen(true)} onShare={showToast} /></div>
      ) : (
        <GameView manifest={manifest} game={game} setGame={setGame} stats={stats} setStats={setStats} />
      )}
      {modals}
    </Shell>
  );
}

// Below the one-tap hero on the home page: every way to play, the sister
// games, and the support ask. The crawlable copy lives in index.html below this.
function HomeBelow({ stats, onPick, onSupport }) {
  const dailyDone = E.dailyDoneToday(stats);
  const streak = stats.streak || 0;
  return (
    <div className="home-below">
      <h2 className="display home-h2">More ways to play</h2>
      <button className={"daily-hero" + (dailyDone ? " done" : "")} onClick={() => onPick("daily", "daily")}>
        <span className="dh-cal">📅</span>
        <span className="dh-text">
          <span className="dh-title">Daily Challenge <span className="dh-badge">#{E.dailyNumber()}</span></span>
          <span className="dh-sub">{dailyDone ? `✓ Played today${streak ? ` · ${streak} 🔥 streak` : ""}` : "Five voices, the same for everyone on Earth today. Pin each one on the map."}</span>
        </span>
        <span className="dh-go">{dailyDone ? "↻" : "▶"}</span>
      </button>
      <button className="daily-hero expert-hero" onClick={() => onPick(EXPERT.key, EXPERT.mode)}>
        <span className="dh-cal">🎯</span>
        <span className="dh-text">
          <span className="dh-title">Expert Mode <span className="dh-badge pro">PRO</span></span>
          <span className="dh-sub">Go by ear and drop a pin anywhere on the world map.</span>
        </span>
        <span className="dh-go">▶</span>
      </button>
      <div className="home-grid">
        <a className="hg" href="/guess-the-language/"><span>🔊</span><b>Guess the Language</b><small>10-voice quiz</small></a>
        <a className="hg" href="/polyglot-test/"><span>🧠</span><b>Polyglot Test</b><small>20 languages, one score</small></a>
        <a className="hg" href="/language-guessing-game/"><span>♥</span><b>Three Lives</b><small>endless, 3 misses</small></a>
        <a className="hg" href="/guess-the-script/"><span>✍️</span><b>Guess the Script</b><small>read instead of listen</small></a>
        <a className="hg" href="/geoguessr-for-languages/"><span>📍</span><b>GeoGuessr for languages</b><small>hear it, pin it</small></a>
        {MODES.map((m) => (
          <button key={m.key} className="hg" onClick={() => onPick(m.key, m.mode)}><span>{m.emoji}</span><b>{m.t}</b><small>{m.d}</small></button>
        ))}
      </div>
      <AccentBanner where="home" />
      <a className="sister" href={LINKS.geography} onClick={() => window.lbtrack?.("geography_click", { where: "home" })}>
        <span className="sister-ico">🗺</span><span><b>Geography games</b><small>Flags, capitals, borders and daily map puzzles. Same makers.</small></span><span className="sister-go">→</span>
      </a>
      <SupportCard placement="home" />
    </div>
  );
}

export function AccentBanner({ where }) {
  return (
    <a className="accent-banner" href={LINKS.accentguessr} onClick={() => window.lbtrack?.("accentguessr_click", { where })}>
      <span className="ab-new">NEW</span>
      <span className="ab-text"><b>AccentGuessr: real people, real accents</b><small>Hong Kong or Beijing? Russia or Poland? Everyone speaks English: guess where they are from.</small></span>
      <span className="ab-go">Play →</span>
    </a>
  );
}

// ===== Menu (replaces the old home screen) =====
function Menu({ manifest, current, stats, onPick, onAbout, onHow, onSupport, onClose }) {
  const dailyDone = E.dailyDoneToday(stats);
  const streak = stats.streak || 0;
  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal card menu-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="display">Play a round</h2>
          <button className="iconbtn x" onClick={onClose}>✕</button>
        </div>

        <button className={"daily-hero" + (dailyDone ? " done" : "") + (current?.mode === "daily" ? " on" : "")} onClick={() => onPick("daily", "daily")}>
          <span className="dh-cal">📅</span>
          <span className="dh-text">
            <span className="dh-title">Daily Challenge <span className="dh-badge">#{E.dailyNumber()}</span></span>
            <span className="dh-sub">
              {dailyDone
                ? `✓ Played today${streak ? ` · ${streak} 🔥 streak` : ""} — tap to replay`
                : "Five clips. Everyone hears the same. Build a streak, share your card."}
            </span>
          </span>
          <span className="dh-go">{dailyDone ? "↻" : "▶"}</span>
        </button>

        <button className={"daily-hero expert-hero" + (current?.modeKey === "map" && current?.mode === "classic" ? " on" : "")} onClick={() => onPick(EXPERT.key, EXPERT.mode)}>
          <span className="dh-cal">🎯</span>
          <span className="dh-text">
            <span className="dh-title">Expert Mode <span className="dh-badge pro">PRO</span></span>
            <span className="dh-sub">The real test — go by ear and drop a pin anywhere on the world map.</span>
          </span>
          <span className="dh-go">▶</span>
        </button>

        <div className="menu-or"><span>or pick a lighter mode</span></div>

        <div className="menu-modes">
          {MODES.map((m) => (
            <button key={m.key} className={"menu-mode" + (current?.modeKey === m.key ? " on" : "")} onClick={() => onPick(m.key, m.mode)}>
              <span className="mm-emoji">{m.emoji}</span>
              <span className="mm-text"><span className="mm-t">{m.t}</span><span className="mm-d">{m.d}</span></span>
            </button>
          ))}
        </div>
        <div className="menu-modes menu-quick">
          <a className="menu-mode" href="/guess-the-language/"><span className="mm-emoji">🔊</span><span className="mm-text"><span className="mm-t">Guess the Language</span><span className="mm-d">10 voices, one tap each</span></span></a>
          <a className="menu-mode" href="/polyglot-test/"><span className="mm-emoji">🧠</span><span className="mm-text"><span className="mm-t">Polyglot Test</span><span className="mm-d">20 languages, one score</span></span></a>
          <a className="menu-mode" href="/guess-the-script/"><span className="mm-emoji">✍️</span><span className="mm-text"><span className="mm-t">Guess the Script</span><span className="mm-d">read instead of listen</span></span></a>
          <a className="menu-mode" href="/language-guessing-game/"><span className="mm-emoji">♥</span><span className="mm-text"><span className="mm-t">Three Lives</span><span className="mm-d">endless until 3 misses</span></span></a>
        </div>
        <AccentBanner where="menu" />
        <div className="menu-foot">
          <button className="linklike" onClick={onHow}>How to play</button>
          <span className="dotsep">·</span>
          <button className="linklike" onClick={onSupport}>☕ Support</button>
          <span className="dotsep">·</span>
          <button className="linklike" onClick={onAbout}>About — a demo by Levelbrook</button>
          <span className="dotsep">·</span>
          <a className="linklike" href="mailto:levelbrookteam@gmail.com">levelbrookteam@gmail.com</a>
        </div>
        <p className="faint" style={{ textAlign: "center", fontSize: 12.5, margin: "10px 0 0" }}>
          {manifest ? `${manifest.languages.length} languages · ${(manifest.count + (manifest.accents?.length || 0)).toLocaleString()} clips` : "38 languages · 2,700+ clips"}
        </p>
      </div>
    </div>
  );
}

function EmptyMode({ onMenu }) {
  return (
    <div className="card" style={{ padding: 28, textAlign: "center", maxWidth: 460 }}>
      <div style={{ fontSize: 40 }}>🎧</div>
      <h2 className="display" style={{ margin: "10px 0 6px" }}>Nothing to play here yet</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        This mode's clip library didn't load. Try a hard refresh (⌘⇧R), then pick a mode again.
      </p>
      <button className="btn" onClick={onMenu} style={{ marginTop: 8 }}>Choose a mode →</button>
    </div>
  );
}

// ===== Summary =====
// Finish screen: score, then the support card, then sharing as the big climax.
function Summary({ game, stats, onAgain, onDaily, onMenu, onShare }) {
  const total = game.scores.reduce((a, b) => a + b, 0);
  const rank = E.rankFor(total);
  const daily = game.mode === "daily";
  const streak = daily ? stats.streak || 0 : loadPlayStreak().streak || 0;
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      if (total >= 18000) { setTimeout(() => { sfx.fanfare(); burst({ count: 180, power: 1.15 }); }, 150); }
      else setTimeout(() => sfx.swoosh(), 100);
    }
  }, []);
  const share = E.shareText({ scores: game.scores, total, daily, streak, title: MODE_TITLE[game.modeKey] || "Free play", path: "/" });
  return (
    <div className="summary card fadein">
      <div className="round-label">{daily ? `Daily #${E.dailyNumber()} complete` : `${MODE_TITLE[game.modeKey] || "Game"} complete`}</div>
      <div className="bigscore">{total.toLocaleString()}</div>
      <div className="muted">out of {E.MAX_GAME.toLocaleString()}</div>
      <div className="ranklabel">{rank.icon} {rank.name}</div>
      <div className="qq-grid">{game.scores.map((p, k) => <span key={k}>{E.roundSquare(p)}</span>)}</div>
      {daily && (
        <div className="statgrid">
          <div className="stat"><div className="n">{streak} 🔥</div><div className="l">Day streak</div></div>
          <div className="stat"><div className="n">{stats.maxStreak || 0}</div><div className="l">Best streak</div></div>
          <div className="stat"><div className="n">{(stats.dailyBest || 0).toLocaleString()}</div><div className="l">Daily best</div></div>
        </div>
      )}
      <SupportCard placement={daily ? "finish_daily" : "finish_" + game.modeKey} />
      <ShareButton text={share} game={daily ? "daily" : game.modeKey} onToast={onShare} label={daily ? `Share Daily #${E.dailyNumber()}` : "Share your score"} />
      <pre className="sharecard small">{share}</pre>
      <div className="row">
        <button className="btn ghost" onClick={onAgain}>{daily ? "Play free mode →" : "↻ Play again"}</button>
      </div>
      <button className="linklike" style={{ display: "block", margin: "14px auto 0", color: "var(--accent2)" }} onClick={onMenu}>
        {daily ? "Choose another mode →" : "Try a different mode →"}
      </button>
      {game.mode === "accent" && <AccentBanner where="accent_summary" />}
      <DailyNudge daily={daily} stats={stats} onDaily={onDaily} />
    </div>
  );
}

// Returning players are the one thing the tracking shows working (players come
// back on their own, from a bookmark). Point every finished game at the daily
// loop: today's Daily if it is still open, otherwise the countdown to the next.
function untilNextDaily() {
  const ms = (E.todayDayNumber() + 1) * 86400000 - Date.now();
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function DailyNudge({ daily, stats, onDaily }) {
  const done = daily || E.dailyDoneToday(stats);
  const streak = stats.streak || 0;
  if (!done) {
    return (
      <button className="daily-hero nudge" onClick={onDaily}>
        <span className="dh-cal">📅</span>
        <span className="dh-text">
          <span className="dh-title">Today's Daily <span className="dh-badge">#{E.dailyNumber()}</span></span>
          <span className="dh-sub">Five clips, the same for everyone on Earth today. {streak ? `Keep your ${streak} 🔥 streak alive.` : "Start a streak."}</span>
        </span>
        <span className="dh-go">▶</span>
      </button>
    );
  }
  return (
    <div className="daily-next muted">
      Daily #{E.dailyNumber() + 1} unlocks in {untilNextDaily()}{streak ? ` · come back to make it ${streak + 1} 🔥` : " · bookmark this page and come back"}
    </div>
  );
}

function GameView({ manifest, game, setGame, stats, setStats }) {
  const clip = game.rounds[game.idx];
  const playsRef = useRef(game.plays);
  const roundStartRef = useRef(0); // set when the clip first starts — the speed clock
  const stageRef = useRef(null);
  // Every new round / reveal starts at the top of the stage so the player and
  // the sticky action button are immediately in view — never a scroll-hunt.
  useEffect(() => {
    stageRef.current?.scrollTo({ top: 0 });
    scrollTo({ top: 0 });
  }, [clip?.id, game.revealed]);
  const options = useMemo(
    () => (clip && game.guessMode === "choice" ? E.buildOptions(manifest, clip, game.mode === "accent" ? manifest.accentLanguages : manifest.languages) : []),
    [clip, game.guessMode, game.mode, manifest]
  );
  useEffect(() => { playsRef.current = game.plays || 0; }, [clip?.id, game.plays]);
  useEffect(() => { roundStartRef.current = 0; }, [clip?.id]); // reset the speed clock each round

  if (!clip) return null;
  const truth = manifest.langByCode[clip.lang];
  const isMap = game.guessMode === "map";
  // First listen of the round starts the speed clock; replays don't reset it.
  const onPlay = (count) => {
    playsRef.current = count;
    if (!roundStartRef.current) roundStartRef.current = performance.now();
  };

  // Resilience: if this round's audio file is missing/broken, mark it and
  // hot-swap in a working clip so the player never gets stuck on a dead file.
  function onAudioError() {
    E.brokenClips.add(clip.url);
    setGame((g) => {
      if (g.revealed || g.rounds[g.idx]?.url !== clip.url) return g;
      const alt = E.replacementClip(manifest, g, clip);
      if (!alt) return g;
      const rounds = g.rounds.slice();
      rounds[g.idx] = alt;
      return { ...g, rounds, ...freshRound() };
    });
  }

  function submit(payload) {
    if (game.revealed) return;
    E.markSeen(clip); // durably remember this clip so it won't repeat in future sessions
    let acc = 0;
    const plays = playsRef.current;
    if (game.guessMode === "map") acc = E.scoreMap(E.haversine(payload, clip.geo), plays);
    else if (game.guessMode === "choice") acc = E.scoreChoice(payload, clip, plays);
    else acc = E.scoreRegion(payload, clip, plays);
    // Reward speed: the bonus drains over the round and is scaled by accuracy.
    const elapsed = roundStartRef.current ? performance.now() - roundStartRef.current : 0;
    const bonus = E.speedBonus(elapsed, acc / E.MAX_ROUND);
    const pts = acc + bonus;
    if (pts >= 4000) burst({ count: pts >= 5200 ? 160 : 110, power: 1 });
    if (pts >= 2400) sfx.correct(); else sfx.wrong();
    setTimeout(() => sfx.swoosh(), 120);
    setGame((g) => ({
      ...g, revealed: true, lastPts: pts, lastBonus: bonus, plays,
      picked: game.guessMode === "choice" ? payload : g.picked,
      region: game.guessMode === "region" ? payload : g.region,
      guess: game.guessMode === "map" ? payload : g.guess,
    }));
  }

  function next() {
    setGame((g) => {
      const scores = [...g.scores, g.lastPts];
      const idx = g.idx + 1;
      if (idx >= E.ROUNDS) {
        const total = scores.reduce((a, b) => a + b, 0);
        setStats(E.saveGame(stats, { total, daily: g.mode === "daily" }));
        window.lbtrack?.("game_complete", { mode: g.mode, modeKey: g.modeKey, total });
        bumpPlayStreak();
      }
      return { ...g, scores, idx, ...freshRound() };
    });
  }

  const hit = isHit(game, clip);
  const totalNow = game.scores.reduce((a, b) => a + b, 0);

  return (
    <div ref={stageRef} className={"stage" + (isMap ? " has-map" : "") + (game.revealed ? " revealing" : "")}>
      <div className="stage-inner fadein" key={clip.id}>
        <div className="progress">
          <div className="dots">
            {Array.from({ length: E.ROUNDS }).map((_, i) => (
              <span key={i} className={"dot" + (i < game.idx ? " done" : i === game.idx ? " cur" : "")} />
            ))}
          </div>
          <div className="score-now">{totalNow.toLocaleString()} <span>pts</span></div>
        </div>

        {!game.revealed && <SpeedMeter startRef={roundStartRef} />}

        {!game.revealed && <AudioPlayer src={clip.url} plays={game.plays} onPlay={onPlay} onError={onAudioError} autoplay />}

        {!game.revealed && <ReportAudio clip={clip} />}

        {!game.revealed && !isMap && (
          <GuessArea game={game} options={options} regions={manifest.regions} onSubmit={submit} />
        )}

        {game.revealed && (
          <>
            <Reveal clip={clip} truth={truth} hit={hit} pts={game.lastPts} game={game} />
            <DialectBonus manifest={manifest} clip={clip} game={game} setGame={setGame} />
            <button className="btn next-btn" onClick={next}>
              {game.idx + 1 >= E.ROUNDS ? "See results →" : "Next round →"}
            </button>
          </>
        )}
      </div>

      {isMap && (
        <div className={"map-overlay" + (game.revealed ? " revealed" : "")}>
          <MapGuess
            round={game.idx}
            guess={game.guess}
            answer={clip.geo}
            homeland={game.revealed ? clip.homeland : undefined}
            revealed={game.revealed}
            onPick={game.revealed ? undefined : (ll) => setGame((g) => ({ ...g, guess: ll }))}
          />
          {!game.revealed && (
            <button className="btn" disabled={!game.guess} onClick={() => submit(game.guess)}>
              {game.guess ? "Guess →" : "Tap the map to drop a pin"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Live, draining "lock it in fast" meter — the competitive heartbeat of a round.
// It sits full until the clip actually starts, then ticks down in real time.
function SpeedMeter({ startRef }) {
  const [frac, setFrac] = useState(1);
  useEffect(() => {
    let raf;
    const tick = () => {
      const s = startRef.current;
      setFrac(s ? E.speedFrac(performance.now() - s) : 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const pts = Math.round(E.SPEED_MAX * frac);
  return (
    <div className={"speed" + (frac <= 0 ? " spent" : frac > 0.66 ? " hot" : "")} aria-hidden="true">
      <span className="speed-ico">⚡</span>
      <div className="speed-track"><div className="speed-fill" style={{ width: frac * 100 + "%" }} /></div>
      <span className="speed-val">{pts > 0 ? `+${pts}` : "no bonus"}</span>
    </div>
  );
}

// A discreet "this clip is bad" flag under the player. Posts the clip's id +
// metadata to the Levelbrook Rails ingest so dead-air / garbled / mislabeled
// clips can be reviewed and pruned from the corpus. Self-contained: it owns its
// own idle → sending → done/error state and never blocks gameplay.
function ReportAudio({ clip }) {
  const [state, setState] = useState("idle"); // idle | sending | done | error
  // New clip ⇒ reset back to a fresh flag control.
  useEffect(() => { setState("idle"); }, [clip?.id]);

  if (state === "done") {
    return <div className="report-audio done">🚩 Thanks — flagged for review</div>;
  }

  const send = () => {
    if (state === "sending") return;
    setState("sending");
    reportBadAudio(clip)
      .then(() => setState("done"))
      .catch(() => setState("error"));
  };

  return (
    <button
      className="report-audio linklike"
      onClick={send}
      disabled={state === "sending"}
      title="Report a clip with no sound, dead air, or the wrong language"
    >
      {state === "sending" ? "Sending…" : state === "error" ? "Couldn't send — tap to retry" : "🚩 Report bad audio"}
    </button>
  );
}

function GuessArea({ game, options, regions, onSubmit }) {
  if (game.guessMode === "choice") {
    return (
      <div className="choices input-panel">
        {options.map((o) => (
          <button key={o.code} className="choice" onClick={() => onSubmit(o)}>{o.name}</button>
        ))}
      </div>
    );
  }
  if (game.guessMode === "region") {
    return (
      <div className="regions input-panel">
        {regions.map((r) => (
          <button key={r} className="region" onClick={() => onSubmit(r)}>
            <span style={{ marginRight: 8 }}>{REGION_EMOJI[r] || "🌍"}</span>{r}
          </button>
        ))}
      </div>
    );
  }
  return null;
}

function Reveal({ clip, truth, hit, pts, game }) {
  const f = FACTS[clip.lang] || fallbackFact;
  const accent = game.mode === "accent";
  const dist = game.guessMode === "map" && game.guess ? E.haversine(game.guess, clip.geo) : null;
  const golden = game.plays === 1;
  const said = accent ? E.ACCENT_PASSAGE : clip.text;
  return (
    <div className="reveal card pop">
      <div className={"res " + (hit ? "hit" : "miss")}>
        {hit
          ? (golden ? "🦻 Golden Ear!" : accent ? "✓ Great ear for accents" : "✓ Nicely heard")
          : (accent ? "This speaker grew up speaking…" : "That one was…")}
      </div>

      {said && (
        <div className="said">
          <div className="said-label">{accent ? "Everyone read this passage" : "What you just heard"}</div>
          <p className="said-text">“{said}”</p>
          {!accent && clip.text_en && (
            <>
              <div className="said-en-label">English translation</div>
              <p className="said-en">{clip.text_en}</p>
            </>
          )}
        </div>
      )}

      <div className="answerline">
        <span className="answerline-flag">{E.flag(clip.country)}</span>
        <span>
          <div className="ans display">
            {clip.lang_name}
            {clip.dialect && <span className="dialect-badge">{clip.dialect_short}</span>}
          </div>
          <div className="sub">
            {clip.dialect ? clip.dialect : (accent ? "native language" : clip.region)}
            {" · "}{accent ? clip.region : clip.family}
          </div>
        </span>
      </div>

      <div className="factbox">
        <div><b style={{ color: "var(--ink)" }}>Spoken in {countryName(clip.country)}</b> · {f.speakers} speakers</div>
        <div style={{ marginTop: 6 }}>{f.note}</div>
        {accent && <div style={{ marginTop: 6 }} className="faint">In Accent Mode the words are identical — only the accent gives the speaker away.</div>}
      </div>

      <div className="pts">+{pts.toLocaleString()} <small>pts</small></div>
      {game.lastBonus > 0 && <div className="speed-tag">⚡ +{game.lastBonus.toLocaleString()} speed bonus</div>}
      {game.dialectBonus > 0 && <div className="speed-tag">🎯 +{game.dialectBonus.toLocaleString()} dialect bonus</div>}
      {dist != null && <div className="dist-tag">📍 {dist.toLocaleString()} km from a heartland of the language</div>}
    </div>
  );
}

// The dialect bonus: once the language is revealed, languages with a real
// regional split invite a second, optional one-tap guess — which *variety* was
// it? Correct picks add DIALECT_BONUS to the round. It only renders when the clip
// carries a dialect and the corpus has ≥2 varieties of that language to choose
// between, so it never appears as a trivial single-option "guess".
function DialectBonus({ manifest, clip, game, setGame }) {
  const opts = useMemo(() => E.dialectOptions(manifest, clip), [manifest, clip]);
  if (!opts.length) return null;
  const picked = game.dialectPick;
  const right = picked === clip.dialect_code;
  return (
    <div className="dialect-bonus card pop">
      <div className="db-label">🎯 Bonus — which variety did you hear?</div>
      {!picked ? (
        <div className="db-choices">
          {opts.map((o) => (
            <button
              key={o.code}
              className="db-choice"
              onClick={() =>
                setGame((g) => {
                  if (g.dialectPick) return g;
                  const bonus = E.scoreDialect(o.code, clip);
                  return { ...g, dialectPick: o.code, dialectBonus: bonus, lastPts: g.lastPts + bonus };
                })
              }
            >
              <span className="db-flag">{E.flag(o.country)}</span> {o.short}
            </button>
          ))}
        </div>
      ) : (
        <div className={"db-result " + (right ? "hit" : "miss")}>
          {right
            ? `✓ Right — ${clip.dialect} (+${E.DIALECT_BONUS.toLocaleString()})`
            : `✗ It was ${clip.dialect}`}
        </div>
      )}
    </div>
  );
}

// ===== chrome =====
function MuteToggle() {
  const [m, setM] = useState(isMuted());
  useEffect(() => onMute(setM), []);
  return (
    <button className="iconbtn mute" title={m ? "Sound effects off" : "Sound effects on"} aria-label="Toggle sound effects"
      onClick={() => { unlock(); setMuted(!m); if (m) setTimeout(() => sfx.tap(), 30); }}>{m ? "🔇" : "🔊"}</button>
  );
}
function Shell({ children, variant = "page", foot = true, onBrand, onMenu, onHow }) {
  const game = variant === "game";
  return (
    <div className={"app" + (game ? " app-game" : "")}>
      <div className="topbar">
        <a className="brand display" href="/" onClick={(e) => { if (onBrand) { e.preventDefault(); onBrand(); } }}><span className="globe">🌍</span><span>{BRAND.a}<b>{BRAND.b}</b></span></a>
        <div className="topnav">
          <MuteToggle />
          {onHow && <button className="iconbtn howbtn" title="How to play" onClick={onHow}>?</button>}
          {onMenu && <button className="menubtn" onClick={onMenu}>Menu</button>}
          <a className="geolink" href={LINKS.geography} title="More geography games: flags, capitals, borders, daily puzzles" onClick={() => window.lbtrack?.("geography_click", { where: "topnav" })}><span className="geoicon">🗺</span><span className="geotext">Geography</span></a>
          <a className="geolink" href={LINKS.accentguessr} title="AccentGuessr: hear English, guess the accent" onClick={() => window.lbtrack?.("accentguessr_click", { where: "topnav" })}><span className="geoicon">👂</span><span className="geotext">Accents</span></a>
          <a className="suppill" href={LINKS.coffee} target="_blank" rel="noreferrer" title="Free, no ads, no account. Kept alive by players." onClick={() => window.lbtrack?.("support_click", { placement: "topbar", page: PAGE })}>♥ Support</a>
          <a className="hire" href={`https://levelbrook.com/hire/?ref=${BRAND.ref}`} target="_blank" rel="noreferrer" title="Levelbrook builds software like this — hire our team">Hire us</a>
        </div>
      </div>
      {children}
      {!game && foot && (
        <div className="foot narrow">
          <div className="by">Free, no ads, no account · <a href={LINKS.coffee} target="_blank" rel="noreferrer" onClick={() => window.lbtrack?.("support_click", { placement: "footer", page: PAGE })}>☕ support it</a> · made by <b>Levelbrook</b> · <a href="#/about">who we are</a></div>
          <div style={{ marginTop: 4 }}>More games: <a href={LINKS.geography} onClick={() => window.lbtrack?.("geography_click", { where: "footer" })}>Geography games</a> · <a href={LINKS.accentguessr} onClick={() => window.lbtrack?.("accentguessr_click", { where: "footer" })}>AccentGuessr</a> · <a href={LINKS.all}>All games and tools</a></div>
          <div style={{ marginTop: 4 }}>Voices: short YouTube excerpts, Whisper-verified · Classic accent archive: The Speech Accent Archive (GMU)</div>
        </div>
      )}
    </div>
  );
}

function HowTo({ onClose }) {
  const rows = [
    ["▶", "The clip plays automatically — go by ear alone. The words stay hidden until you guess. Replaying costs points."],
    ["🌍", "Guess where it's spoken: drop a pin, pick a region, or choose a language."],
    ["🔎", "After you guess, see exactly what the speaker said and where the language lives."],
    ["🦻", "Nail it on the first listen for a Golden Ear bonus. Five rounds make a game."],
    ["🎯", "Dialect bonus: for languages with a big regional split (Spanish, Portuguese, French…), name the variety you heard after the reveal for bonus points — a wrong call never costs you."],
    ["📅", "Daily Challenge: everyone hears the same five clips. Build a streak and share your emoji card."],
    ["🗣️", "Accent Mode: every speaker reads the same English passage — guess where they grew up."],
  ];
  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal card howto-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="display">How to play</h2>
          <button className="iconbtn x" onClick={onClose}>✕</button>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>A celebration of how the world sounds. Be curious, not perfect.</p>
        <div className="howrows">
          {rows.map(([n, t]) => (
            <div className="howrow" key={t}><span className="n">{n}</span><span>{t}</span></div>
          ))}
        </div>
        <button className="btn" onClick={onClose} style={{ marginTop: 8 }}>Let's go</button>
      </div>
    </div>
  );
}

function isHit(game, clip) {
  if (game.guessMode === "choice") return game.picked?.code === clip.lang;
  if (game.guessMode === "region") return game.region === clip.region;
  if (game.guessMode === "map") return game.guess && E.haversine(game.guess, clip.geo) < 800;
  return false;
}
