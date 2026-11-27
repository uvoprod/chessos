"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PROGRAM, getDay } from "@/content/curriculum";
import { EmptyState, Eyebrow, PageHeader } from "@/components/ui";
import { isDayComplete, sessionFor } from "@/lib/program";
import { accuracyOf, computeSkillProfiles } from "@/lib/skills";
import { SKILL_LABELS, type PuzzleAttempt } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx, formatDuration, pct } from "@/lib/util";

export default function ProgressPage() {
  const { data } = useStore();
  const diag = data.attempts.filter((a) => a.source === "diagnostic");
  const since = data.attempts.filter((a) => a.source !== "diagnostic");
  const diagProfiles = useMemo(() => computeSkillProfiles(diag), [diag]);
  const nowProfiles = useMemo(() => computeSkillProfiles(since), [since]);
  const rows = diagProfiles
    .map((d, i) => ({ d, n: nowProfiles[i] }))
    .filter((r) => r.d.attempts > 0 || r.n.attempts > 0);

  const assessments = [7, 14, 30].map((day) => {
    const s = sessionFor(data, day);
    const a = s?.activities["assessment"];
    const attempts = data.attempts.filter((x) => x.source === "assessment" && x.dayNumber === day);
    return { day, title: getDay(day)!.title, best: a?.score ?? null, tries: attempts.length };
  });

  return (
    <>
      <PageHeader
        eyebrow="Progress"
        title="What the record shows."
        lede="Every number on this page comes from positions you actually answered. Nothing is estimated or filled in."
      />

      <section className="settle">
        <h2 className="font-display text-[26px] text-ink">Thirty-day timeline</h2>
        <Timeline />
      </section>

      <section className="settle settle-1 mt-14">
        <h2 className="font-display text-[26px] text-ink">Accuracy by day</h2>
        <p className="mt-1 text-[13.5px] text-ink-3">First-try accuracy on lesson practice, knowledge checks and assessments.</p>
        <DailyAccuracy attempts={since} />
      </section>

      <section className="settle settle-2 mt-14 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-display text-[26px] text-ink">Skill profile</h2>
          <p className="mt-1 text-[13.5px] text-ink-3">Diagnostic result against everything since. Skills with no data are hidden.</p>
          {rows.length ? (
            <div className="mt-5">
              <div className="grid grid-cols-[1fr_72px_72px] gap-3 border-b hairline pb-2 font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                <span>Skill</span><span className="text-right">Day 1</span><span className="text-right">Since</span>
              </div>
              {rows.map(({ d, n }) => {
                const delta = d.accuracy != null && n.accuracy != null && n.attempts >= 2 ? n.accuracy - d.accuracy : null;
                return (
                  <div key={d.category} className="grid grid-cols-[1fr_72px_72px] items-center gap-3 border-b hairline py-3">
                    <span className="text-[14px] text-ink">{SKILL_LABELS[d.category]}</span>
                    <span className="tabular text-right text-[13px] text-ink-2">{d.attempts ? pct(d.accuracy) : "—"}</span>
                    <span className="tabular text-right text-[13px]">
                      <span className="text-ink">{n.attempts ? pct(n.accuracy) : "—"}</span>
                      {delta != null && Math.abs(delta) >= 0.01 && (
                        <span className={cx("ml-1 text-[11px]", delta > 0 ? "text-success" : "text-danger")}>{delta > 0 ? "▲" : "▼"}</span>
                      )}
                      {n.attempts > 0 && <span className="block text-[10.5px] text-ink-3">n={n.attempts}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5"><EmptyState title="No skills measured yet">Take the diagnostic to see your first profile.</EmptyState></div>
          )}
        </div>

        <div>
          <h2 className="font-display text-[26px] text-ink">Assessments</h2>
          <p className="mt-1 text-[13.5px] text-ink-3">Days 7, 14 and 30, against your diagnostic ({pct(accuracyOf(diag))}).</p>
          <ol className="mt-5 flex flex-col gap-px overflow-hidden rounded-[8px] border hairline bg-line-soft">
            <li className="grid grid-cols-[52px_1fr_auto] items-center gap-3 bg-surface-1 px-4 py-3.5">
              <span className="tabular text-[12px] text-ink-3">D01</span>
              <span className="text-[14px] text-ink">Diagnostic</span>
              <span className="tabular text-[15px] text-ink">{pct(accuracyOf(diag))}</span>
            </li>
            {assessments.map((a) => (
              <li key={a.day} className="grid grid-cols-[52px_1fr_auto] items-center gap-3 bg-surface-1 px-4 py-3.5">
                <span className="tabular text-[12px] text-ink-3">D{String(a.day).padStart(2, "0")}</span>
                <Link href={`/program/${a.day}`} className="text-[14px] text-ink hover:underline">{a.title}</Link>
                <span className={cx("tabular text-[15px]", a.best == null ? "text-ink-3" : "text-ink")}>
                  {a.best == null ? (a.tries ? "not passed" : "—") : pct(a.best)}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[12.5px] leading-relaxed text-ink-3">
            Week 3&rsquo;s assessment positions arrive in Phase 3. Rating history appears once you record a rating in Settings and games in Phase 4.
          </p>
        </div>
      </section>

      <section className="settle settle-3 mt-14">
        <h2 className="font-display text-[26px] text-ink">Games</h2>
        {data.games.length ? (
          <p className="mt-2 text-ink-2">{data.games.length} games recorded.</p>
        ) : (
          <div className="mt-5">
            <EmptyState title="No games yet">Game history, blunders per game and review history start when Play and Game Analysis arrive in Phase 4.</EmptyState>
          </div>
        )}
      </section>
    </>
  );
}

function Timeline() {
  const { data } = useStore();
  const current = data.profile!.currentProgramDay;
  return (
    <div className="mt-5">
      <ol className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-x-1 gap-y-3 md:grid-cols-[repeat(30,minmax(0,1fr))]">
        {PROGRAM.map((d) => {
          const s = sessionFor(data, d.day);
          const done = isDayComplete(d, s);
          const started = !done && s && s.status !== "not-started";
          const h = Math.min(1, (s?.durationSeconds ?? 0) / 1800);
          return (
            <li key={d.day} className="flex flex-col items-center gap-1.5">
              <Link
                href={`/program/${d.day}`}
                title={`Day ${d.day}: ${d.title}${s?.durationSeconds ? ` · ${formatDuration(s.durationSeconds)}` : ""}`}
                className={cx(
                  "relative flex h-14 w-full items-end md:h-20 overflow-hidden rounded-[3px] border transition-colors",
                  done ? "border-accent-deep" : d.day === current ? "border-brass" : "border-line-soft",
                )}
              >
                <span
                  className={cx("w-full transition-[height] duration-500", done ? "bg-accent-deep" : started ? "bg-[#3d4a39]" : "bg-transparent")}
                  style={{ height: `${done ? Math.max(h, 0.25) * 100 : h * 100}%` }}
                />
              </Link>
              <span className={cx("tabular text-[9.5px]", d.day % 7 === 0 ? "text-brass" : "text-ink-3")}>{d.day}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[12px] text-ink-3">Bar height is active training time (full bar = 30 min). Brass days are assessments.</p>
    </div>
  );
}

function DailyAccuracy({ attempts }: { attempts: PuzzleAttempt[] }) {
  const byDay = useMemo(() => {
    const m = new Map<number, { firstTry: Map<string, boolean> }>();
    const sorted = [...attempts].sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));
    for (const a of sorted) {
      if (a.dayNumber == null) continue;
      const e = m.get(a.dayNumber) ?? { firstTry: new Map() };
      if (!e.firstTry.has(a.puzzleId)) e.firstTry.set(a.puzzleId, a.correct);
      m.set(a.dayNumber, e);
    }
    return [...m.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([day, e]) => {
        const v = [...e.firstTry.values()];
        return { day, n: v.length, acc: v.filter(Boolean).length / v.length };
      });
  }, [attempts]);

  if (!byDay.length) {
    return <div className="mt-5"><EmptyState title="Nothing to chart yet">Complete practice on Day 2 and your first point appears here.</EmptyState></div>;
  }

  const W = 480, H = 200, P = 30;
  const x = (day: number) => P + ((day - 1) / 29) * (W - P * 2);
  const y = (v: number) => H - P - v * (H - P * 2);
  const path = byDay.map((d, i) => `${i ? "L" : "M"}${x(d.day).toFixed(1)},${y(d.acc).toFixed(1)}`).join(" ");

  return (
    <div className="mt-5">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[720px]" role="img" aria-label="First-try accuracy by program day">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="var(--line-soft)" strokeDasharray={v === 0.5 ? "2 4" : undefined} />
            <text x={P - 6} y={y(v) + 3} textAnchor="end" fontSize="11" fill="var(--text-3)" fontFamily="var(--font-plex-mono)">{v * 100}</text>
          </g>
        ))}
        {[7, 14, 21, 28].map((d) => (
          <line key={d} x1={x(d)} x2={x(d)} y1={P} y2={H - P} stroke="var(--line-soft)" />
        ))}
        {byDay.length > 1 && <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.5" />}
        {byDay.map((d) => (
          <g key={d.day}>
            <circle cx={x(d.day)} cy={y(d.acc)} r="3.5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.5">
              <title>{`Day ${d.day}: ${Math.round(d.acc * 100)}% of ${d.n}`}</title>
            </circle>
          </g>
        ))}
        {[1, 7, 14, 21, 30].map((d) => (
          <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-3)" fontFamily="var(--font-plex-mono)">D{d}</text>
        ))}
      </svg>
      <Eyebrow className="mt-1">{byDay.reduce((s, d) => s + d.n, 0)} positions · first try only</Eyebrow>
    </div>
  );
}
