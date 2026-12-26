import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type SiteButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "className"
> & {
  children: ReactNode;
  href?: string;
  icon?: ReactNode;
  className?: string;
};

export default function SiteButton({
  children,
  href,
  icon = "↗",
  className,
  ...buttonProps
}: SiteButtonProps) {
  const classNames = ["reuse-site-button", className]
    .filter(Boolean)
    .join(" ");
  const content = (
    <>
      <span>{children}</span>
      <b aria-hidden="true">{icon}</b>
    </>
  );

  if (href) {
    return (
      <Link className={classNames} href={href}>
        {content}
      </Link>
    );
  }

  return (
    <button className={classNames} type="button" {...buttonProps}>
      {content}
    </button>
  );
}