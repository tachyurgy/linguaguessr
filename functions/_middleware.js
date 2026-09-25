// hearabouts.levelbrook.com serves the same build as lingua.levelbrook.com. On that
// host, rewrite the static HTML head, robots.txt and sitemap.xml so the title,
// canonical, og/twitter tags and JSON-LD all name Hearabouts at its own URL.
const TEXTY = /text\/html|text\/plain|xml/;
export async function onRequest({ request, next }) {
  const res = await next();
  const host = new URL(request.url).hostname;
  if (!/hearabouts/i.test(host)) return res;
  const ct = res.headers.get("content-type") || "";
  if (!TEXTY.test(ct)) return res;
  let body = await res.text();
  body = body
    .replaceAll("lingua.levelbrook.com", "hearabouts.levelbrook.com")
    .replaceAll("LinguaGuessr", "Hearabouts");
  const h = new Headers(res.headers);
  h.delete("content-length");
  return new Response(body, { status: res.status, statusText: res.statusText, headers: h });
}
