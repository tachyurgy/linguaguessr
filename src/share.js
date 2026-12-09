// share.js — the Wordle-style result card and the one share action used on
// every finish screen: the native share sheet on phones, the clipboard elsewhere.
import { BRAND } from "./brand.js";
import { dailyNumber, todayDayNumber } from "./engine.js";

// A play streak counts days with at least one finished game (any mode). The
// Daily keeps its own streak in engine.js; this one rewards any return visit.
const KEY = "hb.playstreak.v1";
export function loadPlayStreak() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { last: 0, streak: 0 }; } catch { return { last: 0, streak: 0 }; }
}
export function bumpPlayStreak() {
  const s = loadPlayStreak();
  const today = todayDayNumber();
  if (s.last !== today) {
    s.streak = s.last === today - 1 ? (s.streak || 0) + 1 : 1;
    s.last = today;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }
  return s.streak;
}

// title: "Guess the Language"; grid: "🟩🟥🟩"; line: "4/5 voices"; path: "/guess-the-language/"
export function resultText({ title, grid, line, streak, path = "/" }) {
  const lines = [`🔊 ${BRAND.name} #${dailyNumber()} · ${title}`];
  if (line) lines.push(line);
  // Wrap long grids into rows of 10 so they read like a board.
  for (let i = 0; i < grid.length; i += 10) lines.push(grid.slice(i, i + 10).join(""));
  if (streak > 1) lines.push(`🔥 ${streak}-day streak`);
  lines.push(`https://${BRAND.host}${path}?ref=share`);
  return lines.join("\n");
}

const mobile = () => {
  try { return matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); } catch { return false; }
};

// Returns "shared" | "copied" | "cancel" | "failed".
export async function shareResult(text, game) {
  if (navigator.share && mobile()) {
    try {
      await navigator.share({ text });
      window.lbtrack?.("share", { game, method: "native" });
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancel";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    window.lbtrack?.("share", { game, method: "clipboard" });
    return "copied";
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) { window.lbtrack?.("share", { game, method: "execCommand" }); return "copied"; }
  } catch {}
  return "failed";
}
