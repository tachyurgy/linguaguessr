// Sends a "this clip's audio is bad" flag to a same-origin Pages Function,
// which forwards it on to the corpus-QA ingest. Keeping the hop server-side
// means the private ingest host never appears in a visitor's network tab.

const ENDPOINT = "/api/report-audio";

// Fire a report. Resolves on success, throws on any non-2xx / network error so
// the caller can show a "couldn't send" state. Fire-and-forget from the UI.
export async function reportBadAudio(clip, reason = "") {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      clip_id: clip?.id || "",
      clip_url: clip?.url || "",
      lang: clip?.lang || "",
      lang_name: clip?.lang_name || "",
      reason: reason || "",
      page_url: location.href,
    }),
  });
  if (!res.ok) throw new Error("report failed: HTTP " + res.status);
  return res.json().catch(() => ({ ok: true }));
}
