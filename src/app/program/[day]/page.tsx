import { notFound } from "next/navigation";
import { getDay, PROGRAM } from "@/content/curriculum";
import { DayView } from "./DayView";

export function generateStaticParams() {
  return PROGRAM.map((d) => ({ day: String(d.day) }));
}

export const dynamicParams = false;

export default async function DayPage({ params }: PageProps<"/program/[day]">) {
  const { day } = await params;
  const n = Number(day);
  if (!getDay(n)) notFound();
  return <DayView dayNumber={n} />;
}
