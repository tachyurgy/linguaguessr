#!/usr/bin/env python3
"""Score every YouTube clip for LIVELINESS and pick the first-screen pool.

Liveliness = how much a 19-second clip sounds like people actually talking
(emotion, humour, exclamations, back-and-forth, sports commentary) rather than a
newsreader reading a bulletin. Heuristic, $0, no API calls:

  * topic + interest from audio_corpus_builder/audit_interest.json (an earlier
    free-tier tagging pass: topic label, interest 1-5, cleaned English text)
  * text features of the transcript + English: !, ?, I/you/we, interjections,
    laughter tokens, emotion words, short turns, speech rate
  * penalties: news/officialese vocabulary, mixed-language clips, near-empty text
  * scripts/lively_overrides.json: hand review (ids to drop from / pin into the pool)

Writes:
  public/manifest.json  every clip gets "lively" (0-100). A backup is written first
                        to public/manifest.json.bak.lively.<ts> (never deployed).
  public/lively.json    the first-screen pool: ~150 top clips spread across languages
  public/script.json    "guess the script" pool: transcripts whose script matches the language

    python3 scripts/score_lively.py            # score + write
    python3 scripts/score_lively.py --dry      # print the top of the ranking only
"""
import json, os, re, sys, time, shutil, collections, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = os.path.join(ROOT, "public", "manifest.json")
AUDIT = os.path.join(ROOT, "audio_corpus_builder", "audit_interest.json")
OVR = os.path.join(ROOT, "scripts", "lively_overrides.json")
POOL_SIZE = 150

TOPIC = {
    "comedy": 30, "conversation": 26, "daily_life_vlog": 24, "sports": 20, "food_cooking": 16,
    "travel_place": 13, "music_or_arts_talk": 12, "story_or_audiobook": 10, "culture_tradition": 10,
    "other": 6, "lecture_education": 4, "religion": 2, "business_money": 0, "politics": -4,
    "news_domestic": -8, "news_foreign": -12,
}
INTERJ = r"\b(oh|wow|hey|yeah|yes|no no|okay|ok|well|look|come on|go go|goal|ah|eh|huh|oops|damn|god|my god|whoa|right\?|please|thank you|thanks|sorry|listen|wait|really)\b"
EMOTE = r"\b(love|loved|crazy|amazing|incredible|beautiful|scared|afraid|happy|sad|angry|funny|laugh|cry|cried|shout|wonderful|fantastic|terrible|awesome|delicious|tasty|unbelievable|magic|fun|dream|heart|kiss|mom|mum|dad|baby|friend|friends|darling|honey)\b"
PRON = r"\b(i|i'm|i've|me|my|you|you're|your|we|we're|let's|us)\b"
NEWS = r"\b(government|minister|ministry|president|parliament|police|according|percent|economy|economic|billion|million|court|election|authorities|official|officials|report|reported|reports|agency|military|army|attack|killed|security|policy|federal|sanctions|summit|negotiations|budget|investigation|suspect|prime|party|opposition|spokesman|statement|announced|citizens|region|regional|province|district)\b"
LAUGH = re.compile(r"(haha|hehe|jaja|kkk|ㅋㅋ|ㅎㅎ|哈哈|555|xaxa|хаха|\(laugh|\[laugh)", re.I)

# Expected Unicode script per language, for the text-based "guess the script" mode.
SCRIPT = {
    "ara": "ARABIC", "fas": "ARABIC", "urd": "ARABIC", "heb": "HEBREW", "hin": "DEVANAGARI",
    "ben": "BENGALI", "tam": "TAMIL", "tha": "THAI", "kor": "HANGUL", "jpn": "CJK", "cmn": "CJK",
    "rus": "CYRILLIC", "ukr": "CYRILLIC", "bul": "CYRILLIC", "ell": "GREEK",
}
SCRIPT_NAME = {
    "ARABIC": "Arabic script", "HEBREW": "Hebrew script", "DEVANAGARI": "Devanagari", "BENGALI": "Bengali script",
    "TAMIL": "Tamil script", "THAI": "Thai script", "HANGUL": "Hangul", "CJK": "Chinese characters",
    "CYRILLIC": "Cyrillic", "GREEK": "Greek alphabet", "LATIN": "Latin alphabet",
}


def char_script(ch):
    try:
        n = unicodedata.name(ch)
    except ValueError:
        return None
    for key in ("ARABIC", "HEBREW", "DEVANAGARI", "BENGALI", "TAMIL", "THAI", "HANGUL", "CYRILLIC", "GREEK", "LATIN"):
        if n.startswith(key):
            return key
    if n.startswith(("CJK", "HIRAGANA", "KATAKANA")):
        return "CJK"
    return None


def dominant_script(text):
    c = collections.Counter(s for s in map(char_script, text) if s)
    if not c:
        return None, 0.0
    s, n = c.most_common(1)[0]
    return s, n / sum(c.values())


def count(rx, s):
    return len(re.findall(rx, s, re.I))


def score(clip, audit):
    t = clip.get("text") or ""
    en = (audit or {}).get("text_en") or clip.get("text_en") or ""
    words = max(1, len(en.split()))
    s = 0.0
    if audit:
        s += TOPIC.get(audit.get("topic"), 0)
        s += (audit.get("interest", 3) - 3) * 7
        if audit.get("mixed_language"):
            s -= 40
        if audit.get("about_foreign"):
            s -= 4
    excl = t.count("!") + t.count("！") + en.count("!")
    ques = t.count("?") + t.count("？") + en.count("?")
    s += min(excl, 4) * 5 + min(ques, 4) * 3.5
    s += min(count(INTERJ, en), 5) * 3
    s += min(count(EMOTE, en), 4) * 4
    s += min(count(PRON, en) / words * 60, 14)
    s -= min(count(NEWS, en) / words * 120, 24)
    if LAUGH.search(t + " " + en):
        s += 10
    sents = [x for x in re.split(r"[.!?。！？]+", en) if x.strip()]
    if sents:
        avg = sum(len(x.split()) for x in sents) / len(sents)
        s += max(0, 14 - avg) * 1.2  # short turns = talk; 30-word sentences = bulletin
    rate = len(t) / max(1, clip.get("dur", 19))
    if len(en) < 50 or len(t) < 25:
        s -= 30  # near-silent / music / single word
    elif rate > 16:
        s += 4
    return s


def main():
    dry = "--dry" in sys.argv
    m = json.load(open(MAN))
    audit = json.load(open(AUDIT)) if os.path.exists(AUDIT) else {}
    ovr = json.load(open(OVR)) if os.path.exists(OVR) else {"drop": [], "pin": []}
    drop, pin = set(ovr.get("drop", [])), set(ovr.get("pin", []))

    raw = {c["id"]: score(c, audit.get(c["id"])) for c in m["clips"]}
    lo, hi = min(raw.values()), max(raw.values())
    for c in m["clips"]:
        v = round((raw[c["id"]] - lo) / (hi - lo) * 100)
        if c["id"] in drop:
            v = min(v, 20)
        if c["id"] in pin:
            v = max(v, 95)
        c["lively"] = v

    ranked = sorted(m["clips"], key=lambda c: -c["lively"])
    if dry:
        for c in ranked[:int(sys.argv[-1]) if sys.argv[-1].isdigit() else 60]:
            a = audit.get(c["id"], {})
            print(f'{c["lively"]:3} {c["id"]:32} {a.get("topic","?"):16} {(a.get("text_en") or c.get("text_en",""))[:150]}')
        return

    # Pool: round-robin across languages by lively rank so all ~38 are represented.
    PROFANE = re.compile(r"f\*\*\*|fuck|shit|bitch|bastard|motherf", re.I)
    by = collections.defaultdict(list)
    sports = collections.Counter()
    for c in ranked:
        a = audit.get(c["id"], {})
        if c["id"] in drop or c["lively"] < 45 or PROFANE.search((a.get("text_en") or "") + (c.get("text_en") or "")):
            continue
        if a.get("topic") == "sports":  # keep the pool from being all football commentary
            if sports[c["lang"]] >= 2:
                continue
            sports[c["lang"]] += 1
        by[c["lang"]].append(c)
    pool, depth = [], 0
    while len(pool) < POOL_SIZE and any(len(v) > depth for v in by.values()):
        for lang in sorted(by, key=lambda k: -by[k][0]["lively"]):
            if depth < len(by[lang]) and len(pool) < POOL_SIZE:
                pool.append(by[lang][depth])
        depth += 1

    def slim(c):
        a = audit.get(c["id"], {})
        keep = ("id", "url", "lang", "lang_name", "country", "region", "family", "geo", "text", "dialect",
                "dialect_code", "dialect_short", "source_url", "lively")
        o = {k: c[k] for k in keep if k in c}
        o["text_en"] = a.get("text_en") or c.get("text_en", "")
        return o

    langs_used = {c["lang"] for c in pool}
    lively = {
        "note": "Top lively clips for the first screen; built by scripts/score_lively.py",
        "languages": m["languages"],
        "clips": [slim(c) for c in pool],
    }
    # Script pool: a transcript whose dominant script is the one the language is written in.
    script_pool = []
    for c in ranked:
        if c["id"] in drop:
            continue
        t = (c.get("text") or "").strip()
        want = SCRIPT.get(c["lang"], "LATIN")
        got, share = dominant_script(t)
        if got != want or share < 0.9 or len(t) < 60:
            continue
        a = audit.get(c["id"], {})
        if a.get("mixed_language"):
            continue
        cut = t[:150]
        if len(t) > 150:
            cut = cut.rsplit(" ", 1)[0] if " " in cut[60:] else cut
            cut += "…"
        o = slim(c)
        o["text"] = cut
        o["script"] = SCRIPT_NAME[want]
        script_pool.append(o)
    per = collections.Counter()
    sp = []
    for o in script_pool:
        if per[o["lang"]] < 8:
            per[o["lang"]] += 1
            sp.append(o)

    if not dry:
        ts = time.strftime("%Y%m%d_%H%M%S")
        shutil.copy2(MAN, MAN + f".bak.lively.{ts}")
        json.dump(m, open(MAN, "w"), ensure_ascii=False, separators=(",", ":"))
        json.dump(lively, open(os.path.join(ROOT, "public", "lively.json"), "w"), ensure_ascii=False, separators=(",", ":"))
        json.dump({"languages": m["languages"], "clips": sp}, open(os.path.join(ROOT, "public", "script.json"), "w"),
                  ensure_ascii=False, separators=(",", ":"))
    print(f"scored {len(m['clips'])} clips; pool {len(pool)} clips over {len(langs_used)} languages; "
          f"script pool {len(sp)} over {len(per)} languages")
    print("pool per language:", dict(collections.Counter(c["lang"] for c in pool)))


if __name__ == "__main__":
    main()
