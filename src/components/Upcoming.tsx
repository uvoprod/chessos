import Link from "next/link";
import { PageHeader } from "@/components/ui";

/**
 * Honest page for a section that is not built yet. It says what is coming and
 * when, and offers only links that already work. No fake controls.
 */
export function Upcoming({
  eyebrow,
  title,
  lede,
  phase,
  features,
  meanwhile,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  phase: string;
  features: string[];
  meanwhile: { href: string; label: string };
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} lede={lede} />
      <div className="settle grid gap-10 md:grid-cols-[1fr_280px]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-[3px] border border-[#4a4230] px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-brass">
            Not built yet · {phase}
          </div>
          <ul className="mt-6 border-t hairline">
            {features.map((f, i) => (
              <li key={f} className="grid grid-cols-[36px_1fr] border-b hairline py-3.5 text-[14.5px] text-ink-2">
                <span className="tabular text-[12px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <aside className="surface self-start p-5">
          <div className="eyebrow">Meanwhile</div>
          <Link href={meanwhile.href} className="mt-2 block text-[15px] text-ink underline decoration-line underline-offset-4 hover:decoration-accent">
            {meanwhile.label} →
          </Link>
        </aside>
      </div>
    </>
  );
}
