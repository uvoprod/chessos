import { Upcoming } from "@/components/Upcoming";

export const metadata = { title: "Play" };

export default function PlayPage() {
  return (
    <Upcoming
      eyebrow="Play"
      title="Practice games, no clock."
      lede="Play the Stockfish engine on your phone, offline, then send the game straight to analysis."
      phase="Phase 4"
      features={[
        "Stockfish running in the browser. No server, works offline.",
        "Difficulty levels described by what the engine does (search depth, deliberate errors), never by a made-up Elo.",
        "No time pressure. Take back moves while learning, if you choose.",
        "Every finished game saved for review.",
      ]}
      meanwhile={{ href: "/program", label: "Continue the program" }}
    />
  );
}
