// quick.jsx — the one-tap games that open every page.
//
// QuickQuiz: "▶ Tap to hear a mystery voice". One tap plays a lively clip and
// shows four language choices at once (or a world map in the map variant);
// answering reveals flag, language, where it is spoken and what was said, with
// a sound and confetti; then "Next voice". After N voices (or when the lives
// run out) the finish card makes sharing the climax, with support just above.
//
// ScriptQuiz: the same loop with text instead of audio ("which language is
// this written in?"), using the clip transcripts from public/script.json.
import { useEffect, useMemo, useRef, useState } from "react";
import * as E from "./engine.js";
import { FACTS, fallbackFact } from "./facts.js";
import { burst } from "./confetti.js";
import { sfx, unlock } from "./sfx.js";
import { resultText, shareResult, bumpPlayStreak } from "./share.js";
import { BRAND, LINKS, PAGE } from "./brand.js";
import MapGuess from "./map.jsx";

const REGION_NAMES = (() => { try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; } })();
export const countryName = (cc) => { try { return REGION_NAMES?.of(cc) || cc; } catch { return cc; } };
const track = (name, data) => window.lbtrack?.(name, { page: PAGE, ...data });

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// ---- data -------------------------------------------------------------------
const cache = {};
export function loadJSON(path) {
  cache[path] ||= fetch(path).then((r) => { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
  cache[path].catch(() => { delete cache[path]; });
  return cache[path];
}

const SEEN_KEY = "hb.quickseen.v1";
const loadSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY)) || []); } catch { return new Set(); } };
const saveSeen = (id) => {
  try {
    const s = [id, ...(JSON.parse(localStorage.getItem(SEEN_KEY)) || []).filter((x) => x !== id)].slice(0, 120);
    localStorage.setItem(SEEN_KEY, JSON.stringify(s));
  } catch {}
};

// A run of clips with distinct languages: the first is one of the very
// liveliest the player has not heard yet, the rest are spread across languages.
function buildSequence(clips, n) {
  const seen = loadSeen();
  const fresh = clips.filter((c) => !seen.has(c.id));
  const src = fresh.length >= Math.min(n, 30) ? fresh : clips;
  const top = shuffle([...src].sort((a, b) => b.lively - a.lively).slice(0, 18));
  const out = [];
  const used = new Set();
  const take = (c) => { out.push(c); used.add(c.lang); };
  if (top.length) take(top[0]);
  for (const c of shuffle(src)) {
    if (out.length >= n) break;
    if (!used.has(c.lang)) take(c);
  }
  // Fewer languages than rounds: allow repeats with different clips.
  for (const c of shuffle(src)) {
    if (out.length >= n) break;
    if (!out.includes(c) && out[out.length - 1]?.lang !== c.lang) out.push(c);
  }
  return out;
}

// Correct answer + 3 distractors. `near` = how many come from the same family or
// region (harder); the rest are anywhere in the world.
function optionsFor(languages, clip, near = 1) {
  const others = languages.filter((l) => l.code !== clip.lang);
  const close = shuffle(others.filter((l) => l.family === clip.family || l.region === clip.region)).slice(0, near);
  const far = shuffle(others.filter((l) => !close.includes(l))).slice(0, 3 - close.length);
  const correct = languages.find((l) => l.code === clip.lang) || { code: clip.lang, name: clip.lang_name, family: clip.family, region: clip.region };
  return shuffle([correct, ...close, ...far]);
}

// Where the "real" modes live (the Menu on the home page; elsewhere a link home).
export const modeHref = (slug) => (PAGE === "home" ? `#/${slug}` : `/#/${slug}`);

// ---- finish card -----------------------------------------------------------
export function SupportCard({ placement }) {
  const click = (to) => track("support_click", { placement, to });
  return (
    <div className="supcard">
      <div className="supcard-text">
        <b>Free, no ads, no account. Kept alive by players.</b>
        <small>If {BRAND.name} made you grin, a coffee keeps new voices coming.</small>
      </div>
      <div className="supcard-btns">
        <a className="supbtn coffee" href={LINKS.coffee} target="_blank" rel="noreferrer" onClick={() => click("coffee")}>☕ Buy me a coffee</a>
        <a className="supbtn patreon" href={LINKS.patreon} target="_blank" rel="noreferrer" onClick={() => click("patreon")}>♥ Patreon</a>
      </div>
    </div>
  );
}

export function ShareButton({ text, game, onToast, label = "Share your result" }) {
  const [state, setState] = useState(null);
  const go = async () => {
    const r = await shareResult(text, game);
    setState(r);
    if (r === "copied") onToast?.("Copied! Paste it to a friend or the group chat 🌍");
    if (r === "failed") onToast?.("Press and hold the card to copy");
  };
  return (
    <button className="btn share-btn" onClick={go}>
      <span className="share-ico">📣</span> {state === "copied" ? "Copied: paste it anywhere" : state === "shared" ? "Shared! Send another" : label}
    </button>
  );
}

// The sister games, offered at every finish.
function SisterLinks() {
  return (
    <div className="mode-links">
      <a className="ml" href={LINKS.accentguessr} onClick={() => track("accentguessr_click", { where: "finish" })}><span>👂</span><b>AccentGuessr</b><small>guess the accent</small></a>
      <a className="ml" href={LINKS.geography} onClick={() => track("geography_click", { where: "finish" })}><span>🗺</span><b>Geography</b><small>flags, capitals, maps</small></a>
    </div>
  );
}

function ModeLinks({ compact }) {
  const go = (slug) => () => track("mode_cta", { slug });
  return (
    <div className={"mode-links" + (compact ? " compact" : "")}>
      <a className="ml daily" href={modeHref("daily")} onClick={go("daily")}><span>📅</span><b>Daily #{E.dailyNumber()}</b><small>same 5 voices for everyone</small></a>
      <a className="ml" href={modeHref("expert")} onClick={go("expert")}><span>🎯</span><b>Expert map</b><small>pin it on the globe</small></a>
      {!compact && <a className="ml" href="/polyglot-test/" onClick={go("polyglot")}><span>🧠</span><b>Polyglot test</b><small>20 languages</small></a>}
      {!compact && <a className="ml" href="/guess-the-script/" onClick={go("script")}><span>✍️</span><b>Guess the script</b><small>read, don't listen</small></a>}
    </div>
  );
}

// ---- QuickQuiz ---------------------------------------------------------------
export default function QuickQuiz({
  kind = "home", title = "Guess the Language", h1, sub, rounds = 5, lives = null,
  guess = "choice", near = 1, path = "/", onToast, banner,
}) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [seq, setSeq] = useState([]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | q | rev | done
  const [picked, setPicked] = useState(null);
  const [pin, setPin] = useState(null);
  const [results, setResults] = useState([]); // { ok, pts, sq }
  const [left, setLeft] = useState(lives);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const cur = useRef(null);
  const pre = useRef(null);
  const firstPlay = useRef(false);
  const firstAnswer = useRef(false);
  const total = lives ? Infinity : rounds;

  useEffect(() => {
    loadJSON("/lively.json").then((d) => {
      setData(d);
      setSeq(buildSequence(d.clips, lives ? 60 : rounds));
    }).catch((e) => setErr(e.message));
  }, []);

  // Two audio elements: the current clip and the next one, preloaded. "Next
  // voice" swaps them, so the next clip starts with no network wait.
  useEffect(() => {
    const mk = () => {
      const a = new Audio();
      a.preload = "auto";
      a.addEventListener("playing", () => { if (a === cur.current) { setPlaying(true); setBlocked(false); } });
      a.addEventListener("pause", () => { if (a === cur.current) setPlaying(false); });
      a.addEventListener("ended", () => { if (a === cur.current) setPlaying(false); });
      return a;
    };
    cur.current = mk();
    pre.current = mk();
    return () => { [cur.current, pre.current].forEach((a) => { try { a.pause(); a.removeAttribute("src"); a.load(); } catch {} }); };
  }, []);
  useEffect(() => {
    if (!seq.length || !cur.current) return;
    if (phase === "idle" && i === 0 && !cur.current.src) { cur.current.src = seq[0].url; cur.current.load(); }
    const nx = seq[i + 1];
    if (nx && pre.current && pre.current.src !== nx.url) { pre.current.src = nx.url; pre.current.load(); }
  }, [seq, i, phase]);

  const clip = seq[i];
  const options = useMemo(() => (clip && data ? optionsFor(data.languages, clip, near) : []), [clip, data, near]);

  const playCur = () => {
    const a = cur.current;
    if (!a) return;
    try { a.currentTime = 0; } catch {}
    const p = a.play();
    if (p && p.catch) p.catch(() => setBlocked(true));
  };

  const start = () => {
    if (!clip) return;
    unlock();
    sfx.tap();
    playCur();
    setPhase("q");
    if (!firstPlay.current) { firstPlay.current = true; track("first_play", { kind, lang: clip.lang }); }
  };

  const answer = (ok, pts, extra) => {
    saveSeen(clip.id);
    const sq = guess === "map" ? E.roundSquare(pts) : ok ? "🟩" : extra?.family ? "🟨" : "🟥";
    const next = [...results, { ok, pts, sq }];
    setResults(next);
    if (!firstAnswer.current) { firstAnswer.current = true; track("first_answer", { kind, ok, lang: clip.lang }); }
    let run = 0;
    for (let k = next.length - 1; k >= 0 && next[k].ok; k--) run++;
    if (ok) {
      if (run >= 3) { sfx.fanfare(); burst({ count: 170, power: 1.15 }); }
      else { sfx.correct(); burst({ count: 90, power: 0.9 }); }
    } else {
      sfx.wrong();
      if (lives) setLeft((l) => l - 1);
    }
    setTimeout(() => sfx.swoosh(), 120);
    setPhase("rev");
  };

  const pickChoice = (o) => {
    if (phase !== "q") return;
    setPicked(o.code);
    const ok = o.code === clip.lang;
    answer(ok, ok ? 1 : 0, { family: !ok && o.family === clip.family });
  };
  const lockPin = () => {
    if (!pin) return;
    const km = E.haversine(pin, clip.geo);
    const pts = E.scoreMap(km, 1);
    answer(km < 900, pts);
  };

  const outOfLives = lives && left <= 0;
  const last = outOfLives || i + 1 >= Math.min(total, seq.length);
  const next = () => {
    if (last) {
      try { cur.current.pause(); } catch {}
      const streak = bumpPlayStreak();
      track("quick_done", { kind, score: results.filter((r) => r.ok).length, n: results.length, streak });
      setPhase("done");
      return;
    }
    // Swap in the preloaded element and play inside this tap.
    try { cur.current.pause(); } catch {}
    const a = pre.current;
    pre.current = cur.current;
    cur.current = a;
    if (a.src !== seq[i + 1].url) a.src = seq[i + 1].url;
    setPlaying(false);
    playCur();
    setI(i + 1);
    setPicked(null);
    setPin(null);
    setPhase("q");
  };
  const again = () => {
    const fresh = buildSequence(data.clips, lives ? 60 : rounds);
    setSeq(fresh);
    setResults([]);
    setLeft(lives);
    setI(0);
    setPicked(null);
    setPin(null);
    const a = cur.current;
    a.src = fresh[0].url;
    playCur();
    setPhase("q");
    track("quick_again", { kind });
  };

  if (err) return <div className="qq card"><p className="muted">Could not load the voices. Check your connection and reload.</p></div>;

  const score = results.filter((r) => r.ok).length;

  // ---- finish -----------------------------------------------------------------
  if (phase === "done") {
    const n = results.length;
    const isPoly = kind === "polyglot";
    const langsRight = new Set(results.map((r, k) => (r.ok ? seq[k].lang : null)).filter(Boolean)).size;
    const line = guess === "map"
      ? `📍 ${results.reduce((a, r) => a + r.pts, 0).toLocaleString()} pts · ${score}/${n} within 900 km`
      : isPoly ? `🧠 I recognise ${langsRight} of ${n} languages` : lives ? `🎧 ${score} voices named before 3 misses` : `🎧 ${score}/${n} voices named`;
    const verdict = guess === "map" ? null : polyVerdict(score / Math.max(1, n));
    const text = resultText({ title, grid: results.map((r) => r.sq), line, streak: bumpPlayStreak(), path });
    return (
      <div className="qq qq-done card pop">
        <div className="round-label">{title} · #{E.dailyNumber()}</div>
        <div className="qq-big">{isPoly ? langsRight : guess === "map" ? results.reduce((a, r) => a + r.pts, 0).toLocaleString() : score}<small>{isPoly ? ` / ${n} languages` : guess === "map" ? " pts" : lives ? " voices" : ` / ${n}`}</small></div>
        {isPoly && <div className="qq-verdict">You recognise {langsRight} language{langsRight === 1 ? "" : "s"} by ear</div>}
        {verdict && <div className="qq-rank">{verdict}</div>}
        <div className="qq-grid">{results.map((r, k) => <span key={k} title={seq[k]?.lang_name}>{r.sq}</span>)}</div>
        <SupportCard placement={`finish_${kind}`} />
        <ShareButton text={text} game={kind} onToast={onToast} />
        <pre className="sharecard small">{text}</pre>
        <div className="row">
          <button className="btn ghost" onClick={again}>▶ {lives ? "Try again" : `Play ${n} more`}</button>
        </div>
        <div className="qq-cta-label">Ready for the real test?</div>
        <ModeLinks />
        <SisterLinks />
      </div>
    );
  }

  // ---- idle hero --------------------------------------------------------------
  if (phase === "idle") {
    return (
      <div className="qq qq-hero">
        {banner}
        {h1 && <h1 className="qq-h1 display">{h1}</h1>}
        {sub && <p className="qq-sub">{sub}</p>}
        <button className={"tapbtn" + (clip ? "" : " loading")} onClick={start} disabled={!clip} aria-label="Tap to hear a mystery voice">
          <span className="tap-rings"><i /><i /><i /></span>
          <span className="tap-play">▶</span>
          <span className="tap-label">{clip ? "Tap to hear a mystery voice" : "Tuning in…"}</span>
        </button>
        <p className="qq-hint">🔊 Sound on · {guess === "map" ? "then drop a pin where it's spoken" : "then pick the language"} · {lives ? "3 lives" : `${rounds} voices`}</p>
      </div>
    );
  }

  // ---- question / reveal --------------------------------------------------------
  const truth = data?.languages.find((l) => l.code === clip.lang);
  const hit = results[i]?.ok;
  return (
    <div className="qq qq-play">
      <div className="qq-top">
        <div className="dots">
          {lives
            ? Array.from({ length: lives }).map((_, k) => <span key={k} className={"heart" + (k < left ? "" : " lost")}>♥</span>)
            : Array.from({ length: Math.min(total, seq.length) }).map((_, k) => (
              <span key={k} className={"dot" + (k < results.length ? (results[k].ok ? " done" : " miss") : k === i ? " cur" : "")} />
            ))}
        </div>
        <div className="qq-count">{lives ? `${score} named` : `Voice ${i + 1} of ${Math.min(total, seq.length)}`}</div>
      </div>

      <div className={"qq-listen" + (playing ? " on" : "")}>
        <button className="qq-orb" onClick={() => { if (playing) cur.current.pause(); else playCur(); }} aria-label={playing ? "Pause" : "Play again"}>
          {playing ? "❚❚" : blocked ? "▶" : "↻"}
        </button>
        <div className="qq-eq" aria-hidden="true">{Array.from({ length: 12 }).map((_, k) => <i key={k} />)}</div>
        <div className="qq-listen-t">{blocked ? "Tap ▶ to play" : playing ? "Listening…" : phase === "q" ? "Hear it again" : "Replay the voice"}</div>
      </div>

      {phase === "q" && guess === "choice" && (
        <>
          <div className="qq-q">Which language is this?</div>
          <div className="choices qq-choices">
            {options.map((o) => <button key={o.code} className="choice" onClick={() => pickChoice(o)}>{o.name}</button>)}
          </div>
        </>
      )}
      {guess === "map" && (
        <div className="qq-map">
          {phase === "q" && <div className="qq-q">Where on Earth is this spoken? Tap the map.</div>}
          <MapGuess round={i} guess={pin} answer={clip.geo} revealed={phase === "rev"} onPick={phase === "q" ? (ll) => setPin(ll) : undefined} />
          {phase === "q" && <button className="btn" disabled={!pin} onClick={lockPin}>{pin ? "Lock in my guess →" : "Tap the map to drop a pin"}</button>}
        </div>
      )}

      {phase === "rev" && (
        <>
          {guess === "choice" && (
            <div className="choices qq-choices answered">
              {options.map((o) => (
                <button key={o.code} disabled className={"choice" + (o.code === clip.lang ? " correct" : o.code === picked ? " wrong" : "")}>{o.name}</button>
              ))}
            </div>
          )}
          <RevealCard clip={clip} truth={truth} hit={hit} pts={guess === "map" ? results[i]?.pts : null} km={guess === "map" && pin ? E.haversine(pin, clip.geo) : null} />
          <button className="btn next-btn qq-next" onClick={next}>
            {last ? (outOfLives ? "Out of lives: see your result →" : "See my result →") : "Next voice ▶"}
          </button>
          {i === 0 && kind === "home" && <div className="qq-cta-label">Or jump into a full game</div>}
          {i === 0 && kind === "home" && <ModeLinks compact />}
        </>
      )}
    </div>
  );
}

function polyVerdict(f) {
  if (f >= 0.95) return "🦻 Golden Ear";
  if (f >= 0.8) return "🧠 Linguist";
  if (f >= 0.6) return "🗣️ Polyglot";
  if (f >= 0.4) return "🧳 Traveller";
  return "🎧 Curious ear";
}

export function RevealCard({ clip, truth, hit, pts, km, extra }) {
  const f = FACTS[clip.lang] || fallbackFact;
  const text = (clip.text || "").length > 240 ? clip.text.slice(0, 236).replace(/\s+\S*$/, "") + "…" : clip.text;
  return (
    <div className="reveal qq-reveal card pop">
      <div className={"res " + (hit ? "hit" : "miss")}>{hit ? pickCheer() : "Not quite. It was…"}</div>
      <div className="answerline">
        <span className="answerline-flag qq-flag">{E.flag(clip.country)}</span>
        <span>
          <div className="ans display">{clip.lang_name}{clip.dialect_short && <span className="dialect-badge">{clip.dialect_short}</span>}</div>
          <div className="sub">Spoken in {countryName(clip.country)} · {f.speakers} speakers · {truth?.family || clip.family}</div>
        </span>
      </div>
      {extra}
      {text && (
        <div className="said">
          <div className="said-label">What they said</div>
          <p className="said-text">“{text}”</p>
          {clip.text_en && <p className="said-en">{clip.text_en}</p>}
        </div>
      )}
      <div className="factbox">{f.note}</div>
      {pts != null && <div className="pts">+{pts.toLocaleString()} <small>pts</small></div>}
      {km != null && <div className="dist-tag">📍 {km.toLocaleString()} km from where it's spoken</div>}
    </div>
  );
}
const CHEERS = ["✓ Nailed it!", "✓ Great ear!", "✓ Spot on!", "✓ You heard it!", "✓ Bang on!"];
const pickCheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];

// ---- ScriptQuiz ----------------------------------------------------------------
export function ScriptQuiz({ rounds = 10, h1, sub, onToast, path = "/guess-the-script/" }) {
  const [data, setData] = useState(null);
  const [seq, setSeq] = useState([]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState([]);
  const audio = useRef(null);
  const first = useRef(false);
  const build = (d) => buildSequence(d.clips, rounds);
  useEffect(() => { loadJSON("/script.json").then((d) => { setData(d); setSeq(build(d)); }).catch(() => {}); }, []);
  useEffect(() => () => { try { audio.current?.pause(); } catch {} }, []);
  const clip = seq[i];
  // Distractors: two in the same script where possible (so it is about the
  // language, not just the alphabet), one from anywhere.
  const options = useMemo(() => {
    if (!clip || !data) return [];
    const same = shuffle([...new Set(data.clips.filter((c) => c.script === clip.script && c.lang !== clip.lang).map((c) => c.lang))]).slice(0, 2);
    const langs = data.languages;
    const pickL = (code) => langs.find((l) => l.code === code);
    const others = shuffle(langs.filter((l) => l.code !== clip.lang && !same.includes(l.code))).slice(0, 3 - same.length);
    return shuffle([pickL(clip.lang), ...same.map(pickL), ...others].filter(Boolean));
  }, [clip, data]);

  const start = () => { unlock(); sfx.tap(); setPhase("q"); if (!first.current) { first.current = true; track("first_play", { kind: "script" }); } };
  const pick = (o) => {
    if (phase !== "q") return;
    const ok = o.code === clip.lang;
    setPicked(o.code);
    const next = [...results, { ok, sq: ok ? "🟩" : "🟥" }];
    setResults(next);
    if (next.length === 1) track("first_answer", { kind: "script", ok, lang: clip.lang });
    if (ok) { sfx.correct(); burst({ count: 80, power: 0.9 }); } else sfx.wrong();
    setTimeout(() => sfx.swoosh(), 120);
    setPhase("rev");
  };
  const hear = () => {
    try { audio.current?.pause(); } catch {}
    audio.current = new Audio(clip.url);
    audio.current.play().catch(() => {});
    track("script_hear", { lang: clip.lang });
  };
  const next = () => {
    try { audio.current?.pause(); } catch {}
    if (i + 1 >= seq.length) { bumpPlayStreak(); track("quick_done", { kind: "script", score: results.filter((r) => r.ok).length, n: results.length }); setPhase("done"); return; }
    setI(i + 1); setPicked(null); setPhase("q");
  };
  const again = () => { setSeq(build(data)); setI(0); setResults([]); setPicked(null); setPhase("q"); };

  if (phase === "idle") {
    return (
      <div className="qq qq-hero">
        {h1 && <h1 className="qq-h1 display">{h1}</h1>}
        {sub && <p className="qq-sub">{sub}</p>}
        <button className={"tapbtn" + (clip ? "" : " loading")} onClick={start} disabled={!clip}>
          <span className="tap-rings"><i /><i /><i /></span>
          <span className="tap-play">✍️</span>
          <span className="tap-label">{clip ? "Tap to see a mystery sentence" : "Loading…"}</span>
        </button>
        <p className="qq-hint">{rounds} sentences · real transcribed speech · tap to hear each one after</p>
      </div>
    );
  }
  const score = results.filter((r) => r.ok).length;
  if (phase === "done") {
    const text = resultText({ title: "Guess the Script", grid: results.map((r) => r.sq), line: `✍️ ${score}/${results.length} languages read right`, streak: bumpPlayStreak(), path });
    return (
      <div className="qq qq-done card pop">
        <div className="round-label">Guess the Script · #{E.dailyNumber()}</div>
        <div className="qq-big">{score}<small> / {results.length}</small></div>
        <div className="qq-rank">{polyVerdict(score / results.length)}</div>
        <div className="qq-grid">{results.map((r, k) => <span key={k}>{r.sq}</span>)}</div>
        <SupportCard placement="finish_script" />
        <ShareButton text={text} game="script" onToast={onToast} />
        <pre className="sharecard small">{text}</pre>
        <div className="row"><button className="btn ghost" onClick={again}>▶ Play {rounds} more</button></div>
        <div className="qq-cta-label">Now try it by ear</div>
        <ModeLinks />
        <SisterLinks />
      </div>
    );
  }
  return (
    <div className="qq qq-play">
      <div className="qq-top">
        <div className="dots">{seq.map((_, k) => <span key={k} className={"dot" + (k < results.length ? (results[k].ok ? " done" : " miss") : k === i ? " cur" : "")} />)}</div>
        <div className="qq-count">Sentence {i + 1} of {seq.length}</div>
      </div>
      <div className="script-card card"><p className="script-text">{clip.text}</p></div>
      {phase === "q" && <div className="qq-q">Which language is this written in?</div>}
      <div className={"choices qq-choices" + (phase === "rev" ? " answered" : "")}>
        {options.map((o) => (
          <button key={o.code} disabled={phase === "rev"} onClick={() => pick(o)}
            className={"choice" + (phase === "rev" ? (o.code === clip.lang ? " correct" : o.code === picked ? " wrong" : "") : "")}>{o.name}</button>
        ))}
      </div>
      {phase === "rev" && (
        <>
          <RevealCard clip={{ ...clip, text: "" }} truth={data.languages.find((l) => l.code === clip.lang)} hit={results[i]?.ok}
            extra={<div className="script-extra">Written in <b>{clip.script}</b>{clip.text_en ? <> · <span className="muted">“{clip.text_en.length > 200 ? clip.text_en.slice(0, 196) + "…" : clip.text_en}”</span></> : null}
              <div><button className="btn ghost hear-btn" onClick={hear}>🔊 Hear it spoken</button></div></div>} />
          <button className="btn next-btn qq-next" onClick={next}>{i + 1 >= seq.length ? "See my result →" : "Next sentence ▶"}</button>
        </>
      )}
    </div>
  );
}
