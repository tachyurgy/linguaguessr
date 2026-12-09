// The game answers on hearabouts.levelbrook.com (canonical) and lingua.levelbrook.com
// (the old LinguaGuessr address). Since 2026-12-08 the static HTML, sitemap and
// robots.txt already name Hearabouts at hearabouts.levelbrook.com, so both hosts
// serve identical pages whose canonical points at hearabouts. This only rewrites
// any stray lingua.levelbrook.com URL in HTML/XML/text served on the hearabouts
// host (it must NOT rename "LinguaGuessr": /linguaguessr/ explains the rename).
const TEXTY = /text\/html|text\/plain|xml/;
export async function onRequest({ request, next }) {
  const res = await next();
  const host = new URL(request.url).hostname;
  if (!/hearabouts/i.test(host)) return res;
  const ct = res.headers.get("content-type") || "";
  if (!TEXTY.test(ct)) return res;
  const body = await res.text();
  if (!body.includes("lingua.levelbrook.com")) {
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  }
  const h = new Headers(res.headers);
  h.delete("content-length");
  return new Response(body.replaceAll("lingua.levelbrook.com", "hearabouts.levelbrook.com"),
    { status: res.status, statusText: res.statusText, headers: h });
}
