"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { DIAGNOSTIC } from "@/content/diagnostic";
import { WEEK_TITLES } from "@/content/curriculum";
import { ExerciseRunner } from "@/components/exercise/ExerciseRunner";
import { Brand } from "@/components/shell/Brand";
import { Button, Eyebrow, Meter } from "@/components/ui";
import { computeSkillProfiles } from "@/lib/skills";
import { SKILL_LABELS, type RatingKnowledge } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx, pct } from "@/lib/util";

type Step = "intro" | "program" | "rating" | "diagnostic" | "results";
const STEPS: Step[] = ["intro", "program", "rating", "diagnostic", "results"];

export default function OnboardingPage() {
  const { data, status } = useStore();
  const diagAttempts = data.attempts.filter((a) => a.source === "diagnostic");
  const answered = new Set(diagAttempts.map((a) => a.puzzleId));
  const remaining = DIAGNOSTIC.filter((e) => !answered.has(e.id));

  // Resume where the learner left off after a refresh.
  const initial: Step = !data.profile ? "intro" : remaining.length ? "diagnostic" : "results";
  const [step, setStep] = useState<Step>(initial);
  const [booted, setBooted] = useState(false);
  if (status === "ready" && !booted) {
    setBooted(true);
    setStep(initial);
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col px-4 pb-12 sm:px-8">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <ol className="flex items-center gap-1.5" aria-label="Onboarding progress">
          {STEPS.map((s, i) => (
            <li
              key={s}
              aria-current={s === step ? "step" : undefined}
              className={cx(
                "h-[3px] w-6 rounded-full transition-colors duration-300",
                STEPS.indexOf(step) >= i ? "bg-accent" : "bg-surface-3",
              )}
            />
          ))}
        </ol>
      </header>
      <div className="flex flex-1 flex-col justify-center py-8">
        {step === "intro" && <Intro onNext={() => setStep("program")} />}
        {step === "program" && <ProgramStep onNext={() => setStep("rating")} />}
        {step === "rating" && <RatingStep onNext={() => setStep("diagnostic")} />}
        {step === "diagnostic" && <DiagnosticStep onDone={() => setStep("results")} />}
        {step === "results" && <ResultsStep />}
      </div>
    </div>
  );
}

function Intro({ onNext }: { onNext: () => void }) {
  return (
    <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div className="settle">
        <Eyebrow>Welcome</Eyebrow>
        <h1 className="mt-4 font-display text-[3.25rem] leading-[0.95] text-ink sm:text-display-lg">
          A training room for
          <br />
          <span className="italic text-accent">becoming a chess player.</span>
        </h1>
        <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-ink-2">
          ChessOS finds what is costing you games, teaches the idea behind it, and gives you positions to practise
          until the habit sticks. Thirty minutes a day, for thirty days.
        </p>
        <Button variant="primary" size="lg" className="mt-8" onClick={onNext}>
          Begin <ArrowRight size={16} />
        </Button>
      </div>
      <HeroBoard />
    </section>
  );
}

/** A static, decorative position in perspective. CSS only, no 3D library. */
function HeroBoard() {
  const squares = Array.from({ length: 64 }, (_, i) => ((Math.floor(i / 8) + i) % 2 === 0 ? "l" : "d"));
  const pieces: Record<number, string> = { 4: "♚", 12: "♟", 13: "♟", 21: "♞", 27: "♙", 36: "♘", 44: "♙", 60: "♔", 51: "♙" };
  return (
    <div aria-hidden className="settle settle-2 hidden justify-center [perspective:1400px] lg:flex">
      <div className="cb-frame relative w-[420px] rounded-[6px] p-[8px] shadow-[var(--shadow-3)] [transform:rotateX(38deg)_rotateZ(-8deg)] [transform-style:preserve-3d] motion-reduce:[transform:none]">
        <div className="grid grid-cols-8 overflow-hidden rounded-[3px]">
          {squares.map((c, i) => (
            <div key={i} className={cx("relative aspect-square", c === "l" ? "bg-[var(--sq-light)]" : "bg-[var(--sq-dark)]")}>
              {pieces[i] && (
                <span
                  className={cx(
                    "absolute inset-0 grid origin-bottom place-items-center text-[38px] leading-none [transform:rotateX(-38deg)_translateY(-14%)]",
                    i < 32 ? "text-[#1b1d1a]" : "text-[#f2efe4]",
                  )}
                  style={{ textShadow: "0 6px 6px rgb(0 0 0 / 0.45)" }}
                >
                  {pieces[i]}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProgramStep({ onNext }: { onNext: () => void }) {
  const blocks = [
    { m: "05", t: "Warm-up", d: "Quick tactical positions to switch your pattern vision on." },
    { m: "10", t: "Lesson", d: "One idea, explained simply, with the reason it matters." },
    { m: "10", t: "Practice", d: "Positions on the board, with hints and feedback." },
    { m: "05", t: "Review", d: "What you got right, and what to remember." },
  ];
  return (
    <section className="settle mx-auto w-full max-w-4xl">
      <Eyebrow>The program</Eyebrow>
      <h2 className="mt-4 font-display text-display-sm text-ink md:text-display">Four weeks. One skill at a time.</h2>
      <div className="mt-8 grid gap-px overflow-hidden rounded-[8px] border hairline bg-line-soft sm:grid-cols-4">
        {([1, 2, 3, 4] as const).map((w) => (
          <div key={w} className="bg-surface-1 p-5">
            <div className="tabular text-[11px] text-ink-3">WEEK {w}</div>
            <div className="mt-2 font-display text-[22px] leading-tight text-ink">{WEEK_TITLES[w]}</div>
          </div>
        ))}
      </div>
      <h3 className="mt-10 text-[13px] font-medium text-ink-2">A typical day</h3>
      <div className="mt-3 divide-y divide-[var(--line-soft)] border-y hairline">
        {blocks.map((b) => (
          <div key={b.t} className="grid grid-cols-[56px_120px_1fr] items-baseline gap-4 py-3.5">
            <span className="tabular text-[13px] text-brass">{b.m}′</span>
            <span className="text-[14.5px] font-medium text-ink">{b.t}</span>
            <span className="text-[14px] text-ink-2">{b.d}</span>
          </div>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-[14px] leading-relaxed text-ink-2">
        A day is complete when you finish its activities, not when time runs out. You can always go back to earlier
        days.
      </p>
      <Button variant="primary" size="lg" className="mt-8" onClick={onNext}>
        Continue <ArrowRight size={16} />
      </Button>
    </section>
  );
}

function RatingStep({ onNext }: { onNext: () => void }) {
  const { createProfile, data } = useStore();
  const [name, setName] = useState(data.profile?.displayName ?? "");
  const [knowledge, setKnowledge] = useState<RatingKnowledge>("unknown");
  const [rating, setRating] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ratingNum = rating.trim() === "" ? null : Number(rating);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (knowledge !== "unknown") {
      if (ratingNum === null || !Number.isInteger(ratingNum) || ratingNum < 100 || ratingNum > 3000) {
        setError("Enter a whole number between 100 and 3000, or choose “I don’t know”.");
        return;
      }
    }
    setBusy(true);
    await createProfile({ displayName: name || "Player", startingRating: knowledge === "unknown" ? null : ratingNum, ratingKnowledge: knowledge });
    onNext();
  }

  const opts: { id: RatingKnowledge; label: string; sub: string }[] = [
    { id: "known", label: "Yes, I have a rating", sub: "From Chess.com, Lichess or a club" },
    { id: "estimate", label: "Roughly", sub: "A guess is fine" },
    { id: "unknown", label: "I don’t know", sub: "That is normal for beginners" },
  ];

  return (
    <form onSubmit={submit} className="settle mx-auto w-full max-w-xl">
      <Eyebrow>About you</Eyebrow>
      <h2 className="mt-4 font-display text-display-sm text-ink md:text-display">Where are you starting from?</h2>
      <label className="mt-8 block">
        <span className="text-[13px] font-medium text-ink-2">What should we call you?</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Player"
          className="mt-2 h-11 w-full rounded-[5px] border border-line bg-surface-1 px-3.5 text-[15px] text-ink placeholder:text-ink-3 transition focus:border-accent-deep focus:outline-none focus:ring-2 focus:ring-[rgb(166_181_139/0.25)]"
        />
      </label>
      <fieldset className="mt-6">
        <legend className="text-[13px] font-medium text-ink-2">Do you know your chess rating?</legend>
        <div className="mt-2 grid gap-2">
          {opts.map((o) => (
            <label
              key={o.id}
              className={cx(
                "flex cursor-pointer items-center gap-3 rounded-[5px] border px-4 py-3 transition",
                knowledge === o.id ? "border-accent-deep bg-surface-2" : "border-line bg-surface-1 hover:bg-surface-2",
              )}
            >
              <input type="radio" name="k" className="sr-only" checked={knowledge === o.id} onChange={() => { setKnowledge(o.id); setError(null); }} />
              <span className={cx("grid size-4 place-items-center rounded-full border", knowledge === o.id ? "border-accent" : "border-line")}>
                {knowledge === o.id && <span className="size-2 rounded-full bg-accent" />}
              </span>
              <span>
                <span className="block text-[14.5px] text-ink">{o.label}</span>
                <span className="block text-[12.5px] text-ink-3">{o.sub}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {knowledge !== "unknown" && (
        <label className="settle mt-5 block">
          <span className="text-[13px] font-medium text-ink-2">Rating</span>
          <input
            inputMode="numeric"
            value={rating}
            onChange={(e) => { setRating(e.target.value.replace(/[^0-9]/g, "")); setError(null); }}
            placeholder="e.g. 450"
            aria-invalid={Boolean(error)}
            className="tabular mt-2 h-11 w-40 rounded-[5px] border border-line bg-surface-1 px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:border-accent-deep focus:outline-none focus:ring-2 focus:ring-[rgb(166_181_139/0.25)]"
          />
        </label>
      )}
      {error && <p role="alert" className="mt-3 text-[13px] text-danger">{error}</p>}
      <p className="mt-6 text-[13px] leading-relaxed text-ink-3">
        Next is a 12-position diagnostic (about 10 minutes). It maps your skills. It does not produce a rating.
      </p>
      <Button type="submit" variant="primary" size="lg" className="mt-6" disabled={busy}>
        Start the diagnostic <ArrowRight size={16} />
      </Button>
    </form>
  );
}

function DiagnosticStep({ onDone }: { onDone: () => void }) {
  const { data } = useStore();
  // Freeze the list at mount so answering doesn't reshuffle it.
  const [list] = useState(() => {
    const answered = new Set(data.attempts.filter((a) => a.source === "diagnostic").map((a) => a.puzzleId));
    return DIAGNOSTIC.filter((e) => !answered.has(e.id));
  });
  useEffect(() => {
    if (!list.length) onDone();
  }, [list.length, onDone]);
  if (!list.length) return null;
  return (
    <section className="w-full">
      <div className="settle mb-6">
        <Eyebrow>Diagnostic · Day 1</Eyebrow>
        <h2 className="mt-3 font-display text-display-sm text-ink">Show us what you see.</h2>
        <p className="mt-2 max-w-xl text-[14px] text-ink-2">One try per position. Hints are allowed but recorded. Getting things wrong here is useful: it tells the program what to teach.</p>
      </div>
      <ExerciseRunner exercises={list} source="diagnostic" dayNumber={1} allowRetry={false} title="Diagnostic" onComplete={onDone} />
    </section>
  );
}

function ResultsStep() {
  const { data, finishOnboarding, completeActivity } = useStore();
  const router = useRouter();
  const diag = data.attempts.filter((a) => a.source === "diagnostic");
  const profiles = useMemo(() => computeSkillProfiles(diag).filter((p) => p.attempts > 0), [diag]);
  const total = diag.filter((a) => a.correct).length;
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    await completeActivity(1, "diagnostic", diag.length ? total / diag.length : null);
    await finishOnboarding();
    router.replace("/");
  }

  return (
    <section className="settle mx-auto w-full max-w-3xl">
      <Eyebrow>Your starting profile</Eyebrow>
      <h2 className="mt-4 font-display text-display-sm text-ink md:text-display">
        <span className="tabular text-[0.8em]">{total}</span>
        <span className="text-ink-3"> / {diag.length}</span> positions solved.
      </h2>
      <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-ink-2">
        This is a map of where to start, not a rating. Each skill was tested with only one or two positions, so treat
        it as a first impression. It sharpens as you train.
      </p>
      <div className="mt-8 divide-y divide-[var(--line-soft)] border-y hairline">
        {profiles.map((p) => (
          <div key={p.category} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[220px_1fr_64px]">
            <span className="text-[14.5px] text-ink">{SKILL_LABELS[p.category]}</span>
            <span className="tabular text-right text-[13px] text-ink-2 sm:order-last">
              {p.correct}/{p.attempts}
            </span>
            <Meter
              className="col-span-2 sm:col-span-1"
              value={p.accuracy ?? 0}
              tone={(p.accuracy ?? 0) >= 0.75 ? "accent" : (p.accuracy ?? 0) >= 0.5 ? "brass" : "danger"}
              label={`${SKILL_LABELS[p.category]} ${pct(p.accuracy)}`}
            />
          </div>
        ))}
      </div>
      <Button variant="primary" size="lg" className="mt-8" onClick={go} disabled={busy}>
        Enter the training room <ArrowRight size={16} />
      </Button>
    </section>
  );
}
