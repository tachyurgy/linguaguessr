// LinguaGuessr at lingua.levelbrook.com (canonical). hearabouts.levelbrook.com, a name the game
// used from 2026-09 to 2026-12, 301s here (functions/_middleware.js).
export const BRAND = {
  name: "LinguaGuessr", a: "Lingua", b: "Guessr", host: "lingua.levelbrook.com",
  ref: "linguaguessr",
};
export const LINKS = {
  geography: `https://geography.levelbrook.com/?ref=linguaguessr`,
  accentguessr: `https://accentguessr.levelbrook.com/?ref=linguaguessr`,
  all: "https://levelbrook.com/tools/?ref=linguaguessr",
  coffee: "https://buymeacoffee.com/tachyurgy",
  patreon: "https://www.patreon.com/cw/tachyurgy",
};
// Which landing page this document is (set on #root by the static HTML).
export const PAGE = (typeof document !== "undefined" && document.getElementById("root")?.dataset.page) || "home";
