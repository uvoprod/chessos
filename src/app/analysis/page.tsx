import { Upcoming } from "@/components/Upcoming";

export const metadata = { title: "Game Analysis" };

export default function AnalysisPage() {
  return (
    <Upcoming
      eyebrow="Game Analysis"
      title="Find the moments that decided it."
      lede="Import a PGN or open a game you played, then step through it with real engine evaluations."
      phase="Phase 4"
      features={[
        "PGN import, a move list, and the board at every position.",
        "Stockfish evaluations with an evaluation graph. Advanced detail is collapsed by default.",
        "Only the mistakes that matter: blunders, missed captures and checks, and king-safety errors, each with a better move.",
        "Plain explanations of what happened, what was overlooked, and the lesson to keep.",
      ]}
      meanwhile={{ href: "/progress", label: "See your progress so far" }}
    />
  );
}
