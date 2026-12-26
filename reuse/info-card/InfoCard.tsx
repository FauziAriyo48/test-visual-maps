import type { ReactNode } from "react";

type InfoCardProps = {
  number?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  label?: ReactNode;
  className?: string;
};

export default function InfoCard({
  number,
  title,
  description,
  label,
  className,
}: InfoCardProps) {
  const classNames = ["reuse-info-card", className]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={classNames}>
      {number !== undefined && (
        <span className="reuse-info-card__number">{number}</span>
      )}
      <h2>{title}</h2>
      <p>{description}</p>
      {label !== undefined && (
        <strong className="reuse-info-card__label">{label}</strong>
      )}
    </article>
  );
}