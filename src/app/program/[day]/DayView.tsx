"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";
import { DIAGNOSTIC } from "@/content/diagnostic";
import { getDay, PASS_MARK, TOTAL_DAYS, WEEK_TITLES, type ProgramDay } from "@/content/curriculum";
import { ExerciseRunner, type RunSummary } from "@/components/exercise/ExerciseRunner";
import { Button, ButtonLink, Meter } from "@/components/ui";
import { activitiesFor, isActivityDone, isDayComplete, isDayUnlocked, readyForReview, sessionFor, type ActivityId } from "@/lib/program";
import { computeSkillProfiles, weaknesses } from "@/lib/skills";
import { SKILL_TO_DAY } from "@/lib/teaching";
import { SKILL_LABELS, type AttemptSource } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx, formatDuration, pct } from "@/lib/util";

/** Counts active seconds while the page is visible; flushes every 15 s. */
function useActiveTime(day: number, enabled: boolean) {
  const { addTrainingTime } = useStore();
  const pending = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") pending.current += (now - last) / 1000;
      last = now;
    };
    const flush = () => {
      tick();
      const s = Math.floor(pending.current);
      if (s > 0) {
        pending.current -= s;
        void addTrainingTime(day, s);
      }
    };
    const id = window.setInterval(flush, 15000);
    const onVis = () => (document.visibilityState === "hidden" ? flush() : (last = Date.now()));
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      flush();
    };
  }, [day, enabled, addTrainingTime]);
}

export function DayView({ dayNumber }: { dayNumber: number }) {
  const { data, completeActivity, finishDay } = useStore();
  const day = getDay(dayNumber)!;
  const session = sessionFor(data, dayNumber);
  const unlocked = isDayUnlocked(dayNumber, data.profile, data.sessions);
  const [running, setRunning] = useState<ActivityId | null>(null);
  const [lastRun, setLastRun] = useState<{ id: ActivityId; summary: RunSummary } | null>(null);
  useActiveTime(dayNumber, unlocked);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [running]);

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <Lock className="mx-auto text-ink-3" size={22} />
        <h1 className="mt-4 font-display text-3xl">Day {dayNumber} is locked</h1>
        <p className="mt-3 text-[14.5px] text-ink-2">
          Finish Day {data.profile!.currentProgramDay} first. You can allow skipping ahead in Settings.
        </p>
        <ButtonLink href={`/program/${data.profile!.currentProgramDay}`} variant="primary" className="mt-6">
          Go to Day {data.profile!.currentProgramDay}
        </ButtonLink>
      </div>
    );
  }

  const acts = activitiesFor(day);

  if (running) {
    const cfg = runConfig(day, running);
    return (
      <div>
        <button onClick={() => setRunning(null)} className="mb-6 flex items-center gap-2 text-[13px] text-ink-2 hover:text-ink">
          <ArrowLeft size={14} /> Day {dayNumber} · {day.title}
        </button>
        <ExerciseRunner
          key={running}
          exercises={cfg.exercises}
          source={cfg.source}
          dayNumber={dayNumber}
          allowRetry={cfg.allowRetry}
          title={cfg.title}
          onComplete={async (summary) => {
            const passed = cfg.passMark == null || summary.score >= cfg.passMark;
            if (passed) await completeActivity(dayNumber, running, summary.score);
            setLastRun({ id: running, summary });
            setRunning(null);
          }}
        />
      </div>
    );
  }

  const complete = isDayComplete(day, session);
  const reviewReady = readyForReview(day, session);

  return (
    <article className="mx-auto max-w-[920px]">
      {/* Editorial header */}
      <header className="settle border-b hairline pb-8">
        <div className="flex items-center justify-between">
          <Link href="/program" className="flex items-center gap-2 text-[13px] text-ink-2 hover:text-ink">
            <ArrowLeft size={14} /> Program
          </Link>
          <span className="tabular text-[12px] text-ink-3">
            {session?.durationSeconds
              ? `${formatDuration(session.durationSeconds)} active`
              : Object.keys(session?.activities ?? {}).length
                ? "In progress"
                : "Not started"}
          </span>
        </div>
        <div className="mt-8 flex items-baseline gap-4">
          <span className="tabular text-[13px] text-brass">DAY {String(dayNumber).padStart(2, "0")}</span>
          <span className="eyebrow">Week {day.week} · {WEEK_TITLES[day.week]}</span>
        </div>
        <h1 className="mt-3 font-display text-[2.5rem] leading-[1] text-ink md:text-display-lg">{day.title}</h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
          <span className="text-ink">Objective. </span>
          {day.objective}
        </p>
        {complete && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-[3px] border border-accent-deep px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-accent">
            <Check size={12} /> Day complete · open for revision
          </div>
        )}
      </header>

      {/* Session plan */}
      <nav aria-label="Session plan" className="settle settle-1 mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border hairline bg-line-soft sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
        {acts.map((a, i) => {
          const done = isActivityDone(session, a.id);
          return (
            <a key={a.id} href={`#${a.id}`} className="bg-surface-1 px-4 py-3.5 transition-colors hover:bg-surface-2">
              <div className="flex items-center justify-between">
                <span className="tabular text-[11px] text-ink-3">{String(i + 1).padStart(2, "0")} · {a.minutes}′</span>
                {done ? <Check size={13} className="text-accent" /> : null}
              </div>
              <div className={cx("mt-1 text-[14px]", done ? "text-ink-2" : "text-ink")}>{a.label}</div>
            </a>
          );
        })}
      </nav>

      {lastRun && <RunResultBanner run={lastRun} day={day} onRetake={() => setRunning(lastRun.id)} />}

      <div className="mt-12 flex flex-col gap-14">
        {acts.map((a) => {
          const done = isActivityDone(session, a.id);
          const score = session?.activities[a.id]?.score ?? null;
          return (
            <section key={a.id} id={a.id} className="scroll-mt-24">
              <div className="mb-5 flex items-baseline justify-between gap-4 border-b hairline pb-3">
                <h2 className="font-display text-[26px] text-ink">{a.label}</h2>
                <span className={cx("tabular text-[11.5px] uppercase tracking-wider", done ? "text-accent" : "text-ink-3")}>
                  {done ? (score != null ? `Done · ${pct(score)}` : "Done") : `${a.minutes} min`}
                </span>
              </div>

              {a.id === "diagnostic" && <DiagnosticSection />}

              {a.id === "learn" && (
                <div className="grid gap-8 md:grid-cols-[1fr_260px]">
                  <div className="flex flex-col gap-4 text-[16px] leading-[1.7] text-ink-2">
                    {day.explanation.map((p, i) => (
                      <p key={i} className={i === 0 ? "text-ink first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[3.2em] first-letter:leading-[0.85] first-letter:text-brass" : undefined}>
                        {p}
                      </p>
                    ))}
                  </div>
                  <aside className="surface self-start p-5">
                    <div className="eyebrow">Remember</div>
                    <ul className="mt-3 flex flex-col gap-3">
                      {day.keyPoints.map((k) => (
                        <li key={k} className="flex gap-2.5 text-[14px] leading-snug text-ink">
                          <span className="mt-[7px] size-1 shrink-0 rounded-full bg-brass" />
                          {k}
                        </li>
                      ))}
                    </ul>
                    {!done && (
                      <Button variant="primary" className="mt-5 w-full" onClick={() => completeActivity(dayNumber, "learn", null)}>
                        I’ve read this
                      </Button>
                    )}
                  </aside>
                </div>
              )}

              {(a.id === "practice" || a.id === "check" || a.id === "assessment") && (
                <ActivityLauncher
                  done={done}
                  count={runConfig(day, a.id).exercises.length}
                  passMark={runConfig(day, a.id).passMark}
                  kind={a.id}
                  onStart={() => setRunning(a.id)}
                />
              )}

              {a.id === "review" && (
                <ReviewSection day={day} ready={reviewReady} complete={complete} onFinish={() => finishDay(dayNumber)} />
              )}
            </section>
          );
        })}

        {day.pending?.length ? (
          <section className="rounded-[8px] border border-dashed border-line p-5">
            <div className="eyebrow">Planned for this day, not built yet</div>
            <ul className="mt-3 flex flex-col gap-1.5 text-[14px] text-ink-2">
              {day.pending.map((p) => (
                <li key={p.label}>
                  {p.label} <span className="text-ink-3">· {p.arrivesIn}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12.5px] text-ink-3">These are not required to complete the day.</p>
          </section>
        ) : null}
      </div>

      <DayPager day={dayNumber} />
    </article>
  );
}

function runConfig(day: ProgramDay, id: ActivityId) {
  const map: Partial<Record<ActivityId, { exercises: ProgramDay["exercises"]; source: AttemptSource; allowRetry: boolean; title: string; passMark: number | null }>> = {
    practice: { exercises: day.exercises, source: "lesson", allowRetry: true, title: "Board practice", passMark: null },
    check: { exercises: day.knowledgeCheck, source: "knowledge-check", allowRetry: false, title: "Knowledge check", passMark: PASS_MARK },
    assessment: { exercises: day.exercises, source: "assessment", allowRetry: false, title: "Assessment", passMark: PASS_MARK },
    diagnostic: { exercises: DIAGNOSTIC, source: "diagnostic", allowRetry: false, title: "Diagnostic", passMark: null },
  };
  return map[id]!;
}

function ActivityLauncher({ done, count, passMark, kind, onStart }: { done: boolean; count: number; passMark: number | null; kind: ActivityId; onStart: () => void }) {
  const copy = {
    practice: "Positions on the board. A wrong answer gets feedback and a second try.",
    check: "Multiple choice. One try each.",
    assessment: "Scored positions, one try each, no second chances. Hints are allowed but recorded.",
  } as Record<string, string>;
  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <p className="max-w-md text-[14.5px] leading-relaxed text-ink-2">
        <span className="tabular text-ink">{count}</span> {count === 1 ? "item" : "items"}. {copy[kind]}
        {passMark != null && <> Pass mark <span className="tabular text-ink">{Math.round(passMark * 100)}%</span>.</>}
      </p>
      <Button variant={done ? "secondary" : "primary"} onClick={onStart}>
        {done ? "Practise again" : "Start"} <ArrowRight size={15} />
      </Button>
    </div>
  );
}

function RunResultBanner({ run, day, onRetake }: { run: { id: ActivityId; summary: RunSummary }; day: ProgramDay; onRetake: () => void }) {
  const cfg = runConfig(day, run.id);
  const passed = cfg.passMark == null || run.summary.score >= cfg.passMark;
  const right = run.summary.firstTry.filter(Boolean).length;
  return (
    <div role="status" className={cx("settle mt-8 flex flex-col gap-3 rounded-[8px] border p-5 sm:flex-row sm:items-center sm:justify-between", passed ? "border-accent-deep bg-[#1a2018]" : "border-[#5a3532] bg-[#201716]")}>
      <div>
        <div className={cx("eyebrow", passed ? "text-accent" : "text-danger")}>{cfg.title} · {passed ? "complete" : "not passed yet"}</div>
        <div className="mt-1 text-[15px] text-ink">
          <span className="tabular">{right}/{run.summary.firstTry.length}</span> right first time ({pct(run.summary.score)}).
          {!passed && cfg.passMark != null && ` You need ${Math.round(cfg.passMark * 100)}% to complete it.`}
        </div>
      </div>
      {!passed && <Button variant="primary" onClick={onRetake}>Try again</Button>}
    </div>
  );
}

function DiagnosticSection() {
  const { data } = useStore();
  const diag = data.attempts.filter((a) => a.source === "diagnostic");
  const profiles = computeSkillProfiles(diag).filter((p) => p.attempts > 0);
  return (
    <div>
      <p className="text-[14.5px] text-ink-2">
        Taken during onboarding: <span className="tabular text-ink">{diag.filter((a) => a.correct).length}/{diag.length}</span> correct.
      </p>
      <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {profiles.map((p) => (
          <div key={p.category}>
            <div className="flex justify-between text-[13.5px]">
              <span className="text-ink">{SKILL_LABELS[p.category]}</span>
              <span className="tabular text-ink-3">{p.correct}/{p.attempts}</span>
            </div>
            <Meter className="mt-1.5" value={p.accuracy ?? 0} tone={(p.accuracy ?? 0) >= 0.75 ? "accent" : "brass"} label={SKILL_LABELS[p.category]} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewSection({ day, ready, complete, onFinish }: { day: ProgramDay; ready: boolean; complete: boolean; onFinish: () => Promise<boolean> }) {
  const { data } = useStore();
  const todays = data.attempts.filter((a) => a.dayNumber === day.day);
  const ids = new Set([...day.exercises, ...day.knowledgeCheck].map((e) => e.id));
  const missedIds = [...new Set(todays.filter((a) => !a.correct && ids.has(a.puzzleId)).map((a) => a.puzzleId))];
  const missed = [...day.exercises, ...day.knowledgeCheck].filter((e) => missedIds.includes(e.id));
  const weak = useMemo(() => weaknesses(computeSkillProfiles(data.attempts), 2), [data.attempts]);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <div className="eyebrow">Today’s key points</div>
          <ul className="mt-3 flex flex-col gap-2 text-[14.5px] text-ink">
            {day.keyPoints.map((k) => (
              <li key={k} className="flex gap-2.5"><span className="mt-[8px] size-1 shrink-0 rounded-full bg-brass" />{k}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="eyebrow">To revisit</div>
          {missed.length ? (
            <ul className="mt-3 flex flex-col gap-3">
              {missed.map((e) => (
                <li key={e.id} className="text-[14px] leading-snug">
                  <span className="text-ink">{e.prompt}</span>
                  <span className="mt-0.5 block text-ink-3">{e.explanation}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-ink-3">{todays.length ? "No mistakes recorded today." : "Your mistakes from today will be listed here."}</p>
          )}
          {weak.length > 0 && (
            <p className="mt-4 text-[13px] text-ink-3">
              Overall weakest: {weak.map((w) => (
                <Link key={w.category} href={`/program/${SKILL_TO_DAY[w.category]}`} className="mr-2 text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
                  {SKILL_LABELS[w.category]} ({pct(w.recentAccuracy)})
                </Link>
              ))}
            </p>
          )}
        </div>
      </div>
      {!complete && (
        <div className="flex flex-col items-start gap-3 border-t hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13.5px] text-ink-3">
            {ready ? "Everything is done. Finish the day to move on." : "Finish the activities above to complete the day."}
          </p>
          <Button variant="primary" disabled={!ready || busy} onClick={async () => { setBusy(true); await onFinish(); setBusy(false); }}>
            Finish Day {day.day} <Check size={15} />
          </Button>
        </div>
      )}
    </div>
  );
}

function DayPager({ day }: { day: number }) {
  const { data } = useStore();
  const prev = day > 1 ? day - 1 : null;
  const next = day < TOTAL_DAYS && isDayUnlocked(day + 1, data.profile, data.sessions) ? day + 1 : null;
  return (
    <div className="mt-16 flex justify-between border-t hairline pt-6 text-[13.5px]">
      {prev ? <Link href={`/program/${prev}`} className="text-ink-2 hover:text-ink">← Day {prev}</Link> : <span />}
      {next ? <Link href={`/program/${next}`} className="text-ink-2 hover:text-ink">Day {next} →</Link> : <span />}
    </div>
  );
}
