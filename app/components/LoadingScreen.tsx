type LoadingScreenProps = {
  label: string;
};

export default function LoadingScreen({ label }: LoadingScreenProps) {
  return (
    <div
      className="court-loader is-visible"
      role="status"
      aria-live="polite"
      aria-label={`Memuat ${label}`}
    >
      <div className="loader-ball-stage" aria-hidden="true">
        <div className="loader-ball">
          <span />
        </div>
        <span className="loader-shadow" />
      </div>
      <p className="loader-kicker">COURTLINE TENNIS</p>
      <p className="loader-title">PREPARING THE COURT</p>
      <div className="loader-progress" aria-hidden="true">
        <span />
      </div>
      <span className="loader-caption">{label.toUpperCase()}</span>
    </div>
  );
}