// The game answers on two hosts: hearabouts.levelbrook.com (canonical, the name
// it goes by now) and lingua.levelbrook.com (the original LinguaGuessr URL).
// Since 2026-12-08 both hosts show the Hearabouts brand and every share/canonical
// URL points at hearabouts.levelbrook.com; only the ref tag remembers the host.
const host = typeof location !== "undefined" ? location.hostname : "";
export const HEARABOUTS = !/lingua\./i.test(host);
export const BRAND = {
  name: "Hearabouts", a: "Hear", b: "abouts", host: "hearabouts.levelbrook.com",
  ref: HEARABOUTS ? "hearabouts" : "linguaguessr",
};
export const LINKS = {
  geography: `https://geography.levelbrook.com/?ref=hearabouts`,
  accentguessr: `https://accentguessr.levelbrook.com/?ref=hearabouts`,
  coffee: "https://buymeacoffee.com/tachyurgy",
  patreon: "https://www.patreon.com/cw/tachyurgy",
};
// Which landing page this document is (set on #root by the static HTML).
export const PAGE = (typeof document !== "undefined" && document.getElementById("root")?.dataset.page) || "home";
