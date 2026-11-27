"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { PROGRAM, WEEK_TITLES } from "@/content/curriculum";
import { PageHeader, StatusDot } from "@/components/ui";
import { activitiesFor, completedDays, isActivityDone, isDayComplete, isDayUnlocked, sessionFor } from "@/lib/program";
import { useStore } from "@/state/store";
import { cx, formatDuration } from "@/lib/util";

export default function ProgramPage() {
  const { data } = useStore();
  const current = data.profile!.currentProgramDay;
  return (
    <>
      <PageHeader
        eyebrow="Training program"
        title="Thirty days, four movements."
        lede="Each day has a lesson, practice and a short check. Completed days stay open for revision."
        aside={
          <div className="tabular text-right text-[13px] text-ink-2">
            <span className="text-[32px] leading-none text-ink">{completedDays(data)}</span>
            <span className="text-ink-3"> / 30 complete</span>
          </div>
        }
      />
      <div className="flex flex-col gap-12">
        {([1, 2, 3, 4] as const).map((w) => (
          <section key={w} className="grid gap-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
            <div className="md:sticky md:top-24 md:self-start">
              <div className="tabular text-[12px] text-brass">WEEK {w}</div>
              <h2 className="mt-1 font-display text-[28px] leading-tight text-ink">{WEEK_TITLES[w]}</h2>
            </div>
            <ol className="min-w-0 border-t hairline">
              {PROGRAM.filter((d) => d.week === w).map((d) => {
                const s = sessionFor(data, d.day);
                const done = isDayComplete(d, s);
                const unlocked = isDayUnlocked(d.day, data.profile, data.sessions);
                const acts = activitiesFor(d);
                const doneActs = acts.filter((a) => isActivityDone(s, a.id)).length;
                const isCurrent = d.day === current;
                const inner = (
                  <>
                    <span className="tabular w-8 shrink-0 pt-0.5 text-[13px] text-ink-3">{String(d.day).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={cx("text-[15.5px]", unlocked ? "text-ink" : "text-ink-3")}>{d.title}</span>
                        {d.kind === "assessment" && (
                          <span className="rounded-[3px] border border-[#4a4230] px-1.5 font-mono text-[10px] uppercase tracking-wider text-brass">Assessment</span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-3">{d.objective}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      {s?.durationSeconds ? <span className="tabular hidden text-[11.5px] text-ink-3 sm:inline">{formatDuration(s.durationSeconds)}</span> : null}
                      {!unlocked ? (
                        <Lock size={14} className="text-ink-3" aria-label="Locked" />
                      ) : (
                        <>
                          <span className="tabular text-[11.5px] text-ink-3">{doneActs}/{acts.length}</span>
                          <StatusDot state={done ? "done" : isCurrent ? "active" : "idle"} />
                        </>
                      )}
                    </span>
                  </>
                );
                return (
                  <li key={d.day} className="border-b hairline">
                    {unlocked ? (
                      <Link href={`/program/${d.day}`} className={cx("flex items-start gap-4 px-2 py-4 transition-colors hover:bg-surface-1", isCurrent && "bg-surface-1")}>
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex items-start gap-4 px-2 py-4" aria-disabled>
                        {inner}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
