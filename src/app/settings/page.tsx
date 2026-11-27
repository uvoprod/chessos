"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, PageHeader } from "@/components/ui";
import type { UserPreferences } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx } from "@/lib/util";

export default function SettingsPage() {
  const { data, updateProfile, updatePreferences, exportJson, importJson, resetAll } = useStore();
  const p = data.profile!;
  const [name, setName] = useState(p.displayName);
  const [rating, setRating] = useState(p.currentRating?.toString() ?? "");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const r = rating.trim() === "" ? null : Number(rating);
    if (r !== null && (!Number.isInteger(r) || r < 100 || r > 3000)) {
      setMsg({ tone: "err", text: "Rating must be a whole number from 100 to 3000, or blank." });
      return;
    }
    await updateProfile({ displayName: name.trim() || "Player", currentRating: r });
    setMsg({ tone: "ok", text: "Saved." });
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `chessos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onImport(file: File) {
    try {
      const text = await file.text();
      if (!confirm("Replace all progress on this device with this backup?")) return;
      await importJson(text);
      setMsg({ tone: "ok", text: "Backup restored." });
    } catch {
      setMsg({ tone: "err", text: "That file is not a valid ChessOS backup. Nothing was changed." });
    }
  }

  return (
    <>
      <PageHeader eyebrow="Settings" title="Your training room." />
      <div className="flex max-w-2xl flex-col gap-12">
        <Section title="Profile">
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={inputCls} />
            </Field>
            <Field label="Current rating" hint="From Chess.com, Lichess or a club. Leave blank if you don't have one. ChessOS never invents a rating.">
              <input inputMode="numeric" value={rating} onChange={(e) => setRating(e.target.value.replace(/[^0-9]/g, ""))} className={cx(inputCls, "tabular w-40")} />
            </Field>
            {p.startingRating != null && (
              <p className="tabular text-[12.5px] text-ink-3">Starting rating: {p.startingRating} ({p.ratingKnowledge === "estimate" ? "estimate" : "reported"})</p>
            )}
            <div><Button type="submit" variant="primary">Save profile</Button></div>
          </form>
        </Section>

        <Section title="Board">
          {toggle("showCoordinates", "Show coordinates")}
          {toggle("showLegalMoves", "Highlight legal moves")}
        </Section>

        <Section title="Program">
          {toggle("allowSkipAhead", "Allow opening later days", "Off by default so the program builds in order. Earlier days are always open.")}
        </Section>

        <Section title="Your data">
          <p className="text-[14px] leading-relaxed text-ink-2">
            Progress is stored only on this device, and the app works offline. Clearing your browser data or uninstalling
            erases it, so download a backup now and then.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={download}>Download backup</Button>
            <Button onClick={() => fileRef.current?.click()}>Restore from backup…</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          </div>
          <div className="mt-8 border-t hairline pt-6">
            <Button
              variant="danger"
              onClick={async () => {
                if (confirm("Erase all ChessOS progress on this device? This cannot be undone. Download a backup first if you want to keep it.")) {
                  await resetAll();
                  router.replace("/onboarding");
                }
              }}
            >
              Erase all progress
            </Button>
          </div>
        </Section>

        {msg && (
          <p role="status" className={cx("text-[13.5px]", msg.tone === "ok" ? "text-success" : "text-danger")}>{msg.text}</p>
        )}
      </div>
    </>
  );

  function toggle(k: keyof UserPreferences, label: string, hint?: string) {
    const on = Boolean(p.preferences[k]);
    return (
      <label key={k} className="flex cursor-pointer items-start justify-between gap-6 border-b hairline py-3.5 last:border-b-0">
        <span>
          <span className="block text-[14.5px] text-ink">{label}</span>
          {hint && <span className="mt-0.5 block text-[12.5px] text-ink-3">{hint}</span>}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={() => updatePreferences({ [k]: !on })}
          className={cx("relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full border transition-colors", on ? "border-accent-deep bg-accent-deep" : "border-line bg-surface-3")}
        >
          <span className={cx("absolute top-[2px] size-4 rounded-full bg-ink shadow transition-[left] duration-200", on ? "left-[18px]" : "left-[2px]")} />
        </button>
      </label>
    );
  }
}

const inputCls =
  "h-11 w-full rounded-[5px] border border-line bg-surface-1 px-3.5 text-[15px] text-ink transition focus:border-accent-deep focus:outline-none focus:ring-2 focus:ring-[rgb(166_181_139/0.25)]";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="settle">
      <h2 className="mb-4 font-display text-[24px] text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      <div className="mt-2">{children}</div>
      {hint && <span className="mt-1.5 block text-[12.5px] text-ink-3">{hint}</span>}
    </label>
  );
}
