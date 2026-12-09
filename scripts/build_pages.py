#!/usr/bin/env python3
"""Write index.html and the SEO landing pages (<slug>/index.html) from one table.

Every page is real, crawlable HTML: <title>, meta description, canonical on
hearabouts.levelbrook.com, an H1 + intro inside #root (React replaces it with the
same H1 and the game), then 150-300 words of copy, a visible FAQ and a FAQPage
JSON-LD block below the app. Vite builds each file as its own entry
(vite.config.js reads the PAGES list from this script's output, pages.json).

    python3 scripts/build_pages.py     # rewrite the HTML files + public/sitemap.xml
"""
import json, os, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOST = "https://hearabouts.levelbrook.com"
TODAY = datetime.date.today().isoformat()

LINKS = [
    ("/", "Hearabouts home"), ("/guess-the-language/", "Guess the language"),
    ("/language-guessing-game/", "Language guessing game"), ("/polyglot-test/", "Polyglot test"),
    ("/guess-the-script/", "Guess the script"), ("/geoguessr-for-languages/", "GeoGuessr for languages"),
    ("/linguaguessr/", "LinguaGuessr"),
]

PAGES = [
    {
        "slug": "", "page": "home",
        "title": "Hearabouts: Guess the Language from a Real Voice (Free Game)",
        "desc": "Guess the language game: tap once, hear a real person speaking, pick the language. 38 languages, 1,851 voices, a daily challenge and a world-map mode. Free, no account.",
        "h1": "Whose voice is this?",
        "intro": "Tap once to hear a real person speaking one of 38 languages, then name it. Free, no ads, no account.",
        "copy": [
            ("A guess-the-language game made of real voices",
             "Hearabouts plays you a few seconds of someone actually talking: a football commentator losing his mind, a grandmother in a cooking video, two friends arguing about a board game. You pick the language from four choices, then the reveal shows the flag, where the language is spoken, what they said and an English translation.",
             "Every clip is a short excerpt of native speech from YouTube, and every one was checked by a speech model that had to hear the same language the clip claims to be. 1,851 voices across 38 languages, from Afrikaans to Vietnamese and Hawaiian."),
            ("Ways to play",
             "Start with the one-tap round above. When you want more, the Daily Challenge gives everyone on Earth the same five voices to pin on a world map, with a shareable emoji card and a streak. Expert mode asks you to drop a pin anywhere on the globe, the Polyglot Test counts how many languages you really recognise, and Guess the Script swaps your ears for your eyes."),
        ],
        "faq": [
            ("Is Hearabouts free?", "Yes. No ads, no account, no download. It is kept alive by players who chip in."),
            ("How many languages are there?", "38 languages and 1,851 voice clips, plus a classic archive of 874 English accent recordings."),
            ("Was this called LinguaGuessr?", "Yes. LinguaGuessr is now Hearabouts. Same game, same voices, new name."),
        ],
    },
    {
        "slug": "guess-the-language", "page": "guess-the-language",
        "title": "Guess the Language: Hear 10 Real Voices and Name Each One",
        "desc": "Guess the language from a real voice. 10 rounds, one tap each, four choices, instant reveal with the flag, translation and where it is spoken. Free audio quiz, 38 languages.",
        "h1": "Guess the Language",
        "intro": "Ten real voices, one tap each. Listen, pick the language, see what they said.",
        "copy": [
            ("How the guess-the-language quiz works",
             "Tap the big button and a voice starts straight away: a few seconds of a real person talking, never a robot reading a word list. Four language names appear while it plays. Pick one. The reveal shows the flag, the country, how many people speak it and a translation of what you just heard. Ten voices make a round, and every voice is a different language.",
             "The trick is listening for rhythm and sound rather than words. Tonal languages like Thai and Vietnamese rise and fall; Finnish and Hungarian keep the stress on the first syllable; Arabic and Hebrew have sounds from deep in the throat. After a round or two you start to hear the families: Romance, Slavic, Germanic, Turkic, Dravidian."),
            ("Share your score",
             "At the end you get a Wordle-style card with one square per voice. Send it to a friend and see who has the better ear."),
        ],
        "faq": [
            ("What languages can come up?", "Any of 38: Arabic, Bengali, Bulgarian, Catalan, Czech, Danish, Dutch, Finnish, French, German, Greek, Hawaiian, Hebrew, Hindi, Hungarian, Icelandic, Indonesian, Italian, Japanese, Korean, Mandarin, Norwegian, Persian, Polish, Portuguese, Romanian, Russian, Spanish, Swahili, Swedish, Tagalog, Tamil, Thai, Turkish, Ukrainian, Urdu, Vietnamese and Afrikaans."),
            ("Are these real people?", "Yes. Every clip is a short excerpt of native speech from a public YouTube video, checked by a speech model to confirm the language."),
            ("Is it free?", "Yes, with no ads and no account."),
        ],
    },
    {
        "slug": "language-guessing-game", "page": "language-guessing-game",
        "title": "Language Guessing Game: Name Languages by Ear, 3 Lives",
        "desc": "A free language guessing game with endless real voices and three lives. Name the language from a few seconds of speech, keep your streak alive, share your score.",
        "h1": "Language Guessing Game",
        "intro": "Endless voices, three lives. Each voice you name keeps you in the game.",
        "copy": [
            ("An endless language guessing game",
             "This version never stops on its own. You hear a real voice, you pick from four languages, and you keep going until you have missed three. Each miss costs a heart. The choices get harder too: two of the wrong answers usually come from the same family or region, so Swedish sits next to Norwegian and Danish, and Urdu next to Hindi.",
             "Most people get the big languages right away. The fun starts when the voices from Iceland, Tamil Nadu, Hawaii or Tanzania arrive. Every reveal shows the flag, where the language is spoken, the original words and an English translation, so you learn something even when you lose a heart."),
            ("Tips for a longer run",
             "Listen for the music before the words. Count the syllables per second, notice whether the pitch jumps around, and listen for sounds that only some languages have, like the rolled Spanish r, the long vowels and doubled consonants of Finnish, or the nasal vowels of Portuguese."),
        ],
        "faq": [
            ("How do I win?", "There is no finish line. Name as many voices as you can before three misses, then share your score."),
            ("Can I replay a clip?", "Yes, tap the replay button as often as you like."),
            ("How is this different from the quiz?", "The quiz is a fixed 10 voices; this game is endless with three lives and harder choices."),
        ],
    },
    {
        "slug": "polyglot-test", "page": "polyglot-test",
        "title": "Polyglot Test: How Many Languages Can You Recognise by Ear?",
        "desc": "Take the polyglot test: 20 real voices in 20 different languages. Find out how many languages you recognise by ear and share your result. Free, no sign-up.",
        "h1": "Polyglot Test",
        "intro": "20 voices, 20 different languages. How many can you recognise?",
        "copy": [
            ("Test how many languages you recognise",
             "Plenty of people speak one or two languages and can recognise ten. This test measures the second number. You hear 20 real people, each speaking a different language, and pick each one from four choices. Two of the wrong answers are close relatives, so recognising Portuguese means telling it apart from Spanish and Catalan.",
             "At the end you get a single number: you recognise X of 20 languages, a rank from Curious Ear to Golden Ear, and a card with one square per voice that you can share."),
            ("Getting better at it",
             "The big world languages are the easy points. The score is decided by the near neighbours: Swedish against Norwegian, Czech against Polish, Hindi against Urdu, Indonesian against Tagalog. The test pulls from 38 languages, so each retake gives you a different mix, and the reveal after every voice shows what was said, so you improve as you play."),
        ],
        "faq": [
            ("How long does the polyglot test take?", "About five minutes: 20 voices of a few seconds each."),
            ("Do I need to speak these languages?", "No. It tests recognition, not understanding. Rhythm, sounds and melody are enough."),
            ("Can I retake it?", "Yes. Each run draws a new set of voices and languages."),
        ],
    },
    {
        "slug": "guess-the-script", "page": "guess-the-script",
        "title": "Guess the Script: Which Language Is This Written In?",
        "desc": "Which language is this written in? Read a real sentence in Cyrillic, Arabic, Devanagari, Hangul, Thai or Latin script and name the language. 10 rounds, free, then hear it spoken.",
        "h1": "Guess the Script",
        "intro": "Read a real sentence and name the language it is written in. Ten rounds.",
        "copy": [
            ("Which language is this written in?",
             "Each round shows a sentence that a real person said, written in its own script. Pick the language from four choices. The hard part is that two of the choices usually share the script: Russian, Ukrainian and Bulgarian all use Cyrillic; Arabic, Persian and Urdu all use Arabic letters; a dozen languages use the Latin alphabet. So you have to spot the details, like Ukrainian ї and є, Bulgarian ъ, Urdu's extra letters, or the double vowels of Finnish.",
             "After you answer, the reveal names the script, gives an English translation, and lets you hear the sentence spoken by the original speaker."),
            ("The scripts in the game",
             "Latin, Cyrillic, Greek, Arabic, Hebrew, Devanagari, Bengali, Tamil, Thai, Hangul and Chinese characters. The sentences are machine transcriptions of short speech clips, kept only when the text is in the script the language is normally written in."),
        ],
        "faq": [
            ("Is this the same as guessing the alphabet?", "No. Most rounds put languages that share an alphabet side by side, so you need to recognise the language itself."),
            ("Where do the sentences come from?", "They are transcriptions of the same real voice clips used in the listening game."),
            ("Can I hear the sentence?", "Yes, every reveal has a button to hear it spoken."),
        ],
    },
    {
        "slug": "geoguessr-for-languages", "page": "geoguessr-for-languages",
        "title": "GeoGuessr for Languages: Hear a Voice, Pin It on the Map",
        "desc": "Like GeoGuessr, but for your ears: hear a real voice and drop a pin where on Earth that language is spoken. Free GeoGuessr alternative, no account, 38 languages.",
        "h1": "GeoGuessr for Languages",
        "intro": "Hear a voice, then drop a pin where on Earth it is spoken. Five rounds.",
        "copy": [
            ("A free GeoGuessr alternative for your ears",
             "GeoGuessr drops you on a street and asks where you are. Hearabouts drops you into a conversation. You hear a few seconds of a real person talking, then tap the world map where you think that language lives. The closer your pin, the more points: within a few hundred kilometres scores nearly full marks, the wrong continent scores almost nothing.",
             "There is no account, no subscription and no time limit. Five voices make a round, and you can share your score as an emoji card."),
            ("Want more?",
             "The Daily Challenge is the same idea with five voices that are identical for everyone today, plus a streak. Expert mode adds a speed bonus and penalises replays. If you like map games, our Geography games cover flags, capitals, borders and outlines."),
        ],
        "faq": [
            ("Is this affiliated with GeoGuessr?", "No. Hearabouts is an independent free game inspired by the map-guessing idea."),
            ("How is the score calculated?", "Points fall off with the distance between your pin and the heartland of the language."),
            ("Do I need an account?", "No. It runs in your browser and keeps your streak on your device."),
        ],
    },
    {
        "slug": "linguaguessr", "page": "linguaguessr",
        "title": "LinguaGuessr is now Hearabouts: Play the Language Game Free",
        "desc": "LinguaGuessr is now Hearabouts. Same language guessing game, same real voices from 38 languages, new name. Tap once to play, no account.",
        "h1": "LinguaGuessr is now Hearabouts",
        "intro": "Same game, same voices, new name. Tap below and you are playing.",
        "copy": [
            ("What happened to LinguaGuessr?",
             "Nothing bad. LinguaGuessr, the game where you hear someone speaking and guess the language and where it is spoken, now goes by Hearabouts. The old address lingua.levelbrook.com still works and shows the same game. Your streak and stats live in your browser, so they carry over on the same device and address.",
             "Everything you liked is still here: the Daily Challenge with five voices that are the same for everyone, Expert mode with a pin on the world map, the dialect bonus for Spanish, Portuguese, French and others, and the classic English accent archive."),
            ("What is new",
             "A one-tap start, livelier voices first, a Polyglot Test that counts how many languages you recognise, Guess the Script for reading instead of listening, and a sister game, AccentGuessr, for real English accents."),
        ],
        "faq": [
            ("Is LinguaGuessr still free?", "Yes. Hearabouts is free with no ads and no account."),
            ("Does lingua.levelbrook.com still work?", "Yes, it serves the same game."),
            ("Why the new name?", "Hearabouts is easier to say and remember, and it is not a riff on another game's name."),
        ],
    },
]


def page_html(p, script_src):
    url = HOST + ("/" + p["slug"] + "/" if p["slug"] else "/")
    e = html.escape
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]}
    app_ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "Hearabouts" if not p["slug"] else p["h1"],
              "url": url, "applicationCategory": "GameApplication", "operatingSystem": "Any",
              "browserRequirements": "Requires JavaScript and audio playback", "description": p["desc"],
              "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
              "isPartOf": {"@type": "WebSite", "name": "Hearabouts", "url": HOST + "/"},
              "author": {"@type": "Organization", "name": "Levelbrook", "url": "https://levelbrook.com/"}}
    copy = "\n".join(
        f'      <h2>{e(h)}</h2>\n' + "\n".join(f"      <p>{e(t)}</p>" for t in paras) for h, *paras in p["copy"])
    faq = "\n".join(f"      <h3>{e(q)}</h3>\n      <p>{e(a)}</p>" for q, a in p["faq"])
    links = " ".join(f'<a href="{h}">{e(t)}</a>' for h, t in LINKS if h != ("/" + p["slug"] + "/" if p["slug"] else "/"))
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#0c1118" />
    <title>{e(p["title"])}</title>
    <meta name="description" content="{e(p["desc"])}" />
    <link rel="canonical" href="{url}" />
    <meta property="og:site_name" content="Hearabouts" />
    <meta property="og:title" content="{e(p["title"])}" />
    <meta property="og:description" content="{e(p["desc"])}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="{url}" />
    <meta property="og:image" content="{HOST}/hero.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{e(p["title"])}" />
    <meta name="twitter:description" content="{e(p["desc"])}" />
    <meta name="twitter:image" content="{HOST}/hero.jpg" />
    <link rel="preload" href="/lively.json" as="fetch" crossorigin="anonymous" />
    <script type="application/ld+json">{json.dumps(app_ld, ensure_ascii=False)}</script>
    <script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%8C%8D%3C/text%3E%3C/svg%3E" />
  </head>
  <body>
    <div id="root" data-page="{p["page"]}">
      <div style="max-width:560px;margin:0 auto;padding:24px 20px;text-align:center;font-family:system-ui,sans-serif">
        <h1>{e(p["h1"])}</h1>
        <p>{e(p["intro"])}</p>
        <noscript><p>Hearabouts needs JavaScript to play audio. The rules and FAQ are below.</p></noscript>
      </div>
    </div>
    <main class="seo">
{copy}
      <h2>Questions</h2>
{faq}
      <h2>More to play</h2>
      <p class="seo-links">{links} <a href="https://accentguessr.levelbrook.com/?ref=hearabouts">AccentGuessr</a> <a href="https://geography.levelbrook.com/?ref=hearabouts">Geography games</a></p>
      <footer>Hearabouts is free, with no ads and no account, and is kept alive by players: <a href="https://buymeacoffee.com/tachyurgy">Buy Me a Coffee</a> · <a href="https://www.patreon.com/cw/tachyurgy">Patreon</a>. Made by <a href="https://levelbrook.com/">Levelbrook</a>. Voice clips are short excerpts of public YouTube videos; rights stay with the original uploaders.</footer>
    </main>
    <script type="module" src="{script_src}"></script>
    <!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "2711f3aff4474a4f8b087754eeacd02a"}}'></script><!-- End Cloudflare Web Analytics -->
    <script src="/lb.js" defer></script>
  </body>
</html>
"""


def main():
    for p in PAGES:
        d = os.path.join(ROOT, p["slug"]) if p["slug"] else ROOT
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w").write(page_html(p, "/src/main.jsx"))
        words = sum(len(" ".join(x[1:]).split()) for x in p["copy"]) + sum(len((q + " " + a).split()) for q, a in p["faq"])
        print(f"{'/' + p['slug']:28} {len(p['title']):3} chars title, {words} words copy+faq")
    json.dump([p["slug"] for p in PAGES if p["slug"]], open(os.path.join(ROOT, "scripts", "pages.json"), "w"))
    urls = "\n".join(
        f"  <url><loc>{HOST}/{p['slug'] + '/' if p['slug'] else ''}</loc><lastmod>{TODAY}</lastmod>"
        f"<changefreq>{'daily' if not p['slug'] else 'weekly'}</changefreq><priority>{'1.0' if not p['slug'] else '0.8'}</priority></url>"
        for p in PAGES)
    open(os.path.join(ROOT, "public", "sitemap.xml"), "w").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n")
    open(os.path.join(ROOT, "public", "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nSitemap: {HOST}/sitemap.xml\n")


if __name__ == "__main__":
    main()
