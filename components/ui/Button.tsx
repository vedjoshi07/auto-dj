"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

type BaseProps = {
  variant?: Variant;
  loading?: boolean;
  showArrow?: boolean;
  pulse?: boolean;
  children: ReactNode;
  className?: string;
};

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps & {
  href: string;
  "aria-label"?: string;
};

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-[#FFB300] via-[#FFC233] to-[#FF7A00] text-[#14080C] font-bold hover:shadow-[0_0_26px_rgba(255,179,0,0.45)]",
  secondary:
    "border border-border bg-surface text-fg font-semibold hover:border-accent-border hover:text-accent hover:shadow-[0_0_20px_rgba(255,179,0,0.2)]",
  ghost:
    "text-muted font-semibold hover:text-fg hover:bg-surface-raised/60",
};

/** Shared button/link CTA with marigold gradient, hover glow ring, press scale, and sliding arrow. */
export function Button({
  variant = "primary",
  loading = false,
  showArrow = false,
  pulse = false,
  children,
  className = "",
  ...rest
}: ButtonAsButton | ButtonAsLink) {
  const base = `group inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-6 py-3 text-xs uppercase tracking-[0.14em] transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
    pulse ? "mehfil-pulse-glow" : ""
  } ${VARIANT_CLASSES[variant]} ${className}`;

  const content = (
    <>
      {loading ? (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      <span>{children}</span>
      {showArrow ? (
        <span
          aria-hidden="true"
          className="inline-block text-base leading-none transition-transform duration-150 group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0"
        >
          →
        </span>
      ) : null}
    </>
  );

  if ("href" in rest && rest.href) {
    return (
      <Link href={rest.href} aria-label={rest["aria-label"]} className={base}>
        {content}
      </Link>
    );
  }

  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type={buttonProps.type ?? "button"}
      disabled={loading || buttonProps.disabled}
      className={base}
      {...buttonProps}
    >
      {content}
    </button>
  );
}
