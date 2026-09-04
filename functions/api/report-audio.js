// Server-side proxy for the "bad audio" flag.
//
// The corpus-QA ingest lives on a private host. Posting to it straight from the
// browser would put that hostname in every visitor's network tab, so this Pages
// Function takes the report and forwards it from the edge instead. The client
// only ever talks to this origin.
export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const endpoint = env.REPORT_ENDPOINT;
  const apiKey = env.REPORT_API_KEY;
  // No ingest configured for this deploy: accept the report and drop it rather
  // than showing the player an error for something they can't fix.
  if (!endpoint || !apiKey) return json({ ok: true, forwarded: false });

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": apiKey },
      body: JSON.stringify({
        clip_id: body?.clip_id || "",
        clip_url: body?.clip_url || "",
        lang: body?.lang || "",
        lang_name: body?.lang_name || "",
        reason: body?.reason || "",
        page_url: body?.page_url || "",
      }),
    });
    if (!res.ok) return json({ ok: false, error: "upstream " + res.status }, 502);
    return json({ ok: true, forwarded: true });
  } catch {
    return json({ ok: false, error: "upstream unreachable" }, 502);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
