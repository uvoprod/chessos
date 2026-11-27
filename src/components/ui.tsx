import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/util";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 font-medium select-none whitespace-nowrap " +
  "rounded-[5px] transition-[transform,background-color,box-shadow,color,border-color] duration-150 ease-out " +
  "active:translate-y-px disabled:opacity-40 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-[#141812] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.15),0_1px_2px_rgb(0_0_0/0.4)] " +
    "hover:bg-[#b3c29a] active:shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)]",
  secondary:
    "bg-surface-3 text-ink border border-line shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_1px_2px_rgb(0_0_0/0.35)] " +
    "hover:bg-[#2f3630] hover:border-[#3b4439] active:shadow-[inset_0_1px_2px_rgb(0_0_0/0.4)]",
  ghost: "text-ink-2 hover:text-ink hover:bg-surface-2",
  danger: "bg-transparent text-danger border border-[#5a3532] hover:bg-[#2a1b1a]",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={cx(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={cx(base, variants[variant], sizes[size], className)} {...props} />;
}

/** Thin progress rule. Animates width; value 0–1. */
export function Meter({
  value,
  tone = "accent",
  className,
  label,
}: {
  value: number;
  tone?: "accent" | "brass" | "danger" | "muted";
  className?: string;
  label: string;
}) {
  const colors = {
    accent: "bg-accent",
    brass: "bg-brass",
    danger: "bg-danger",
    muted: "bg-ink-3",
  };
  const v = Math.max(0, Math.min(1, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={cx("h-[3px] w-full overflow-hidden rounded-full bg-surface-3", className)}
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-500 ease-out", colors[tone])}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("eyebrow", className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="settle mb-8 flex flex-col gap-4 border-b hairline pb-6 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-3 font-display text-display-sm text-ink md:text-display">{title}</h1>
        {lede && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-2">{lede}</p>}
      </div>
      {aside}
    </header>
  );
}

export function StatusDot({ state }: { state: "done" | "active" | "idle" | "locked" }) {
  const cls = {
    done: "bg-accent border-accent",
    active: "border-brass bg-transparent shadow-[0_0_0_3px_rgb(197_166_106/0.15)]",
    idle: "border-line bg-transparent",
    locked: "border-line-soft bg-surface-2",
  }[state];
  return <span aria-hidden className={cx("inline-block size-2.5 shrink-0 rounded-full border", cls)} />;
}

/** Explains a chess term on hover/focus. Keyboard accessible. */
export function Term({ children, tip }: { children: ReactNode; tip: string }) {
  return (
    <span className="group relative inline-block">
      <span
        tabIndex={0}
        className="cursor-help border-b border-dotted border-ink-3 outline-none focus-visible:border-accent"
      >
        {children}
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 translate-y-1 rounded-[5px] border border-line bg-surface-3 px-3 py-2 text-[12.5px] leading-snug text-ink-2 opacity-0 shadow-[var(--shadow-3)] transition duration-150 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
      >
        {tip}
      </span>
    </span>
  );
}

/** Honest empty / not-yet-built state. Never looks like a working control. */
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[8px] border border-dashed border-line px-6 py-10 text-center">
      <div className="font-display text-2xl text-ink">{title}</div>
      <div className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-2">{children}</div>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
