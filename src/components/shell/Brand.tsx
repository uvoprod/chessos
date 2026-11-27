import Link from "next/link";
import { cx } from "@/lib/util";

/** Original mark: a single board square, quartered, with a brass corner. */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="1" y="1" width="22" height="22" rx="2.5" fill="#202520" stroke="#3a4438" />
      <rect x="4" y="4" width="8" height="8" fill="#a6b58b" />
      <rect x="12" y="12" width="8" height="8" fill="#a6b58b" />
      <rect x="12" y="4" width="8" height="8" fill="#2d342c" />
      <rect x="4" y="12" width="8" height="8" fill="#2d342c" />
      <rect x="17" y="4" width="3" height="3" fill="#c5a66a" />
    </svg>
  );
}

export function Brand({ compactBelowLg = false }: { compactBelowLg?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="ChessOS home">
      <BrandMark />
      <span className={cx("font-display text-[22px] leading-none tracking-tight text-ink", compactBelowLg && "hidden lg:inline")}>
        Chess<span className="italic text-accent">OS</span>
      </span>
    </Link>
  );
}
