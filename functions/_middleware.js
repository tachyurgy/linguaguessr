// LinguaGuessr lives at lingua.levelbrook.com. The old name's host (hearabouts) and the old
// rename splash (/linguaguessr/) 301 there. /e (the analytics collector) is left alone so
// pages still open on the old host keep reporting.
export async function onRequest({ request, next }) {
  const u = new URL(request.url);
  if (/^\/linguaguessr\/?$/.test(u.pathname)) {
    return Response.redirect("https://lingua.levelbrook.com/" + u.search, 301);
  }
  if (/^hearabouts\./i.test(u.hostname) && u.pathname !== "/e" && (request.method === "GET" || request.method === "HEAD")) {
    return Response.redirect("https://lingua.levelbrook.com" + u.pathname + u.search, 301);
  }
  return next();
}
