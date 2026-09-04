export default function About({ onHome }) {
  return (
    <div className="about fadein">
      <span className="kicker">About the project</span>
      <h1 className="lead">
        A listening game built on a <span className="g">hand-verified corpus</span> of real,
        unscripted speech.
      </h1>
      <p className="big" style={{ fontSize: 18 }}>
        Most language-ID demos train you on studio-clean recitations of the same handful of
        European languages. LinguaGuessr plays you the real thing: 15–20 second fragments of
        native speakers talking the way people actually talk, across 38 languages — including
        minority and Indigenous ones that almost never show up in a speech dataset.
      </p>

      <div className="cards3">
        <div className="svc card">
          <div className="ic">🎧</div>
          <h3>1,851 clips</h3>
          <p>Every clip is a fragment of continuous native speech, trimmed to the point where you can hear rhythm and phonology rather than one isolated word.</p>
        </div>
        <div className="svc card">
          <div className="ic">✅</div>
          <h3>Whisper-verified</h3>
          <p>Each clip was run through Whisper large-v3 for language detection, and anything that disagreed with its label — or came back as dead air — was dropped rather than guessed at.</p>
        </div>
        <div className="svc card">
          <div className="ic">🌍</div>
          <h3>Scored by geography</h3>
          <p>Naming the language is only half of it. You place it on the map, and partial credit falls off with distance, language family, and region.</p>
        </div>
      </div>

      <h2 className="display" style={{ fontSize: 26, marginTop: 28 }}>How it was built</h2>
      <div className="pills">
        <span className="pill">Python corpus pipeline</span>
        <span className="pill">MLX Whisper large-v3</span>
        <span className="pill">React + Vite</span>
        <span className="pill">Leaflet</span>
        <span className="pill">Cloudflare Pages</span>
        <span className="pill">R2 object storage</span>
      </div>

      <p className="muted">
        The corpus is the hard part. A build script pulls candidate audio, segments it into
        clips, runs language detection over each one, and drops everything it cannot confirm.
        What survives gets a map point, a language family, and a difficulty score, and is
        written into a single manifest the front end reads. The game itself is a static React
        app — no server, no accounts — with the audio served from object storage at the edge, so
        a round starts playing about as fast as you can click.
      </p>

      <div className="cta">
        <h2 className="display">Think you can hear the difference?</h2>
        <p className="muted">Five rounds. Name the language, drop a pin, see how close you got.</p>
        <div className="btnrow">
          <button className="btn" style={{ width: "auto" }} onClick={onHome}>▶ Play LinguaGuessr</button>
        </div>
      </div>

      <p className="faint" style={{ fontSize: 13 }}>
        Accent Mode audio: the <a href="https://accent.gmu.edu" target="_blank" rel="noreferrer">Speech Accent Archive</a> (George Mason University).
        Additional clips from <a href="https://lingualibre.org" target="_blank" rel="noreferrer">Lingua Libre</a> / Wikimedia Commons under their
        Creative Commons licenses. LinguaGuessr is an independent project and isn't affiliated with those projects.
      </p>
    </div>
  );
}
