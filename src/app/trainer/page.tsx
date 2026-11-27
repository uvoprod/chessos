import { Upcoming } from "@/components/Upcoming";

export const metadata = { title: "Tactical Trainer" };

export default function TrainerPage() {
  return (
    <Upcoming
      eyebrow="Tactical Trainer"
      title="Focused tactics, matched to you."
      lede="A dedicated puzzle room: board in the centre, category and difficulty on one side, hints and explanations on the other."
      phase="Phase 2"
      features={[
        "Nine categories: hanging pieces, forks, pins, skewers, discovered attacks, double attacks, mate in one, mate in two, removing the defender.",
        "Every puzzle checked for a legal position and a verified solution before it ships.",
        "Difficulty that moves with your accuracy, not with the number of puzzles done.",
        "Puzzle history, accuracy per category, and repeats of the ones you missed.",
      ]}
      meanwhile={{ href: "/program", label: "Board practice in the 30-day program" }}
    />
  );
}
