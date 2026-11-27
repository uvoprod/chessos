"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { MoreHorizontal, X } from "lucide-react";
import { TOTAL_DAYS } from "@/content/curriculum";
import { useStore } from "@/state/store";
import { cx } from "@/lib/util";
import { Brand } from "./Brand";
import { NAV, isActive } from "./nav";
import { Button } from "@/components/ui";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, data, corruptRaw, resetAll } = useStore();
  const onboarded = Boolean(data.profile?.onboardingCompletedAt);
  const onOnboarding = pathname.startsWith("/onboarding");

  useEffect(() => {
    if (status === "ready" && !onboarded && !onOnboarding) router.replace("/onboarding");
  }, [status, onboarded, onOnboarding, router]);

  if (status === "loading") return <BootScreen />;
  if (status === "corrupt") return <CorruptScreen raw={corruptRaw ?? ""} onReset={resetAll} />;
  if (onOnboarding) return <div className="relative z-10 min-h-dvh">{children}</div>;
  if (!onboarded) return <BootScreen />;

  return (
    <div className="relative z-10 flex min-h-dvh">
      <Sidebar pathname={pathname} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main
          id="main"
          className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8 lg:px-10"
        >
          {children}
        </main>
      </div>
      <MobileNav pathname={pathname} />
    </div>
  );
}

function Sidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[68px] shrink-0 flex-col border-r hairline bg-[#121512] md:flex lg:w-[232px]">
      <div className="flex h-16 items-center px-5 lg:px-6">
        <Brand compactBelowLg />
      </div>
      <nav aria-label="Main" className="mt-4 flex flex-1 flex-col gap-0.5 px-3">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cx(
                "group relative flex h-10 items-center gap-3 rounded-[5px] px-3 text-[13.5px] transition-colors duration-150",
                active ? "bg-surface-2 text-ink" : "text-ink-2 hover:bg-surface-1 hover:text-ink",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "absolute -left-3 top-2 bottom-2 w-[2px] rounded-full transition-colors",
                  active ? "bg-accent" : "bg-transparent",
                )}
              />
              <Icon size={17} strokeWidth={1.6} className={active ? "text-accent" : "text-ink-3 group-hover:text-ink-2"} />
              <span className="hidden lg:inline">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="hidden border-t hairline px-6 py-4 lg:block">
        <div className="eyebrow">Offline-ready</div>
        <p className="mt-1 text-[12px] leading-snug text-ink-3">Progress is saved on this device.</p>
      </div>
    </aside>
  );
}

function TopBar() {
  const { data } = useStore();
  const p = data.profile!;
  const day = Math.min(p.currentProgramDay, TOTAL_DAYS);
  const done = p.currentProgramDay > TOTAL_DAYS;
  const date = useTodayLabel();
  return (
    <div className="sticky top-0 z-20 border-b hairline bg-[rgb(16_18_16/0.82)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-4">
          <span className="md:hidden">
            <Brand />
          </span>
          <span className="hidden text-[13px] text-ink-3 md:inline">{date}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="tabular text-[12px] text-ink-2">
            {done ? (
              "Program complete"
            ) : (
              <>
                DAY <span className="text-ink">{String(day).padStart(2, "0")}</span>
                <span className="text-ink-3"> / {TOTAL_DAYS}</span>
              </>
            )}
          </span>
          <Link
            href="/settings"
            aria-label={`Profile: ${p.displayName || "Player"}`}
            className="grid size-8 place-items-center rounded-full border border-line bg-surface-2 font-display text-[15px] text-ink transition-colors hover:border-accent-deep"
          >
            {(p.displayName || "P").slice(0, 1).toUpperCase()}
          </Link>
        </div>
      </div>
    </div>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  // Remember which page the sheet was opened on; navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setOpenOn((typeof v === "function" ? v(open) : v) ? pathname : null);
  const primary = NAV.filter((n) => n.primary);
  const more = NAV.filter((n) => !n.primary);
  const moreActive = more.some((n) => isActive(pathname, n.href));

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="More navigation">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/50 settle" onClick={() => setOpen(false)} />
          <div className="settle absolute inset-x-3 bottom-[76px] rounded-[8px] border border-line bg-surface-2 p-2 shadow-[var(--shadow-3)]">
            {more.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex h-12 items-center gap-3 rounded-[5px] px-3 text-[15px]",
                    active ? "bg-surface-3 text-ink" : "text-ink-2",
                  )}
                >
                  <Icon size={18} strokeWidth={1.6} className={active ? "text-accent" : "text-ink-3"} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t hairline bg-[rgb(18_21_18/0.94)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-5">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx("flex flex-col items-center justify-center gap-1 text-[10.5px]", active ? "text-ink" : "text-ink-3")}
              >
                <Icon size={19} strokeWidth={1.6} className={active ? "text-accent" : undefined} />
                {item.short}
              </Link>
            );
          })}
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className={cx(
              "flex flex-col items-center justify-center gap-1 text-[10.5px]",
              open || moreActive ? "text-ink" : "text-ink-3",
            )}
          >
            {open ? <X size={19} strokeWidth={1.6} /> : <MoreHorizontal size={19} strokeWidth={1.6} className={moreActive ? "text-accent" : undefined} />}
            More
          </button>
        </div>
      </nav>
    </>
  );
}

function BootScreen() {
  return (
    <div className="relative z-10 grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-4">
        <Brand />
        <div className="h-[2px] w-24 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full w-1/3 animate-[settle_900ms_ease-in-out_infinite_alternate] bg-accent-deep" />
        </div>
      </div>
    </div>
  );
}

function CorruptScreen({ raw, onReset }: { raw: string; onReset: () => Promise<void> }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "chessos-unreadable-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="relative z-10 mx-auto grid min-h-dvh max-w-lg place-items-center px-6">
      <div className="surface-raised p-8">
        <div className="eyebrow text-danger">Storage problem</div>
        <h1 className="mt-3 font-display text-3xl">Your saved data could not be read.</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          Nothing has been deleted. Download the raw file first so nothing is lost, then start fresh.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" onClick={download}>Download raw data</Button>
          <Button variant="danger" onClick={() => { if (confirm("Start fresh? This erases the unreadable data on this device.")) void onReset(); }}>
            Start fresh
          </Button>
        </div>
      </div>
    </div>
  );
}

const noopSubscribe = () => () => {};
/** Today's date in the viewer's locale; empty during prerender. */
function useTodayLabel() {
  return useSyncExternalStore(
    noopSubscribe,
    () => new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
    () => "",
  );
}
