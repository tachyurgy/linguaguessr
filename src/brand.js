// The game answers on two hosts: lingua.levelbrook.com (the original LinguaGuessr)
// and hearabouts.levelbrook.com (the new, unique name). Brand follows the host so
// share cards, titles and ref tags point people back at the URL they came from.
const host = typeof location !== "undefined" ? location.hostname : "";
export const HEARABOUTS = /hearabouts/i.test(host);
export const BRAND = HEARABOUTS
  ? { name: "Hearabouts", a: "Hear", b: "abouts", host: "hearabouts.levelbrook.com", ref: "hearabouts" }
  : { name: "LinguaGuessr", a: "Lingua", b: "Guessr", host: "lingua.levelbrook.com", ref: "linguaguessr" };
if (HEARABOUTS && typeof document !== "undefined") document.title = "Hearabouts — Hear the world. Guess where.";
