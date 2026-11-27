"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { PROGRAM, TOTAL_DAYS, WEEK_TITLES, getDay } from "@/content/curriculum";
import { ButtonLink, Eyebrow, Meter } from "@/components/ui";
import { activitiesFor, completedDays, isActivityDone, isDayComplete, sessionFor, totalTrainingSeconds } from "@/lib/program";
import { computeSkillProfiles, strengths, weaknesses } from "@/lib/skills";
import { SKILL_TO_DAY, SKILL_WHY } from "@/lib/teaching";
import { SKILL_LABELS, type PuzzleAttempt } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx, formatDuration, pct } from "@/lib/util";

export default function Overview() {
  const { data } = useStore();
  const profile = data.profile!;
  const finished = profile.currentProgramDay > TOTAL_DAYS;
  const dayNum = Math.min(profile.currentProgramDay, TOTAL_DAYS);
  const day = getDay(dayNum)!;
  const session = sessionFor(data, dayNum);
  const acts = activitiesFor(day);
  const doneActs = acts.filter((a) => isActivityDone(session, a.id)).length;
  const daysDone = completedDays(data);
  const profiles = useMemo(() => computeSkillProfiles(data.attempts), [data.attempts]);
  const weak = weaknesses(profiles);
  const strong = strengths(profiles);
  const solved = data.attempts.filter((a) => a.correct).length;
  const firstName = (profile.displayName || "Player").split(" ")[0];

  return (
    <div className="flex flex-col gap-12 md:gap-16">
      {/* HERO */}
      <section className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <div className="settle flex flex-col">
          <Eyebrow>
            {finished ? "Program complete" : `Week ${day.week} · ${WEEK_TITLES[day.week]}`}
          </Eyebrow>
          <h1 className="mt-4 font-display text-[2.6rem] leading-[0.98] text-ink sm:text-display-lg">
            Your next move
            <br />
            <span className="italic text-ink-2">starts here, {firstName}.</span>
          </h1>
          <div className="mt-8 border-l-2 border-brass pl-5">
            <div className="tabular text-[12px] text-brass">DAY {String(dayNum).padStart(2, "0")}</div>
            <div className="mt-1 font-display text-[28px] leading-tight text-ink">{day.title}</div>
            <p className="mt-2 max-w-md text-[14.5px] leading-relaxed text-ink-2">{day.objective}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href={`/program/${dayNum}`} variant="primary" size="lg">
              {finished ? "Review the program" : doneActs ? "Continue training" : "Start today’s training"} <ArrowRight size={16} />
            </ButtonLink>
            <span className="tabular text-[12px] text-ink-3">
              {doneActs}/{acts.length} activities today
            </span>
          </div>

          {/* Program strip */}
          <div className="mt-10">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="eyebrow">30-day program</span>
              <span className="tabular text-[12px] text-ink-2">
                {daysDone}<span className="text-ink-3">/{TOTAL_DAYS} days</span>
              </span>
            </div>
            <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px]" role="img" aria-label={`${daysDone} of 30 days complete`}>
              {PROGRAM.map((d) => {
                const done = isDayComplete(d, sessionFor(data, d.day));
                const current = d.day === dayNum && !finished;
                return (
                  <Link
                    key={d.day}
                    href={`/program/${d.day}`}
                    tabIndex={-1}
                    title={`Day ${d.day}: ${d.title}`}
                    className={cx(
                      "h-6 rounded-[2px] transition-colors",
                      done ? "bg-accent-deep hover:bg-accent" : current ? "bg-brass" : "bg-surface-2 hover:bg-surface-3",
                      d.day % 7 === 0 && !done && !current && "bg-surface-3",
                    )}
                  />
                );
              })}
            </div>
            <div className="mt-1.5 grid grid-cols-4 font-mono text-[10px] uppercase tracking-wider text-ink-3">
              <span>W1</span><span>W2</span><span>W3</span><span>W4</span>
            </div>
          </div>
        </div>

        {/* Today's activities */}
        <div className="settle settle-2 surface-raised self-start p-1.5">
          <div className="flex items-center justify-between px-4 pb-3 pt-4">
            <span className="eyebrow">Today’s session</span>
            <span className="tabular text-[12px] text-ink-3">
              {acts.reduce((s, a) => s + a.minutes, 0)} MIN
            </span>
          </div>
          <ol className="flex flex-col">
            {acts.map((a, i) => {
              const done = isActivityDone(session, a.id);
              const next = !done && acts.slice(0, i).every((x) => isActivityDone(session, x.id));
              return (
                <li key={a.id}>
                  <Link
                    href={`/program/${dayNum}#${a.id}`}
                    className={cx(
                      "group grid grid-cols-[28px_1fr_auto] items-start gap-3 rounded-[5px] px-4 py-3.5 transition-colors",
                      next ? "bg-surface-3" : "hover:bg-surface-2",
                    )}
                  >
                    <span className={cx("mt-0.5 grid size-6 place-items-center rounded-full border", done ? "border-accent-deep bg-accent-deep text-ink" : next ? "border-brass text-brass" : "border-line text-ink-3")}>
                      {done ? <Check size={13} /> : <span className="tabular text-[10.5px]">{i + 1}</span>}
                    </span>
                    <span>
                      <span className="block text-[14.5px] font-medium text-ink">{a.label}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{a.description}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="tabular text-[11.5px] text-ink-3">{a.minutes}′</span>
                      {next && <ArrowUpRight size={15} className="text-brass transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {day.pending?.length ? (
            <div className="mx-4 mb-3 mt-1 border-t hairline pt-3 text-[12px] leading-relaxed text-ink-3">
              Not built yet: {day.pending.map((p) => `${p.label.toLowerCase()} (${p.arrivesIn})`).join("; ")}.
            </div>
          ) : null}
        </div>
      </section>

      {/* PERFORMANCE LEDGER */}
      <section className="settle settle-3">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-[28px] text-ink">Performance</h2>
          <Link href="/progress" className="text-[13px] text-ink-2 hover:text-ink">
            Full progress →
          </Link>
        </div>
        <div className="grid grid-cols-2 border-y hairline md:grid-cols-5">
          <Ledger label="Accuracy" value={pct(data.attempts.length ? solved / data.attempts.length : null)} sub={data.attempts.length ? "all answered positions" : "no attempts yet"} />
          <Ledger label="Solved" value={`${solved}`} sub={`of ${data.attempts.length} attempted`} />
          <Ledger label="Games" value={`${data.games.length}`} sub={`${data.games.filter((g) => g.analyzedAt).length} reviewed`} />
          <Ledger label="Training time" value={formatDuration(totalTrainingSeconds(data))} sub="active, in sessions" />
          <Ledger
            label="Rating"
            value={profile.currentRating != null ? String(profile.currentRating) : "—"}
            sub={profile.currentRating != null ? "self-reported" : "add in Settings"}
            className="col-span-2 md:col-span-1"
          />
        </div>
      </section>

      {/* WEAKNESS INTELLIGENCE + RECENT */}
      <section className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <div className="settle settle-4">
          <Eyebrow>Weakness intelligence</Eyebrow>
          {weak.length ? (
            <>
              <p className="mt-4 font-display text-[30px] leading-[1.1] text-ink md:text-[36px]">
                Your biggest opportunity:{" "}
                <span className="italic text-brass">{SKILL_LABELS[weak[0].category].toLowerCase()}</span>.
              </p>
              <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-ink-2">
                {weak[0].correct} of {weak[0].attempts} correct
                {weak[0].attempts > 10 ? ` (${pct(weak[0].recentAccuracy)} in your last 10)` : ""}. {SKILL_WHY[weak[0].category]}
              </p>
              <ButtonLink href={`/program/${SKILL_TO_DAY[weak[0].category]}`} className="mt-5" size="sm">
                Revisit Day {SKILL_TO_DAY[weak[0].category]} <ArrowRight size={14} />
              </ButtonLink>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <SkillList title="Needs work" items={weak} tone="danger" />
                <SkillList title="Strengths" items={strong} tone="accent" empty="Keep training to reveal strengths." />
              </div>
            </>
          ) : (
            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-ink-2">
              Not enough data yet. Each skill needs at least two answered positions before ChessOS will call it a weakness.
            </p>
          )}
        </div>
        <RecentActivity attempts={data.attempts} />
      </section>
    </div>
  );
}

function Ledger({ label, value, sub, className }: { label: string; value: string; sub: string; className?: string }) {
  return (
    <div className={cx("border-line-soft px-1 py-5 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0 [&:nth-child(2n)]:border-l [&:nth-child(2n)]:pl-5 md:[&:nth-child(2n)]:pl-5", className)}>
      <div className="eyebrow">{label}</div>
      <div className="tabular mt-2 text-[28px] leading-none text-ink">{value}</div>
      <div className="mt-1.5 text-[12px] text-ink-3">{sub}</div>
    </div>
  );
}

function SkillList({ title, items, tone, empty }: { title: string; items: ReturnType<typeof weaknesses>; tone: "danger" | "accent"; empty?: string }) {
  return (
    <div>
      <div className="text-[12.5px] font-medium text-ink-2">{title}</div>
      {items.length ? (
        <ul className="mt-2 flex flex-col gap-3">
          {items.map((p) => (
            <li key={p.category}>
              <div className="flex justify-between text-[13.5px]">
                <span className="text-ink">{SKILL_LABELS[p.category]}</span>
                <span className="tabular text-ink-3">{pct(p.recentAccuracy)}</span>
              </div>
              <Meter className="mt-1.5" value={p.recentAccuracy ?? 0} tone={tone} label={`${SKILL_LABELS[p.category]} accuracy`} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[13px] text-ink-3">{empty}</p>
      )}
    </div>
  );
}

const SOURCE_LABEL: Record<PuzzleAttempt["source"], string> = {
  diagnostic: "Diagnostic",
  lesson: "Board practice",
  "knowledge-check": "Knowledge check",
  assessment: "Assessment",
  trainer: "Tactical trainer",
};

/** Groups attempts into sessions (same source + day) for a readable feed. */
function RecentActivity({ attempts }: { attempts: PuzzleAttempt[] }) {
  const groups = useMemo(() => {
    const out: { key: string; source: PuzzleAttempt["source"]; day: number | null; total: number; correct: number; at: string }[] = [];
    const sorted = [...attempts].sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));
    for (const a of sorted) {
      const last = out[out.length - 1];
      if (last && last.source === a.source && last.day === a.dayNumber) {
        last.total++;
        if (a.correct) last.correct++;
      } else {
        out.push({ key: a.id, source: a.source, day: a.dayNumber, total: 1, correct: a.correct ? 1 : 0, at: a.attemptedAt });
      }
    }
    return out.slice(0, 6);
  }, [attempts]);

  return (
    <div className="settle settle-4">
      <Eyebrow>Recent activity</Eyebrow>
      {groups.length ? (
        <ol className="mt-4 border-l hairline">
          {groups.map((g) => (
            <li key={g.key} className="relative pb-5 pl-5 last:pb-0">
              <span className="absolute -left-[4.5px] top-1.5 size-2 rounded-full border border-line bg-bg" />
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] text-ink">
                  {SOURCE_LABEL[g.source]}
                  {g.day ? <span className="text-ink-3"> · Day {g.day}</span> : null}
                </span>
                <span className="tabular shrink-0 text-[12px] text-ink-2">
                  {g.correct}/{g.total}
                </span>
              </div>
              <div className="tabular mt-0.5 text-[11.5px] text-ink-3">{relTime(g.at)}</div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-[13.5px] text-ink-3">Nothing yet. Your sessions will appear here.</p>
      )}
    </div>
  );
}

function relTime(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
