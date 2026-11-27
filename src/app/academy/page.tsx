import { Upcoming } from "@/components/Upcoming";

export const metadata = { title: "Academy" };

export default function AcademyPage() {
  return (
    <Upcoming
      eyebrow="Academy"
      title="The library behind the program."
      lede="Standalone lessons you can open any time: concept, demonstration, guided exercise, check and summary."
      phase="Phase 3"
      features={[
        "Fundamentals: piece movement, check and mate, castling, en passant, promotion, draws.",
        "Tactical patterns: forks, pins, skewers, discovered attacks, deflection, removing defenders.",
        "Openings: centre control, development, king safety, a simple starting repertoire.",
        "Positional play and endgames: activity, pawn structure, open files, opposition, rook endgames.",
      ]}
      meanwhile={{ href: "/program", label: "The 30-day program lessons" }}
    />
  );
}
