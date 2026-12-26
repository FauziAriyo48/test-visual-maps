import type { ReactNode } from "react";

type LoadingScreenProps = {
  visible: boolean;
  kicker?: ReactNode;
  title?: ReactNode;
  caption?: ReactNode;
};

export default function LoadingScreen({
  visible,
  kicker = "LOADING",
  title = "PLEASE WAIT",
  caption = "PREPARING EXPERIENCE",
}: LoadingScreenProps) {
  return (
    <div
      className={`reuse-loading-screen ${visible ? "is-visible" : "is-hidden"}`}
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="reuse-loader-orb-stage" aria-hidden="true">
        <div className="reuse-loader-orb">
          <span />
        </div>
        <span className="reuse-loader-shadow" />
      </div>
      <p className="reuse-loader-kicker">{kicker}</p>
      <p className="reuse-loader-title">{title}</p>
      <div className="reuse-loader-progress" aria-hidden="true">
        <span />
      </div>
      <span className="reuse-loader-caption">{caption}</span>
    </div>
  );
}