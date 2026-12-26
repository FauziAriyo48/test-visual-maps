import Link from "next/link";

const sessions = [
  {
    number: "01",
    name: "Day Court",
    description:
      "Open skies, bright lines, and a first serve with plenty of room to breathe.",
    bestFor: "BEST FOR · FRESH STARTS",
  },
  {
    number: "02",
    name: "Night Court",
    description:
      "Floodlights, cooler air, and the kind of rally that keeps going after sunset.",
    bestFor: "BEST FOR · LATE MATCHES",
  },
] as const;

export default function LearnMorePage() {
  return (
    <main className="learn-page">
      <div className="learn-image" aria-hidden="true" />
      <div className="learn-shade" aria-hidden="true" />

      <header className="learn-nav">
        <Link className="can-logo" href="/">
          <span>court</span>line
        </Link>
        <span className="nav-tag">TENNIS COURT SESSIONS</span>
        <Link className="back-link" href="/">
          BACK TO COURT <b>↙</b>
        </Link>
      </header>

      <section className="learn-content">
        <p className="overline">THE COURTLINE GUIDE</p>
        <h1>
          Find your
          <br />
          <em>rhythm.</em>
        </h1>
        <p className="learn-intro">
          The court changes with the light, but the next point is always yours.
          Choose a session, bring your focus, and let the rally begin.
        </p>

        <div className="session-grid">
          {sessions.map((session) => (
            <article key={session.number}>
              <span>{session.number}</span>
              <h2>{session.name}</h2>
              <p>{session.description}</p>
              <strong>{session.bestFor}</strong>
            </article>
          ))}
        </div>

        <Link className="learn-back-button" href="/">
          RETURN TO THE COURT <b>↗</b>
        </Link>
      </section>

      <footer className="learn-footer">
        <span>COURTLINE TENNIS</span>
        <span>PLAY THE POINT IN FRONT OF YOU</span>
      </footer>
    </main>
  );
}