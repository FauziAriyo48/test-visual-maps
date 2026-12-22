import Link from "next/link";

export default function LearnMorePage() {
  return (
    <main className="learn-page">
      <div className="learn-image" aria-hidden="true" />
      <div className="learn-shade" aria-hidden="true" />
      <header className="learn-nav">
        <Link className="can-logo" href="/"><span>court</span>line</Link>
        <span className="nav-tag">TENNIS COURT SESSIONS</span>
        <Link className="back-link" href="/">BACK TO COURT <b>↙</b></Link>
      </header>
      <section className="learn-content">
        <p className="overline">THE COURTLINE GUIDE</p>
        <h1>Find your<br /><em>rhythm.</em></h1>
        <p className="learn-intro">The court changes with the light, but the next point is always yours. Choose a session, bring your focus, and let the rally begin.</p>
        <div className="session-grid">
          <article><span>01</span><h2>Day Court</h2><p>Open skies, bright lines, and a first serve with plenty of room to breathe.</p><strong>BEST FOR · FRESH STARTS</strong></article>
          <article><span>02</span><h2>Night Court</h2><p>Floodlights, cooler air, and the kind of rally that keeps going after sunset.</p><strong>BEST FOR · LATE MATCHES</strong></article>
        </div>
        <Link className="learn-back-button" href="/">RETURN TO THE COURT <b>↗</b></Link>
      </section>
      <footer className="learn-footer"><span>COURTLINE TENNIS</span><span>PLAY THE POINT IN FRONT OF YOU</span></footer>
    </main>
  );
}